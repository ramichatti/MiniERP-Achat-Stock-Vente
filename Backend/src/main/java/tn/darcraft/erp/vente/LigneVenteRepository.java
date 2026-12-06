package tn.darcraft.erp.vente;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.darcraft.erp.dashboard.dto.SerieDto;
import tn.darcraft.erp.dashboard.dto.TopProduitDto;

import java.time.LocalDateTime;
import java.util.List;

public interface LigneVenteRepository extends JpaRepository<LigneVente, Long> {

    /** Lignes vendues sur une période, avec la vente et son vendeur (calcul des salaires). */
    @Query("""
            select l from LigneVente l join fetch l.vente v left join fetch v.vendeur
            where v.dateVente >= :du and v.dateVente < :au
            """)
    List<LigneVente> lignesDeLaPeriode(@Param("du") LocalDateTime du, @Param("au") LocalDateTime au);

    @Query("""
            select new tn.darcraft.erp.dashboard.dto.TopProduitDto(
                p.id, p.reference, p.designation, sum(l.quantite), sum(l.montantTTC))
            from LigneVente l join l.vente v join l.produit p
            where v.dateVente >= :du
            group by p.id, p.reference, p.designation
            order by sum(l.quantite) desc
            """)
    List<TopProduitDto> topProduits(@Param("du") LocalDateTime du, Pageable pageable);

    @Query("""
            select new tn.darcraft.erp.dashboard.dto.SerieDto(c.nom, sum(l.montantTTC))
            from LigneVente l join l.vente v join l.produit p join p.categorie c
            where v.dateVente >= :du
            group by c.nom
            order by sum(l.montantTTC) desc
            """)
    List<SerieDto> ventesParCategorie(@Param("du") LocalDateTime du);
}
