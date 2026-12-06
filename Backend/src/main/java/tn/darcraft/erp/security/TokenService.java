package tn.darcraft.erp.security;

import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import tn.darcraft.erp.config.SecurityProperties;
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

/** Génère les jetons JWT signés (HS256) remis après connexion. */
@Service
@RequiredArgsConstructor
public class TokenService {

    private final JwtEncoder jwtEncoder;
    private final SecurityProperties properties;

    public record Jeton(String valeur, Instant expiration) {
    }

    public Jeton generer(Utilisateur utilisateur) {
        Instant maintenant = Instant.now();
        Instant expiration = maintenant.plus(properties.jwtExpirationHours(), ChronoUnit.HOURS);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("darcraft-erp")
                .issuedAt(maintenant)
                .expiresAt(expiration)
                .subject(utilisateur.getUsername())
                .claim("uid", utilisateur.getId())
                .claim("nom", utilisateur.getNomComplet())
                .claim("roles", List.of(utilisateur.getRole().name()))
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String valeur = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new Jeton(valeur, expiration);
    }
}
