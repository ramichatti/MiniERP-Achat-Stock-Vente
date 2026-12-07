package tn.darcraft.erp.application;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.util.UrlPathHelper;
import tn.darcraft.erp.common.exception.BusinessException;

/** Refuse les API d'un module désactivé dans les paramètres de l'application (403). */
@Component
@RequiredArgsConstructor
public class ModuleInterceptor implements HandlerInterceptor {

    private final ApplicationService applicationService;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        // Chemin décodé, comme celui utilisé pour choisir le contrôleur (« /api/%61chats » = « /api/achats »)
        String module = Modules.deChemin(UrlPathHelper.defaultInstance.getPathWithinApplication(request));
        if (module != null && !applicationService.moduleActif(module)) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Ce module est désactivé dans les paramètres de l'application");
        }
        return true;
    }
}
