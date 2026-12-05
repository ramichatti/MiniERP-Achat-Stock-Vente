package tn.darcraft.erp.common.i18n;

import org.springframework.context.i18n.LocaleContextHolder;

import java.util.Locale;
import java.util.Map;

/**
 * Messages de l'API en français ou en anglais, selon l'en-tête Accept-Language de la requête.
 * Le texte français sert de clé (comme côté Angular) ; les paramètres s'écrivent {0}, {1}...
 * Un message absent du dictionnaire anglais reste en français.
 */
public final class Messages {

    private Messages() {
    }

    /** Traduit le message dans la langue de la requête courante et remplace {0}, {1}... par les arguments. */
    public static String traduire(String message, Object... args) {
        if (message == null) {
            return null;
        }
        Locale locale = LocaleContextHolder.getLocale();
        String modele = "en".equals(locale.getLanguage()) ? EN.getOrDefault(message, message) : message;
        return remplir(modele, args);
    }

    /** Message français avec ses arguments (journaux, getMessage des exceptions). */
    public static String remplir(String modele, Object... args) {
        if (args == null) {
            return modele;
        }
        String resultat = modele;
        for (int i = 0; i < args.length; i++) {
            resultat = resultat.replace("{" + i + "}", String.valueOf(args[i]));
        }
        return resultat;
    }

    private static final Map<String, String> EN = Map.ofEntries(
            // ------------------------------------------------ Erreurs générales
            Map.entry("Données invalides", "Invalid data"),
            Map.entry("Données invalides : {0}", "Invalid data: {0}"),
            Map.entry("Nom d'utilisateur ou mot de passe incorrect", "Incorrect user name or password"),
            Map.entry("Votre compte est désactivé. Contactez l'administrateur.", "Your account is disabled. Contact the administrator."),
            Map.entry("Authentification requise", "Authentication required"),
            Map.entry("Accès refusé : cette action est réservée à l'administrateur", "Access denied: this action is reserved for the administrator"),
            Map.entry("Opération impossible : cet élément est lié à d'autres données ou une valeur unique existe déjà",
                    "Operation not possible: this record is linked to other data or a unique value already exists"),
            Map.entry("Les données ont été modifiées par un autre utilisateur. Veuillez réessayer.",
                    "The data was changed by another user. Please try again."),
            Map.entry("Requête invalide : format des données incorrect", "Invalid request: incorrect data format"),
            Map.entry("Fichier trop volumineux (5 Mo maximum)", "File too large (5 MB maximum)"),
            Map.entry("Aucun fichier reçu", "No file received"),
            Map.entry("Ressource introuvable", "Resource not found"),
            Map.entry("Méthode HTTP non supportée", "HTTP method not supported"),
            Map.entry("Une erreur interne est survenue. Veuillez réessayer.", "An internal error occurred. Please try again."),
            Map.entry("Session expirée, veuillez vous reconnecter", "Session expired, please sign in again"),

            // ------------------------------------------------ Introuvables
            Map.entry("Achat introuvable (id = {0})", "Purchase not found (id = {0})"),
            Map.entry("Vente introuvable (id = {0})", "Sale not found (id = {0})"),
            Map.entry("Produit introuvable (id = {0})", "Item not found (id = {0})"),
            Map.entry("Fournisseur introuvable (id = {0})", "Supplier not found (id = {0})"),
            Map.entry("Catégorie introuvable (id = {0})", "Category not found (id = {0})"),
            Map.entry("Sous-catégorie introuvable (id = {0})", "Sub-category not found (id = {0})"),
            Map.entry("La sous-catégorie « {0} » existe déjà dans cette catégorie", "Sub-category “{0}” already exists in this category"),
            Map.entry("Impossible de supprimer : des articles sont rattachés à cette sous-catégorie", "Cannot delete: items belong to this sub-category"),
            Map.entry("Impossible de changer de catégorie : des articles sont rattachés à cette sous-catégorie", "Cannot change category: items belong to this sub-category"),
            Map.entry("La sous-catégorie ne correspond pas à la catégorie choisie", "The sub-category does not belong to the selected category"),
            Map.entry("Le nom de la sous-catégorie est obligatoire", "Sub-category name is required"),
            Map.entry("Utilisateur introuvable (id = {0})", "User not found (id = {0})"),
            Map.entry("Utilisateur introuvable", "User not found"),
            Map.entry("Utilisateur connecté introuvable", "Signed-in user not found"),
            Map.entry("Aucun logo personnalisé", "No custom logo"),

            // ------------------------------------------------ Règles métier
            Map.entry("Le fournisseur « {0} » est bloqué", "Supplier “{0}” is blocked"),
            Map.entry("Le produit « {0} » est désactivé", "Item “{0}” is deactivated"),
            Map.entry("Saisissez le prix unitaire de « {0} » ({1})", "Enter the unit price of “{0}” ({1})"),
            Map.entry("La quantité d'un mouvement de stock doit être strictement positive", "A stock entry quantity must be greater than zero"),
            Map.entry("Stock insuffisant pour « {0} » ({1}) : disponible {2}, demandé {3}",
                    "Insufficient stock for “{0}” ({1}): available {2}, requested {3}"),
            Map.entry("Opération impossible : le stock de « {0} » ({1}) deviendrait négatif ({2}). Les articles concernés ont déjà été vendus.",
                    "Operation not possible: the stock of “{0}” ({1}) would become negative ({2}). These items have already been sold."),
            Map.entry("Le motif de la casse est obligatoire", "The breakage reason is required"),
            Map.entry("Le motif ne doit pas dépasser 200 caractères", "The reason must not exceed 200 characters"),
            Map.entry("Écriture de stock introuvable (id = {0})", "Stock entry not found (id = {0})"),
            Map.entry("Seule une écriture « Sortie casse » peut être annulée", "Only a “Breakage write-off” entry can be cancelled"),
            // ------------------------------------------------ Charges et commissions
            Map.entry("Le taux de commission est obligatoire", "The commission rate is required"),
            Map.entry("Le taux de commission doit être compris entre 0 et 100 %", "The commission rate must be between 0 and 100%"),
            Map.entry("Le type de charge est obligatoire", "The charge type is required"),
            Map.entry("Le libellé ne peut pas dépasser 120 caractères", "The label cannot exceed 120 characters"),
            Map.entry("Le montant est obligatoire", "The amount is required"),
            Map.entry("Le montant doit être supérieur à 0", "The amount must be greater than 0"),
            Map.entry("La date est obligatoire", "The date is required"),
            Map.entry("Précisez le libellé d'une charge de type « Autre »", "Enter a label for an “Other” charge"),
            Map.entry("Charge introuvable (id = {0})", "Charge not found (id = {0})"),
            Map.entry("Format d'image non pris en charge : utilisez un fichier PNG, JPEG ou GIF", "Unsupported image format: use a PNG, JPEG or GIF file"),
            Map.entry("Impossible de traiter l'image", "Unable to process the image"),
            Map.entry("Ce fournisseur est lié à des commandes ou des produits. Désactivez-le plutôt que de le supprimer.",
                    "This supplier is linked to purchases or items. Deactivate it instead of deleting it."),
            Map.entry("Un fournisseur possède déjà le matricule fiscal {0}", "A supplier already has tax ID {0}"),
            Map.entry("La catégorie « {0} » existe déjà", "Category “{0}” already exists"),
            Map.entry("Impossible de supprimer : des produits sont rattachés à cette catégorie", "Cannot delete: items belong to this category"),
            Map.entry("La référence « {0} » existe déjà", "Reference “{0}” already exists"),
            Map.entry("Ce produit possède un historique (stock, ventes ou achats). Désactivez-le plutôt que de le supprimer.",
                    "This item has a history (stock, sales or purchases). Deactivate it instead of deleting it."),
            Map.entry("Le mot de passe est obligatoire à la création", "A password is required when creating an account"),
            Map.entry("Vous ne pouvez pas retirer vos propres droits administrateur ni désactiver votre compte",
                    "You cannot remove your own administrator rights or disable your own account"),
            Map.entry("Vous ne pouvez pas désactiver votre propre compte", "You cannot disable your own account"),
            Map.entry("Vous ne pouvez pas supprimer votre propre compte", "You cannot delete your own account"),
            Map.entry("Cet utilisateur a déjà enregistré des opérations (ventes, achats, mouvements). Désactivez son compte plutôt que de le supprimer.",
                    "This user has already recorded transactions (sales, purchases, stock entries). Disable the account instead of deleting it."),
            Map.entry("L'ancien mot de passe est incorrect", "The current password is incorrect"),
            Map.entry("Le nom d'utilisateur « {0} » est déjà utilisé", "User name “{0}” is already taken"),
            Map.entry("L'email « {0} » est déjà utilisé", "Email “{0}” is already in use"),
            Map.entry("Opération impossible : il doit rester au moins un administrateur actif", "Operation not possible: at least one active administrator must remain"),

            // ------------------------------------------------ Validation des formulaires
            Map.entry("Email invalide", "Invalid email"),
            Map.entry("L'achat doit contenir au moins une ligne", "The purchase must contain at least one line"),
            Map.entry("L'ancien mot de passe est obligatoire", "The current password is required"),
            Map.entry("L'email est obligatoire", "Email is required"),
            Map.entry("La catégorie est obligatoire", "Category is required"),
            Map.entry("Le nom de l'article est obligatoire", "Item name is required"),
            Map.entry("Le seuil de quantité doit être positif ou nul", "The quantity threshold must be zero or more"),
            Map.entry("Le code-barres doit contenir 13 chiffres (EAN-13)", "The barcode must have 13 digits (EAN-13)"),
            Map.entry("Code-barres EAN-13 invalide : vérifiez le chiffre de contrôle ({0})", "Invalid EAN-13 barcode: check the check digit ({0})"),
            Map.entry("Le code-barres {0} est déjà utilisé par un autre article", "Barcode {0} is already used by another item"),
            Map.entry("La quantité doit être au moins 1", "Quantity must be at least 1"),
            Map.entry("La quantité est obligatoire", "Quantity is required"),
            Map.entry("La raison sociale est obligatoire", "Company name is required"),
            Map.entry("La valeur de la caractéristique est obligatoire", "The attribute value is required"),
            Map.entry("La vente doit contenir au moins un article", "The sale must contain at least one item"),
            Map.entry("Le fournisseur est obligatoire", "Supplier is required"),
            Map.entry("Le mode de paiement est obligatoire", "Payment method is required"),
            Map.entry("Le mot de passe doit contenir au moins 6 caractères", "The password must contain at least 6 characters"),
            Map.entry("Le mot de passe est obligatoire", "Password is required"),
            Map.entry("Le nom d'utilisateur doit contenir entre 3 et 50 caractères", "The user name must be between 3 and 50 characters"),
            Map.entry("Le nom d'utilisateur est obligatoire", "User name is required"),
            Map.entry("Le nom de l'application est obligatoire", "Application name is required"),
            Map.entry("Le nom de la caractéristique est obligatoire", "The attribute name is required"),
            Map.entry("Le nom de la catégorie est obligatoire", "Category name is required"),
            Map.entry("Le nom est obligatoire", "Last name is required"),
            Map.entry("Le nom ne peut pas dépasser 60 caractères", "The name cannot exceed 60 characters"),
            Map.entry("Le nouveau mot de passe est obligatoire", "The new password is required"),
            Map.entry("Le prix d'achat doit être positif", "The purchase price must be positive"),
            Map.entry("Le prix de vente doit être positif", "The sales price must be positive"),
            Map.entry("Le prix unitaire doit être positif", "The unit price must be positive"),
            Map.entry("Le prix unitaire est obligatoire", "Unit price is required"),
            Map.entry("Le produit est obligatoire", "Item is required"),
            Map.entry("Le prénom est obligatoire", "First name is required"),
            Map.entry("Le rôle est obligatoire", "Role is required"),
            Map.entry("La description ne peut pas dépasser 150 caractères", "The description cannot exceed 150 characters"),
            Map.entry("Matricule fiscal invalide (format attendu : 1234567/A/M/000)", "Invalid tax ID (expected format: 1234567/A/M/000)"),
            Map.entry("Nom d'utilisateur : lettres, chiffres, '.', '_' ou '-' uniquement", "User name: letters, digits, '.', '_' or '-' only"),
            Map.entry("Numéro de téléphone invalide", "Invalid phone number"),
            Map.entry("Devise non prise en charge", "Unsupported currency"),
            Map.entry("Couleur invalide (format attendu : #RRGGBB)", "Invalid colour (expected format: #RRGGBB)"));
}
