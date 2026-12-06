package tn.darcraft.erp.security.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "Le nom d'utilisateur ou l'email est obligatoire") String username,
        @NotBlank(message = "Le mot de passe est obligatoire") String password) {
}
