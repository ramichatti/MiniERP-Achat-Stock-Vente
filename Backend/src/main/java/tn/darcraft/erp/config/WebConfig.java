package tn.darcraft.erp.config;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import tn.darcraft.erp.application.ModuleInterceptor;
import tn.darcraft.erp.security.ConfirmationInterceptor;

/**
 * Intercepteurs Spring MVC : modules désactivés (API refusées) et confirmation du mot de passe
 * avant les actions d'administration sensibles.
 */
@Configuration
@RequiredArgsConstructor
public class WebConfig implements WebMvcConfigurer {

    private final ConfirmationInterceptor confirmationInterceptor;
    private final ModuleInterceptor moduleInterceptor;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(moduleInterceptor).addPathPatterns("/api/**");
        registry.addInterceptor(confirmationInterceptor).addPathPatterns("/api/**");
    }
}
