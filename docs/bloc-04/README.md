# Bloc 04 · Accueil et publications

## Quel site tourne sur le téléphone ?

Le serveur de la V2 sert index.html sur / et admin/index.html sur /admin/ après authentification. Sans session, il envoie admin/login.html. Les deux interfaces utilisent /api/v1, la même base et les mêmes événements SSE. L’accueil charge style.css, design.css, pwa.css, app.js, pwa.js et pages/content.js. L’espace privé charge admin/style.css, attendance.js, control.js et app.js dans admin/.

Au contrôle, origin/main à 06aa0ec avait fusionné une branche modifiant seulement trois fichiers admin. Le bloc 03 se trouvait à 58a0312 et la préparation Vercel à fbca838. La V2 réutilisait encore la composition de l’accueil original. Le service worker 03 privilégiait systématiquement la copie locale. Le bloc 04 intègre main en conservant les registres et notifications serveur de V2. Les anciens registres locaux de main ne sont pas importés automatiquement. Garder une copie avant toute réinitialisation.

Impossible de déduire depuis GitHub la branche, le dossier ou le port ouverts sur le téléphone. Vérifier dans Termux depuis la copie actuelle.

```bash
pwd
find "$HOME" -name .git -type d -prune 2>/dev/null
git rev-parse --show-toplevel
git remote get-url origin
git status -sb
git branch --show-current
git log -4 --oneline
git fetch origin
git branch -rv
```

## Installation isolée dans Termux

Utiliser le répertoire privé HOME, hors du stockage partagé Android. Ces commandes créent un nouveau dossier. Si ce dossier existe déjà, utiliser la procédure de mise à jour ci-dessous. Une copie isolée a sa propre base de développement vide. Pour conserver une base locale existante, sauvegarder d’abord celle-ci et le dossier uploads sur le téléphone et mettre à jour la copie existante.

```bash
pkg update
pkg install git nodejs-lts
cd "$HOME"
git clone --branch v2/bloc-04 https://github.com/kobekem182-collab/cri-d-espoir-church.git church-bloc04
cd "$HOME/church-bloc04"
node -v
node -e "require('node:sqlite'); console.log('SQLite OK')"
npm ci --ignore-scripts
```

Node 24.14+ avec node:sqlite intégré est nécessaire. Si la version Termux est trop ancienne ou renvoie ERR_UNKNOWN_BUILTIN_MODULE, utiliser un environnement Debian dans Termux avec un Node 24 récent. Ne pas copier node_modules depuis un autre système. Chromium Playwright est nécessaire aux tests automatisés sur Linux uniquement.

```bash
pkg install proot-distro
proot-distro install debian
proot-distro login debian
apt update
apt install -y git curl ca-certificates less
curl -fsSLo /tmp/nvm-install.sh https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh
less /tmp/nvm-install.sh
bash /tmp/nvm-install.sh
. "$HOME/.nvm/nvm.sh"
nvm install 24
```

Dans Debian, reprendre à git clone dans le HOME Debian. Cette alternative n’a pas été vérifiée sur Android.

## Première connexion sur une installation neuve

La configuration locale par défaut suffit. Si nécessaire, créer .env uniquement quand aucun fichier ne préexiste. L’initialisation applique les migrations au démarrage. L’exemple utilise Bash, un mot de passe saisi sans écho et une empreinte temporaire transmise au processus. Aucune valeur privée ne doit être publiée.

```bash
umask 077
if [ ! -e .env ]; then
  printf '%s\n' NODE_ENV=development PORT=3000 HOST=127.0.0.1 PUBLIC_ORIGIN=http://127.0.0.1:3000 DATABASE_PATH=data/church.sqlite > .env
fi
read -r -p 'Identifiant du premier administrateur : ' ADMIN_NAME
read -r -s -p 'Mot de passe personnel (14 à 256 caractères) : ' secret
printf '\n'
ADMIN_PASSWORD_HASH=$(printf '%s' "$secret" | node backend/password.js)
unset secret
if [ -n "$ADMIN_PASSWORD_HASH" ]; then
  ADMIN_NAME="$ADMIN_NAME" ADMIN_PASSWORD_HASH="$ADMIN_PASSWORD_HASH" npm start
fi
unset ADMIN_NAME ADMIN_PASSWORD_HASH
```

Ces variables initialisent seulement le premier compte si la table est vide. Pour les démarrages suivants ou si un compte existe déjà, utiliser uniquement cette commande.

```bash
npm start
```

Garder Termux ouvert. Dans Chrome, ouvrir [le site](http://127.0.0.1:3000/), [l’administration](http://127.0.0.1:3000/admin/) et [la santé du serveur](http://127.0.0.1:3000/api/v1/health). Conserver exactement 127.0.0.1 pour les contrôles d’origine. Un serveur de fichiers ou file:// ne démarre aucune API. Arrêter avec Ctrl+C.

## Mise à jour sans écraser les modifications

Dans la racine Git vérifiée, sauvegarder les données existantes avec npm run backup si le serveur V2 est déjà installé. Copier également le répertoire uploads situé à côté de SQLite. Sur une copie propre seulement, après contrôle du dépôt distant, exécuter les commandes suivantes.

```bash
git status --short
git fetch origin
git switch v2/bloc-04
git pull --ff-only origin v2/bloc-04
git log -3 --oneline
npm ci --ignore-scripts
npm start
```

En cas de modifications locales ou de divergence, garder la copie intacte et utiliser un clone isolé. Le cache 04 active le nouveau worker et recherche en priorité le HTML, le CSS et les scripts sur le réseau. La sortie Vercel emploie une empreinte du contenu. Si l’ancienne version persiste, fermer tous les onglets et la PWA, rouvrir l’adresse en ligne puis actualiser. Si nécessaire, supprimer seulement les fichiers en cache dans Chrome en préservant les données du site et les cookies.

## Parcours de publication

Dans le tableau de bord, choisir Communiqué. Sélectionner Accueil, renseigner au moins un titre et sa description dans une même langue, ajouter les photos puis choisir Publier maintenant et confirmer. Voir sur le site ouvre un autre onglet. Toutes les publications permet de modifier et archiver. Un texte sans traduction utilise la première langue complète. Modifier les horaires via Contenus publics → À propos, dans la langue voulue. Le premier dimanche a un champ séparé. Les légendes du diaporama priment sur le titre et la description par défaut. Retirer une ancienne URL de première photo dans Contenus publics → Accueil pour utiliser celle du diaporama.

Les images sont redimensionnées en JPEG dans le navigateur et stockées hors du site statique. Sauvegarder SQLite et uploads ensemble. Les fichiers retirés restent sur disque pour ne pas détruire une référence existante. Prévoir leur nettoyage après contrôle. Vidéos par URL, lecture intégrée pour MP4 compatible. Les demandes de notification sont enregistrées, l’envoi Push reste manuel et dépend des clés VAPID. Les commentaires sont en attente de modération. Les favoris sont liés à un identifiant aléatoire du navigateur. Les compteurs d’audience ne sont pas disponibles. La date de programmation est saisie en heure de Kinshasa et filtrée côté serveur. Les pages ouvertes revérifient les dates chaque minute. Les événements sont des publications datées. Les demandes de membres restent distinctes des membres validés.

## Vérification reproductible

```bash
npm test
BACKEND_ORIGIN=https://origin.invalid npm run build:vercel
TEST_BUILD=1 CAPTURES=/tmp/bloc04 python tests/browser.py
```

Le domaine réservé .invalid ne sert qu’à compiler les règles de test. Chromium utilise Express local et une base temporaire, sans publier sur Internet. Installer Python Playwright et Chromium selon le workflow GitHub. Aucun mot de passe de production n’est défini.

## API ajoutées et étendues

Les chemins suivants sont relatifs à /api/v1. Les écritures exigent application/json et l’origine PUBLIC_ORIGIN. Les droits sont vérifiés par Express.

| Méthode et chemin | Effet |
|---|---|
| GET /slides | Photos, ordre, titres, descriptions et boutons publics |
| PUT /admin/slides | Remplacement validé de la liste de 1 à 12 images avec les droits de publication, modification et gestion de l’accueil |
| POST /admin/photos | Champ jpeg en base64, accès de création, réponse 201 avec chemin de la photo |
| GET /photos/:id | Image référencée par un contenu visible ou consultée par son déposant |
| GET /admin/overview | Comptages et derniers commentaires selon les permissions |
| GET /publications | Contenus publiés à échéance, épinglés en premier, paramètres page, limit, category, q |
| POST /admin/publications, PUT ou DELETE /admin/publications/:id | Création, modification, archivage par statut et suppression. Le champ details reçoit photos, author, content, date, event, destinations, pinned, comments et notify |
| POST /publications/:id/comments | Texte body en attente de modération |
| POST /publications/:id/favorite | Identifiant aléatoire device et booléen saved |
| POST /publications/:id/share | Enregistrement après partage ou copie du lien |
| PUT /admin/pages/a-propos/:locale | Cinq horaires ordinaires et sixième créneau facultatif pour la Sainte-Cène |

Les événements SSE ne contiennent pas le texte des publications. Les clients relisent les API après une modification. Le service worker ne conserve que les ressources publiques autorisées.

## Fichiers du bloc depuis fbca838

- Site public · index.html, design.css, app.js, pwa.css, pwa.js, sw.js, pages/content.js, pages/a-propos.html et pages/a-propos.js.
- Administration · admin/index.html, admin/app.js, admin/control.js et admin/style.css.
- Serveur · server.js, backend/front.js, backend/migrations/005.sql, backend/pages.js, backend/publications.js, backend/reception.js, backend/routes.js et backend/validation.js.
- Tests et documentation · tests/api.test.js, tests/browser.py, README.md et docs/bloc-04/.

## Captures Chromium sur données isolées

[Accueil mobile](accueil.png) · [Accueil ordinateur](ordinateur.png) · [Administration](administration.png) · [Administration mobile](mobile.png) · [Éditeur](formulaire.png)

[Communiqué et photo](communique.png) · [Titre modifié](modifie.png) · [Après archivage](archive.png)

Résultat local sur Node 24 et Chromium Linux avec tailles mobiles simulées de 360 et 390 pixels et affichage bureau jusqu’à 1440 pixels. Les deux suites npm test ont réussi, ainsi que le test navigateur sur la sortie compilée. Les 73 ressources du cache ne contiennent aucune route privée ni API. Le test a vérifié le téléversement, le décodage de la photo sur le site, le titre modifié sans rechargement, la persistance après redémarrage, le retrait par archivage, un changement de photo et de titre du diaporama, et la mise à jour de l’horaire de Sainte-Cène. Aucun test sur appareil Android physique ou déploiement de production.
