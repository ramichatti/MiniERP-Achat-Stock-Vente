package tn.darcraft.erp.security.dto;

import tn.darcraft.erp.utilisateur.dto.UtilisateurResponse;

import java.time.Instant;

public record LoginResponse(String token, Instant expiresAt, UtilisateurResponse utilisateur) {
}
