# YBC TFR · Agenda des AM Tech for Retail 2026

Agenda partagé des rendez-vous des AM Yoobic sur Tech for Retail (30 nov. – 1er déc. 2026, Paris Expo, Hall 7.2).

- Connexion **Google SSO réservée aux comptes `@yoobic.com`**, vérifiée dans le navigateur **et** côté serveur par les règles Firestore.
- Rendez-vous, interlocuteurs et numéros stockés dans **Firestore**. Ils ne sont **jamais** dans ce dépôt, qui est public.
- Chaque personne connectée peut ajouter, modifier et supprimer des rendez-vous. Les changements apparaissent en direct chez tout le monde.
- Vues par AM : `#william`, `#thibault`, `#camille`, `#luisa`, `#jc` (ex. `…/YBC-TFR/#camille`).

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Page, styles, écran de connexion |
| `app.js` | Logique : connexion, synchronisation Firestore, agenda, formulaire |
| `firebase-config.js` | Configuration du projet Firebase et domaine autorisé |
| `firestore.rules` | Règles de sécurité à coller dans la console Firebase |

## Mise en place (une seule fois, ~15 min)

### 1. Créer le projet Firebase
1. Allez sur https://console.firebase.google.com, de préférence avec votre compte Google Yoobic, puis **Ajouter un projet** (ex. `ybc-tfr`). Google Analytics n'est pas nécessaire.
2. Dans le projet : **⚙ Paramètres du projet → Vos applications → `</>` (Web)**. Donnez un nom, ne cochez pas Hosting, validez.
3. Copiez l'objet `firebaseConfig` affiché et collez ses valeurs dans `firebase-config.js` à la place des `REMPLACER…`.

### 2. Activer la connexion Google
1. **Authentication → Commencer → Sign-in method → Google → Activer**, choisissez l'e-mail d'assistance, enregistrez.
2. **Authentication → Settings → Domaines autorisés → Ajouter un domaine** : `g3rm1.github.io`.

### 3. Créer la base et poser les règles
1. **Firestore Database → Créer une base de données**, mode **production**, région Europe (ex. `eur3`).
2. Onglet **Règles** : remplacez le contenu par celui de `firestore.rules`, puis **Publier**.

### 4. Publier le site avec GitHub Pages
1. Sur GitHub : **Settings → Pages → Build and deployment → Source : Deploy from a branch**.
2. Branche **`main`**, dossier **`/ (root)`**, **Save**.
3. Après 1 à 2 minutes, le site est en ligne sur **https://g3rm1.github.io/YBC-TFR/**.

### 5. Importer les rendez-vous de départ
1. Connectez-vous sur le site avec votre compte Yoobic.
2. La base étant vide, un encadré propose **Importer un fichier JSON** : choisissez `rdv-initial.json` (fourni à part, à ne pas commiter).

## Sécurité, à savoir

- Le code est public, les données non : sans compte `@yoobic.com` vérifié, Firestore refuse toute lecture et écriture.
- Les valeurs de `firebase-config.js` ne sont pas secrètes, c'est normal qu'elles soient dans le dépôt. Pour aller plus loin, restreignez la clé API au domaine `g3rm1.github.io` dans Google Cloud Console → API et services → Identifiants.
- Pour changer de domaine autorisé, modifiez `ALLOWED_DOMAIN` dans `firebase-config.js` **et** l'expression dans `firestore.rules`, puis republiez les règles.
- Tout compte `@yoobic.com` peut modifier ou supprimer n'importe quel rendez-vous. Chaque modification enregistre l'e-mail de son auteur (`createdBy`, `updatedBy`).
