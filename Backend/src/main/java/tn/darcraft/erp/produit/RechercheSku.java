package tn.darcraft.erp.produit;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

/**
 * Recherche par SKU. Le SKU n'est pas stocké en base (il est calculé, voir {@link Sku}) :
 * on calcule celui de chaque article et on garde ceux qui contiennent le texte saisi.
 * Les recherches (articles, ventes, achats, écritures de stock) reçoivent ces ids en paramètre.
 */
@Component
@RequiredArgsConstructor
public class RechercheSku {

    /** Liste jamais vide (une liste vide dans « in (...) » n'est pas portable) : -1 ne correspond à aucun article. */
    public static final List<Long> AUCUN = List.of(-1L);

    private final ProduitRepository repository;

    /** Ids des articles dont le SKU contient {@code q} (sans tenir compte des majuscules). */
    @Transactional(readOnly = true)
    public List<Long> ids(String q) {
        if (q == null || q.isBlank()) {
            return AUCUN;
        }
        String texte = q.trim().toUpperCase(Locale.ROOT);
        List<Long> ids = repository.findAllBy().stream()
                .filter(p -> Sku.de(p).contains(texte))
                .map(Produit::getId)
                .toList();
        return ids.isEmpty() ? AUCUN : ids;
    }
}
