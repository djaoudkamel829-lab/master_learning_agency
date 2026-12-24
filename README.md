# MASTER LEARNING AGENCY

Site web professionnel avec espace client, catalogue de services entièrement administrable et tableau de bord de gestion sécurisé.

## Démarrage rapide (Windows)

Double-cliquez sur **`Lancer le site.bat`** à la racine du projet, ou exécutez dans un terminal :

```powershell
node server/index.js
```

Puis ouvrez `http://localhost:3080`.

## Accès administrateur initial

- **URL de connexion** : `http://localhost:3080/connexion`
- **E-mail** : `admin@masterlearning.agency`
- **Mot de passe initial** : `MLA@2026!Admin`

> Dès votre première connexion, rendez-vous dans **Sécurité & journaux** pour définir votre propre adresse e-mail et un mot de passe personnel.

Vous pouvez également définir vos propres identifiants avant la première initialisation de la base via les variables d'environnement `ADMIN_EMAIL` et `ADMIN_PASSWORD`.

## Fonctionnalités incluses

### Site public & espace client
- Page d'accueil modulable (bannière, chiffres clés, pôles, prestations phares, méthode, témoignages, FAQ).
- Catalogue complet avec recherche, filtre par catégorie et par format.
- Fiche détaillée de chaque service avec **demande directe en ligne**.
- Création de compte client (`/inscription`) et tableau de bord personnel (`/espace-client`) pour suivre les demandes, devis et réponses de l'agence.
- Pages À propos, Contact (formulaire relié à l'admin) et Mentions légales.

### Espace administrateur (`/admin`)
- **Tableau de bord** : vues (30 jours), visiteurs uniques, demandes reçues, chiffre d'affaires confirmé, taux de conversion, graphiques d'évolution et répartition par statut.
- **Services & formations** : ajout, modification, suppression, import de photos sécurisé (JPG/PNG/WebP), gestion des prix (`Sur devis`, `Prix fixe`, `À partir de`), objectifs, modules, visibilité et mise en avant.
- **Catégories** : CRUD complet.
- **Demandes clients** : filtres, mise à jour de statut, devis, réponse visible par le client, notes privées et export CSV.
- **Comptes clients** : recherche, suspension/réactivation, réinitialisation de mot de passe, suppression.
- **Messages de contact** : lecture, archivage, suppression.
- **Contenu & FAQ** : édition complète des textes, photos, chiffres clés, témoignages et FAQ.
- **Paramètres du site** : nom, logo, devise, affichage des prix, coordonnées, WhatsApp, réseaux sociaux, mentions légales.
- **Sécurité & journaux** : changement d'identifiants, révocation des autres sessions actives, ajout d'administrateurs et journal d'audit complet.

## Reconstruction du frontend (après modification du code client)

```powershell
cd client
npm run build
```

Les fichiers compilés sont servis directement par le serveur Node.js depuis `client/dist`.

## Stockage des données

- Base de données SQLite : `data/mla.sqlite`
- Images importées : `uploads/`

Pensez à sauvegarder régulièrement les dossiers `data/` et `uploads/`.
