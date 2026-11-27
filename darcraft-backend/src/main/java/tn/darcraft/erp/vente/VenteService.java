package tn.darcraft.erp.vente;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.common.Montants;
import tn.darcraft.erp.common.PageResponse;
import tn.darcraft.erp.common.Textes;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.common.sequence.SequenceService;
import tn.darcraft.erp.produit.Produit;
import tn.darcraft.erp.produit.ProduitService;
import tn.darcraft.erp.security.CurrentUserService;
import tn.darcraft.erp.stock.StockService;
import tn.darcraft.erp.stock.TypeMouvement;
import tn.darcraft.erp.utilisateur.Utilisateur;
import tn.darcraft.erp.vente.dto.LigneVenteRequest;
import tn.darcraft.erp.vente.dto.VenteRequest;
import tn.darcraft.erp.vente.dto.VenteResponse;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Module Ventes (comptoir) : toute vente enregistrée est validée — le stock est déduit immédiatement.
 * Pas de brouillon ni de statut. La suppression (administrateur) remet les articles en stock.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class VenteService {

    private final VenteRepository repository;
    private final ProduitService produitService;
    private final StockService stockService;
    private final SequenceService sequenceService;
    private final CurrentUserService currentUserService;

    /** Droit de timbre ajouté au montant total (0 par défaut : montant total = somme des lignes). */
    @Value("${darcraft.vente.timbre-fiscal:0}")
    private BigDecimal timbreFiscal;

    @Transactional(readOnly = true)
    public PageResponse<VenteResponse> rechercher(String q, LocalDate du, LocalDate au, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "dateVente").and(Sort.by(Sort.Direction.DESC, "id")));
        return PageResponse.of(repository.rechercher(Textes.normaliser(q),
                        du == null ? null : du.atStartOfDay(),
                        au == null ? null : au.plusDays(1).atStartOfDay(),
                        pageable),
                v -> VenteResponse.from(v, false));
    }

    @Transactional(readOnly = true)
    public VenteResponse trouver(Long id) {
        return VenteResponse.from(get(id), true);
    }

    public VenteResponse creer(VenteRequest request) {
        return VenteResponse.from(creerInterne(request, currentUserService.get(), LocalDateTime.now()), true);
    }

    /** Enregistre la vente et déduit immédiatement le stock de chaque ligne. */
    public Vente creerInterne(VenteRequest request, Utilisateur vendeur, LocalDateTime date) {
        Vente vente = new Vente();
        vente.setNumero(sequenceService.prochainNumeroAnnuel("FAC", date.getYear()));
        vente.setDateVente(date);
        vente.setVendeur(vendeur);
        vente.setModePaiement(request.modePaiement());
        vente.setNotes(Textes.normaliser(request.notes()));
        remplirLignes(vente, request.lignes());
        for (LigneVente ligne : vente.getLignes()) {
            stockService.enregistrer(ligne.getProduit(), TypeMouvement.SORTIE_VENTE, ligne.getQuantite(),
                    vente.getNumero(), "Vente " + vente.getNumero(), vendeur, date);
        }
        return repository.save(vente);
    }

    /** Suppression (administrateur) : les articles sont remis en stock, la trace reste dans les écritures. */
    public void supprimer(Long id, String motif) {
        Vente vente = get(id);
        Utilisateur utilisateur = currentUserService.get();
        LocalDateTime maintenant = LocalDateTime.now();
        String libelle = "Suppression de la vente " + vente.getNumero()
                + (Textes.normaliser(motif) != null ? " : " + motif.trim() : "");
        for (LigneVente ligne : vente.getLignes()) {
            stockService.enregistrer(ligne.getProduit(), TypeMouvement.RETOUR_VENTE, ligne.getQuantite(),
                    vente.getNumero(), libelle.length() > 255 ? libelle.substring(0, 255) : libelle,
                    utilisateur, maintenant);
        }
        repository.delete(vente);
    }

    public Vente get(Long id) {
        return repository.findById(id).orElseThrow(() -> NotFoundException.of("Vente", id));
    }

    private void remplirLignes(Vente vente, List<LigneVenteRequest> lignes) {
        for (LigneVenteRequest l : lignes) {
            Produit produit = produitService.get(l.produitId());
            if (!produit.isActif()) {
                throw new BusinessException("Le produit « " + produit.getDesignation() + " » est désactivé");
            }
            // Prix TTC (TVA incluse) : c'est le prix affiché en boutique.
            BigDecimal prix = Montants.arrondir(l.prixUnitaire() != null ? l.prixUnitaire() : produit.getPrixVenteTTC());
            // Réduction globale de la ligne : elle ne peut pas dépasser prix unitaire x quantité.
            BigDecimal reduction = Montants.arrondir(l.reduction());
            BigDecimal brut = Montants.brut(prix, l.quantite());
            if (reduction.compareTo(brut) > 0) {
                throw new BusinessException(String.format(
                        "La réduction (%s DT) ne peut pas dépasser le montant de la ligne (%s DT) pour « %s »",
                        reduction, brut, produit.getDesignation()));
            }
            LigneVente ligne = new LigneVente();
            ligne.setProduit(produit);
            ligne.setReference(produit.getReference());
            ligne.setDesignation(produit.getDesignation());
            ligne.setQuantite(l.quantite());
            ligne.setPrixUnitaire(prix);
            ligne.setReduction(reduction);
            ligne.setTauxTva(produit.getTauxTva());
            ligne.calculer();
            vente.ajouterLigne(ligne);
        }
        vente.recalculerTotaux(timbreFiscal);
    }
}
