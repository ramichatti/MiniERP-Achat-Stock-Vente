package tn.darcraft.erp.fournisseur;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.darcraft.erp.achat.CommandeAchatRepository;
import tn.darcraft.erp.common.Textes;
import tn.darcraft.erp.common.exception.BusinessException;
import tn.darcraft.erp.common.exception.NotFoundException;
import tn.darcraft.erp.common.sequence.SequenceService;
import tn.darcraft.erp.fournisseur.dto.FournisseurRequest;
import tn.darcraft.erp.fournisseur.dto.FournisseurResponse;
import tn.darcraft.erp.produit.ProduitRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class FournisseurService {

    private final FournisseurRepository repository;
    private final CommandeAchatRepository commandeAchatRepository;
    private final ProduitRepository produitRepository;
    private final SequenceService sequenceService;

    @Transactional(readOnly = true)
    public List<FournisseurResponse> rechercher(String q, Boolean actif) {
        return repository.rechercher(Textes.normaliser(q), actif).stream().map(FournisseurResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public FournisseurResponse trouver(Long id) {
        return FournisseurResponse.from(get(id));
    }

    public FournisseurResponse creer(FournisseurRequest request) {
        verifierMatricule(request.matriculeFiscal(), null);
        Fournisseur f = new Fournisseur();
        f.setCode(sequenceService.prochainCode("FRN", 4));
        appliquer(f, request);
        f.setActif(request.actif() == null || request.actif());
        return FournisseurResponse.from(repository.save(f));
    }

    public FournisseurResponse modifier(Long id, FournisseurRequest request) {
        Fournisseur f = get(id);
        verifierMatricule(request.matriculeFiscal(), id);
        appliquer(f, request);
        if (request.actif() != null) {
            f.setActif(request.actif());
        }
        return FournisseurResponse.from(f);
    }

    public FournisseurResponse basculerActif(Long id) {
        Fournisseur f = get(id);
        f.setActif(!f.isActif());
        return FournisseurResponse.from(f);
    }

    public void supprimer(Long id) {
        Fournisseur f = get(id);
        if (commandeAchatRepository.existsByFournisseurId(id) || produitRepository.existsByFournisseurId(id)) {
            throw new BusinessException("Ce fournisseur est lié à des commandes ou des produits. "
                    + "Désactivez-le plutôt que de le supprimer.");
        }
        repository.delete(f);
    }

    public Fournisseur get(Long id) {
        return repository.findById(id).orElseThrow(() -> NotFoundException.of("Fournisseur", id));
    }

    private void appliquer(Fournisseur f, FournisseurRequest r) {
        f.setRaisonSociale(r.raisonSociale().trim());
        f.setMatriculeFiscal(Textes.normaliser(r.matriculeFiscal()) == null ? null : r.matriculeFiscal().trim().toUpperCase());
        f.setContact(Textes.normaliser(r.contact()));
        f.setTelephone(Textes.normaliser(r.telephone()));
        f.setEmail(Textes.normaliser(r.email()));
        f.setAdresse(Textes.normaliser(r.adresse()));
        f.setVille(Textes.normaliser(r.ville()));
        f.setGouvernorat(Textes.normaliser(r.gouvernorat()));
        f.setSpecialite(Textes.normaliser(r.specialite()));
        f.setNotes(Textes.normaliser(r.notes()));
    }

    private void verifierMatricule(String matricule, Long id) {
        String mf = Textes.normaliser(matricule);
        if (mf == null) {
            return;
        }
        boolean existe = id == null
                ? repository.existsByMatriculeFiscalIgnoreCase(mf)
                : repository.existsByMatriculeFiscalIgnoreCaseAndIdNot(mf, id);
        if (existe) {
            throw new BusinessException("Un fournisseur possède déjà le matricule fiscal {0}", mf);
        }
    }
}
