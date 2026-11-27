package tn.darcraft.erp.common.sequence;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Génération de numéros de documents sans doublon :
 * FAC-2026-00001 (factures), BCA-2026-00001 (bons de commande), FRN-0001 (fournisseurs)...
 */
@Service
@RequiredArgsConstructor
public class SequenceService {

    private final SequenceRepository repository;

    /** Numéro annuel : PREFIXE-ANNEE-00001. */
    @Transactional
    public String prochainNumeroAnnuel(String prefixe, int annee) {
        long valeur = incrementer(prefixe + "-" + annee);
        return String.format("%s-%d-%05d", prefixe, annee, valeur);
    }

    /** Code simple : PREFIXE-0001. */
    @Transactional
    public String prochainCode(String prefixe, int longueur) {
        long valeur = incrementer(prefixe);
        return prefixe + "-" + String.format("%0" + longueur + "d", valeur);
    }

    private long incrementer(String cle) {
        SequenceDocument sequence = repository.findForUpdate(cle)
                .orElseGet(() -> repository.save(new SequenceDocument(cle, 0)));
        sequence.setValeur(sequence.getValeur() + 1);
        return sequence.getValeur();
    }
}
