# Mission 05 · Partie 1 sur 3

Branche `v2/mission-05-1`, depuis le bloc 04 à `da080c0`. Même serveur, origine, base et PWA. Aucun identifiant de production fourni.

## Mettre à jour la copie Termux existante

Sur le téléphone, arrêter npm start avec Ctrl+C. Depuis le même dossier que le bloc 04, contrôler la copie, les versions et la présence des deux modules intégrés.

```bash
cd "$HOME/cri-d-espoir-church"
git remote get-url origin
git status --short
git branch --show-current
node -v
node -e "require('node:sqlite'); console.log(typeof require('node:crypto').argon2)"
```

Le dépôt attendu est kobekem182-collab/cri-d-espoir-church. Node 24.14+ avec SQLite et Argon2 doit afficher function. Si Git liste des modifications, les conserver et résoudre leur intégration avant de changer de branche. Ne pas effacer le dossier data. Pour la configuration standard du bloc 04, sauvegarder la base et les images dans le stockage privé de Termux.

```bash
umask 077
npm run backup
if [ -d data/uploads ]; then
  cp -a data/uploads "$HOME/church-photos-$(date +%Y%m%d-%H%M%S)"
fi
```

Vérifier que la sauvegarde a réussi. Si DATABASE_PATH a été personnalisé, le dossier uploads est à côté de cette base. Les sauvegardes contiennent des données personnelles. Les conserver hors de GitHub.

```bash
git fetch origin
git switch v2/mission-05-1
git pull --ff-only origin v2/mission-05-1
git log -3 --oneline
npm ci --ignore-scripts
npm start
```

Arrêter à la première erreur. Sur la copie existante, les tables et les programmes sont initialisés une seule fois au démarrage par la migration additive 006. Conserver exactement l’origine locale du bloc 04.

- Accueil http://127.0.0.1:3000/
- Programmes http://127.0.0.1:3000/pages/evenements.html
- Rendez-vous http://127.0.0.1:3000/pages/notre-pasteur.html#pastor-services
- Contact http://127.0.0.1:3000/pages/contact.html
- Administration http://127.0.0.1:3000/admin/
- Diagnostic http://127.0.0.1:3000/api/v1/health

Dans Chrome sur le téléphone, garder Termux actif et rouvrir la PWA avec le serveur en ligne. Le service worker local 05-1 remplace le cache précédent. La construction Vercel utilise une empreinte des fichiers. Ne pas réinstaller la PWA ni supprimer les données du navigateur. Les nouveaux fichiers statiques sont disponibles hors ligne. Les écritures, rendez-vous, messages, programmes à jour et carte en ligne nécessitent une connexion au serveur ou au fournisseur concerné.

## Premier accès privé

Si la base contient déjà un administrateur, se connecter normalement. Les anciennes empreintes scrypt passent à Argon2id à la prochaine authentification réussie. L’identifiant reste unique. Le nom d’affichage se change dans Paramètres et langues, sans modifier l’identité enregistrée dans l’historique.

Sur une base sans aucun compte, arrêter le serveur puis exécuter ce bloc dans Bash depuis la racine. Choisir soi-même le secret, sans l’envoyer dans la conversation. Les variables d’initialisation sont limitées au sous-processus. Ne pas enregistrer le mot de passe dans un fichier de code.

```bash
(
  read -r -p 'Identifiant du propriétaire : ' ADMIN_NAME
  read -r -s -p 'Mot de passe privé de 14 à 256 caractères : ' secret
  printf '\n'
  ADMIN_PASSWORD_HASH=$(printf '%s' "$secret" | node backend/password.js) || exit 1
  unset secret
  export ADMIN_NAME ADMIN_PASSWORD_HASH
  npm start
)
```

Les démarrages suivants utilisent simplement npm start. Les sessions restent contrôlées côté serveur, avec expiration et contrôle des permissions. En production, configurer HTTPS, PUBLIC_ORIGIN, le proxy et le stockage persistant comme décrit dans [le guide d’hébergement](../vercel/README.md).

## Guide administratif

- **Événements** gère les programmes, leurs traductions, photos, dates, récurrences, intervenants, inscriptions et Zoom. La première image sert d’affiche. Dans Modifier, choisir Archivé puis enregistrer pour retirer un programme. La suppression exige son archivage préalable et une permission dédiée. Les publications événementielles du bloc 04 restent disponibles séparément.
- **Rappels** indique le nombre de minutes avant le début. Un rappel apparaît sur le tableau de bord ouvert, actualisé toutes les minutes. Zéro désactive le rappel. Aucun envoi automatique de courriel, de SMS ou de notification Push.
- **Horaires des cultes** enregistre un calendrier unique dans page_content. Les valeurs communes sont relues par l’accueil, À propos, Contact et Événements. Le premier dimanche remplace les trois cultes. Son créneau est laissé vide jusqu’à confirmation. Heures locales Africa/Kinshasa, UTC+1.
- **Contacts** permet de lire et traiter les messages. **Rendez-vous pastoraux** permet d’accepter, de refuser ou de reporter une demande. Le report nécessite une date future. Les décisions restent internes et doivent être communiquées à la personne par un responsable. Les demandes closes sont purgées après 90 jours. Les demandes ouvertes restent à traiter.
- **Implantations** permet de confirmer un pays ou de publier une note. Seul le siège en RDC est initialement confirmé. Les points sont des repères nationaux. Les lignes illustrent la vision internationale et ne prouvent aucune présence officielle. Le globe utilise une projection orthographique sur Canvas, manipulable au toucher, avec liste de repli. Les contours simplifiés proviennent de [Natural Earth, domaine public](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/).
- **Contenus publics** propose les champs institutionnels et pastoraux, ainsi que GENÈSE. Les rubriques sans source restent à renseigner. Les programmes initiaux reprennent les descriptions du propriétaire. Aucun calendrier précis ni réunion Zoom n’a été inventé.
- **Médias** conserve la chaîne YouTube officielle. Podcasts et rediffusions utilisent les publications existantes de leurs catégories. Les flux en direct et les statistiques d’audience ne sont pas configurés.
- La carte Google Maps utilise la recherche par adresse du siège et le bouton d’itinéraire. La position exacte et le marqueur sur mesure restent à valider avec des coordonnées GPS officielles. Seul YouTube est lié comme réseau officiel vérifié dans les informations fournies.

## API

Préfixe /api/v1. Toutes les écritures utilisent JSON et vérifient l’origine. Les routes administratives requièrent une session.

| Route | Utilisation |
|---|---|
| GET /programs | Programmes publiés et prochaine occurrence, avec état et dates calculés côté serveur |
| GET, POST /admin/programs | Liste privée et création |
| PUT, DELETE /admin/programs/:id | Modification, publication, archivage et suppression après archivage |
| POST /inbox/:area | Réception publique limitée en fréquence pour mailbox, appointments ou programs |
| GET /admin/inbox/:area?page=1 | Demandes privées par permission, 20 éléments et une ligne de détection de la page suivante |
| PATCH /admin/inbox/:area/:id | Décision, avec replacement en heure de Kinshasa pour un report |
| GET /locations et PUT /admin/locations/:code | Consultation publique et modification autorisée du statut |
| PUT /admin/profile | Nom d’affichage du compte connecté |
| GET /pages/:page et PUT /admin/pages/:page/:locale | Textes, rubriques et horaires |

Les événements récurrents conservent une date de référence. Le serveur calcule la prochaine occurrence à partir du jour d’origine et borne les fins de mois au dernier jour disponible. Les programmes sans date restent dans Dates à confirmer. Les récurrences n’archivent pas individuellement toutes les occurrences passées.

## Reproduire les vérifications Linux

```bash
npm test
BACKEND_ORIGIN=https://origin.invalid npm run build:vercel
TEST_BUILD=1 CHROMIUM_PATH=/usr/bin/chromium python tests/browser.py
TEST_BUILD=1 CHROMIUM_PATH=/usr/bin/chromium python tests/community.py
```

Python Playwright et Chromium sont requis pour les deux derniers tests. Le domaine réservé .invalid sert uniquement à compiler les règles de routage. Le serveur de test utilise Express local, une base temporaire et des comptes aléatoires. Les services externes ne sont pas sollicités.

## Résultats et captures

Les deux suites npm test et les parcours browser.py et community.py ont réussi localement. La sortie compilée contient 83 ressources publiques. La comparaison pixel par pixel de la première vue de l’accueil avec le bloc 04 ne signale aucune différence aux deux tailles de référence. Le calendrier et les médias sont plus bas dans la page.

Les 15 pages secondaires ont été ouvertes à 390 et 1366 pixels. La sélection FR, EN, ZH et HI, la largeur mobile, le décodage des photos et les erreurs JavaScript ont été contrôlés. Ces contrôles ne constituent pas une relecture linguistique exhaustive des anciens textes. L’éditeur de programmes a aussi été contrôlé à 360 pixels.

Le test envoie un message et une demande de rendez-vous, les traite depuis l’administration, crée un programme avec une image, vérifie sa visibilité publique et transmet une inscription. Il teste aussi le globe et la modification du statut d’une implantation dans la base temporaire. Les boutons externes ont été vérifiés par leur destination, sans appel, SMS ni message réel. Aucun test sur le téléphone physique ou sur un serveur public.

- [Accueil mobile](accueil.png) · [Accueil ordinateur](ordinateur.png)
- [À propos](a-propos.png) · [Pasteur](notre-pasteur.png) · [Pasteur bureau](notre-pasteur-bureau.png) · [GENÈSE](genese.png)
- [Contact](contact.png) · [Contact bureau](contact-bureau.png) · [Globe](globe.png)
- [Événements](evenements.png) · [Événements bureau](evenements-bureau.png) · [Inscriptions](inscription.png)
- [Jeunesse](jeunesse.png) · [Bibliothèque](bibliotheque.png) · [Boutique](boutique.png) · [Dons](dons.png)
- [Médias](medias.png) · [Radio](radio.png) · [Télévision](television.png) · [Podcasts](podcasts.png) · [Rediffusions](rediffusions.png)
- [Connexion](connexion.png) · [Administration mobile](admin-mobile.png) · [Création de programme](administration.png) · [Rendez-vous](appointments.png) · [Messages](mailbox.png)

## Fichiers modifiés depuis da080c0

- M	.github/workflows/validation.yml
- M	admin/app.js
- M	admin/control.js
- M	admin/index.html
- M	admin/style.css
- M	backend/auth.js
- A	backend/community.js
- M	backend/database.js
- M	backend/front.js
- A	backend/migrations/006.sql
- M	backend/pages.js
- M	backend/password.js
- M	backend/routes.js
- R100	images/couple-pastoral.jpeg	images/Couple-pastoral.jpeg
- M	index.html
- M	pages/a-propos.html
- M	pages/bibliotheque.html
- M	pages/boutique.html
- A	pages/community.js
- M	pages/contact.html
- M	pages/content.js
- M	pages/dons.html
- A	pages/edition.css
- A	pages/evenements.html
- A	pages/genese.html
- A	pages/globe.js
- M	pages/inscription.html
- M	pages/jeunesse.html
- A	pages/land.js
- M	pages/medias.html
- M	pages/notre-pasteur.html
- M	pages/notre-pasteur.js
- A	pages/podcasts.html
- A	pages/radio.html
- A	pages/rediffusions.html
- A	pages/television.html
- M	pwa.js
- M	scripts/vercel-build.js
- M	sw.js
- M	tests/api.test.js
- A	tests/community.py

- README.md et docs/mission-05-1/ pour le guide et les captures.
