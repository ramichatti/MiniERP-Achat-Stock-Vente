package tn.darcraft.erp.config;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import tn.darcraft.erp.security.ConfirmationInterceptor;

/** Intercepteurs Spring MVC : confirmation du mot de passe avant les actions d'administration sensibles. */
@Configuration
@RequiredArgsConstructor
public class WebConfig implements WebMvcConfigurer {

    private final ConfirmationInterceptor confirmationInterceptor;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(confirmationInterceptor).addPathPatterns("/api/**");
    }
}
