package tn.darcraft.erp.dashboard.dto;

import java.math.BigDecimal;

/** Point d'une série statistique (libellé + valeur). */
public record SerieDto(String label, BigDecimal valeur) {
}
