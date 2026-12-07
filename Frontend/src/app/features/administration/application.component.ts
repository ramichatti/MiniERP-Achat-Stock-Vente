import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { CodeModule, DefinitionModule, MODULES } from '../../core/modules';
import { AvatarComponent } from '../../shared/avatar.component';
import { Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, FormControl, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ChargeService, ParametresService, UtilisateurService } from '../../core/services/api.services';
import { montant } from '../../core/devise';
import { ApplicationService } from '../../core/services/application.service';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ConfirmationAdminService } from '../../core/services/confirmation-admin.service';
import { ToastService } from '../../core/services/toast.service';
import { LogoComponent } from '../../shared/logo.component';
import { LOCALE, t } from '../../core/i18n/i18n';
import { TPipe } from '../../core/i18n/t.pipe';
import { DEVISE_PAR_DEFAUT, DEVISES, Devise, trouverDevise } from '../../core/devise';
import { AlertesAdmin, EmailEnvoi, Navigation, Salaire } from '../../core/models';
import { CONTRASTE_MINIMUM, COULEURS, COULEUR_PAR_DEFAUT, contrasteAvecBlanc, normaliserCouleur, palette } from '../../core/couleur';
import { DESIGNS, DESIGN_PAR_DEFAUT, ICONES_PAR_DEFAUT, POLICES, POLICE_PAR_DEFAUT, chargerPolice, famillePolice, preparerIcones } from '../../core/apparence';

const TYPES_ACCEPTES = ['image/png', 'image/jpeg', 'image/gif'];
const TAILLE_MAX = 5 * 1024 * 1024;
const MATRICULE = /^$|^[0-9]{7}[A-Za-z]?(\/[A-Za-z0-9]{1,3}){0,4}$/;
const TELEPHONE = /^$|^[+0-9 ()-]{8,20}$/;
const COULEUR = /^#[0-9a-fA-F]{6}$/;

type Onglet = 'general' | 'apparence' | 'modules' | 'factures' | 'emails' | 'employes';

/** Sections de la page (menu de gauche) ; l'aperçu en direct accompagne les trois premières. */
const SECTIONS: { id: Onglet; libelle: string; description: string; icone: string; apercu: boolean }[] = [
  { id: 'general', libelle: 'Général', description: 'Logo, nom et description', icone: 'bi-shop', apercu: true },
  { id: 'apparence', libelle: 'Apparence', description: 'Style, couleur, police, icônes et devise', icone: 'bi-palette', apercu: true },
  { id: 'modules', libelle: 'Modules', description: 'Activer ou désactiver', icone: 'bi-grid-1x2', apercu: false },
  { id: 'factures', libelle: 'Factures', description: 'Coordonnées imprimées', icone: 'bi-receipt', apercu: true },
  { id: 'emails', libelle: 'Emails et alertes', description: 'Envoi et alertes admin', icone: 'bi-envelope-at', apercu: false },
  { id: 'employes', libelle: 'Employés', description: 'Commission affichée', icone: 'bi-people', apercu: false },
];

/** Champs du formulaire principal, par section (pastille « modifié » et retour au champ en erreur). */
const CHAMPS: Record<string, Onglet> = {
  nom: 'general',
  slogan: 'general',
  couleur: 'apparence',
  police: 'apparence',
  icones: 'apparence',
  design: 'apparence',
  devise: 'apparence',
  matriculeFiscal: 'factures',
  email: 'factures',
  telephone: 'factures',
};

/** Couleur trop claire : le texte blanc des boutons ne serait pas lisible. */
function couleurLisible(c: AbstractControl<string>): ValidationErrors | null {
  return COULEUR.test(c.value) && contrasteAvecBlanc(c.value) < CONTRASTE_MINIMUM ? { illisible: true } : null;
}

/**
 * Administration > Paramètres de l'application : identité (logo, nom, description), couleur principale,
 * position des menus (barre en haut ou latérale), coordonnées imprimées sur les factures et devise,
 * avec un aperçu en direct (bandeau, boutons, onglet, barre, en-tête de facture) dans la couleur choisie.
 */
@Component({
  selector: 'dc-parametres-application',
  imports: [TPipe, ReactiveFormsModule, LogoComponent, AvatarComponent],
  templateUrl: './application.component.html',
  styleUrl: './application.component.scss',
})
export class ApplicationComponent {
  readonly app = inject(ApplicationService);
  private readonly router = inject(Router);

  /** Section affichée (?section=… dans l'adresse, pour y revenir directement). */
  readonly section = input<string>();
  /** Sections visibles : « Employés » (commissions) suit le module Charges. */
  readonly sections = computed(() => SECTIONS.filter((x) => x.id !== 'employes' || this.app.moduleActif('CHARGES')));
  readonly modules = MODULES;
  readonly modulesActifs = computed(() => MODULES.filter((m) => this.app.moduleActif(m.code)).length);
  readonly enregistrementModules = signal<CodeModule | null>(null);
  readonly onglet = computed<Onglet>(() => this.sections().find((x) => x.id === this.section())?.id ?? 'general');
  readonly avecApercu = computed(() => SECTIONS.find((x) => x.id === this.onglet())!.apercu);

  choisir(id: Onglet): void {
    this.router.navigate([], { queryParams: { section: id === 'general' ? null : id }, replaceUrl: true });
  }
  readonly auth = inject(AuthService);
  private readonly parametresService = inject(ParametresService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly champFichier = viewChild.required<ElementRef<HTMLInputElement>>('fichier');

  /** Compte d'envoi des emails (code « mot de passe oublié »). */
  readonly emailEnvoi = signal<EmailEnvoi | null>(null);
  readonly mailAdresse = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] });
  readonly mailMotDePasse = new FormControl('', { nonNullable: true });
  private readonly mailAdresseValeur = toSignal(this.mailAdresse.valueChanges, { initialValue: '' });
  private readonly mailMdpValeur = toSignal(this.mailMotDePasse.valueChanges, { initialValue: '' });
  /** Adresse changée ou nouveau mot de passe saisi. */
  readonly emailModifie = computed(
    () => this.mailAdresseValeur().trim() !== (this.emailEnvoi()?.adresse ?? '') || (this.mailMdpValeur().trim() !== '' && this.mailMdpValeur() !== this.mdpRevele()),
  );
  readonly enregistrementEmail = signal(false);
  /** Afficher le mot de passe d'application en clair. */
  readonly voirMdp = signal(false);
  /** Mot de passe enregistré, affiché après confirmation du mot de passe administrateur (masqué au bout de 30 s). */
  private readonly mdpRevele = signal<string | null>(null);
  readonly revelationEnCours = signal(false);
  private masquage?: ReturnType<typeof setTimeout>;
  private readonly confirmationAdmin = inject(ConfirmationAdminService);
  readonly testEmail = signal(false);

  /** Alertes email à l'administrateur : destinataires et types d'alerte. */
  readonly alertes = signal<AlertesAdmin | null>(null);
  readonly alertesDestinataires = new FormControl('', { nonNullable: true, validators: [Validators.maxLength(500)] });
  private readonly alertesDestValeur = toSignal(this.alertesDestinataires.valueChanges, { initialValue: '' });
  readonly destinatairesModifies = computed(() => this.alertesDestValeur().trim() !== (this.alertes()?.destinataires ?? ''));
  readonly enregistrementAlertes = signal(false);
  readonly envoiRecap = signal(false);

  private readonly chargeService = inject(ChargeService);
  private readonly utilisateurService = inject(UtilisateurService);
  /** Employés : commission (%), montant du mois et affichage dans leur barre du haut. null = chargement. */
  readonly employes = signal<Salaire[] | null>(null);
  /** Employé dont l'affichage est en cours d'enregistrement. */
  readonly enCours = signal<number | null>(null);
  readonly montant = montant;

  readonly enregistrement = signal(false);
  readonly envoi = signal(false);
  /** Image glissée au-dessus de la zone du logo. */
  readonly survol = signal(false);
  readonly devises = DEVISES;
  readonly deviseParDefaut = DEVISE_PAR_DEFAUT;
  readonly couleurs = COULEURS;
  readonly couleurParDefaut = COULEUR_PAR_DEFAUT;
  readonly polices = POLICES;
  readonly designs = DESIGNS;
  readonly designParDefaut = DESIGN_PAR_DEFAUT;
  readonly policeParDefaut = POLICE_PAR_DEFAUT;
  /** Icônes montrées dans le choix du style (contour / plein) et dans l'aperçu. */
  readonly iconesExemple = ['bi-house', 'bi-cart3', 'bi-bag', 'bi-box-seam', 'bi-people', 'bi-bell', 'bi-gear', 'bi-star'];
  readonly form = inject(FormBuilder).nonNullable.group({
    nom: [this.app.config().nom, [Validators.required, Validators.maxLength(60)]],
    slogan: [this.app.config().slogan ?? '', Validators.maxLength(150)],
    matriculeFiscal: ['', Validators.pattern(MATRICULE)],
    email: ['', [Validators.email, Validators.maxLength(120)]],
    telephone: ['', Validators.pattern(TELEPHONE)],
    devise: [this.app.config().devise || DEVISE_PAR_DEFAUT],
    couleur: [this.app.couleur(), [Validators.pattern(COULEUR), couleurLisible]],
    police: [this.app.config().police || POLICE_PAR_DEFAUT],
    icones: [this.app.config().icones || ICONES_PAR_DEFAUT],
    design: [this.app.config().design || DESIGN_PAR_DEFAUT],
  });

  /** Valeurs du formulaire en signal : aperçu en direct. */
  readonly valeurs = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  /** Dernières valeurs enregistrées (chargées ou sauvegardées) : base du bouton « Annuler ». */
  private readonly enregistrees = signal(this.form.getRawValue());
  /** Vrai dès qu'une valeur diffère de la version enregistrée. */
  readonly modifie = computed(() => {
    const a = this.enregistrees();
    const v = this.valeurs();
    return (Object.keys(a) as (keyof typeof a)[]).some((k) => (v[k] ?? '') !== a[k]);
  });

  /** Sections dont un champ diffère de la version enregistrée. */
  readonly ongletsModifies = computed(() => {
    const a = this.enregistrees();
    const v = this.valeurs();
    return new Set((Object.keys(a) as (keyof typeof a)[]).filter((k) => (v[k] ?? '') !== a[k]).map((k) => CHAMPS[k]));
  });

  /** Devise sélectionnée (aperçu en direct). */
  readonly deviseChoisie = computed(() => trouverDevise(this.valeurs().devise));

  /** Couleur sélectionnée (#rrggbb). */
  readonly couleurChoisie = computed(() => normaliserCouleur(this.valeurs().couleur));
  /** Couleur choisie avec le sélecteur (hors couleurs proposées). */
  readonly personnalisee = computed(() => !COULEURS.some((c) => c.code === this.couleurChoisie()));
  /** Variables CSS de la couleur choisie, posées sur la colonne d'aperçu seulement (la page garde la couleur enregistrée). */
  readonly styleApercu = computed(() => ({ ...palette(this.couleurChoisie()), '--bc-font': famillePolice(this.valeurs().police), 'font-family': famillePolice(this.valeurs().police) }));

  /** Pile CSS d'une police (cartes du choix : chaque nom s'affiche dans sa police). */
  readonly famille = famillePolice;

  constructor() {
    // Chaque carte de police s'affiche dans sa propre police ; règles « icônes pleines » prêtes pour l'aperçu
    POLICES.forEach((p) => chargerPolice(p.code));
    preparerIcones();
    // Coordonnées actuelles (lecture réservée aux utilisateurs connectés)
    this.parametresService.invalider();
    this.parametresService.parametres().subscribe((p) => {
      this.form.patchValue({
        matriculeFiscal: p.societe.matriculeFiscal ?? '',
        email: p.societe.email ?? '',
        telephone: p.societe.telephone ?? '',
      });
      this.enregistrees.set(this.form.getRawValue());
    });
    this.chargerEmployes();
    this.app.email().subscribe({ next: (e) => this.appliquerEmail(e), error: () => undefined });
    this.app.alertes().subscribe({ next: (a) => this.appliquerAlertes(a), error: () => undefined });
  }

  private appliquerAlertes(a: AlertesAdmin): void {
    this.alertes.set(a);
    this.alertesDestinataires.reset(a.destinataires ?? '');
  }

  /** Enregistre les alertes (destinataires saisis, ou ceux déjà enregistrés si on bascule seulement un type). */
  enregistrerAlertes(changement: Partial<Pick<AlertesAdmin, 'casse' | 'aCommander'>> = {}, destinataires = true): void {
    const a = this.alertes();
    if (!a) return;
    const dest = destinataires ? this.alertesDestinataires.value.trim() : a.destinataires;
    this.enregistrementAlertes.set(true);
    this.app.modifierAlertes(dest, changement.casse ?? a.casse, changement.aCommander ?? a.aCommander).subscribe({
      next: (r) => {
        this.enregistrementAlertes.set(false);
        if (destinataires) this.appliquerAlertes(r);
        else this.alertes.set({ ...r, destinataires: a.destinataires });
        this.toast.success(t('Alertes enregistrées'));
      },
      error: () => this.enregistrementAlertes.set(false),
    });
  }

  /** Envoie tout de suite la liste « À commander ». */
  envoyerACommander(): void {
    this.envoiRecap.set(true);
    this.app.envoyerACommander().subscribe({
      next: () => {
        this.envoiRecap.set(false);
        this.toast.success(t('Liste « À commander » envoyée à {adresse}', { adresse: (this.alertes()?.destinatairesEffectifs ?? []).join(', ') }));
      },
      error: () => this.envoiRecap.set(false),
    });
  }

  private appliquerEmail(e: EmailEnvoi): void {
    this.emailEnvoi.set(e);
    this.mailAdresse.reset(e.adresse ?? '');
    this.mailMotDePasse.reset('');
    clearTimeout(this.masquage);
    this.mdpRevele.set(null);
    this.voirMdp.set(false);
  }

  /**
   * Œil du mot de passe d'application : un mot de passe saisi s'affiche directement ; le mot de passe
   * enregistré n'est affiché qu'après la fenêtre « Confirmer votre identité » (redemandée à chaque fois).
   */
  async basculerMdp(): Promise<void> {
    if (this.voirMdp()) {
      this.masquerMdp();
      return;
    }
    const saisi = this.mailMotDePasse.value;
    if (saisi && saisi !== this.mdpRevele()) {
      this.voirMdp.set(true);
      return;
    }
    if (!this.emailEnvoi()?.motDePasseDefini) {
      this.voirMdp.set(true);
      return;
    }
    if (!(await this.confirmationAdmin.demander('mdp-app'))) return;
    this.revelationEnCours.set(true);
    this.app.motDePasseEmail().subscribe({
      next: (r) => {
        this.revelationEnCours.set(false);
        this.mdpRevele.set(r.motDePasse);
        this.mailMotDePasse.setValue(r.motDePasse);
        this.voirMdp.set(true);
        clearTimeout(this.masquage);
        this.masquage = setTimeout(() => this.masquerMdp(), 30_000);
      },
      error: () => this.revelationEnCours.set(false),
    });
  }

  /** Masque le mot de passe ; le mot de passe enregistré affiché est retiré du champ. */
  masquerMdp(): void {
    clearTimeout(this.masquage);
    this.voirMdp.set(false);
    if (this.mdpRevele() !== null && this.mailMotDePasse.value === this.mdpRevele()) this.mailMotDePasse.setValue('');
    this.mdpRevele.set(null);
  }

  /** Revient à l'email d'envoi enregistré. */
  annulerEmail(): void {
    const e = this.emailEnvoi();
    if (e) this.appliquerEmail(e);
  }

  /** Enregistre le compte d'envoi des emails (mot de passe vide = garder l'actuel). */
  enregistrerEmail(): void {
    if (this.mailAdresse.invalid) {
      this.mailAdresse.markAsTouched();
      document.getElementById('mail-adresse')?.focus();
      return;
    }
    if (!this.emailModifie()) return;
    this.enregistrementEmail.set(true);
    this.app.modifierEmail(this.mailAdresse.value.trim(), this.mailMotDePasse.value).subscribe({
      next: (e) => {
        this.appliquerEmail(e);
        this.enregistrementEmail.set(false);
        this.toast.success(t('Email d’envoi enregistré'));
      },
      error: () => this.enregistrementEmail.set(false),
    });
  }

  /** Envoie un email de test à l'adresse d'envoi. */
  testerEmail(): void {
    const adresse = this.emailEnvoi()?.adresse ?? '';
    this.testEmail.set(true);
    this.app.testerEmail().subscribe({
      next: () => {
        this.testEmail.set(false);
        this.toast.success(t('Email de test envoyé à {adresse}', { adresse }));
      },
      error: () => this.testEmail.set(false),
    });
  }

  /** Employés du mois : commission (%), montant gagné et affichage dans leur barre du haut. */
  private chargerEmployes(): void {
    const d = new Date();
    const mois = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    // Commissions : module Charges
    if (!this.app.moduleActif('CHARGES')) {
      this.employes.set([]);
      return;
    }
    this.chargeService.mois(mois).subscribe({
      next: (m) => this.employes.set(m.salaires.filter((s) => s.role === 'EMPLOYE')),
      error: () => this.employes.set([]),
    });
  }

  /** Affiche ou masque le bloc Commission / Montant dans la barre du haut de l'employé (enregistré tout de suite). */
  basculerAffichage(s: Salaire): void {
    const afficher = !s.afficherCommission;
    this.enCours.set(s.utilisateurId);
    this.utilisateurService.changerAffichageCommission(s.utilisateurId, afficher).subscribe({
      next: () => {
        this.employes.update((l) => (l ?? []).map((x) => (x.utilisateurId === s.utilisateurId ? { ...x, afficherCommission: afficher } : x)));
        this.enCours.set(null);
        this.toast.success(
          afficher
            ? t('Commission et montant affichés pour {nom}', { nom: s.nomComplet })
            : t('Commission et montant masqués pour {nom}', { nom: s.nomComplet }),
        );
      },
      error: () => this.enCours.set(null),
    });
  }

  /** Affiche ou masque le bloc pour tous les employés. */
  toutBasculer(afficher: boolean): void {
    for (const s of this.employes() ?? []) {
      if (s.afficherCommission !== afficher) this.basculerAffichage(s);
    }
  }

  /** Montant d'exemple dans la devise choisie (aperçu). */
  enDevise(valeur: number): string {
    const d = this.deviseChoisie();
    const n = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: d.decimales, maximumFractionDigits: d.decimales });
    return `${n.format(valeur)} ${d.symbole}`;
  }

  /** Sous-titre de l'aperçu selon la section ouverte. */
  readonly apercuSousTitre = computed(() =>
    ({ general: 'Connexion et onglet du navigateur', apparence: 'Couleur et format des montants', factures: 'En-tête et total des factures' })[
      this.onglet() as 'general'
    ] ?? '',
  );

  /** Exemple de montant dans une devise : « 1 234,500 DT ». */
  exemple(d: Devise): string {
    const n = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: d.decimales, maximumFractionDigits: d.decimales });
    return `${n.format(1234.5)} ${d.symbole}`;
  }

  /**
   * Couleur du sélecteur (ou couleur par défaut). Passe par le contrôle du formulaire pour que
   * les pastilles proposées se décochent : un même contrôle lié à deux types de champs ne se
   * resynchronise pas tout seul quand l'un d'eux change.
   */
  choisirCouleur(code: string): void {
    const c = this.form.controls.couleur;
    c.setValue(code.toLowerCase());
    c.markAsDirty();
  }

  /** Revient aux valeurs enregistrées. */
  annuler(): void {
    this.form.reset(this.enregistrees());
  }

  enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      // Ouvre la section du premier champ en erreur
      const champ = Object.keys(this.form.controls).find((k) => this.form.get(k)?.invalid);
      if (champ && CHAMPS[champ]) this.choisir(CHAMPS[champ]);
      this.toast.warning(t('Corrigez les champs en rouge avant d’enregistrer'));
      return;
    }
    const v = this.form.getRawValue();
    const propre = {
      ...v,
      nom: v.nom.trim(),
      slogan: v.slogan.trim(),
      matriculeFiscal: v.matriculeFiscal.trim().toUpperCase(),
      email: v.email.trim(),
      telephone: v.telephone.trim(),
      devise: v.devise || DEVISE_PAR_DEFAUT,
      couleur: normaliserCouleur(v.couleur),
      police: v.police || POLICE_PAR_DEFAUT,
      icones: v.icones || ICONES_PAR_DEFAUT,
      design: v.design || DESIGN_PAR_DEFAUT,
    };
    const deviseChangee = propre.devise !== this.app.config().devise;
    this.enregistrement.set(true);
    this.app
      .modifier({
        nom: propre.nom,
        slogan: propre.slogan || null,
        matriculeFiscal: propre.matriculeFiscal || null,
        email: propre.email || null,
        telephone: propre.telephone || null,
        devise: propre.devise,
        couleur: propre.couleur,
        police: propre.police,
        icones: propre.icones,
        design: propre.design,
        // La position des menus se choisit dans le menu du profil de chaque utilisateur : valeur par défaut inchangée
        navigation: this.app.config().navigation || ('GAUCHE' as Navigation),
      })
      .subscribe({
        next: () => {
          // Les factures imprimées relisent les nouvelles coordonnées
          // La nouvelle couleur et la position des menus sont déjà appliquées à toute l'interface (ApplicationService)
          this.parametresService.invalider();
          this.form.reset(propre);
          this.enregistrees.set(propre);
          this.toast.success(t('Paramètres de l’application enregistrés'));
          this.enregistrement.set(false);
          // Nouvelle devise : rechargement pour l'appliquer à tous les montants (comme le changement de langue)
          if (deviseChangee) setTimeout(() => location.reload(), 800);
        },
        error: () => this.enregistrement.set(false),
      });
  }

  choisirFichier(): void {
    if (!this.envoi()) this.champFichier().nativeElement.click();
  }

  envoyer(event: Event): void {
    const champ = event.target as HTMLInputElement;
    const fichier = champ.files?.[0];
    champ.value = '';
    if (fichier) this.televerser(fichier);
  }

  /** Image déposée sur la zone du logo. */
  deposer(event: DragEvent): void {
    event.preventDefault();
    this.survol.set(false);
    const fichier = event.dataTransfer?.files?.[0];
    if (fichier && !this.envoi()) this.televerser(fichier);
  }

  private televerser(fichier: File): void {
    if (!TYPES_ACCEPTES.includes(fichier.type)) {
      this.toast.warning(t('Format non pris en charge : choisissez une image PNG, JPEG ou GIF'));
      return;
    }
    if (fichier.size > TAILLE_MAX) {
      this.toast.warning(t('Fichier trop volumineux (5 Mo maximum)'));
      return;
    }
    this.envoi.set(true);
    this.app.envoyerLogo(fichier).subscribe({
      next: () => {
        this.toast.success(t('Nouveau logo enregistré'));
        this.envoi.set(false);
      },
      error: () => this.envoi.set(false),
    });
  }

  async retablirLogo(): Promise<void> {
    const ok = await this.confirm.confirmer({
      titre: t('Logo par défaut'),
      message: t('Voulez-vous supprimer le logo personnalisé et revenir au logo par défaut ?'),
      libelleConfirmer: t('Oui'),
    });
    if (!ok) return;
    this.envoi.set(true);
    this.app.supprimerLogo().subscribe({
      next: () => {
        this.toast.success(t('Logo par défaut rétabli'));
        this.envoi.set(false);
      },
      error: () => this.envoi.set(false),
    });
  }

  /** Active ou désactive un module (confirmation avant de le désactiver). */
  async basculerModule(m: DefinitionModule, champ: HTMLInputElement): Promise<void> {
    const actif = this.app.moduleActif(m.code);
    if (actif) {
      const ok = await this.confirm.confirmer({
        titre: t('Désactiver le module {nom} ?', { nom: t(m.libelle) }),
        message: t('{pages} disparaîtront des menus et des pages pour tous les utilisateurs. Les données sont conservées : vous pourrez réactiver le module à tout moment.', {
          pages: m.pages.map((p) => t(p)).join(', '),
        }),
        libelleConfirmer: t('Désactiver'),
        danger: true,
      });
      if (!ok) {
        champ.checked = true;
        return;
      }
    }
    const inactifs = actif ? [...this.app.modulesInactifs(), m.code] : this.app.modulesInactifs().filter((x) => x !== m.code);
    this.enregistrementModules.set(m.code);
    this.app.changerModules(inactifs).subscribe({
      next: () => {
        this.enregistrementModules.set(null);
        this.toast.success(t(actif ? 'Module {nom} désactivé' : 'Module {nom} activé', { nom: t(m.libelle) }));
        if (!this.app.moduleActif('CHARGES') && this.onglet() === 'employes') this.choisir('modules');
      },
      error: () => {
        this.enregistrementModules.set(null);
        champ.checked = actif;
      },
    });
  }
}
