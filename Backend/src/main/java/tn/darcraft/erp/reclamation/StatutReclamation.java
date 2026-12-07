package tn.darcraft.erp.reclamation;

/** Cycle de vie d'une réclamation : ouverte → en cours → résolue ou rejetée. */
public enum StatutReclamation {
    OUVERTE,
    EN_COURS,
    RESOLUE,
    REJETEE;

    public boolean estCloturee() {
        return this == RESOLUE || this == REJETEE;
    }
}
