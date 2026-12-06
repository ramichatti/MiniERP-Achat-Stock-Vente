import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CasseRequest,
  Charge,
  ChargeRequest,
  ChargesMois,
  Categorie,
  SousCategorie,
  CommandeAchat,
  CommandeAchatRequest,
  Dashboard,
  Fournisseur,
  FournisseurRequest,
  MouvementStock,
  Page,
  Parametres,
  Produit,
  ProduitRequest,
  Salaire,
  StockResume,
  TypeMouvement,
  Utilisateur,
  UtilisateurRequest,
  Vente,
  VenteRequest,
} from '../models';
import { toParams } from '../utils';

const API = environment.apiUrl;

// ------------------------------------------------------------------ Utilisateurs
@Injectable({ providedIn: 'root' })
export class UtilisateurService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API}/utilisateurs`;

  lister(): Observable<Utilisateur[]> {
    return this.http.get<Utilisateur[]>(this.url);
  }
  creer(r: UtilisateurRequest): Observable<Utilisateur> {
    return this.http.post<Utilisateur>(this.url, r);
  }
  modifier(id: number, r: UtilisateurRequest): Observable<Utilisateur> {
    return this.http.put<Utilisateur>(`${this.url}/${id}`, r);
  }
  /** Taux de commission (%) : salaire = (prix de vente − prix vendeur) × taux. */
  changerCommission(id: number, tauxCommission: number): Observable<Utilisateur> {
    return this.http.patch<Utilisateur>(`${this.url}/${id}/commission`, { tauxCommission });
  }
  /** Paramètres : affiche ou masque la commission et le montant dans la barre du haut de l'employé. */
  changerAffichageCommission(id: number, afficher: boolean): Observable<void> {
    return this.http.patch<void>(`${this.url}/${id}/afficher-commission`, { afficher });
  }
  basculerActif(id: number): Observable<Utilisateur> {
    return this.http.patch<Utilisateur>(`${this.url}/${id}/actif`, {});
  }
  reinitialiserMotDePasse(id: number, nouveauMotDePasse: string): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}/mot-de-passe`, { nouveauMotDePasse });
  }
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}

// ------------------------------------------------------------------ Fournisseurs
@Injectable({ providedIn: 'root' })
export class FournisseurService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API}/fournisseurs`;

  lister(actif?: boolean): Observable<Fournisseur[]> {
    return this.http.get<Fournisseur[]>(this.url, { params: toParams({ actif }) });
  }
  creer(r: FournisseurRequest): Observable<Fournisseur> {
    return this.http.post<Fournisseur>(this.url, r);
  }
  modifier(id: number, r: FournisseurRequest): Observable<Fournisseur> {
    return this.http.put<Fournisseur>(`${this.url}/${id}`, r);
  }
  basculerActif(id: number): Observable<Fournisseur> {
    return this.http.patch<Fournisseur>(`${this.url}/${id}/actif`, {});
  }
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}

// ------------------------------------------------------------------ Catégories
@Injectable({ providedIn: 'root' })
export class CategorieService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API}/categories`;

  lister(): Observable<Categorie[]> {
    return this.http.get<Categorie[]>(this.url);
  }
  creer(r: { nom: string; description: string | null }): Observable<Categorie> {
    return this.http.post<Categorie>(this.url, r);
  }
  modifier(id: number, r: { nom: string; description: string | null }): Observable<Categorie> {
    return this.http.put<Categorie>(`${this.url}/${id}`, r);
  }
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
  creerSous(r: { categorieId: number; nom: string; description: string | null }): Observable<SousCategorie> {
    return this.http.post<SousCategorie>(`${this.url}/sous-categories`, r);
  }
  modifierSous(id: number, r: { categorieId: number; nom: string; description: string | null }): Observable<SousCategorie> {
    return this.http.put<SousCategorie>(`${this.url}/sous-categories/${id}`, r);
  }
  supprimerSous(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/sous-categories/${id}`);
  }
}

// ------------------------------------------------------------------ Produits
export interface FiltresProduit {
  q?: string;
  categorieId?: number | null;
  actif?: boolean | null;
  enRupture?: boolean | null;
  page?: number;
  size?: number;
  tri?: string;
  sens?: 'asc' | 'desc';
}

@Injectable({ providedIn: 'root' })
export class ProduitService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API}/produits`;

  rechercher(f: FiltresProduit): Observable<Page<Produit>> {
    return this.http.get<Page<Produit>>(this.url, { params: toParams({ ...f }) });
  }
  selection(): Observable<Produit[]> {
    return this.http.get<Produit[]>(`${this.url}/selection`);
  }
  creer(r: ProduitRequest): Observable<Produit> {
    return this.http.post<Produit>(this.url, r);
  }
  modifier(id: number, r: ProduitRequest): Observable<Produit> {
    return this.http.put<Produit>(`${this.url}/${id}`, r);
  }
  basculerActif(id: number): Observable<Produit> {
    return this.http.patch<Produit>(`${this.url}/${id}/actif`, {});
  }
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}

// ------------------------------------------------------------------ Stock
export interface FiltresMouvement {
  q?: string;
  produitId?: number | null;
  type?: TypeMouvement | null;
  du?: string | null;
  au?: string | null;
  page?: number;
  size?: number;
}

@Injectable({ providedIn: 'root' })
export class StockService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API}/stock`;

  mouvements(f: FiltresMouvement): Observable<Page<MouvementStock>> {
    return this.http.get<Page<MouvementStock>>(`${this.url}/mouvements`, { params: toParams({ ...f }) });
  }
  resume(): Observable<StockResume> {
    return this.http.get<StockResume>(`${this.url}/resume`);
  }
  alertes(): Observable<Produit[]> {
    return this.http.get<Produit[]>(`${this.url}/alertes`);
  }
  /** Article cassé en magasin : sortie de stock (administrateur). */
  declarerCasse(r: CasseRequest): Observable<MouvementStock> {
    return this.http.post<MouvementStock>(`${this.url}/casses`, r);
  }
  /** Annule une casse déclarée par erreur : l'article revient en stock. */
  annulerCasse(mouvementId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/casses/${mouvementId}`);
  }
}

// ------------------------------------------------------------------ Achats
@Injectable({ providedIn: 'root' })
export class AchatService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API}/achats`;

  rechercher(f: {
    q?: string;
    fournisseurId?: number | null;
    du?: string | null;
    au?: string | null;
    page?: number;
    size?: number;
  }): Observable<Page<CommandeAchat>> {
    return this.http.get<Page<CommandeAchat>>(this.url, { params: toParams({ ...f }) });
  }
  trouver(id: number): Observable<CommandeAchat> {
    return this.http.get<CommandeAchat>(`${this.url}/${id}`);
  }
  /** Enregistre l'achat : les articles entrent en stock immédiatement. */
  creer(r: CommandeAchatRequest): Observable<CommandeAchat> {
    return this.http.post<CommandeAchat>(this.url, r);
  }
  /** Administrateur : supprime l'achat et retire ses articles du stock. */
  supprimer(id: number, motif?: string | null): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`, { params: toParams({ motif }) });
  }
}

// ------------------------------------------------------------------ Ventes
@Injectable({ providedIn: 'root' })
export class VenteService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API}/ventes`;

  rechercher(f: { q?: string; du?: string | null; au?: string | null; page?: number; size?: number }): Observable<Page<Vente>> {
    return this.http.get<Page<Vente>>(this.url, { params: toParams({ ...f }) });
  }
  trouver(id: number): Observable<Vente> {
    return this.http.get<Vente>(`${this.url}/${id}`);
  }
  /** Enregistre la vente : elle est validée immédiatement (stock déduit). */
  creer(r: VenteRequest): Observable<Vente> {
    return this.http.post<Vente>(this.url, r);
  }
  /** Administrateur : supprime la vente et remet ses articles en stock. */
  supprimer(id: number, motif: string | null): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`, { params: toParams({ motif }) });
  }
}

// ------------------------------------------------------------------ Tableau de bord & paramètres
@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  indicateurs(): Observable<Dashboard> {
    return this.http.get<Dashboard>(`${API}/dashboard`);
  }
}

@Injectable({ providedIn: 'root' })
export class ParametresService {
  private readonly http = inject(HttpClient);
  private cache$?: Observable<Parametres>;

  parametres(): Observable<Parametres> {
    this.cache$ ??= this.http.get<Parametres>(`${API}/parametres`).pipe(shareReplay(1));
    return this.cache$;
  }

  /** À appeler après une modification des paramètres : la prochaine lecture repart du serveur. */
  invalider(): void {
    this.cache$ = undefined;
  }
}

// ------------------------------------------------------------------ Charges (administrateur)
@Injectable({ providedIn: 'root' })
export class ChargeService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API}/charges`;

  /** Salaires, charges et résultat d'un mois (AAAA-MM). */
  mois(mois: string): Observable<ChargesMois> {
    return this.http.get<ChargesMois>(this.url, { params: { mois } });
  }
  creer(r: ChargeRequest): Observable<Charge> {
    return this.http.post<Charge>(this.url, r);
  }
  modifier(id: number, r: ChargeRequest): Observable<Charge> {
    return this.http.put<Charge>(`${this.url}/${id}`, r);
  }
  /** Commission et montant gagné ce mois par l'utilisateur connecté ; null si l'administrateur les a masqués. */
  monSalaire(): Observable<Salaire | null> {
    return this.http.get<Salaire | null>(`${API}/mon-salaire`);
  }
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
