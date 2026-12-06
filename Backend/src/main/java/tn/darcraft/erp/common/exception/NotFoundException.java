package tn.darcraft.erp.common.exception;

import tn.darcraft.erp.common.i18n.Messages;

/** Élément introuvable (HTTP 404). Message traduit dans la langue de la requête. */
public class NotFoundException extends RuntimeException {

    private final String modele;
    private final transient Object[] args;

    public NotFoundException(String modele, Object... args) {
        super(Messages.remplir(modele, args));
        this.modele = modele;
        this.args = args;
    }

    /** Ex. « Produit introuvable (id = 12) » / « Item not found (id = 12) ». */
    public static NotFoundException of(String entite, Object id) {
        return new NotFoundException(entite + " introuvable (id = {0})", id);
    }

    public String getMessageTraduit() {
        return Messages.traduire(modele, args);
    }
}
