# Administration centrale et pointage public

Version basée sur f725f94. Lancer le serveur Express depuis la racine avec Node 24.14 ou plus récent, npm ci puis npm start. L’origine par défaut est http://127.0.0.1:3000. Le site doit être servi à la racine du domaine. La publication du code sur GitHub ne déploie pas le serveur.

## Captures de développement

[Connexion](connexion.png) · [Tableau de bord](dashboard.png) · [Mobile](mobile.png) · [Pointage public](pointage.png) · [Registre](registre.png) · [Registre sur téléphone](registre-mobile.png) · [Demandes](members.png) · [Comptes](accounts.png) · [Rôles](roles.png) · [Journal](history.png) · [Sessions](sessions.png) · [Pages publiques](pages.png)

Comptes, demandes et présences fictifs sur une base locale temporaire. Les champs natifs de date suivent la langue du navigateur. Les heures du registre et du journal utilisent Africa/Kinshasa, UTC+1.

## Accueil des participants

Depuis le menu public, ouvrir Présences. Le même formulaire se trouve dans Inscription, avec les démarches ancien membre, nouveau membre et visiteur. Pour enregistrer une arrivée, saisir le nom et le profil, puis éventuellement une équipe ou un grade libre. Le serveur indique l’heure et fournit un code aléatoire de sortie à usage unique. Le conserver en privé. Au départ, sélectionner Départ puis saisir ce code. Il permet de clôturer uniquement cette visite. Aucun nom ni registre ne sont accessibles en lecture publique.

Les présences sont déclaratives. Un nom saisi ne prouve ni une identité ni une présence physique. Le système distingue les homonymes par le code de visite. Une nouvelle déclaration produit une nouvelle visite. Le serveur conserve uniquement l’empreinte du code. En cas de perte, une clôture automatique ou une correction manuelle n’est pas prévue dans ce bloc. Les tentatives de départ avec un code valide en forme mais inconnu sont journalisées sans le code. Les erreurs de validation ne permettent pas d’identifier de manière fiable une personne.

L’administration consulte le registre par jour d’arrivée, grade, nom et statut. Le tableau affiche les entrées du jour et se rafraîchit toutes les 30 secondes si visible. Les anciennes présences du personnel restent consultables. Les écritures de l’ancien registre privé sont retirées conformément à la nouvelle consigne. Les trois formulaires de demande alimentent une boîte de réception privée. Ils ne modifient aucune fiche membre sans validation. Les demandes d’événement et de département restent en préparation.

## Accès et exploitation

- Sauvegarder la base existante avec npm run backup avant la mise à niveau. Vérifier la copie en utilisant npm run restore -- chemin-de-sauvegarde nouveau-fichier.sqlite, sur un chemin distinct. La restauration vérifie l’intégrité et les clés étrangères et révoque les sessions de la copie. Stocker les sauvegardes chiffrées hors machine avec une rotation de 30 jours. Ces opérations ne sont pas planifiées automatiquement.
- La migration transactionnelle 004 complète les tables de rôles, sessions et journal. Elle ajoute connections, scopes, public_visits, requests et page_content. L’ancien rôle admin devient super-administrateur. Contrôler les comptes existants avant mise en ligne. Les anciens journaux ne reconstituent pas les rôles historiques manquants.
- Sur une base sans administrateur, générer localement une empreinte scrypt du secret choisi par le propriétaire. Utiliser un terminal Bash privé, sans journal de session ni traçage de commandes. Aucun identifiant prédéfini n’est nécessaire.

```bash
read -rs -p 'Secret individuel de 14 à 256 caractères ' secret
printf '%s' "$secret" | node backend/password.js
unset secret
```

Placer l’empreinte dans ADMIN_PASSWORD_HASH et l’identifiant dans ADMIN_NAME, dans le gestionnaire de secrets ou un fichier .env privé avec droits 600. Démarrer le serveur, vérifier la connexion, retirer ces deux valeurs et redémarrer. L’amorçage est ignoré si un compte existe. Il ne réinitialise plus un mot de passe.

Un super-administrateur peut réinitialiser un autre compte après contrôle de l’identité du titulaire. Les sessions sont révoquées. Si le dernier super-administrateur perd son accès, l’opérateur du serveur peut, après vérification d’identité et sauvegarde, arrêter le service et utiliser la procédure locale suivante. L’opération exige un compte super-administrateur actif existant et laisse une trace.

```bash
read -r -p 'Identifiant existant ' compte
read -rs -p 'Nouveau secret individuel ' secret
printf '%s' "$secret" | node --env-file-if-exists=.env backend/recover.js "$compte"
unset secret compte
```

Sessions de huit heures, identifiants de session hachés en base, cookie HttpOnly et SameSite Strict, Secure en production. Limitation des échecs de connexion par IP. Les écritures exigent du JSON et une origine exacte. Configurer NODE_ENV=production, PUBLIC_ORIGIN en HTTPS, un volume privé persistant et Caddy sur la boucle locale. Voir [le guide du bloc 02](../bloc-02/README.md) pour les autres variables. Aucun mot de passe de production n’est fourni. Le champ mfa_required est réservé pour la double authentification. Ne pas l’activer avant le développement du second facteur.

## Autorisations

Le super-administrateur détient seul la gestion des comptes et permissions. Il ne peut pas se désactiver ou changer son propre rôle. Les changements d’accès révoquent les sessions concernées. Les autres rôles peuvent être personnalisés. Les droits se vérifient côté serveur, même pour une requête directe.

| Rôle initial | Portée par défaut |
|---|---|
| Responsable pastoral | Pasteur, événements et page pastorale |
| Médias | Vidéos, podcasts, page Médias |
| Publications | Actualités, communiqués, témoignages, bibliothèque, événements |
| Protocole | Lecture des demandes et présences |
| Jeunesse | Publications jeunesse et page Jeunesse |
| Musique | Publications de la rubrique musique |
| Technique | État des services et informations techniques |

Les rôles éditoriaux ont les droits de consultation, création, modification, publication et archivage sur leurs rubriques. La suppression est distincte. L’export exige les permissions audit et export. Éditer une page exige pages, edit et publish avec la rubrique associée. Les pages générales sont rattachées à home. L’accès aux demandes expose des données personnelles et doit rester strictement limité.

## API et interface

Toutes les routes utilisent le préfixe /api/v1. Les écritures administratives exigent une session valide.

| Route | Usage |
|---|---|
| POST /attendance | Arrivée avec action arrival, person, kind et grade. Départ avec action departure et code. Heure imposée par le serveur |
| POST /registrations | Demande oldMember, newMember ou visitor. Schémas dans backend/reception.js |
| GET /admin/attendance, /admin/requests | Registre par date et demandes paginées par kind et page |
| POST /auth/login, /auth/logout et GET /auth/me | Connexion, fin de session et profil |
| GET et POST /administrators, PATCH /administrators/:id | Liste, création et changement de rôle, de statut, de secret ou révocation |
| GET et POST /roles, PUT /roles/:id | Rôles, autorisations et rubriques |
| GET /audit, /audit/connections, /audit/export | Journal paginé, connexions, CSV. Filtres actor, role, module, action, date, period et page selon la vue |
| GET /pages/:page, PUT /admin/pages/:page/:locale | Contenu public et mise à jour validée par langue |
| GET /notifications, POST /notifications | Historique des demandes et diffusion Web Push si VAPID configuré |

Les dix pages publiques disposent de champs par langue pour le titre, la présentation, une photo, un lien vidéo et un texte de contact. Accueil change la première image du diaporama. Contact propose trois numéros internationaux avec liens appel, SMS et WhatsApp. À propos propose cinq horaires. Les champs vides rétablissent les éléments initiaux. Les événements SSE actualisent les pages ouvertes en ligne. Les six publications les plus récentes s’affichent à l’accueil. Les rubriques jeunesse, pasteur, bibliothèque, événements et médias alimentent également les pages associées. Le mode hors ligne reste limité aux ressources statiques.

Le journal utilise des dates UTC et des intervalles calendaires de Kinshasa, début inclus et fin exclue. Semaine à partir du lundi. Les cinq périodes sont day, week, month, quarter et year. Les indicateurs portent uniquement sur les événements enregistrés et conservés. Les envois acceptés sont des lots acceptés par un fournisseur, sans garantie de lecture. Le rapport CSV contient les totaux, le détail par module et les événements filtrés. Les actions des futurs modules ne sont pas simulées.

Les entrées du journal sont protégées contre les mises à jour et la suppression avant 400 jours par des déclencheurs SQLite. Aucune API de suppression des traces. La purge horaire conserve les sessions historiques et le journal pendant 400 jours, les demandes et les nouvelles présences publiques pendant 90 jours. La conservation des anciennes présences staff_shifts reste à décider. Un opérateur ayant la maîtrise du fichier SQLite peut modifier le schéma. Protéger le volume et contrôler les copies hors serveur. Avant ouverture publique, faire valider les durées, les mentions de confidentialité, les droits de rectification et les conditions de traitement des données des mineurs.

## Vérifications et limites

npm test vérifie le serveur et les droits sur une base temporaire. python tests/browser.py exerce les parcours Chromium avec des données générées et deux démarrages du serveur. CAPTURES désigne le répertoire de sortie. Les essais utilisent uniquement des secrets aléatoires de test.

Les prochains blocs devront couvrir le déploiement HTTPS réel, VAPID et livraison Push, double authentification, validation des fiches membres, QR et identités, gestion des commentaires, bibliothèque multimédia complète, galerie, flux et statistiques d’audience, programmes, inscriptions événementielles, paiements, sauvegardes pilotées dans l’interface et autres modules marqués en préparation. Les services externes et un appareil Android physique n’ont pas été testés.
