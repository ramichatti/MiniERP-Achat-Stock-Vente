package tn.darcraft.erp.application;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.context.request.RequestContextHolder;
import tn.darcraft.erp.application.dto.AlertesRequest;
import tn.darcraft.erp.application.dto.AlertesResponse;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.produit.Produit;
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Alertes par email à l'administrateur :
 * - chaque casse déclarée (article, quantité, motif, perte estimée, déclarant) ;
 * - un article qui atteint son seuil ou tombe en rupture (avec la liste complète « À commander »).
 * Les emails partent en arrière-plan, seulement après l'enregistrement réussi de l'opération
 * (une vente annulée ou refusée n'envoie rien). Les données de démonstration n'en envoient pas.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class AlertesAdminService {

    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    /** Articles passés sous le seuil pendant la transaction en cours (un seul email par vente). */
    private static final String CLE_SEUIL = AlertesAdminService.class.getName() + ".seuil";

    private final ApplicationService applicationService;
    private final EmailService emailService;
    private final EnvoiAlertes envoi;

    // ------------------------------------------------------------------ Réglages (Paramètres de l'application)

    @Transactional(readOnly = true)
    public AlertesResponse lire() {
        ParametreApplication p = applicationService.parametres();
        String saisis = p.getAlertesDestinataires() == null ? "" : p.getAlertesDestinataires();
        return new AlertesResponse(saisis, destinataires(), !Boolean.FALSE.equals(p.getAlerteCasse()),
                !Boolean.FALSE.equals(p.getAlerteACommander()), emailService.estConfigure());
    }

    public AlertesResponse modifier(AlertesRequest request) {
        List<String> adresses = decouper(request.destinataires());
        for (String a : adresses) {
            if (!EMAIL.matcher(a).matches()) {
                throw new BusinessException("Adresse email invalide : {0}", a);
            }
        }
        ParametreApplication p = applicationService.parametres();
        p.setAlertesDestinataires(adresses.isEmpty() ? null : String.join(", ", adresses));
        p.setAlerteCasse(request.casse());
        p.setAlerteACommander(request.aCommander());
        return lire();
    }

    /** Envoie tout de suite la liste « À commander » (bouton des paramètres). */
    public void envoyerACommanderMaintenant() {
        if (!emailService.estConfigure()) {
            throw new BusinessException("L'email d'envoi n'est pas configuré (Paramètres de l'application)");
        }
        envoi.aCommander(destinataires(), List.of(), true);
    }

    // ------------------------------------------------------------------ Déclencheurs (appelés par le stock)

    /** Casse déclarée : email après l'enregistrement. */
    public void casseDeclaree(String numero, Produit produit, int quantite, String motif, Utilisateur declarant,
                              LocalDateTime date) {
        if (!actif() || Boolean.FALSE.equals(applicationService.parametres().getAlerteCasse())) {
            return;
        }
        BigDecimal cout = produit.getPrixAchatHT() == null ? BigDecimal.ZERO : produit.getPrixAchatHT();
        EnvoiAlertes.Casse casse = new EnvoiAlertes.Casse(numero, produit.getDesignation(), produit.getReference(),
                quantite, motif, cout, cout.multiply(BigDecimal.valueOf(quantite)), produit.getQuantiteStock(),
                produit.getSeuilQuantite(), declarant.getNomComplet(), declarant.getRole().name(), date);
        String[] a = destinataires();
        apresEnregistrement(() -> envoi.casse(a, casse));
    }

    /** Un article vient d'atteindre son seuil (ou la rupture) : un email « À commander » après l'enregistrement. */
    public void seuilAtteint(Produit produit) {
        if (!actif() || Boolean.FALSE.equals(applicationService.parametres().getAlerteACommander())) {
            return;
        }
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            return;
        }
        @SuppressWarnings("unchecked")
        Set<Long> ids = (Set<Long>) TransactionSynchronizationManager.getResource(CLE_SEUIL);
        if (ids == null) {
            Set<Long> nouveaux = new LinkedHashSet<>();
            TransactionSynchronizationManager.bindResource(CLE_SEUIL, nouveaux);
            String[] a = destinataires();
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    envoi.aCommander(a, List.copyOf(nouveaux), false);
                }

                @Override
                public void afterCompletion(int status) {
                    TransactionSynchronizationManager.unbindResourceIfPossible(CLE_SEUIL);
                }
            });
            ids = nouveaux;
        }
        ids.add(produit.getId());
    }

    // ------------------------------------------------------------------ Outils

    /** Seulement pour une action d'un utilisateur (pas pour les données de démonstration au démarrage). */
    private boolean actif() {
        return RequestContextHolder.getRequestAttributes() != null && emailService.estConfigure();
    }

    private void apresEnregistrement(Runnable action) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    action.run();
                }
            });
        } else {
            action.run();
        }
    }

    /** Destinataires saisis, ou l'adresse d'envoi. */
    private String[] destinataires() {
        List<String> saisis = decouper(applicationService.parametres().getAlertesDestinataires());
        if (!saisis.isEmpty()) {
            return saisis.toArray(String[]::new);
        }
        String envoi = emailService.adresseEnvoi();
        return envoi.isEmpty() ? new String[0] : new String[] {envoi};
    }

    private static List<String> decouper(String texte) {
        if (texte == null || texte.isBlank()) {
            return List.of();
        }
        return Arrays.stream(texte.split("[,;\\s]+")).map(String::trim).filter(s -> !s.isEmpty()).distinct().toList();
    }
}
