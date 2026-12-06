package tn.darcraft.erp.utilisateur.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import tn.darcraft.erp.utilisateur.Role;

public record UtilisateurRequest(
        @NotBlank(message = "Le nom est obligatoire") @Size(max = 60) String nom,
        @NotBlank(message = "Le prénom est obligatoire") @Size(max = 60) String prenom,
        @NotBlank(message = "Le nom d'utilisateur est obligatoire")
        @Size(min = 3, max = 50, message = "Le nom d'utilisateur doit contenir entre 3 et 50 caractères")
        @Pattern(regexp = "^[a-zA-Z0-9._-]+$", message = "Nom d'utilisateur : lettres, chiffres, '.', '_' ou '-' uniquement")
        String username,
        @NotBlank(message = "L'email est obligatoire") @Email(message = "Email invalide") @Size(max = 120) String email,
        @Size(max = 30) String telephone,
        @NotNull(message = "Le rôle est obligatoire") Role role,
        /* Obligatoire à la création, optionnel en modification. */
        @Size(min = 6, max = 100, message = "Le mot de passe doit contenir au moins 6 caractères") String password,
        Boolean actif) {
}
