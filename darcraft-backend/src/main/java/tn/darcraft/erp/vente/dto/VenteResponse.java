package tn.darcraft.erp.vente.dto;

import tn.darcraft.erp.vente.ModePaiement;
import tn.darcraft.erp.vente.Vente;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record VenteResponse(
        Long id,
        String numero,
        LocalDateTime dateVente,
        ModePaiement modePaiement,
        String vendeur,
        BigDecimal totalHT,
        BigDecimal totalRemise,
        BigDecimal totalTVA,
        BigDecimal timbreFiscal,
        BigDecimal totalTTC,
        String notes,
        int nombreArticles,
        int nombreLignes,
        List<LigneVenteResponse> lignes) {

    public static VenteResponse from(Vente v, boolean avecLignes) {
        int articles = v.getLignes().stream().mapToInt(l -> l.getQuantite()).sum();
        return new VenteResponse(v.getId(), v.getNumero(), v.getDateVente(), v.getModePaiement(),
                v.getVendeur() != null ? v.getVendeur().getNomComplet() : null,
                v.getTotalHT(), v.getTotalRemise(), v.getTotalTVA(), v.getTimbreFiscal(), v.getTotalTTC(),
                v.getNotes(), articles, v.getLignes().size(),
                avecLignes ? v.getLignes().stream().map(LigneVenteResponse::from).toList() : List.of());
    }
}
