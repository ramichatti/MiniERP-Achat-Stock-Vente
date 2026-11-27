package tn.darcraft.erp.common.exception;

import java.time.LocalDateTime;
import java.util.Map;

/** Format uniforme des erreurs renvoyées par l'API. */
public record ApiError(
        LocalDateTime timestamp,
        int status,
        String error,
        String message,
        String path,
        Map<String, String> errors) {
}
