# YBC TFR · Agenda des AM Tech for Retail 2026

Agenda partagé des rendez-vous des AM Yoobic sur Tech for Retail (30 nov. – 1er déc. 2026, Paris Expo, Hall 7.2).

- **Pas de connexion** : l'écran d'accueil propose les 5 prénoms (William, Thibault F, Camille, Luisa, JC). Chacun choisit son profil, qui est retenu sur son téléphone.
- Chacun peut ajouter, modifier et supprimer des rendez-vous. Les changements apparaissent en direct chez tout le monde.
- Les rendez-vous sont stockés dans **Firestore** (Firebase), pas dans ce dépôt public.
- Liens directs par profil : `#william`, `#thibault`, `#camille`, `#luisa`, `#jc`, ou `#tous` pour toute l'équipe.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Page, styles, écran d'accueil |
| `app.js` | Logique : profils, synchronisation Firestore, agenda, formulaire |
| `firebase-config.js` | Configuration du projet Firebase |
| `firestore.rules` | Règles à coller dans la console Firebase |

## Mise en place (une seule fois, ~10 min)

### 1. Créer le projet Firebase
1. Allez sur https://console.firebase.google.com avec votre **compte Gmail personnel** (un compte d'entreprise peut bloquer la création de projet).
2. **Créer un projet**, nommez-le (ex. `ybc-tfr`), désactivez Google Analytics.
3. Sur l'accueil du projet, cliquez sur l'icône **`</>`** (Web), donnez un nom, ne cochez pas Hosting, **Enregistrer l'application**.
4. Copiez le bloc `firebaseConfig` affiché et collez ses valeurs dans `firebase-config.js` à la place des `REMPLACER…`.

### 2. Créer la base et poser les règles
1. **Firestore Database → Créer une base de données**, région Europe (ex. `eur3`), **mode production**.
2. Onglet **Règles** : remplacez le contenu par celui de `firestore.rules`, puis **Publier**.

### 3. Publier le site avec GitHub Pages
1. **Settings → Pages → Source : Deploy from a branch**, branche **`main`**, dossier **`/ (root)`**, **Save**.
2. Le site est en ligne sur **https://g3rm1.github.io/YBC-TFR/** après 1 à 2 minutes.

### 4. Importer les rendez-vous de départ
Ouvrez le site, choisissez un profil : la base étant vide, un encadré propose **Importer un fichier JSON**. Choisissez `rdv-initial.json` (fourni à part, à ne pas commiter).

## À savoir

- Sans connexion, **toute personne qui a le lien** peut voir et modifier les rendez-vous, numéros de téléphone compris. Ne diffusez le lien qu'à l'équipe.
- Le profil choisi est seulement un raccourci d'affichage, pas une sécurité : n'importe qui peut choisir n'importe quel prénom.
- Après le salon, vous pouvez supprimer le projet Firebase pour effacer toutes les données.
