package tn.darcraft.erp.common.exception;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Format uniforme des erreurs renvoyées par l'API.
 * {@code code} : identifiant stable pour le frontend quand le statut ne suffit pas (ex. CONFIRMATION_REQUISE).
 */
public record ApiError(
        LocalDateTime timestamp,
        int status,
        String error,
        String message,
        String path,
        Map<String, String> errors,
        String code) {
}
