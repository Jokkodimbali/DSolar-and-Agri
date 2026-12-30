# D-Solar and Agri

Site public de D-Solar and Agri : catalogue solaire et agricole, demandes de devis, commandes et suivi des clients.

Les produits, les prix, le stock, les ventes, les clients, les paiements et les factures sont gérés dans **D-Solar ERP**, l'application interne. L'administration du site se limite aux réalisations, aux messages et aux paramètres de l'entreprise.

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Liaison avec D-Solar ERP](#liaison-avec-d-solar-erp)
- [Installer sur un ordinateur](#installer-sur-un-ordinateur)
- [Architecture](#architecture)
- [Prérequis](#prérequis)
- [Installation locale](#installation-locale)
- [Variables d'environnement](#variables-denvironnement)
- [Commandes disponibles](#commandes-disponibles)
- [Utilisation](#utilisation)
- [API](#api)
- [Base de données](#base-de-données)
- [Déploiement](#déploiement)
- [Dépannage](#dépannage)

## Fonctionnalités

### Côté client

- Catalogue de produits avec recherche et filtres par catégorie, puissance et prix.
- Fiches produit, documents associés, avis et produits mis en avant.
- Demande de renseignement ou de devis par WhatsApp ou par email depuis les fiches.
- Réalisations de l'entreprise en vidéo.
- Favoris et calculateur solaire.
- Création de compte et connexion JWT.
- Panier et commande sans paiement en ligne : les fiches produit ont les boutons « Ajouter au panier » et « Contacter sur WhatsApp ». Les kits sont vendus sur devis uniquement.
- Tableau de bord, profil, adresses, notifications et suivi des commandes, avec le devis puis la facture de D-Solar ERP en PDF.
- Pages de contact, préambule et informations légales.

### Côté administration

- **Réalisations** : ajout, modification, publication et suppression.
- **Messages** : lecture des messages envoyés depuis la page de contact.
- **Paramètres** : identité et coordonnées de l'entreprise affichées sur le site.

Un compte dont le mot de passe est perdu ne peut pas être récupéré depuis le site.

## Liaison avec D-Solar ERP

| Échange | Sens | Fonctionnement |
| --- | --- | --- |
| Produits, prix, TVA, stock, photos | ERP → site | Tâche `dsolar-catalog-sync` de l'ERP, toutes les 6 heures. Une fiche venue de l'ERP ne se modifie pas sur le site. |
| Commande | Site → ERP | Immédiat. L'ERP contrôle le prix et le stock, retrouve ou crée le client, puis émet un devis pro forma. |
| Statut, devis et facture | ERP → site | Statut relu à l'ouverture de « Mes commandes » et toutes les 10 minutes. Le PDF téléchargé est celui de l'ERP : le devis, puis la facture dès qu'elle est émise. |

- Prix changé ou stock insuffisant dans l'ERP : la commande est refusée (`409`) et le client voit la raison.
- ERP injoignable, ou `ERP_API_URL` / `ERP_SITE_KEY` absentes : la commande est refusée (`503`). Elle n'est jamais gardée sur le site seul, où personne ne la verrait.
- Un devis venu du site ne réserve le stock de l'ERP qu'une fois validé. D'ici là, le site le retire du stock qu'il affiche.

Le contrat technique et les cas de panne sont décrits dans `backend/docs/dsolar-site-sync.md`, dans le dépôt de D-Solar ERP.

## Architecture

```text
apps/
├── frontend/                 Application Vue 3 (SPA)
│   ├── src/components/        Composants réutilisables
│   ├── src/views/             Pages publiques, client et administration
│   ├── src/services/          Appels HTTP vers l'API
│   └── public/logos/          Logo D-Solar and Agri
└── backend/                  API NestJS
    ├── prisma/               Schéma, migrations et seed PostgreSQL
    └── src/modules/          Modules métier (auth, catalogue, commandes…)
```

| Couche | Technologies |
| --- | --- |
| Frontend | Vue 3, Vite, TypeScript, Vue Router, Pinia, Tailwind CSS, Axios |
| Backend | NestJS, TypeScript, Prisma ORM, PostgreSQL |
| Authentification | JWT avec jetons d'accès et de rafraîchissement, mots de passe hachés avec Argon2 |
| Médias | Cloudinary |
| Notifications | Dans l'application, par email (Brevo) et par SMS (Twilio, optionnel) |
| Déploiement | GitHub Actions, LWS/PM2 pour l'API et FTP LWS pour le frontend |

## Installer sur un ordinateur

D-Solar and Agri peut être installée comme une application de bureau depuis son site sécurisé, sans installer Node.js ni PostgreSQL sur l'ordinateur. L'application installée utilise le même compte et les mêmes données que le site. Une connexion Internet reste nécessaire pour le catalogue, les commandes et les autres fonctions reliées à l'API.

- **Google Chrome ou Microsoft Edge (Windows, macOS, Linux)** : ouvrez [www.d-solarandagri.com](https://www.d-solarandagri.com), puis choisissez **Installer l’application** dans la navigation du site. Si le bouton n'apparaît pas, utilisez l'icône d'installation de la barre d'adresse ou le menu du navigateur.
- **Microsoft Edge** : le menu **Applications → Installer ce site en tant qu’application** propose également l'installation.
- **Après installation** : ouvrez D-Solar and Agri depuis le menu Démarrer, le Dock ou le lanceur d'applications. Pour supprimer l'application, utilisez le menu de l'application ou celui du navigateur.

La version installée s'ouvre dans sa propre fenêtre. Hors connexion, elle affiche une page qui indique clairement qu'Internet est nécessaire ; le catalogue, les commandes et les données ne sont pas disponibles hors connexion.

## Prérequis

- Node.js **20.11 ou supérieur**
- npm **10 ou supérieur**
- PostgreSQL 16 ou une base PostgreSQL compatible
- Une instance de D-Solar ERP pour enregistrer des commandes
- Un compte Cloudinary pour les photos et vidéos
- Un compte Brevo pour les emails, et Twilio pour les SMS, si ces envois sont activés

## Installation locale

### 1. Installer les dépendances

```bash
git clone <url-du-depot>
cd d_solarandagri
npm install
```

### 2. Configurer les variables d'environnement

```bash
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env
```

Modifiez au minimum `DATABASE_URL`, `JWT_ACCESS_SECRET` et `JWT_REFRESH_SECRET` dans `apps/backend/.env`. Ne versionnez jamais ce fichier.

### 3. Préparer la base de données

Avec une base PostgreSQL locale démarrée :

```bash
npm --workspace apps/backend run prisma:migrate
npm --workspace apps/backend run prisma:seed
```

La commande de seed crée ou met à jour le compte administrateur à partir des variables `SUPERADMIN_*`. `SUPERADMIN_PASSWORD` doit compter au moins 12 caractères. C'est aussi le moyen de changer ce mot de passe ; reportez-le alors dans `DSOLAR_SITE_ADMIN_PASSWORD`, du côté de l'ERP, sinon le catalogue ne se synchronise plus.

### 4. Démarrer l'application

Ouvrez deux terminaux à la racine du projet :

```bash
# Terminal 1 : API NestJS sur http://localhost:3000
npm run dev:backend

# Terminal 2 : application Vue sur http://localhost:5173
npm run dev:frontend
```

En développement, Vite transfère automatiquement les requêtes commençant par `/api` vers `http://localhost:3000`. Le frontend peut donc utiliser `/api` sans configuration supplémentaire.

## Variables d'environnement

### Backend — `apps/backend/.env`

| Variable | Requise | Description |
| --- | --- | --- |
| `PORT` | Non | Port de l'API. Valeur locale habituelle : `3000`. |
| `DATABASE_URL` | Oui | URL de connexion PostgreSQL. |
| `JWT_ACCESS_SECRET` | Oui | Secret du jeton d'accès JWT. |
| `JWT_REFRESH_SECRET` | Oui | Secret du jeton de rafraîchissement JWT. |
| `JWT_ACCESS_EXPIRES_IN` | Non | Durée du jeton d'accès, par exemple `15m`. |
| `JWT_REFRESH_EXPIRES_IN` | Non | Durée du jeton de rafraîchissement, par exemple `7d`. |
| `SUPERADMIN_*` | Pour le seed | Identifiants et profil du compte administrateur. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Selon usage | Téléversement sécurisé de médias. |
| `ERP_API_URL` | Pour les commandes | Adresse de l'API D-Solar ERP, terminée par `/api/v1`. |
| `ERP_SITE_KEY` | Pour les commandes | Même valeur que `SITE_API_KEY` dans l'ERP (32 caractères au moins). |
| `EMAIL_API_KEY`, `EMAIL_FROM` | Pour les emails | Clé Brevo et adresse d'expédition. Sans elles, aucun email ne part. |
| `ADMIN_NOTIFICATION_EMAIL` | Recommandée | Adresse qui reçoit les nouvelles commandes et les messages de contact. |
| `FRONTEND_URL`, `CORS_ORIGINS` | Selon usage | Autres adresses autorisées à appeler l'API (plusieurs, séparées par des virgules, dans `CORS_ORIGINS`). `d-solarandagri.com` l'est déjà. |
| `TRUST_PROXY_HOPS` | Non | Nombre de proxys devant l'API. Valeur par défaut : `1`. |
| `TWILIO_*` | Selon usage | Envoi et suivi de notifications SMS. |

### Frontend — `apps/frontend/.env`

| Variable | Description |
| --- | --- |
| `VITE_API_BASE_URL` | Base de l'API. Utilisez `/api` en local avec le proxy Vite, ou l'URL publique complète en production. |
| `VITE_CLOUDINARY_*` | Non utilisées : l'envoi des fichiers passe par une signature fournie par l'API. |

> Les variables préfixées par `VITE_` sont intégrées au navigateur. N'y placez jamais de clé secrète.

## Commandes disponibles

| Commande | Rôle |
| --- | --- |
| `npm run dev:frontend` | Lance Vite en développement. |
| `npm run dev:backend` | Lance NestJS en mode watch. |
| `npm run build` | Compile le backend puis le frontend. |
| `npm run build:frontend` | Vérifie TypeScript et génère `apps/frontend/dist`. |
| `npm run build:backend` | Génère Prisma puis compile NestJS. |
| `npm run start` | Démarre le backend compilé. |
| `TEST_DATABASE_URL=… npm test -w apps/backend` | Lance les tests du backend. La base indiquée est **effacée** ; son nom doit finir par `_test`. |
| `npm run migrate:deploy` | Applique les migrations Prisma prévues pour un environnement de déploiement. |
| `npm run docker:build:backend` | Construit l'image Docker du backend. |
| `npm --workspace apps/backend run prisma:generate` | Régénère le client Prisma. |
| `npm --workspace apps/backend run prisma:seed` | Crée ou actualise le superadministrateur. |

## Utilisation

### Accès publics

| URL | Contenu |
| --- | --- |
| `/` | Accueil et calculateur solaire |
| `/products` | Catalogue |
| `/products/:id` | Détail d'un produit |
| `/realisations` | Réalisations de l'entreprise |
| `/preambule` | Présentation de l'entreprise |
| `/contact` | Contact |
| `/login`, `/register` | Authentification |

### Espaces protégés

| URL | Accès |
| --- | --- |
| `/dashboard`, `/cart`, `/orders`, `/profile`, `/favorites`, `/notifications` | Client connecté |
| `/admin/realisations`, `/admin/contact`, `/admin/settings` | Administrateur uniquement |

Les jetons sont ajoutés automatiquement aux requêtes par Axios. En cas d'expiration du jeton d'accès, le frontend tente un rafraîchissement de session ; si celui-ci échoue, l'utilisateur est renvoyé vers la connexion.

## API

L'API est servie sous le préfixe `/api`. Le point de santé est disponible sans authentification :

```bash
curl http://localhost:3000/api/health
```

| Domaine | Endpoints principaux |
| --- | --- |
| Authentification | `POST /api/auth/register`, `/login`, `/refresh`, `/logout` |
| Produits | `GET /api/products`, `/api/products/:id`, `/api/products/categories` ; écriture réservée à l'ERP via `PUT /api/products/integrations/erp/:id` |
| Commandes | `GET /api/orders/mine`, `POST /api/orders`, `GET /api/orders/:id/document` (devis ou facture en PDF) |
| Compte | `GET/PATCH /api/users/me`, `PATCH /api/users/me/addresses` |
| Réalisations | `GET /api/realisations` ; gestion admin sous `/api/realisations` |
| Avis | `GET /api/reviews/highlights`, `GET/POST /api/reviews/product/:productId` |
| Notifications | `GET /api/notifications/mine`, `PATCH /api/notifications/:id/read` |
| Entreprise | `GET /api/settings/company`, `PATCH /api/settings/company` (admin) |
| Contact | `POST /api/contact` ; lecture admin via `GET /api/contact` |

Les routes administratives et les routes client marquées comme protégées exigent un en-tête `Authorization: Bearer <accessToken>`.

## Base de données

Prisma gère les migrations et les principaux modèles :

- `User` : comptes, rôles et adresses.
- `Product` et `ProductCategoryOption` : copie du catalogue de l'ERP.
- `Order` : commandes, avec leur référence, leur devis et leur facture dans l'ERP.
- `Realisation`, `Review`, `Contact` et `NotificationLog` : réalisations, avis, messages et notifications.
- `CompanySettings` : identité et coordonnées affichées sur le site.
- `PaymentTransaction` et `PasswordResetToken` : anciennes tables, conservées mais plus utilisées.

Pour créer une migration en développement :

```bash
npm --workspace apps/backend run prisma:migrate -- --name description_de_la_migration
```

N'éditez pas manuellement les fichiers présents dans `apps/backend/prisma/migrations` après leur application en production.

## Déploiement

Le workflow GitHub Actions (`.github/workflows/ci.yml`) s'exécute sur les branches `main` et `master` :

1. Installation des dépendances et audit npm des dépendances de production.
2. Compilation du backend et du frontend, puis tests du backend sur une base PostgreSQL jetable.
3. Construction de l'image Docker du backend.
4. Si les secrets LWS sont configurés, application des migrations puis redémarrage de l'API avec PM2.
5. Si les secrets FTP LWS sont configurés, génération puis transfert du frontend.

Avant un déploiement, vérifiez :

- que les secrets de production sont renseignés dans l'environnement d'hébergement ;
- que `VITE_API_BASE_URL` pointe vers l'API publique attendue ;
- que l'adresse du site est autorisée à appeler l'API (`FRONTEND_URL` ou `CORS_ORIGINS`) si ce n'est pas `d-solarandagri.com` ;
- que les migrations sont prêtes et qu'une sauvegarde de la base existe ;
- que `ERP_API_URL` et `ERP_SITE_KEY` sont définies, et que la version de l'ERP qui reçoit les commandes est déjà en ligne ;
- que les identifiants Cloudinary, Brevo et Twilio sont ceux de production.

## Dépannage

### Le login retourne `404` sur `localhost:5173/api/auth/login`

Vérifiez que le backend fonctionne sur le port `3000`, puis redémarrez Vite. La configuration Vite contient un proxy `/api` vers `http://localhost:3000`.

### Le frontend ne peut pas joindre l'API en production

Contrôlez `VITE_API_BASE_URL` au moment du build : les variables Vite sont remplacées pendant la compilation. Recompilez et redéployez le frontend après toute modification.

### Une commande est refusée avec « D-Solar ERP ne répond pas »

Vérifiez `ERP_API_URL`, puis que `ERP_SITE_KEY` est identique à `SITE_API_KEY` dans l'ERP et que `SITE_ACTOR_EMAIL` y désigne un administrateur actif. Le journal de l'API indique la réponse reçue.

### Prisma ne se connecte pas

Vérifiez `DATABASE_URL`, la disponibilité de PostgreSQL et l'accès réseau. Après une modification du schéma, exécutez les migrations puis `prisma:generate`.

### Le logo ou le nom précédent apparaît encore

Videz le cache du navigateur et redéployez le frontend. Le logo de référence est `apps/frontend/public/logos/d-solar-and-agri.svg`.

## Bonnes pratiques

- Ne commitez pas les fichiers `.env`, les clés privées ni les jetons d'API.
- Remplacez toutes les valeurs d'exemple avant la production.
- Utilisez des secrets JWT différents et longs pour chaque environnement.
- Exécutez `npm run build` avant de pousser une modification importante.
- Mettez à jour cette documentation lorsque vous ajoutez une intégration, une variable ou une route publique.
