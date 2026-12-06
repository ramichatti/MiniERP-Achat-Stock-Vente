package tn.darcraft.erp.stock;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tn.darcraft.erp.application.AlertesAdminService;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.sequence.SequenceService;
import tn.darcraft.erp.produit.Produit;
import tn.darcraft.erp.produit.ProduitRepository;
import tn.darcraft.erp.security.CurrentUserService;
import tn.darcraft.erp.stock.dto.CasseRequest;
import tn.darcraft.erp.stock.dto.MouvementStockResponse;
import tn.darcraft.erp.utilisateur.Utilisateur;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Article cassé en magasin : écriture « Sortie casse » et son annulation. */
@ExtendWith(MockitoExtension.class)
class CasseTest {

    @Mock
    private MouvementStockRepository mouvementRepository;
    @Mock
    private ProduitRepository produitRepository;
    @Mock
    private SequenceService sequenceService;
    @Mock
    private CurrentUserService currentUserService;
    /** Alertes email à l'administrateur (casse déclarée, seuil atteint) : sans effet dans ce test. */
    @Mock
    private AlertesAdminService alertesAdminService;
    @InjectMocks
    private StockService service;

    private Produit produit;
    private Utilisateur admin;

    @BeforeEach
    void preparer() {
        produit = new Produit();
        produit.setId(7L);
        produit.setReference("PRD-00007");
        produit.setDesignation("Plat décoratif Nabeul");
        produit.setQuantiteStock(5);
        admin = new Utilisateur();
        admin.setUsername("admin");
        admin.setPrenom("Wissem");
        admin.setNom("Chamakhi");
    }

    @Test
    void laCasseSortDuStock() {
        when(produitRepository.findById(7L)).thenReturn(Optional.of(produit));
        when(currentUserService.get()).thenReturn(admin);
        when(sequenceService.prochainNumeroAnnuel(eq("CAS"), anyInt())).thenReturn("CAS-2026-00001");
        when(mouvementRepository.save(any(MouvementStock.class))).thenAnswer(i -> i.getArgument(0));

        MouvementStockResponse r = service.declarerCasse(new CasseRequest(7L, 2, "  Tombé de l'étagère  "));

        assertEquals(3, produit.getQuantiteStock());
        assertEquals(TypeMouvement.SORTIE_CASSE, r.type());
        assertEquals(-1, r.sens());
        assertEquals(2, r.quantite());
        assertEquals(5, r.stockAvant());
        assertEquals(3, r.stockApres());
        assertEquals("CAS-2026-00001", r.referenceDocument());
        assertEquals("Tombé de l'étagère", r.motif());
    }

    @Test
    void casseRefuseeSiStockInsuffisant() {
        when(produitRepository.findById(7L)).thenReturn(Optional.of(produit));
        when(currentUserService.get()).thenReturn(admin);
        when(sequenceService.prochainNumeroAnnuel(eq("CAS"), anyInt())).thenReturn("CAS-2026-00002");

        assertThrows(BusinessException.class, () -> service.declarerCasse(new CasseRequest(7L, 6, "Fissuré")));
        assertEquals(5, produit.getQuantiteStock());
        verify(mouvementRepository, never()).save(any());
    }

    @Test
    void annulerUneCasseRemetEnStock() {
        MouvementStock entree = mouvement(TypeMouvement.ENTREE_ACHAT, 5, "ACH-2026-00001");
        MouvementStock casse = mouvement(TypeMouvement.SORTIE_CASSE, 2, "CAS-2026-00001");
        produit.setQuantiteStock(3);
        when(mouvementRepository.findById(20L)).thenReturn(Optional.of(casse));
        when(mouvementRepository.findByReferenceDocumentAndType("CAS-2026-00001", TypeMouvement.SORTIE_CASSE))
                .thenReturn(List.of(casse));
        // Après suppression, il ne reste que l'entrée achat dans le journal de l'article
        when(mouvementRepository.findByProduitIdOrderByDateMouvementAscIdAsc(7L)).thenReturn(List.of(entree));
        when(currentUserService.get()).thenReturn(admin);

        service.annulerCasse(20L);

        verify(mouvementRepository).deleteAll(List.of(casse));
        assertEquals(5, produit.getQuantiteStock());
    }

    @Test
    void seuleUneCassePeutEtreAnnulee() {
        MouvementStock vente = mouvement(TypeMouvement.SORTIE_VENTE, 1, "FAC-2026-00001");
        when(mouvementRepository.findById(21L)).thenReturn(Optional.of(vente));

        assertThrows(BusinessException.class, () -> service.annulerCasse(21L));
        verify(mouvementRepository, never()).deleteAll(any());
    }

    private MouvementStock mouvement(TypeMouvement type, int quantite, String document) {
        MouvementStock m = new MouvementStock();
        m.setProduit(produit);
        m.setType(type);
        m.setQuantite(quantite);
        m.setReferenceDocument(document);
        m.setDateMouvement(LocalDateTime.now());
        return m;
    }
}
