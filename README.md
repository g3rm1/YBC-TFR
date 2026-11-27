# YBC TFR · Agenda des AM Tech for Retail 2026

Agenda partagé des rendez-vous des AM Yoobic sur Tech for Retail (30 nov. – 1er déc. 2026, Paris Expo, Hall 7.2).

- **Accueil** : chacun choisit son prénom (William, Thibault F, Camille, Luisa, Jean-Charles, Anna pour les tests). Pas de connexion.
- **Page AM** : ses rendez-vous en **calendrier** (grille horaire façon Google Agenda, lundi et mardi côte à côte, créneaux approximatifs en haut dans « À caler ») ou en **liste**, le bouton « Ajouter un rendez-vous », et « ‹ Profils » pour revenir à l'accueil.
- **Fiche** : toucher un rendez-vous affiche ses infos (horaire, qui y va, interlocuteurs, numéros cliquables, note). Le bouton « Modifier » ouvre le formulaire, où l'on peut aussi le supprimer.
- **Jean-Charles** : les rendez-vous de toute l'équipe. Les boutons par personne permettent d'en afficher une, deux ou plus à la fois ; « Toute l'équipe » remet tout le monde.
- **Onglet Salon** : concurrents, partenaires, conférences et enseignes.
- **Stockage** : les rendez-vous sont dans un bucket **Scaleway Object Storage**, via une petite fonction Scaleway. Ils ne sont jamais dans ce dépôt public.

## Architecture

```
Site (GitHub Pages)  →  Fonction Scaleway (scaleway/handler.py)  →  Bucket Object Storage (rdv/<id>.json)
```

La fonction garde la clé d'accès Scaleway côté serveur : le site n'en contient aucune.

| Fichier | Rôle |
|---|---|
| `index.html` | Page et styles (direction artistique Yoobic) |
| `config.js` | **Adresse de la fonction Scaleway** (`API_URL`). Vide = mode test sur l'appareil |
| `js/app.js` | Interface : accueil, pages AM, vue d'ensemble, formulaire |
| `js/store.js` | Lecture et écriture des rendez-vous (fonction Scaleway, ou appareil en mode test) |
| `js/data.js` | Équipe, concurrents, partenaires, conférences, enseignes (données publiques) |
| `scaleway/handler.py` | Code de la fonction Scaleway (Python, sans dépendance) |

## Mise en place sur Scaleway (~20 min)

### 1. Bucket
**Object Storage → Créer un bucket** : nom `ybc-tfr-agenda` (ou autre), région **Paris (fr-par)**, visibilité **privée**.

### 2. Clé API
**IAM → Applications → Créer une application** (ex. `agenda-tfr`), puis une **politique** qui lui donne `ObjectStorageFullAccess` sur le projet du bucket. Dans l'application, **Clés API → Générer une clé** : notez l'**Access Key** et la **Secret Key** (affichée une seule fois).

### 3. Fonction
1. **Serverless Functions → Créer un namespace** (région Paris).
2. **Créer une fonction** :
   - Runtime **Python** (3.11 ou plus récent).
   - Code : importez le zip contenant `scaleway/handler.py` à la racine.
   - Handler : `handler.handle`.
   - Confidentialité : **Publique**.
   - Variables d'environnement : `BUCKET` = nom du bucket, `REGION` = `fr-par`, `ALLOWED_ORIGIN` = `https://g3rm1.github.io`.
   - Secrets : `SCW_ACCESS_KEY` et `SCW_SECRET_KEY` = les clés de l'étape 2.
3. Déployez, puis copiez l'**endpoint** de la fonction (ex. `https://xxxx.functions.fnc.fr-par.scw.cloud`).

Vérification : ouvrez `<endpoint>/rdv` dans le navigateur, la réponse doit être `{"items": []}`.

### 4. Brancher le site
Mettez l'endpoint dans `config.js` (`API_URL`), puis poussez sur `main`.

### 5. GitHub Pages
**Settings → Pages → Deploy from a branch**, branche `main`, dossier `/ (root)`. Site : **https://g3rm1.github.io/YBC-TFR/**.

### 6. Rendez-vous de départ
Les rendez-vous ne sont pas dans ce dépôt (il est public). Une fois la fonction en ligne, envoyez-les au bucket : soit avec le lien « Importer des rendez-vous » qui s'affiche tant que l'agenda est vide (fichier `rdv-initial.json`, fourni à part), soit directement :

```bash
curl -X POST "<endpoint>/import" -H "Content-Type: application/json" --data "{\"once\": true, \"items\": $(cat rdv-initial.json)}"
```

Avec `once: true`, l'import ne se fait qu'une seule fois (marqueur `meta/seeded.json`).

## À savoir

- Sans connexion, **toute personne qui a le lien** du site peut voir et modifier les rendez-vous, numéros compris. Ne le diffusez qu'à l'équipe.
- La fonction vérifie chaque rendez-vous (champs connus, tailles limitées, AM existants) et n'accepte que les appels venant de `ALLOWED_ORIGIN` dans un navigateur.
- Pour ajouter une personne : ajoutez-la dans `AMS` (`js/data.js`), dans `AM_IDS` (`scaleway/handler.py`, puis redéployez la fonction) et une couleur `--am-<id>` dans `index.html`.
- Après chaque modification du JavaScript, changez le numéro `?v=…` dans `index.html`, `js/app.js` et `js/store.js` : sinon certains navigateurs gardent l'ancienne version en cache et la page reste vide.
- Après le salon, videz ou supprimez le bucket pour effacer les données.
