package tn.darcraft.erp.dashboard.dto;

import java.math.BigDecimal;

/**
 * Ventes d'un employé sur une période : nombre de factures et chiffre d'affaires TTC.
 * utilisateurId et nom sont null pour les ventes sans vendeur enregistré.
 */
public record VenteEmployeDto(Long utilisateurId, String nom, String role, long nombreVentes, BigDecimal montant,
                              Long photoVersion) {
}
