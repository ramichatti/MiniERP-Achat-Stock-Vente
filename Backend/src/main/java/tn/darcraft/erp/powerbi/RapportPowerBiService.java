package tn.darcraft.erp.powerbi;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.powerbi.dto.RapportPowerBiRequest;
import tn.darcraft.erp.powerbi.dto.RapportPowerBiResponse;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class RapportPowerBiService {

    private final RapportPowerBiRepository repository;

    /** Tous les tableaux (gestion) ou seulement les actifs (menu Power BI). */
    @Transactional(readOnly = true)
    public List<RapportPowerBiResponse> lister(boolean actifsSeulement) {
        return (actifsSeulement ? repository.findByActifTrueOrderByNomAsc() : repository.findAllByOrderByNomAsc())
                .stream().map(RapportPowerBiResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public RapportPowerBiResponse lire(Long id) {
        return RapportPowerBiResponse.from(trouver(id));
    }

    public RapportPowerBiResponse creer(RapportPowerBiRequest request) {
        RapportPowerBi r = new RapportPowerBi();
        remplir(r, request);
        return RapportPowerBiResponse.from(repository.save(r));
    }

    public RapportPowerBiResponse modifier(Long id, RapportPowerBiRequest request) {
        RapportPowerBi r = trouver(id);
        remplir(r, request);
        return RapportPowerBiResponse.from(r);
    }

    public RapportPowerBiResponse activer(Long id, boolean actif) {
        RapportPowerBi r = trouver(id);
        r.setActif(actif);
        return RapportPowerBiResponse.from(r);
    }

    public void supprimer(Long id) {
        repository.delete(trouver(id));
    }

    private RapportPowerBi trouver(Long id) {
        return repository.findById(id).orElseThrow(() -> NotFoundException.of("Tableau Power BI", id));
    }

    private static void remplir(RapportPowerBi r, RapportPowerBiRequest request) {
        r.setNom(request.nom().trim());
        r.setDescription(request.description() == null || request.description().isBlank() ? null : request.description().trim());
        r.setLien(request.lien().trim());
        if (request.actif() != null) r.setActif(request.actif());
    }
}
