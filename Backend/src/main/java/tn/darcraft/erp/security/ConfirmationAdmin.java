package tn.darcraft.erp.security;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Action d'administration sensible (gestion des utilisateurs, paramètres de l'application) :
 * l'administrateur doit avoir confirmé son mot de passe depuis peu. La preuve est un jeton de
 * confirmation de courte durée, envoyé dans l'en-tête {@value ConfirmationInterceptor#ENTETE}
 * (voir {@link ConfirmationService} et {@link ConfirmationInterceptor}).
 */
@Documented
@Retention(RetentionPolicy.RUNTIME)
@Target({ElementType.METHOD, ElementType.TYPE})
public @interface ConfirmationAdmin {
}
