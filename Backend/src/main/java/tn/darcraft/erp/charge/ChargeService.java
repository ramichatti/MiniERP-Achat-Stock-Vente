package tn.darcraft.erp.charge;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.achat.CommandeAchatRepository;
import tn.darcraft.erp.charge.dto.ChargeRequest;
import tn.darcraft.erp.charge.dto.ChargeResponse;
import tn.darcraft.erp.charge.dto.ChargesMoisResponse;
import tn.darcraft.erp.charge.dto.SalaireResponse;
import tn.darcraft.erp.common.Montants;
import tn.darcraft.erp.common.Textes;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.security.CurrentUserService;
import tn.darcraft.erp.utilisateur.Role;
import tn.darcraft.erp.utilisateur.Utilisateur;
import tn.darcraft.erp.utilisateur.UtilisateurRepository;
import tn.darcraft.erp.vente.LigneVente;
import tn.darcraft.erp.vente.LigneVenteRepository;
import tn.darcraft.erp.vente.VenteRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Charges de la boutique, mois par mois :
 * - salaires des vendeurs, calculés à partir de leurs ventes : (prix de vente − prix vendeur) × taux ;
 * - charges saisies par l'administrateur : électricité, internet, eau, autre.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class ChargeService {

    private final ChargeRepository repository;
    private final LigneVenteRepository ligneVenteRepository;
    private final VenteRepository venteRepository;
    private final CommandeAchatRepository commandeAchatRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final CurrentUserService currentUserService;

    @Transactional(readOnly = true)
    public ChargesMoisResponse mois(YearMonth mois) {
        LocalDate du = mois.atDay(1);
        LocalDate au = mois.atEndOfMonth();
        List<SalaireResponse> salaires = salaires(du, au);
        List<ChargeResponse> charges = repository.findByDateChargeBetweenOrderByDateChargeDescIdDesc(du, au).stream()
                .map(ChargeResponse::from).toList();

        BigDecimal totalSalaires = Montants.arrondir(salaires.stream().map(SalaireResponse::salaire)
                .reduce(BigDecimal.ZERO, BigDecimal::add));
        BigDecimal totalCharges = Montants.arrondir(charges.stream().map(ChargeResponse::montant)
                .reduce(BigDecimal.ZERO, BigDecimal::add));
        BigDecimal total = Montants.arrondir(totalSalaires.add(totalCharges));
        BigDecimal ventes = Montants.arrondir(venteRepository.sommeTTC(du.atStartOfDay(), au.plusDays(1).atStartOfDay()));
        BigDecimal achats = Montants.arrondir(commandeAchatRepository.somme(du, au));
        BigDecimal resultat = Montants.arrondir(ventes.subtract(achats).subtract(total));
        return new ChargesMoisResponse(mois.toString(), ventes, achats, salaires, charges, totalSalaires, totalCharges,
                total, resultat);
    }

    /**
     * Salaire du mois de l'utilisateur connecté (taux de commission et montant gagné),
     * ou null si l'administrateur a masqué ces chiffres pour lui.
     */
    @Transactional(readOnly = true)
    public SalaireResponse monSalaire(YearMonth mois) {
        Utilisateur moi = currentUserService.get();
        if (!moi.isAfficherCommission()) {
            return null;
        }
        return salaires(mois.atDay(1), mois.atEndOfMonth()).stream()
                .filter(s -> s.utilisateurId().equals(moi.getId()))
                .findFirst()
                .orElseGet(() -> new SalaireResponse(moi.getId(), moi.getNomComplet(), moi.getRole(),
                        moi.getTauxCommission(), 0, 0, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO,
                        BigDecimal.ZERO, true, moi.getPhotoVersion()));
    }

    /**
     * Un salaire par employé (et par utilisateur ayant un taux de commission ou des ventes sur le mois),
     * administrateurs exclus,
     * calculé ligne par ligne : max(0, prix unitaire − prix vendeur) × quantité × taux.
     */
    private List<SalaireResponse> salaires(LocalDate du, LocalDate au) {
        Map<Long, Cumul> cumuls = new HashMap<>();
        for (LigneVente l : ligneVenteRepository.lignesDeLaPeriode(du.atStartOfDay(), au.plusDays(1).atStartOfDay())) {
            Utilisateur vendeur = l.getVente().getVendeur();
            if (vendeur == null) {
                continue;
            }
            Cumul c = cumuls.computeIfAbsent(vendeur.getId(), k -> new Cumul());
            c.ventes.add(l.getVente().getId());
            c.quantite += l.getQuantite();
            c.montantVentes = c.montantVentes.add(l.getMontantTTC());
            if (l.getPrixVendeur() != null) {
                c.montantPrixVendeur = c.montantPrixVendeur.add(l.getPrixVendeur().multiply(BigDecimal.valueOf(l.getQuantite())));
            }
            c.surplus = c.surplus.add(Commissions.surplus(l.getPrixUnitaire(), l.getPrixVendeur(), l.getQuantite()));
        }
        return utilisateurRepository.findAll().stream()
                .filter(u -> u.getRole() != Role.ADMIN) // l'administrateur n'est pas un employé salarié
                .filter(u -> cumuls.containsKey(u.getId())
                        || (u.isActif() && (u.getRole() == Role.EMPLOYE || u.getTauxCommission().signum() > 0)))
                .sorted(Comparator.comparing(Utilisateur::getNomComplet))
                .map(u -> {
                    Cumul c = cumuls.getOrDefault(u.getId(), new Cumul());
                    BigDecimal surplus = Montants.arrondir(c.surplus);
                    return new SalaireResponse(u.getId(), u.getNomComplet(), u.getRole(), u.getTauxCommission(),
                            c.ventes.size(), c.quantite, Montants.arrondir(c.montantVentes),
                            Montants.arrondir(c.montantPrixVendeur), surplus,
                            Commissions.salaire(surplus, u.getTauxCommission()), u.isAfficherCommission(),
                            u.getPhotoVersion());
                })
                .toList();
    }

    public ChargeResponse creer(ChargeRequest request) {
        Charge charge = new Charge();
        charge.setCreePar(currentUserService.get());
        appliquer(charge, request);
        return ChargeResponse.from(repository.save(charge));
    }

    public ChargeResponse modifier(Long id, ChargeRequest request) {
        Charge charge = get(id);
        appliquer(charge, request);
        return ChargeResponse.from(charge);
    }

    public void supprimer(Long id) {
        repository.delete(get(id));
    }

    private Charge get(Long id) {
        return repository.findById(id).orElseThrow(() -> NotFoundException.of("Charge", id));
    }

    private void appliquer(Charge charge, ChargeRequest r) {
        String libelle = Textes.normaliser(r.libelle());
        if (r.type() == TypeCharge.AUTRE && libelle == null) {
            throw new BusinessException("Précisez le libellé d'une charge de type « Autre »");
        }
        charge.setType(r.type());
        charge.setLibelle(libelle);
        charge.setMontant(Montants.arrondir(r.montant()));
        charge.setDateCharge(r.dateCharge());
    }

    /** Cumul des ventes d'un vendeur sur le mois. */
    private static final class Cumul {
        private final Set<Long> ventes = new HashSet<>();
        private long quantite;
        private BigDecimal montantVentes = BigDecimal.ZERO;
        private BigDecimal montantPrixVendeur = BigDecimal.ZERO;
        private BigDecimal surplus = BigDecimal.ZERO;
    }
}
