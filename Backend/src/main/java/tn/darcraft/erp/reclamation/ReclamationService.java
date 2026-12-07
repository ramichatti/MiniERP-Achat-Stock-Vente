package tn.darcraft.erp.reclamation;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.common.PageResponse;
import tn.darcraft.erp.common.Textes;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.common.sequence.SequenceService;
import tn.darcraft.erp.reclamation.dto.ReclamationDtos.Compteurs;
import tn.darcraft.erp.reclamation.dto.ReclamationDtos.Creation;
import tn.darcraft.erp.reclamation.dto.ReclamationDtos.Vue;
import tn.darcraft.erp.security.CurrentUserService;
import tn.darcraft.erp.utilisateur.Role;
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.time.LocalDateTime;
import java.util.Locale;

/**
 * Réclamations : l'employé crée et suit les siennes (et peut annuler une réclamation encore ouverte) ;
 * l'administrateur voit toutes les réclamations, les prend en charge, puis les résout ou les rejette.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class ReclamationService {

    private final ReclamationRepository repository;
    private final CurrentUserService currentUserService;
    private final SequenceService sequenceService;

    @Transactional(readOnly = true)
    public PageResponse<Vue> rechercher(StatutReclamation statut, String q, int page, int size) {
        Utilisateur moi = currentUserService.get();
        String filtre = Textes.normaliser(q);
        return PageResponse.of(
                repository.rechercher(statut, estAdmin(moi) ? null : moi.getId(),
                        filtre == null ? null : "%" + echapper(filtre.toLowerCase(Locale.ROOT)) + "%",
                        PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100), Sort.by(Sort.Direction.DESC, "createdAt"))),
                Vue::from);
    }

    @Transactional(readOnly = true)
    public Vue lire(Long id) {
        return Vue.from(visible(id));
    }

    @Transactional(readOnly = true)
    public Compteurs compteurs() {
        Utilisateur moi = currentUserService.get();
        if (estAdmin(moi)) {
            return new Compteurs(repository.countByStatut(StatutReclamation.OUVERTE), repository.countByStatut(StatutReclamation.EN_COURS),
                    repository.countByStatut(StatutReclamation.RESOLUE), repository.countByStatut(StatutReclamation.REJETEE));
        }
        Long id = moi.getId();
        return new Compteurs(repository.countByAuteurIdAndStatut(id, StatutReclamation.OUVERTE),
                repository.countByAuteurIdAndStatut(id, StatutReclamation.EN_COURS),
                repository.countByAuteurIdAndStatut(id, StatutReclamation.RESOLUE),
                repository.countByAuteurIdAndStatut(id, StatutReclamation.REJETEE));
    }

    public Vue creer(Creation c) {
        Utilisateur moi = currentUserService.get();
        Reclamation r = new Reclamation();
        r.setNumero(sequenceService.prochainNumeroAnnuel("REC", LocalDateTime.now().getYear()));
        r.setObjet(c.objet().trim());
        r.setDescription(c.description().trim());
        r.setCategorie(c.categorie());
        r.setPriorite(c.priorite());
        r.setStatut(StatutReclamation.OUVERTE);
        r.setAuteur(moi);
        return Vue.from(repository.save(r));
    }

    /** Administrateur : prise en charge d'une réclamation ouverte. */
    public Vue prendreEnCharge(Long id) {
        Utilisateur moi = admin();
        Reclamation r = trouver(id);
        if (r.getStatut() != StatutReclamation.OUVERTE) {
            throw new BusinessException("Seule une réclamation ouverte peut être prise en charge");
        }
        r.setStatut(StatutReclamation.EN_COURS);
        r.setTraitePar(moi);
        r.setDatePriseEnCharge(LocalDateTime.now());
        return Vue.from(r);
    }

    /** Administrateur : résolution (ou rejet) avec une réponse pour l'employé. */
    public Vue cloturer(Long id, String reponse, boolean resolue) {
        Utilisateur moi = admin();
        Reclamation r = trouver(id);
        if (r.getStatut().estCloturee()) {
            throw new BusinessException("Cette réclamation est déjà clôturée");
        }
        r.setStatut(resolue ? StatutReclamation.RESOLUE : StatutReclamation.REJETEE);
        r.setReponse(reponse.trim());
        r.setTraitePar(moi);
        if (r.getDatePriseEnCharge() == null) {
            r.setDatePriseEnCharge(LocalDateTime.now());
        }
        r.setDateCloture(LocalDateTime.now());
        return Vue.from(r);
    }

    /** Administrateur : rouvre une réclamation clôturée (nouvel élément, erreur de clôture). */
    public Vue rouvrir(Long id) {
        admin();
        Reclamation r = trouver(id);
        if (!r.getStatut().estCloturee()) {
            throw new BusinessException("Seule une réclamation clôturée peut être rouverte");
        }
        r.setStatut(StatutReclamation.EN_COURS);
        r.setDateCloture(null);
        // L'ancienne réponse ne vaut plus : une nouvelle sera donnée à la clôture
        r.setReponse(null);
        return Vue.from(r);
    }

    /** L'auteur annule (supprime) sa réclamation tant qu'elle n'est pas prise en charge ; l'administrateur, toujours. */
    public void supprimer(Long id) {
        Utilisateur moi = currentUserService.get();
        Reclamation r = visible(id);
        if (!estAdmin(moi) && r.getStatut() != StatutReclamation.OUVERTE) {
            throw new BusinessException("Une réclamation prise en charge ne peut plus être annulée");
        }
        repository.delete(r);
    }

    // ------------------------------------------------------------------ Outils

    /** Le texte recherché est pris tel quel : « % » et « _ » ne sont pas des jokers. */
    private static String echapper(String texte) {
        return texte.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    private Reclamation trouver(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Réclamation introuvable"));
    }

    /** Réclamation visible par l'utilisateur connecté (la sienne, ou toutes pour l'administrateur). */
    private Reclamation visible(Long id) {
        Utilisateur moi = currentUserService.get();
        Reclamation r = trouver(id);
        if (!estAdmin(moi) && !r.getAuteur().getId().equals(moi.getId())) {
            throw new NotFoundException("Réclamation introuvable");
        }
        return r;
    }

    private Utilisateur admin() {
        Utilisateur moi = currentUserService.get();
        if (!estAdmin(moi)) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Réservé à l'administrateur");
        }
        return moi;
    }

    private static boolean estAdmin(Utilisateur u) {
        return u.getRole() == Role.ADMIN;
    }
}
