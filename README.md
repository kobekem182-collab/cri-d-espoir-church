# Centre Missionnaire Cri d’Espoir Church V2.0

**Délivrer — Former — Envoyer**

La branche `v2/finale` reprend `v2/mission-05-2` (34ed322), qui contient les blocs V2 précédents et main (06aa0ec). La branche divergente administration-centrale utilise un autre serveur et une autre gestion de comptes. Ses fonctionnalités d’accès et de modération sont assurées ici par le serveur Express et SQLite. Ne pas démarrer deux serveurs.

## Android et Termux

Arrêter le serveur avec Ctrl+C. Vérifier que le dépôt est kobekem182-collab/cri-d-espoir-church. Si Git liste des modifications, les préserver avant le changement de branche. Ces commandes supposent la base par défaut. Si DATABASE_PATH est défini, sauvegarder également son répertoire avec les médias.

```bash
cd ~/cri-d-espoir-church
git remote get-url origin
git status --short
umask 077
if [ -d data ]; then cp -a data "$HOME/cec-$(date +%Y%m%d-%H%M%S)"; fi
```

Vérifier la copie avant de poursuivre.

```bash
pkg install nodejs-lts ffmpeg
node -v
node -e "require('node:sqlite'); console.log(typeof require('node:crypto').argon2)"
git fetch origin &&
git switch v2/finale &&
git pull --ff-only origin v2/finale &&
npm ci --ignore-scripts &&
npm test
```

Node 24.14 ou ultérieur doit afficher function. Utiliser le stockage privé de Termux. Les migrations s’appliquent automatiquement à la première ouverture. Sur une base neuve ou pour réinitialiser le propriétaire uniquement, lancer cette commande serveur arrêté.

```bash
npm run access
```

Pour laisser Termux créer le secret à votre place, exécuter uniquement `npm run access:auto -- --copy` à la place de `npm run access`. Cette variante génère 20 caractères aléatoires, vérifie leur empreinte dans SQLite et tente la copie avec Termux:API. Si la copie est indisponible, le terminal affiche le secret une fois. Ne pas partager l’écran. Enregistrer le secret dans le gestionnaire de mots de passe du téléphone et effacer le presse-papiers. Chaque exécution remplace le mot de passe et révoque les sessions du propriétaire. Utiliser ensuite uniquement `npm start`.

Avec la commande manuelle, saisir deux fois un secret inédit de 14 à 256 caractères, sans l’écrire dans la commande. Bash masque la saisie. SQLite conserve l’empreinte Argon2id. La commande révoque les sessions du propriétaire. Sur une base préexistante, la migration associe au propriétaire le premier compte du rôle admin par ordre d’identifiant. Vérifier cette attribution si plusieurs super-administrateurs existent. La commande refuse un compte désactivé ou non éligible. Pour un simple redémarrage, utiliser uniquement ce qui suit.

```bash
npm start
```

Ouvrir directement dans Chrome sur ce téléphone http://localhost:3000/ puis http://localhost:3000/admin/ et http://localhost:3000/pages/podcasts.html. Le serveur accepte aussi http://127.0.0.1:3000 en développement. Utiliser toujours la même adresse pour retrouver la PWA et les cookies de cette origine. Garder Termux actif.

Le propriétaire saisit un nom d’affichage et son mot de passe. Laisser fermé « Autre compte administratif ». Les autres responsables y indiquent leur identifiant individuel. Le nom affiché devient celui du compte à la connexion. Le journal conserve aussi l’identité authentifiée. Après huit échecs en quinze minutes, patienter. Un refus d’origine indique de contrôler PUBLIC_ORIGIN, le port et la configuration du proxy. Après un changement dans Paramètres → Sécurité et accès, se reconnecter sur tous les appareils. Ne jamais transmettre un mot de passe ou une clé dans une discussion.

## Présentation

- Publier une photo dans Publications, cocher Accueil et Galerie, choisir un album et autoriser le téléchargement uniquement si les droits le permettent. La vidéo courte exige FFmpeg et FFprobe, MP4 compatible navigateur, 30 secondes et 24 Mio maximum. L’envoi passe directement par Express.
- Les témoignages reçus avec consentement arrivent en révision. Pour une image, un son ou une vidéo, le formulaire accepte un lien HTTPS public. Contrôler le lien, le consentement et les droits avant publication. Les médias externes ne sont pas copiés sur le serveur.
- Les mentions et favoris sont comptés par identifiant de navigateur. Un partage mesure une action de partage, sans confirmation de réception par le destinataire. Les contenus supprimés et les brouillons ne paraissent pas dans le fil public.
- Demandes et visites permet de valider les inscriptions après vérification. Le QR contient une référence aléatoire. Le contrôle de la carte se fait par saisie du code dans le module protégé. Le pointage d’arrivée et de sortie reste indépendant. Les événements ouverts aux inscriptions proviennent de la même API sur les deux pages.
- Les demandes de commande arrivent dans Contacts. Le dépôt initial fournissait quatre fiches et six références de commande. Les références 5 et 6 restent à compléter avec les véritables couvertures et titres. Les articles de boutique et les dons ne déclenchent aucun paiement.
- [Procédure radio et préparation YouTube](docs/mission-05-2/README.md) · [Hébergement, limites et preuves](docs/finale/README.md)

## Documentation des versions précédentes

[Mission 05 · Partie 1 — Pages, événements, rendez-vous et mise à jour Termux](docs/mission-05-1/README.md)

[Bloc 04 · Accueil, publications et démarrage Termux](docs/bloc-04/README.md)

[Déploiement GitHub et Vercel](docs/vercel/README.md)

## V2 — Bloc 02

Depuis la racine, utiliser Node.js 24.14 ou plus récent, puis `npm ci` et `npm start`. Ouvrir http://127.0.0.1:3000. Par défaut aucun compte administrateur n’est créé.

[Exploitation, API, sauvegardes et captures](docs/bloc-02/README.md) · [Audit initial](docs/bloc-01/README.md)

[Administration noire et or et registre des présences](docs/administration/README.md)

## V2 — Bloc 03

[Administration, comptes, historique et pointage public](docs/bloc-03/README.md). Cette version remplace les instructions antérieures pour l’amorçage, la conservation des journaux et la saisie des présences.

### Prédication en direct depuis Podcasts

Dans Administration → Podcasts, avec un compte autorisé à diffuser et publier, saisir le titre et ouvrir les détails pour le thème. Tester le micro si nécessaire. Après accord des intervenants, cocher la confirmation puis choisir **Lancer le direct et enregistrer**. Autoriser le micro dans Chrome. Les réglages de volume, graves et aigus sont communs au direct et à l'enregistrement. Le vumètre indique le niveau envoyé. Garder le téléphone alimenté, le studio ouvert au premier plan et la connexion stable.

Les auditeurs ouvrent `/pages/podcasts.html` et touchent **Écouter le direct**. Aucune autorisation de microphone côté public. Confirmer **Arrêter le direct**, réécouter dans le studio puis choisir **Publier** pour partager la rediffusion.

Pas de minuterie de deux heures. Prévoir environ 230 Mo libres pour deux heures de WAV mono à 16 kHz, en plus des autres émissions et sauvegardes. Vérifier le quota, la session et la connexion avant le départ. Une suspension Android, une perte prolongée du réseau ou un stockage plein peuvent interrompre le direct. Pour plusieurs téléphones, servir le même backend persistant sous HTTPS.

Tests depuis la racine avec Chromium et Playwright Python installés

- `PODCAST=1 python tests/radio.py` vérifie un court direct avec micro virtuel, réglage du volume, publication et relecture après redémarrage.
- `node tests/duration.js` vérifie séparément le stockage de deux heures par import accéléré dans une base temporaire. Prévoir 250 Mo disponibles.
