package tn.darcraft.erp.achat;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.achat.dto.CommandeAchatRequest;
import tn.darcraft.erp.achat.dto.CommandeAchatResponse;
import tn.darcraft.erp.achat.dto.LigneCommandeAchatRequest;
import tn.darcraft.erp.common.Montants;
import tn.darcraft.erp.common.PageResponse;
import tn.darcraft.erp.common.Textes;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.common.sequence.SequenceService;
import tn.darcraft.erp.fournisseur.Fournisseur;
import tn.darcraft.erp.fournisseur.FournisseurService;
import tn.darcraft.erp.produit.Produit;
import tn.darcraft.erp.produit.ProduitService;
import tn.darcraft.erp.security.CurrentUserService;
import tn.darcraft.erp.stock.StockService;
import tn.darcraft.erp.stock.TypeMouvement;
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Module Achats (factures d'achat fournisseurs) — même principe que les ventes :
 * tout achat enregistré est réceptionné immédiatement (entrée en stock + recalcul du CMUP).
 * Pas de statut. La suppression (administrateur) retire les articles du stock.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class AchatService {

    private final CommandeAchatRepository repository;
    private final FournisseurService fournisseurService;
    private final ProduitService produitService;
    private final StockService stockService;
    private final SequenceService sequenceService;
    private final CurrentUserService currentUserService;

    @Transactional(readOnly = true)
    public PageResponse<CommandeAchatResponse> rechercher(String q, Long fournisseurId, LocalDate du, LocalDate au,
                                                          int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "dateAchat").and(Sort.by(Sort.Direction.DESC, "id")));
        return PageResponse.of(repository.rechercher(Textes.normaliser(q), fournisseurId, du, au, pageable),
                c -> CommandeAchatResponse.from(c, false));
    }

    @Transactional(readOnly = true)
    public CommandeAchatResponse trouver(Long id) {
        return CommandeAchatResponse.from(get(id), true);
    }

    public CommandeAchatResponse creer(CommandeAchatRequest request) {
        return CommandeAchatResponse.from(creerInterne(request, currentUserService.get(), LocalDateTime.now()), true);
    }

    /** Enregistre l'achat et le réceptionne : entrée en stock de chaque ligne + mise à jour du CMUP. */
    public CommandeAchat creerInterne(CommandeAchatRequest request, Utilisateur utilisateur, LocalDateTime date) {
        Fournisseur fournisseur = fournisseurService.get(request.fournisseurId());
        if (!fournisseur.isActif()) {
            throw new BusinessException("Le fournisseur « " + fournisseur.getRaisonSociale() + " » est bloqué");
        }
        LocalDate dateAchat = request.dateAchat() == null ? date.toLocalDate() : request.dateAchat();
        CommandeAchat achat = new CommandeAchat();
        achat.setNumero(sequenceService.prochainNumeroAnnuel("ACH", dateAchat.getYear()));
        achat.setFournisseur(fournisseur);
        achat.setDateAchat(dateAchat);
        achat.setDateReception(date);
        achat.setNotes(Textes.normaliser(request.notes()));
        achat.setCreePar(utilisateur);
        remplirLignes(achat, request.lignes());

        for (LigneCommandeAchat ligne : achat.getLignes()) {
            Produit produit = ligne.getProduit();
            produit.setPrixAchatHT(calculerCmup(produit, ligne.getQuantite(), ligne.getCoutUnitaireNet()));
            stockService.enregistrer(produit, TypeMouvement.ENTREE_ACHAT, ligne.getQuantite(), achat.getNumero(),
                    "Achat " + achat.getNumero() + " - " + fournisseur.getRaisonSociale(), utilisateur, date);
        }
        return repository.save(achat);
    }

    /** Suppression (administrateur) : les articles achetés sont retirés du stock, la trace reste dans les écritures. */
    public void supprimer(Long id, String motif) {
        CommandeAchat achat = get(id);
        Utilisateur utilisateur = currentUserService.get();
        LocalDateTime maintenant = LocalDateTime.now();
        String libelle = "Suppression de l'achat " + achat.getNumero()
                + (Textes.normaliser(motif) != null ? " : " + motif.trim() : "");
        for (LigneCommandeAchat ligne : achat.getLignes()) {
            stockService.enregistrer(ligne.getProduit(), TypeMouvement.ANNULATION_ACHAT, ligne.getQuantite(),
                    achat.getNumero(), libelle.length() > 255 ? libelle.substring(0, 255) : libelle,
                    utilisateur, maintenant);
        }
        repository.delete(achat);
    }

    public CommandeAchat get(Long id) {
        return repository.findById(id).orElseThrow(() -> NotFoundException.of("Achat", id));
    }

    /** CMUP = (stock actuel x coût actuel + quantité reçue x coût d'achat) / (stock actuel + quantité reçue). */
    static BigDecimal calculerCmup(Produit produit, int quantiteRecue, BigDecimal prixRecu) {
        int stockActuel = Math.max(produit.getQuantiteStock(), 0);
        BigDecimal valeurActuelle = produit.getPrixAchatHT().multiply(BigDecimal.valueOf(stockActuel));
        BigDecimal valeurRecue = prixRecu.multiply(BigDecimal.valueOf(quantiteRecue));
        int total = stockActuel + quantiteRecue;
        if (total <= 0) {
            return Montants.arrondir(prixRecu);
        }
        return valeurActuelle.add(valeurRecue).divide(BigDecimal.valueOf(total), Montants.ECHELLE, RoundingMode.HALF_UP);
    }

    private void remplirLignes(CommandeAchat achat, List<LigneCommandeAchatRequest> lignes) {
        for (LigneCommandeAchatRequest l : lignes) {
            Produit produit = produitService.get(l.produitId());
            BigDecimal prix = Montants.arrondir(l.prixUnitaire());
            BigDecimal reduction = Montants.arrondir(l.reduction());
            BigDecimal brut = Montants.brut(prix, l.quantite());
            if (reduction.compareTo(brut) > 0) {
                throw new BusinessException(String.format(
                        "La réduction (%s DT) ne peut pas dépasser le montant de la ligne (%s DT) pour « %s »",
                        reduction, brut, produit.getDesignation()));
            }
            LigneCommandeAchat ligne = new LigneCommandeAchat();
            ligne.setProduit(produit);
            ligne.setQuantite(l.quantite());
            ligne.setPrixUnitaire(prix);
            ligne.setReduction(reduction);
            ligne.calculer();
            achat.ajouterLigne(ligne);
        }
        achat.recalculerTotaux();
    }
}
