package tn.darcraft.erp.dashboard;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.achat.CommandeAchatRepository;
import tn.darcraft.erp.achat.dto.CommandeAchatResponse;
import tn.darcraft.erp.common.Montants;
import tn.darcraft.erp.dashboard.dto.DashboardResponse;
import tn.darcraft.erp.dashboard.dto.SerieDto;
import tn.darcraft.erp.dashboard.dto.VenteEmployeDto;
import tn.darcraft.erp.fournisseur.FournisseurRepository;
import tn.darcraft.erp.produit.ProduitRepository;
import tn.darcraft.erp.produit.dto.ProduitResponse;
import tn.darcraft.erp.stock.MouvementStockRepository;
import tn.darcraft.erp.stock.TypeMouvement;
import tn.darcraft.erp.stock.dto.MouvementStockResponse;
import tn.darcraft.erp.vente.LigneVenteRepository;
import tn.darcraft.erp.vente.VenteRepository;
import tn.darcraft.erp.vente.dto.VenteResponse;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

    private final VenteRepository venteRepository;
    private final LigneVenteRepository ligneVenteRepository;
    private final ProduitRepository produitRepository;
    private final CommandeAchatRepository commandeAchatRepository;
    private final FournisseurRepository fournisseurRepository;
    private final MouvementStockRepository mouvementStockRepository;

    public DashboardResponse indicateurs() {
        LocalDate aujourdhui = LocalDate.now();
        LocalDateTime debutJour = aujourdhui.atStartOfDay();
        LocalDateTime demain = aujourdhui.plusDays(1).atStartOfDay();
        LocalDateTime debutMois = aujourdhui.withDayOfMonth(1).atStartOfDay();
        LocalDateTime debutMoisPrecedent = debutMois.minusMonths(1);
        LocalDateTime debut30Jours = aujourdhui.minusDays(29).atStartOfDay();
        LocalDate premierDuMois = debutMois.toLocalDate();
        LocalDate premierDeLAnnee = aujourdhui.withDayOfYear(1);

        BigDecimal caJour = venteRepository.sommeTTC(debutJour, demain);
        BigDecimal caMois = venteRepository.sommeTTC(debutMois, demain);
        BigDecimal caMoisPrecedent = venteRepository.sommeTTC(debutMoisPrecedent, debutMois);
        long ventesJour = venteRepository.compter(debutJour, demain);
        long ventesMois = venteRepository.compter(debutMois, demain);
        BigDecimal panierMoyen = ventesMois == 0 ? BigDecimal.ZERO
                : caMois.divide(BigDecimal.valueOf(ventesMois), Montants.ECHELLE, RoundingMode.HALF_UP);

        return new DashboardResponse(
                Montants.arrondir(caJour),
                Montants.arrondir(caMois),
                Montants.arrondir(caMoisPrecedent),
                ventesJour,
                ventesMois,
                panierMoyen,
                Montants.arrondir(commandeAchatRepository.somme(premierDuMois, aujourdhui)),
                Montants.arrondir(commandeAchatRepository.somme(premierDuMois.minusMonths(1), premierDuMois.minusDays(1))),
                commandeAchatRepository.compter(premierDuMois, aujourdhui),
                commandeAchatRepository.compter(aujourdhui, aujourdhui),
                Montants.arrondir(produitRepository.valeurStockAchat()),
                produitRepository.countByActifTrue(),
                produitRepository.compterEnRupture(),
                fournisseurRepository.countByActifTrue(),
                mouvementStockRepository.quantites(TypeMouvement.ENTREE_ACHAT, debutMois, demain),
                mouvementStockRepository.quantites(TypeMouvement.SORTIE_VENTE, debutMois, demain),
                Montants.arrondir(venteRepository.sommeTTC(premierDeLAnnee.atStartOfDay(), demain)),
                Montants.arrondir(commandeAchatRepository.somme(premierDeLAnnee, aujourdhui)),
                Montants.arrondir(venteRepository.sommeTotale()),
                Montants.arrondir(commandeAchatRepository.sommeTotale()),
                ventesParJour(debut30Jours, aujourdhui),
                achatsParJour(debut30Jours.toLocalDate(), aujourdhui),
                ligneVenteRepository.ventesParCategorie(debut30Jours),
                ligneVenteRepository.topProduits(debut30Jours, PageRequest.of(0, 5)),
                venteRepository.findTop6ByOrderByDateVenteDesc().stream().map(v -> VenteResponse.from(v, false)).toList(),
                produitRepository.enRupture().stream().limit(6).map(ProduitResponse::from).toList(),
                commandeAchatRepository.findTop5ByOrderByDateAchatDescIdDesc().stream()
                        .map(c -> CommandeAchatResponse.from(c, false)).toList(),
                mouvementStockRepository.findTop8ByOrderByDateMouvementDescIdDesc().stream()
                        .map(MouvementStockResponse::from).toList(),
                ventesParEmploye(debutMois, demain),
                ventesParEmploye(premierDeLAnnee.atStartOfDay(), demain));
    }

    /** Nombre de ventes et chiffre d'affaires TTC de chaque vendeur sur la période. */
    private List<VenteEmployeDto> ventesParEmploye(LocalDateTime du, LocalDateTime au) {
        return venteRepository.ventesParVendeur(du, au).stream()
                .map(l -> new VenteEmployeDto(
                        (Long) l[0],
                        l[0] == null ? null : (l[1] + " " + l[2]).trim(),
                        l[3] == null ? null : l[3].toString(),
                        ((Number) l[4]).longValue(),
                        Montants.arrondir((BigDecimal) l[5]),
                        (Long) l[6]))
                .toList();
    }

    /** Montant des achats jour par jour sur les 30 derniers jours (jours sans achat = 0). */
    private List<SerieDto> achatsParJour(LocalDate debut, LocalDate aujourdhui) {
        Map<LocalDate, BigDecimal> parJour = new LinkedHashMap<>();
        for (LocalDate d = debut; !d.isAfter(aujourdhui); d = d.plusDays(1)) {
            parJour.put(d, BigDecimal.ZERO);
        }
        for (Object[] ligne : commandeAchatRepository.montantsDepuis(debut)) {
            parJour.computeIfPresent((LocalDate) ligne[0], (k, v) -> v.add((BigDecimal) ligne[1]));
        }
        List<SerieDto> serie = new ArrayList<>();
        parJour.forEach((jour, montant) -> serie.add(new SerieDto(jour.toString(), Montants.arrondir(montant))));
        return serie;
    }

    /** Chiffre d'affaires TTC jour par jour sur les 30 derniers jours (jours sans vente = 0). */
    private List<SerieDto> ventesParJour(LocalDateTime debut, LocalDate aujourdhui) {
        Map<LocalDate, BigDecimal> parJour = new LinkedHashMap<>();
        for (LocalDate d = debut.toLocalDate(); !d.isAfter(aujourdhui); d = d.plusDays(1)) {
            parJour.put(d, BigDecimal.ZERO);
        }
        for (Object[] ligne : venteRepository.montantsDepuis(debut)) {
            LocalDate jour = ((LocalDateTime) ligne[0]).toLocalDate();
            parJour.computeIfPresent(jour, (k, v) -> v.add((BigDecimal) ligne[1]));
        }
        List<SerieDto> serie = new ArrayList<>();
        parJour.forEach((jour, montant) -> serie.add(new SerieDto(jour.toString(), Montants.arrondir(montant))));
        return serie;
    }
}
