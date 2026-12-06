package tn.darcraft.erp.security;

import org.springframework.http.HttpStatus;
import tn.darcraft.erp.common.exception.BusinessException;

/** Mot de passe à confirmer avant une action d'administration sensible (HTTP 403, code CONFIRMATION_REQUISE). */
public class ConfirmationRequiseException extends BusinessException {

    public static final String CODE = "CONFIRMATION_REQUISE";

    public ConfirmationRequiseException() {
        super(HttpStatus.FORBIDDEN, "Confirmez votre mot de passe pour continuer");
    }
}
