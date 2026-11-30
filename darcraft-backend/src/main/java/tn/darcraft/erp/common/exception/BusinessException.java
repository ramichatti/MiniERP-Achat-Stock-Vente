package tn.darcraft.erp.common.exception;

import org.springframework.http.HttpStatus;
import tn.darcraft.erp.common.i18n.Messages;

/**
 * Violation d'une règle métier (HTTP 400 par défaut).
 * Le message est un modèle français avec des paramètres {0}, {1}... ; il est traduit
 * dans la langue de la requête au moment de la réponse (voir {@link Messages}).
 */
public class BusinessException extends RuntimeException {

    private final HttpStatus status;
    private final String modele;
    private final transient Object[] args;

    public BusinessException(String modele, Object... args) {
        this(HttpStatus.BAD_REQUEST, modele, args);
    }

    public BusinessException(HttpStatus status, String modele, Object... args) {
        super(Messages.remplir(modele, args));
        this.status = status;
        this.modele = modele;
        this.args = args;
    }

    public HttpStatus getStatus() {
        return status;
    }

    /** Message dans la langue de la requête courante. */
    public String getMessageTraduit() {
        return Messages.traduire(modele, args);
    }
}
