package tn.darcraft.erp.security;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Service;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.config.SecurityProperties;
import tn.darcraft.erp.security.dto.ConfirmationResponse;
import tn.darcraft.erp.utilisateur.Role;
import tn.darcraft.erp.utilisateur.Utilisateur;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Confirmation du mot de passe de l'administrateur avant les pages sensibles (Utilisateurs,
 * Paramètres de l'application).
 *
 * <p>Le mot de passe vérifié, l'administrateur reçoit un jeton de courte durée (15 minutes par
 * défaut) signé avec une clé dérivée de celle des jetons de session : un jeton de confirmation
 * n'est donc jamais accepté comme jeton de session, et inversement.</p>
 *
 * <p>Après {@value #ESSAIS_MAX} mots de passe incorrects, la confirmation est bloquée quelques
 * minutes pour ce compte (essais au hasard).</p>
 */
@Service
public class ConfirmationService {

    static final int ESSAIS_MAX = 5;
    private static final Duration BLOCAGE = Duration.ofMinutes(5);
    private static final String USAGE = "confirmation-admin";

    private final PasswordEncoder passwordEncoder;
    private final CurrentUserService currentUserService;
    private final Duration duree;
    private final JwtEncoder encoder;
    private final JwtDecoder decoder;
    /** Mots de passe incorrects par compte (nom d'utilisateur en minuscules). */
    private final Map<String, Echecs> echecs = new ConcurrentHashMap<>();

    private record Echecs(int nombre, Instant debloquage) {
    }

    public ConfirmationService(PasswordEncoder passwordEncoder, CurrentUserService currentUserService,
                               SecurityProperties properties,
                               @Value("${darcraft.security.confirmation-minutes:15}") long minutes) {
        this.passwordEncoder = passwordEncoder;
        this.currentUserService = currentUserService;
        this.duree = Duration.ofMinutes(minutes);
        SecretKey cle = cleDerivee(properties.jwtSecret());
        this.encoder = new NimbusJwtEncoder(new ImmutableSecret<>(cle));
        this.decoder = NimbusJwtDecoder.withSecretKey(cle).macAlgorithm(MacAlgorithm.HS256).build();
    }

    /** Vérifie le mot de passe de l'administrateur connecté et remet un jeton de confirmation. */
    public ConfirmationResponse confirmer(String motDePasse) {
        Utilisateur moi = currentUserService.get();
        if (moi.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Réservé à l'administrateur");
        }
        String cle = moi.getUsername().toLowerCase();
        Instant maintenant = Instant.now();
        Echecs precedents = echecs.get(cle);
        if (precedents != null && precedents.debloquage() != null && maintenant.isBefore(precedents.debloquage())) {
            long minutes = Math.max(1, Duration.between(maintenant, precedents.debloquage()).toSeconds() / 60 + 1);
            throw new BusinessException(HttpStatus.TOO_MANY_REQUESTS,
                    "Trop de mots de passe incorrects. Réessayez dans {0} min.", minutes);
        }
        if (!passwordEncoder.matches(motDePasse, moi.getPassword())) {
            Echecs nouveaux = echecs.compute(cle, (k, e) -> {
                int nombre = (e == null || e.debloquage() != null) ? 1 : e.nombre() + 1;
                return new Echecs(nombre, nombre >= ESSAIS_MAX ? maintenant.plus(BLOCAGE) : null);
            });
            if (nouveaux.debloquage() != null) {
                throw new BusinessException(HttpStatus.TOO_MANY_REQUESTS,
                        "Trop de mots de passe incorrects. Réessayez dans {0} min.", BLOCAGE.toMinutes());
            }
            // 400 et non 401 : un 401 fermerait la session de l'administrateur
            throw new BusinessException("Mot de passe incorrect. Il vous reste {0} essai(s).",
                    ESSAIS_MAX - nouveaux.nombre());
        }
        echecs.remove(cle);
        return emettre(moi);
    }

    /**
     * Jeton de confirmation pour l'administrateur, après une vérification réussie
     * (mot de passe, ou visage avec Face ID : VisageService).
     */
    public ConfirmationResponse emettre(Utilisateur moi) {
        if (moi.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Réservé à l'administrateur");
        }
        Instant maintenant = Instant.now();
        Instant expiration = maintenant.plus(duree);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("darcraft-erp")
                .issuedAt(maintenant)
                .expiresAt(expiration)
                .subject(moi.getUsername())
                .claim("uid", moi.getId())
                .claim("usage", USAGE)
                .build();
        String jeton = encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
        return new ConfirmationResponse(jeton, expiration);
    }

    /** Jeton signé, non expiré, délivré à ce même utilisateur pour cet usage. */
    public boolean verifier(String jeton, String username) {
        if (jeton == null || jeton.isBlank() || username == null) {
            return false;
        }
        try {
            Jwt jwt = decoder.decode(jeton);
            return USAGE.equals(jwt.getClaimAsString("usage")) && username.equalsIgnoreCase(jwt.getSubject());
        } catch (JwtException e) {
            return false;
        }
    }

    /** Clé propre aux jetons de confirmation : SHA-256 de la clé des sessions, préfixée de l'usage. */
    private static SecretKey cleDerivee(String secret) {
        try {
            byte[] octets = MessageDigest.getInstance("SHA-256")
                    .digest((USAGE + ":" + secret).getBytes(StandardCharsets.UTF_8));
            return new SecretKeySpec(octets, "HmacSHA256");
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponible", e);
        }
    }
}
