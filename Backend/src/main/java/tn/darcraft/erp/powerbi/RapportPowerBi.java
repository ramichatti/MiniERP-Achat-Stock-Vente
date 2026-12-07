package tn.darcraft.erp.powerbi;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import tn.darcraft.erp.common.BaseEntity;

/** Tableau de bord Power BI affiché dans le menu « Power BI » (lien vers Power BI Service). */
@Entity
@Table(name = "rapports_powerbi")
@Getter
@Setter
public class RapportPowerBi extends BaseEntity {

    @Column(nullable = false, length = 100)
    private String nom;

    @Column(length = 255)
    private String description;

    /** Lien Power BI Service : « Publier sur le web » (app.powerbi.com/view?r=…) ou lien d'intégration. */
    @Column(nullable = false, length = 2000)
    private String lien;

    /** Un tableau désactivé n'apparaît plus dans le menu Power BI. */
    @Column(nullable = false)
    private boolean actif = true;
}
