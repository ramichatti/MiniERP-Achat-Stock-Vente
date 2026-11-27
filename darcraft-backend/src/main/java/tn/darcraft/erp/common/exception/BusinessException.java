package tn.darcraft.erp.common.exception;

import org.springframework.http.HttpStatus;

/** Violation d'une règle métier (HTTP 400 par défaut). */
public class BusinessException extends RuntimeException {

    private final HttpStatus status;

    public BusinessException(String message) {
        this(HttpStatus.BAD_REQUEST, message);
    }

    public BusinessException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
