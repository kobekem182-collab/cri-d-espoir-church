# Version candidate 2.0 · contrôles de livraison

[Guide Termux](../../README.md) · [Fichiers modifiés depuis 34ed322](fichiers.txt)

## Résultats vérifiés

- Node 24.22.3, quatre suites npm test réussies. Les tests couvrent notamment l’API, la séparation des droits, la sauvegarde et restauration SQLite, l’isolation du build Vercel, le contrat YouTube sur données de test et les préférences Push avec un transport isolé. Aucune notification externe de test.
- Chromium, bases temporaires et comptes aléatoires. Le nom d’affichage et le compte sont distincts. Deux initialisations successives avec npm run access, connexion via localhost, deux sessions, révocation des autres sessions, changement en interface, refus du secret précédent et reconnexion avec le nouveau après redémarrage. Le refus initial 403 a été reproduit avec une origine localhost alors que la configuration par défaut attendait 127.0.0.1. La production conserve le contrôle d’origine HTTPS.
- Création d’un communiqué avec photo, contrôle depuis un autre contexte, téléchargement autorisé, J’aime, partage par copie, commentaire, modération, signalement, modification et archivage. Témoignage absent du public avant validation, visible ensuite. MP4 de 31 secondes refusé, vidéo de deux secondes lue puis suspendue lors du défilement.
- Six programmes visibles sur l’accueil et les événements. Test d’inscription sur un événement temporaire avec inscriptions ouvertes. Contrôle des contacts, rendez-vous, demandes de département et commande d’un ouvrage sans paiement. Les six parcours ont été couverts à des niveaux différents, certains par l’API. L’identité et son code QR ont été créés et vérifiés côté API. Une demande validée deux fois conserve le même identifiant. Ne pas utiliser la carte comme preuve unique d’identité. Vérifier les doublons avant validation, en particulier pour les anciens membres. Aucun scanner caméra intégré.
- Quinze pages secondaires en vue mobile et bureau, sélection des quatre langues et contrôles de débordement. Cache PWA de 85 ressources publiques. Les textes de l’administration restent en français et la traduction de chaque phrase ou contenu éditorial n’a pas fait l’objet d’une validation linguistique. Pas de téléphone Android physique, d’essai de mise à niveau d’une installation existante ou de test longue durée sur réseau mobile.
- Deux sessions radio, entrée virtuelle 440 Hz et mesure de 441,43 Hz par analyse du son reçu après décodage. Fichier WAV de 4,096 secondes au dernier essai, lecture en ligne puis après redémarrage. Import d’un fichier audio et création d’une fiche TV locale.
- Image Docker construite, lancement isolé en production, /api/v1/health à 200 derrière un en-tête HTTPS de test avec SQLite disponible, HTTP direct refusé à 403. Caddyfile validé avec Caddy 2. Aucun domaine, certificat public ou déploiement réel.

## Captures de test

[Administration](administration.png) · [Sécurité](security.png) · [Publication](formulaire.png) · [Communiqué](communique.png) · [Modification](modifie.png) · [Archivage](archive.png) · [Vidéo courte](clip.png) · [Studio](studio-mobile.png) · [Auditeur](auditeur.png) · [Rediffusion](replay.png)

## Rejouer les contrôles

Depuis la racine avec npm ci --ignore-scripts, Chromium, Python Playwright et FFmpeg installés. Ces commandes utilisent des bases temporaires. Ne pas définir de clés de production.

```bash
npm test
BACKEND_ORIGIN=https://origin.invalid npm run build:vercel
TEST_BUILD=1 python tests/browser.py
TEST_BUILD=1 python tests/community.py
TEST_BUILD=1 python tests/final.py
TEST_BUILD=1 python tests/radio.py
```

## API ajoutées

Les chemins partent de /api/v1. Toutes les écritures demandent une origine autorisée et du JSON, sauf l’envoi MP4. Les lectures et écritures administratives exigent le cookie de session. Les contenus publics sont synchronisés par SSE et relecture des données.

| Méthode | Chemin | Usage |
|---|---|---|
| POST | /auth/login | name vide pour le propriétaire ou identifiant du compte, display pour l’affichage, password |
| GET, DELETE, PUT | /auth/security | Connexions du compte, révocation des autres sessions, rotation avec current, password, confirmation |
| POST | /publications/:id/like | device UUID, saved booléen. Une réaction par navigateur et publication |
| POST | /testimonies | Consentement requis. Publication en révision uniquement |
| POST | /orders | Réception dans la boîte Contacts |
| POST | /admin/requests/:id/identity et /admin/identity | Validation d’une demande et vérification de la référence opaque |
| POST, GET | /admin/clips et /clips/:id | Dépôt administrateur et lecture conditionnée à la publication ou à la propriété |
| GET | /admin/air-history?page=1 | Radio, podcasts et TV, droit audit |
| GET, PUT | /news et /push/preferences | Historique public filtré, exclusions d’un abonnement |

Les compteurs ne représentent pas des personnes uniques. L’autorisation de téléchargement masque ou présente les commandes de l’interface et ne peut pas empêcher la copie d’une image publique. Le lecteur utilise les médias HTTPS externes sous la responsabilité de l’éditeur. Le site ne télécharge pas les vidéos YouTube.

## Hébergement proposé

Utiliser un VPS Linux avec une seule instance Node, volume persistant, sauvegardes chiffrées hors machine et Caddy sur l’hôte. Prévoir les frais de serveur, disque et trafic après accord. Vercel seul est insuffisant pour SQLite, les uploads, les flux longs et le studio. Pour la production complète, servir la même origine via Caddy, y compris la PWA et /admin/. Ne pas exposer directement le port Node.

1. Configurer les enregistrements DNS du domaine. Ouvrir les ports 80 et 443. Installer Docker et Caddy. Préparer un fichier privé hors dépôt, accessible uniquement à l’opérateur. Ne pas y mettre de mot de passe administratif. Le fichier .env.example inventorie les noms disponibles. Utiliser NODE_ENV=production, HOST=0.0.0.0, PORT=3000, DATABASE_PATH=/data/church.sqlite, PUBLIC_ORIGIN égal à l’origine HTTPS exacte sans barre finale et TRUSTED_PROXY égal uniquement à l’adresse du proxy vue du conteneur. Ne jamais faire confiance à toutes les adresses.
2. Sur une nouvelle installation, créer le volume et le compte. Pour reprendre une installation existante, restaurer les données avant tout démarrage. Ne pas exécuter npm run access pour une simple mise à jour. Dans les commandes suivantes, choisir le nom du domaine réel et vérifier le sous-réseau Docker disponible.
```bash
docker build -t cri-espoir:v2 .
docker volume create cec-data
docker network create cec-net
docker network inspect cec-net --format '{{(index .IPAM.Config 0).Gateway}}'
```

Reporter cette passerelle dans TRUSTED_PROXY si elle correspond au proxy local. Stocker les variables dans /etc/cec/production.env avec permissions 600.

```bash
docker run --rm -it --network cec-net --env-file /etc/cec/production.env -v cec-data:/data cri-espoir:v2 npm run access
docker run -d --name cec --restart unless-stopped --network cec-net --env-file /etc/cec/production.env -v cec-data:/data -p 127.0.0.1:3000:3000 cri-espoir:v2
```

3. Configurer DOMAIN sans protocole dans l’environnement du service Caddy. Vérifier le Caddyfile avant rechargement et préserver les autres sites de la machine. Contrôler le certificat, /api/v1/health, la connexion et les cookies Secure, puis faire une émission privée de recette sur une instance de test avec deux appareils. Le proxy désactive la mise en tampon des flux. Une émission simultanée, 40 connexions au maximum par défaut, aucun test de charge. AUDIO_STORAGE_MB et RADIO_MAX_LISTENERS sont configurables. Le quota audio ne couvre pas les clips, prévoir une alerte disque séparée.
4. Sauvegarder hors diffusion. npm run backup crée une copie SQLite vérifiée. Copier aussi uploads, broadcasts et clips à côté de cette base. Tester la restauration dans un dossier distinct avec npm run restore -- sauvegarde nouveau-dossier/church.sqlite puis replacer les trois répertoires, vérifier les permissions et lire les médias avant bascule. Protéger le fichier d’environnement séparément. Les clips non référencés ne sont pas purgés automatiquement. Les demandes sont conservées 90 jours, les journaux 400 jours. Organiser une revue des données des membres et des autorisations médias.

## Autorisations externes et limites

- Dans Google Cloud Console, sélectionner un projet, activer YouTube Data API v3 et créer une clé restreinte à cette API et si possible à l’IP du serveur. Définir YOUTUBE_API_KEY hors dépôt et redémarrer. Dans TV · Studio lancer la synchronisation. Vérifier l’ID UC retourné par channels.list pour @cridespoirchurch avec celui affiché dans YouTube Studio. Sans identité validée ne pas présenter un direct. Les accès externes depuis le banc de test ont renvoyé 403. Aucun identifiant technique n’a été inventé.
- Les références proviennent des dernières mises en ligne et des recherches périodiques. YOUTUBE_POLL_SECONDS vaut au minimum 300. Recherche de direct toutes les 30 minutes au plus par processus. Vérifier les quotas, la visibilité publique et l’intégration autorisée. Le délai peut faire manquer un direct court. L’API publique ne nécessite pas de connexion au compte Google. Pour contrôler les diffusions privées, préparer le consentement Google, un client OAuth Web et un retour HTTPS enregistré. OAUTH_CLIENT_ID, OAUTH_CLIENT_SECRET et OAUTH_REDIRECT_URI sont réservés à cette extension. Le retour OAuth, le stockage des jetons et l’encodeur distant ne sont pas implémentés. Démarrer les vrais directs dans YouTube Studio.
- Générer une paire VAPID en environnement privé via node -e "console.log(require('web-push').generateVAPIDKeys())". Renseigner VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY et VAPID_SUBJECT (mailto:cmcridespoir@gmail.com). Garder la même paire entre déploiements. Relancer, ouvrir la PWA en HTTPS et activer les notifications après consentement. Tester sur un appareil autorisé. Les préférences internes restent propres au navigateur. Le test du transport isolé ne garantit pas la livraison par Google, Apple ou Mozilla.
- Le commerce et les dons sont informatifs ou traités comme demandes. Aucun débit, aucun prestataire de paiement. Les informations manquantes des ouvrages et des produits restent à valider par le propriétaire. Les anciennes pages de contenu ne constituent pas toutes des catalogues structurés modifiables produit par produit.
