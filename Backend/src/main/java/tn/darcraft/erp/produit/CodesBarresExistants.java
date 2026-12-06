package tn.darcraft.erp.produit;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Au démarrage :
 * - donne un code-barres (619…) aux articles qui n'en ont pas ;
 * - remplace les codes 200… attribués automatiquement par l'ancienne version par leur équivalent 619….
 * Un code saisi par l'utilisateur n'est jamais modifié.
 */
@Component
@RequiredArgsConstructor
public class CodesBarresExistants implements CommandLineRunner {

    private final ProduitRepository repository;

    @Override
    @Transactional
    public void run(String... args) {
        for (Produit p : repository.findAll()) {
            String code = p.getCodeBarres();
            if (code == null || code.equals(Ean13.ancienInterne(p.getId()))) {
                p.setCodeBarres(Ean13.interne(p.getId()));
            }
        }
    }
}
