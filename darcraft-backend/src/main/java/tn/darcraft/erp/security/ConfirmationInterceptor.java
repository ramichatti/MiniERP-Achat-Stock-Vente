package tn.darcraft.erp.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Refuse les actions marquées {@link ConfirmationAdmin} tant que l'administrateur n'a pas confirmé
 * son mot de passe (jeton de confirmation valide dans l'en-tête {@value #ENTETE}).
 */
@Component
@RequiredArgsConstructor
public class ConfirmationInterceptor implements HandlerInterceptor {

    public static final String ENTETE = "X-Confirmation-Admin";

    private final ConfirmationService confirmationService;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (!(handler instanceof HandlerMethod methode) || !protegee(methode)) {
            return true;
        }
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        // Pas administrateur : la demande est refusée ensuite par @PreAuthorize, sans demander de mot de passe
        boolean admin = auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        if (admin && !confirmationService.verifier(request.getHeader(ENTETE), auth.getName())) {
            throw new ConfirmationRequiseException();
        }
        return true;
    }

    private static boolean protegee(HandlerMethod methode) {
        return methode.hasMethodAnnotation(ConfirmationAdmin.class)
                || AnnotatedElementUtils.hasAnnotation(methode.getBeanType(), ConfirmationAdmin.class);
    }
}
