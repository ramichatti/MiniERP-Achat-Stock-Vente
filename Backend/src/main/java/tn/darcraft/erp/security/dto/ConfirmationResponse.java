package tn.darcraft.erp.security.dto;

import java.time.Instant;

/** Jeton de confirmation à renvoyer dans l'en-tête X-Confirmation-Admin, valable jusqu'à expiration. */
public record ConfirmationResponse(String jeton, Instant expiration) {
}
