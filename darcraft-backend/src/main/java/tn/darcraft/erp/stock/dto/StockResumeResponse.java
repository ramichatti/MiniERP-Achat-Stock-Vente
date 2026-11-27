package tn.darcraft.erp.stock.dto;

import java.math.BigDecimal;

public record StockResumeResponse(
        BigDecimal valeurStockAchat,
        BigDecimal valeurStockVente,
        long totalArticles,
        long nombreProduits,
        long produitsEnAlerte,
        long produitsEnRupture) {
}
