package tn.darcraft.erp.charge.dto;

import tn.darcraft.erp.utilisateur.Role;

import java.math.BigDecimal;

/**
 * Salaire d'un vendeur sur le mois : (prix de vente − prix vendeur) × taux de commission,
 * calculé sur chaque ligne vendue (jamais négatif).
 */
public record SalaireResponse(
        Long utilisateurId,
        String nomComplet,
        Role role,
        BigDecimal tauxCommission,
        long nombreVentes,
        long quantite,
        /* Montant encaissé (somme des montants de ligne). */
        BigDecimal montantVentes,
        /* Somme des prix vendeur × quantité des lignes vendues. */
        BigDecimal montantPrixVendeur,
        /* Montant vendu au-dessus du prix vendeur. */
        BigDecimal surplus,
        BigDecimal salaire,
        /* Commission et montant visibles par l'employé dans sa barre du haut. */
        boolean afficherCommission,
        /* Version de la photo de profil, null = avatar par défaut. */
        Long photoVersion) {
}
