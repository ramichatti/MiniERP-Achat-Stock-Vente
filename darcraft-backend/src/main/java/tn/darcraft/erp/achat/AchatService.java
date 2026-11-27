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
 * Module Achats : bons de commande fournisseurs.
 * La réception alimente le stock et recalcule le coût moyen unitaire pondéré (CMUP) de chaque produit.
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
    public PageResponse<CommandeAchatResponse> rechercher(String q, StatutCommandeAchat statut, Long fournisseurId,
                                                          int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "dateCommande").and(Sort.by(Sort.Direction.DESC, "id")));
        return PageResponse.of(repository.rechercher(Textes.normaliser(q), statut, fournisseurId, pageable),
                c -> CommandeAchatResponse.from(c, false));
    }

    @Transactional(readOnly = true)
    public CommandeAchatResponse trouver(Long id) {
        return CommandeAchatResponse.from(get(id), true);
    }

    public CommandeAchatResponse creer(CommandeAchatRequest request) {
        return CommandeAchatResponse.from(creerInterne(request, currentUserService.get()), true);
    }

    public CommandeAchat creerInterne(CommandeAchatRequest request, Utilisateur utilisateur) {
        Fournisseur fournisseur = fournisseurActif(request.fournisseurId());
        LocalDate dateCommande = request.dateCommande() == null ? LocalDate.now() : request.dateCommande();
        CommandeAchat commande = new CommandeAchat();
        commande.setNumero(sequenceService.prochainNumeroAnnuel("BCA", dateCommande.getYear()));
        commande.setFournisseur(fournisseur);
        commande.setDateCommande(dateCommande);
        commande.setDateLivraisonPrevue(request.dateLivraisonPrevue());
        commande.setNotes(Textes.normaliser(request.notes()));
        commande.setCreePar(utilisateur);
        remplirLignes(commande, request.lignes());
        return repository.save(commande);
    }

    public CommandeAchatResponse modifier(Long id, CommandeAchatRequest request) {
        CommandeAchat commande = get(id);
        exigerStatut(commande, StatutCommandeAchat.BROUILLON, "Seule une commande en brouillon peut être modifiée");
        commande.setFournisseur(fournisseurActif(request.fournisseurId()));
        if (request.dateCommande() != null) {
            commande.setDateCommande(request.dateCommande());
        }
        commande.setDateLivraisonPrevue(request.dateLivraisonPrevue());
        commande.setNotes(Textes.normaliser(request.notes()));
        commande.getLignes().clear();
        remplirLignes(commande, request.lignes());
        return CommandeAchatResponse.from(commande, true);
    }

    public CommandeAchatResponse valider(Long id) {
        CommandeAchat commande = get(id);
        exigerStatut(commande, StatutCommandeAchat.BROUILLON, "Seule une commande en brouillon peut être validée");
        commande.setStatut(StatutCommandeAchat.VALIDEE);
        return CommandeAchatResponse.from(commande, true);
    }

    public CommandeAchatResponse receptionner(Long id) {
        CommandeAchat commande = get(id);
        receptionnerInterne(commande, currentUserService.get(), LocalDateTime.now());
        return CommandeAchatResponse.from(commande, true);
    }

    /** Réception complète : entrée en stock de chaque ligne + mise à jour du CMUP. */
    public void receptionnerInterne(CommandeAchat commande, Utilisateur utilisateur, LocalDateTime date) {
        exigerStatut(commande, StatutCommandeAchat.VALIDEE, "Seule une commande validée peut être réceptionnée");
        for (LigneCommandeAchat ligne : commande.getLignes()) {
            Produit produit = ligne.getProduit();
            produit.setPrixAchatHT(calculerCmup(produit, ligne.getQuantite(), ligne.getPrixUnitaireHT()));
            stockService.enregistrer(produit, TypeMouvement.ENTREE_ACHAT, ligne.getQuantite(), commande.getNumero(),
                    "Réception commande " + commande.getNumero() + " - " + commande.getFournisseur().getRaisonSociale(),
                    utilisateur, date);
        }
        commande.setStatut(StatutCommandeAchat.RECEPTIONNEE);
        commande.setDateReception(date);
        commande.setReceptionnePar(utilisateur);
    }

    public CommandeAchatResponse annuler(Long id) {
        CommandeAchat commande = get(id);
        if (commande.getStatut() == StatutCommandeAchat.RECEPTIONNEE) {
            throw new BusinessException("Une commande déjà réceptionnée ne peut plus être annulée");
        }
        if (commande.getStatut() == StatutCommandeAchat.ANNULEE) {
            throw new BusinessException("Cette commande est déjà annulée");
        }
        commande.setStatut(StatutCommandeAchat.ANNULEE);
        return CommandeAchatResponse.from(commande, true);
    }

    public void supprimer(Long id) {
        CommandeAchat commande = get(id);
        exigerStatut(commande, StatutCommandeAchat.BROUILLON, "Seule une commande en brouillon peut être supprimée");
        repository.delete(commande);
    }

    public CommandeAchat get(Long id) {
        return repository.findById(id).orElseThrow(() -> NotFoundException.of("Commande d'achat", id));
    }

    /** CMUP = (stock actuel x coût actuel + quantité reçue x prix d'achat) / (stock actuel + quantité reçue). */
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

    private void remplirLignes(CommandeAchat commande, List<LigneCommandeAchatRequest> lignes) {
        for (LigneCommandeAchatRequest l : lignes) {
            Produit produit = produitService.get(l.produitId());
            LigneCommandeAchat ligne = new LigneCommandeAchat();
            ligne.setProduit(produit);
            ligne.setQuantite(l.quantite());
            ligne.setPrixUnitaireHT(Montants.arrondir(l.prixUnitaireHT()));
            ligne.setTauxTva(l.tauxTva() != null ? l.tauxTva() : produit.getTauxTva());
            ligne.calculer();
            commande.ajouterLigne(ligne);
        }
        commande.recalculerTotaux();
    }

    private Fournisseur fournisseurActif(Long id) {
        Fournisseur f = fournisseurService.get(id);
        if (!f.isActif()) {
            throw new BusinessException("Le fournisseur « " + f.getRaisonSociale() + " » est désactivé");
        }
        return f;
    }

    private void exigerStatut(CommandeAchat c, StatutCommandeAchat attendu, String message) {
        if (c.getStatut() != attendu) {
            throw new BusinessException(message + " (statut actuel : " + c.getStatut() + ")");
        }
    }
}
