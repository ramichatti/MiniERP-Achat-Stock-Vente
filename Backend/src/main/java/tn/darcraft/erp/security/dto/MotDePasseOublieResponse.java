package tn.darcraft.erp.security.dto;

/** Mot de passe oublié, étape 1 : adresse à laquelle le code a été envoyé (partiellement masquée). */
public record MotDePasseOublieResponse(String email) {
}
