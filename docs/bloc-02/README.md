# Centre Missionnaire Cri d’Espoir Church — Bloc 02

[Accueil mobile](accueil.png) · [Panneau Application](application.png) · [Mode hors connexion](hors-connexion.png) · [Ordinateur](ordinateur.png) · [Administration](administration.png) · [YouTube](youtube.png)

## Choix techniques

Le commit e193dc8 contenait dix pages publiques et une administration dans le navigateur. Aucun serveur, paquet npm, service worker, manifeste ou moteur de base n’était présent. Le serveur Node 24 et Express 5 conserve les URL et le JavaScript existants. SQLite intégré à Node convient à une instance unique équipée d’un disque persistant local. WAL permet des lectures pendant les écritures. Les requêtes synchrones et le flux SSE en mémoire sont à réévaluer avant une mise à l’échelle sur plusieurs processus.

| Fichiers | Responsabilité |
|---|---|
| server.js, Caddyfile | HTTP, HTTPS via mandataire local, en-têtes Helmet, limite JSON de 256 Kio, erreurs, fichiers publics autorisés |
| backend/config.js, database.js, migrations/ | Configuration, transactions et modèles SQL versionnés |
| backend/auth.js, password.js | Sessions, rôles, empreintes scrypt, contrôles d’accès |
| backend/routes.js, modules.js, validation.js | Routage, origines, limites de connexion, validation Zod et modules réservés |
| backend/publications.js, events.js, push.js | Contrôleur de publication, événements SSE et envoi Web Push |
| backend/backup.js, restore.js | Copie cohérente et restauration vers un nouveau fichier |
| admin/app.js, pwa.js, sw.js | Éditeur, fil multilingue, installation, mode hors connexion, réception Push |

## Configuration

Copier .env.example dans .env en dehors du contrôle de version, avec droits 600. Démarrer à la racine avec npm ci puis npm start. Le serveur écoute sur la boucle locale. Utiliser l’origine exacte, y compris le port. L’environnement de production doit servir l’application à la racine de son domaine. GitHub Pages seul ne peut pas exécuter ce serveur.

| Variable | Usage |
|---|---|
| PORT, PUBLIC_ORIGIN | 3000 et http://127.0.0.1:3000 par défaut. Origine sans chemin ni barre finale |
| NODE_ENV, DOMAIN | production impose HTTPS. Exporter DOMAIN et PORT dans l’environnement de Caddy, avec DNS et ports 80/443 accessibles. Démarrer Caddy avec le Caddyfile fourni sur la même machine. Caddy gère les certificats. |
| DATABASE_PATH | data/church.sqlite par défaut. Choisir un volume persistant privé, hors des répertoires publics |
| ADMIN_NAME, ADMIN_PASSWORD_HASH | Amorçage facultatif. Le serveur crée ce compte ou remplace son empreinte si différente, avec révocation des sessions du compte. Retirer ces deux valeurs après amorçage. Changer le nom crée un autre compte. |
| VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY | Contact mailto ou HTTPS et paire VAPID stable du serveur. Génération privée possible avec npx web-push generate-vapid-keys. Ne jamais publier la clé privée. |
| YOUTUBE_API_KEY, OAUTH_CLIENT_ID, OAUTH_CLIENT_SECRET, OAUTH_REDIRECT_URI | Réservées pour YouTube Data API et OAuth. Le lien @cridespoirchurch fonctionne sans clé. |
| RADIO_STREAM_URL, MEDIA_STORAGE_URL, MAPS_API_KEY | Réservées aux futurs services de diffusion, de stockage et de cartographie |

Pour créer une empreinte sur un terminal Bash privé, quand un responsable aura choisi le mot de passe, exécuter les lignes suivantes. Seule l’empreinte produite est destinée à ADMIN_PASSWORD_HASH.

```bash
read -rs -p 'Mot de passe de 14 à 256 caractères ' secret
printf '%s' "$secret" | node backend/password.js
unset secret
```

Aucun mot de passe permanent n’a été défini. Les essais utilisent des valeurs aléatoires temporaires. Le code client historique de démonstration ne donne aucun accès au serveur.

## API REST

Préfixe /api/v1. Les écritures exigent Origin identique à PUBLIC_ORIGIN et Content-Type application/json. Les erreurs sont signalées par le statut HTTP. 400 indique une charge invalide, 401 une session absente, 403 un refus, 404 une ressource absente, 429 une limite, 501 un module réservé, 503 un service indisponible.

| Méthode et chemin | Accès et résultat |
|---|---|
| GET /health | Public. Interroge SQLite et indique la configuration Web Push, sans contacter un fournisseur |
| POST /auth/login | JSON name et password. Huit tentatives échouées par IP en quinze minutes. Cookie HttpOnly, SameSite Strict, Secure en production, validité huit heures |
| GET /auth/me, POST /auth/logout | Compte courant et révocation de la session. Envoyer {} pour la déconnexion |
| GET /publications | Public. Seulement les éléments publiés. L’accueil lit les six derniers |
| GET ou POST /admin/publications | Droit publish. Liste complète ou création avec réponse 201 |
| GET, PUT ou DELETE /admin/publications/:id | Droit publish. Lecture, remplacement complet ou suppression physique confirmée dans l’éditeur. Les dépendances SQL liées par cascade sont supprimées. Préférer archived pour conserver l’historique du contenu |
| GET /admin/stats | Droit publish. Nombre de publications par statut |
| GET /administrators, /roles, /audit | Droit audit. Comptes sans empreinte, droits par rôle, journal paginé. Pas d’édition des comptes dans ce bloc |
| GET /events | SSE public. Les signaux publications et stats déclenchent une relecture des données autorisées. notifications et live signalent une demande d’envoi. Aucun contenu privé dans le flux. Aucun détecteur de direct automatique |
| GET /push/key | Clé publique ou null |
| POST ou DELETE /push/subscriptions | Abonnement PushSubscription JSON du navigateur ou retrait par endpoint |
| POST /notifications | Droit notify. JSON topic, title et body. Diffusion à tous les abonnés avec décompte accepted et failed. Acceptation par le fournisseur distincte de la lecture. Envoi séquentiel prévu pour petit volume |
| GET /admin/modules | Administrateur. Liste des 26 modules réservés dans backend/modules.js. Les chemins /admin/{module} répondent 501 après contrôle des accès |

Listes de publications avec page dès 1, limit de 1 à 100 (20 par défaut), q pour la recherche textuelle dans les traductions, category et status. Réponse items, total, page et limit. Le statut public est toujours published. Le journal accepte page et limit. Rôle editor limité à publish. Rôle admin doté des trois droits.

Structure de création ou de remplacement d’un brouillon vide, sans insertion automatique.

```json
{
  "category":"news",
  "status":"draft",
  "media":"",
  "translations":{
    "fr":{"title":"","body":""},
    "en":{"title":"","body":""},
    "zh":{"title":"","body":""},
    "hi":{"title":"","body":""}
  }
}
```

Catégories library, podcasts, videos, youth, news, events, pastor, testimonies, departments, home. Statuts draft, review, published et archived. La publication exige quatre titres et quatre textes. Un média est une URL HTTP(S). L’import des anciennes publications est volontaire, navigateur par navigateur. Après connexion, choisir « Reprendre le brouillon local », vérifier les champs, enregistrer et contrôler le résultat avant tout nettoyage local. Rien n’est importé ou supprimé automatiquement. Vérifier les doublons avant de répéter l’import.

## Données et exploitation

Les deux migrations initiales créent 51 tables et la vue login_history. Le schéma exact est dans [001.sql](../../backend/migrations/001.sql) et [002.sql](../../backend/migrations/002.sql).

- Sécurité et administration regroupent rôles, permissions, attributions, administrateurs, sessions, journal et suivi des migrations.
- Les membres, visiteurs et départements sont reliés aux identités, QR codes, inscriptions, validations et présences avec arrivée et départ.
- Publications et traductions de l’éditeur sont conservées ensemble. Les tables d’annonces, commentaires, signalements, favoris, notifications, abonnements et préférences préparent la communication.
- Les événements se rattachent aux programmes récurrents, ministères et programmes jeunesse. Les horaires des cultes sont séparés.
- Les albums, photos, vidéos, émissions, enregistrements, podcasts, directs, rediffusions et métriques référencent les métadonnées. Les fichiers volumineux restent hors SQL.
- Accueil, église, pasteur, Genèse, jeunesse, bibliothèque, traductions globales, dons, contacts, messages et paramètres disposent de tables réservées.

Seuls l’authentification, la lecture administrative, les publications, leur journal et les mécanismes de notification décrits plus haut disposent de traitements serveur. Les inscriptions du bloc 01 restent locales. Les tables réservées ne déclenchent ni paiement, ni inscription, ni gestion de présence, ni diffusion. Les préférences fines de notification et les permissions par utilisateur restent à développer.

### Sauvegarde et restauration

Exécuter npm run backup avant chaque mise à niveau et quotidiennement en production. L’outil SQLite produit une copie horodatée et vérifie l’intégrité et les clés étrangères. Conserver une copie chiffrée hors machine. Le planificateur et le chiffrement dépendent de l’hébergeur. Les migrations sont appliquées par ordre de nom au démarrage, une transaction par fichier. Ajouter une nouvelle migration sans réécrire une migration appliquée.

Pour une restauration, sauvegarder d’abord l’état courant. Utiliser npm run restore -- chemin-de-la-copie nouveau-fichier.sqlite. La destination doit être libre. Les sessions restaurées sont invalidées. Tester la copie sur une instance isolée, vérifier les accès et les contenus puis, après validation, arrêter le service et changer DATABASE_PATH. Garder le fichier précédent pour le retour arrière. Ne pas recopier un fichier WAL actif à la main.

### Conservation

Sessions expirées purgées chaque heure, journal conservé 90 jours, abonnements supprimés sur retrait, erreur 404/410 du fournisseur ou après 365 jours sans mise à jour. Les abonnés expirés peuvent se réabonner. Conserver les sauvegardes chiffrées 30 jours puis les détruire selon procédure d’exploitation. Réexaminer les comptes et les contenus archivés chaque trimestre. Avant d’accepter les données des membres, définir les finalités, le consentement, les durées par catégorie, les droits d’accès et l’effacement avec les responsables locaux. Ne pas saisir de données sensibles dans les publications ou les notifications.

## PWA et vérification

Après le premier chargement complet, le service worker conserve uniquement une liste de 72 ressources publiques locales avec requêtes sans identifiants. Les API, l’administration, les formulaires soumis et les ressources externes restent hors cache. Les publications dynamiques nécessitent le réseau après rechargement. Incrémenter cacheName dans sw.js à chaque livraison de ressources publiques et actualiser la liste des fichiers. Le bouton de mise à jour active le nouveau worker et recharge les pages contrôlées. Le navigateur décide de l’installation et de l’écran de démarrage. Sur iOS utiliser Partager puis Sur l’écran d’accueil.

Web Push demande une autorisation uniquement sur action explicite. Thèmes announcements, publications, photos, events, services, radio, live, podcasts, youth. Les hôtes de fournisseurs sont limités dans backend/push.js. Configurer VAPID et tester sur les appareils ciblés avant tout envoi public.

- npm test utilise un serveur local et une base temporaire pour les contrôles d’accès, la validation, la persistance, les routes, le SSE et la restauration.
- python tests/browser.py utilise Playwright Python et Chromium dans /usr/bin/chromium. CAPTURES=docs/bloc-02 permet de régénérer les captures. Le test vérifie l’accueil, les langues, le menu, les formulaires, le manifeste et les icônes, les pages hors ligne, les liens YouTube, l’éditeur, le redémarrage et la lecture depuis un autre contexte.
- Les captures sont locales, avec mouvement réduit. L’installation native Android/iOS/ordinateur, le remplacement d’une version déjà installée, le certificat public, la livraison Push réelle et les services externes n’ont pas été validés sur appareil ou en production.
