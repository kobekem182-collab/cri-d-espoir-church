# Mission 05 · 2/3

Branche v2/mission-05-2, suite de 53afa10. Un serveur Node 24.14+ avec SQLite et Argon2 dessert le public et l’administration. Migration additive 007 au lancement. Aucun mot de passe ou compte de production ajouté.

## Android et Termux

Arrêter le serveur avec Ctrl+C. Vérifier que la copie est bien celle du dépôt officiel, que le statut est propre et que la commande Node affiche function.

```bash
cd "$HOME/cri-d-espoir-church"
git remote get-url origin
git status --short
git branch --show-current
node -v
node -e "require('node:sqlite'); console.log(typeof require('node:crypto').argon2)"
```

Conserver les changements locaux avant de changer de branche. Pour la base existante par défaut, sauvegarder serveur arrêté. En cas de DATABASE_PATH personnalisé, adapter le chemin ci-dessous. Conserver hors Git un exemplaire chiffré sur un autre support.

```bash
umask 077
if [ -f data/church.sqlite ]; then
  npm run backup && cp -a data "$HOME/church-$(date +%Y%m%d-%H%M%S)"
fi
```

Après vérification de la copie, depuis le même répertoire :

```bash
git fetch origin &&
git switch v2/mission-05-2 &&
git pull --ff-only origin v2/mission-05-2 &&
git log -2 --oneline &&
npm ci --ignore-scripts &&
npm start
```

Dans Chrome sur le téléphone hébergeant Termux, saisir directement les adresses. Ne pas utiliser le lecteur de liens du cloud.

- http://127.0.0.1:3000/
- http://127.0.0.1:3000/admin/
- http://127.0.0.1:3000/pages/podcasts.html
- http://127.0.0.1:3000/pages/television.html

Garder Termux actif, revenir sur la même origine que la PWA installée et rouvrir celle-ci en ligne pour actualiser son cache. Une installation sur un autre domaine doit être mise à jour sur son serveur. Si aucun administrateur n’existe, suivre la [procédure privée de la partie 1](../mission-05-1/README.md). Les rôles pastoral et médias ont accès à la radio, médias à la TV, publications à la modération. Le super-administrateur dispose de ces trois permissions.

## Mode opératoire

1. Dans Médias → Radio · Studio, saisir le titre, le thème et les informations utiles. Sélectionner le micro puis relancer son test après changement. Vérifier la jauge. Le titre est requis. Garder l’onglet visible, le téléphone en charge et l’écran éveillé.
2. Pour conserver une rediffusion, informer les intervenants, obtenir leur accord puis cocher la case avant de démarrer. Sans accord, aucun son n’est écrit sur disque. Le bouton d’enregistrement suspend et reprend la capture dans le même fichier, sans les pauses.
3. Démarrer le direct. Le voyant dépend des premiers paquets. Sur une seconde session de la même origine, ouvrir Podcasts et toucher Écouter le direct. Les compteurs mesurent les connexions ouvertes et les démarrages du lecteur, pas des personnes uniques.
4. Confirmer l’arrêt. Le serveur finalise le WAV dans le dossier broadcasts voisin de la base. Contrôler le lecteur de l’historique, puis Publier. Après une interruption, vérifier les éventuels fragments avant toute publication. Archiver avant de supprimer. L’import court décode le premier canal en mémoire dans le navigateur, limite de 32 Mio compressés, à éviter pour les longs fichiers.
5. Les brouillons conservent la fiche. Démarrer une émission crée un nouvel historique. La date de fiche est informative. Les publications éditoriales programmées restent gérées par le formulaire Publications. Les vidéos éditoriales utilisent une URL. Les favoris sont liés au navigateur par un identifiant aléatoire, sans synchronisation entre comptes. Les commentaires sont soumis à validation.

## Héberger et sauvegarder

Une instance Express persistante unique avec disque durable est indispensable. Exposer public, administration et API sous la même origine HTTPS, avec NODE_ENV=production, PUBLIC_ORIGIN égal à cette origine sans barre finale, TRUSTED_PROXY limité au proxy de confiance et PORT adapté. Configurer le proxy pour transmettre le protocole HTTPS, sans mise en tampon ni compression du flux /api/v1/broadcasts/listen/ et des événements SSE. Prévoir les connexions longues. Le build statique Vercel seul ne relaie pas la radio. Aucun déploiement public testé. 127.0.0.1 désigne chaque appareil individuellement.

AudioWorklet → mono 16 kHz compandé μ-law → POST JSON ordonnés avec nouvelle tentative → relais HTTP continu → Web Audio. Environ 128 kbit/s par auditeur hors surcoût, soit 57,6 Mo/h chacun. Envoi en base64 autour de 171 kbit/s plus HTTP. Une seule antenne, RADIO_MAX_LISTENERS par défaut 40, sans essai de charge. Les auditeurs trop lents sont déconnectés et le lecteur tente de se reconnecter. Une coupure d’émission de plus de 15 secondes entraîne la clôture technique au prochain contrôle. Le responsable doit redémarrer. Les sessions expirent au bout de huit heures.

AUDIO_STORAGE_MB limite le PCM des enregistrements à 2048 Mio par défaut, environ 115 Mo/h, plafond par fichier proche de 2 Gio. Laisser une marge pour SQLite, les images, les sauvegardes et la finalisation WAV. Le serveur traite les écritures localement. Pour changer d’échelle, prévoir un relais dédié et du stockage objet. Aucun service payant activé, les coûts de trafic, disque et hébergement dépendent du fournisseur.

Après chaque émission, hors diffusion, sauvegarder la base avec npm run backup et copier uploads et broadcasts ensemble. Pour restaurer, arrêter le serveur, lancer npm run restore -- chemin.backup nouveau-dossier/church.sqlite dans un dossier neuf existant, recopier les deux dossiers à côté puis définir DATABASE_PATH vers cette copie. Vérifier une lecture avant bascule. Politique proposée : revoir les brouillons à 30 jours, vérifier les autorisations chaque année et supprimer les archives inutiles après validation. Aucune purge automatique des enregistrements. Journal et connexions conservés 400 jours. Ne jamais publier les sauvegardes.

## YouTube

1. Dans Google Cloud Console, activer YouTube Data API v3. Créer une clé limitée à cette API, et si possible à l’adresse de sortie du serveur. Renseigner YOUTUBE_API_KEY dans le fichier .env privé du serveur uniquement et redémarrer. Ne fournir aucun mot de passe Google.
2. Ouvrir Médias → TV · Studio. Vérifier dans le résultat de synchronisation le canal résolu par channels.list avec forHandle=@cridespoirchurch. Le serveur exige le handle correspondant et refuse le changement d’identifiant après la première résolution. Vérifier le canal avec le propriétaire avant production. Sans clé, utiliser [la chaîne fournie](https://www.youtube.com/@cridespoirchurch) ou [son direct](https://www.youtube.com/@cridespoirchurch/live).
3. YOUTUBE_POLL_SECONDS règle la période, 300 secondes minimum. Le serveur examine les 25 dernières mises en ligne et jusqu’à 20 références en suivi. search.list recherche les directs au plus toutes les 30 minutes par processus. Inspecter quotas et erreurs dans Google Cloud avant de modifier cette cadence. Une émission courte peut échapper à la détection. Les métadonnées plus anciennes ne sont pas systématiquement rafraîchies. Aucun téléchargement vidéo. Le lecteur intégré dépend des droits d’intégration. Les suppressions locales excluent la référence des synchronisations futures.
4. La caméra et le microphone du studio TV sont en prévisualisation locale. Les fiches ne créent aucun événement distant. Pour lancer une émission, employer YouTube Studio avec la chaîne propriétaire et un encodeur autorisé. Une future commande à distance exige l’activation de YouTube Live, un client OAuth Web avec URI de retour HTTPS enregistrée, consentement du propriétaire au périmètre YouTube nécessaire, stockage chiffré des jetons et encodeur RTMPS. Ces composants ne sont pas activés ici.

## Vérification reproductible

Dans un environnement de développement avec Python Playwright et Chromium, sans clé privée :

```bash
npm test
BACKEND_ORIGIN=https://origin.invalid npm run build:vercel
TEST_BUILD=1 python tests/browser.py
TEST_BUILD=1 python tests/community.py
TEST_BUILD=1 python tests/radio.py
```

Les tests utilisent des bases temporaires. Les captures de cette page proviennent de Chromium. Le signal de référence de 440 Hz provient du microphone virtuel, avec mesure dans un second contexte après décodage. Aucun test sur un téléphone physique ou un vrai direct YouTube. Le test YouTube utilise des réponses locales contrôlées.

[Studio](studio.png) · [Studio mobile](studio-mobile.png) · [Écoute](auditeur.png) · [Rediffusion](replay.png) · [TV](television.png) · [Formulaire](formulaire.png) · [Publication](communique.png) · [Modification](modifie.png)
