package tn.darcraft.erp.dashboard.dto;

import java.math.BigDecimal;

public record TopProduitDto(Long produitId, String reference, String designation, Long quantite, BigDecimal montant) {
}
