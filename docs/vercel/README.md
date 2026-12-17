# Déployer la V2

La branche `v2/vercel` reprend le bloc 03. À la préparation, `main` contenait encore la version initiale. Éviter tout import automatique de cette ancienne version.

## Obtenir un aperçu avant de publier

1. Dans Codespaces, sélectionner la branche `v2/vercel`. Utiliser Node 24.x (24.14 minimum). À la racine, exécuter les commandes suivantes.

```sh
git switch v2/vercel
git pull --ff-only
npm ci --ignore-scripts
npx vercel login
npx vercel link
npx vercel deploy
```

2. Autoriser la connexion dans le navigateur, choisir l’équipe et le projet correspondant ou créer un projet vide. Choisir la racine du dépôt et le framework Other. Conserver les réglages de vercel.json, sans dossier de sortie personnalisé. Ne pas utiliser --prod. Reporter la connexion Git si la branche principale est encore ancienne.
3. Dans Deployments, attendre Ready et ouvrir Visit. Sans BACKEND_ORIGIN, cet aperçu est limité au site public, avec un bandeau et des formulaires d’inscription inertes. L’administration et les API retournent 503. La compilation de production refuse ce mode. Le préchargement hors ligne peut échouer si la protection de prévisualisation exige des cookies.

## Brancher le serveur

SQLite nécessite un disque persistant. Les fichiers Vercel statiques ne contiennent ni base ni administration. Le routage Build Output API v3 transfère /api/v1/* et /admin/* au service Express. Ne jamais utiliser le disque temporaire d’une fonction pour la base.

1. Chez un hébergeur Docker avec disque persistant, connecter le même dépôt et la même branche validée, sélectionner Dockerfile et une seule instance. Monter /data accessible à l’UID 1000, port 3000, HTTPS obligatoire via proxy inverse. Restreindre le port interne au proxy. Configurer TRUSTED_PROXY avec son adresse ou réseau exact. Le proxy doit remplacer les en-têtes de transfert non fiables. Désactiver la mise en tampon SSE.
2. Sur le serveur uniquement, définir PUBLIC_ORIGIN avec l’origine HTTPS exacte du site Vercel, sans barre finale. Utiliser un domaine stable par environnement. Une autre URL de déploiement sera refusée pour les écritures. Le conteneur définit NODE_ENV=production, HOST=0.0.0.0, PORT=3000 et DATABASE_PATH=/data/church.sqlite. Sauvegarder toute base existante avant transfert, restaurer hors ligne et contrôler les données avant bascule. Voir [sauvegardes](../bloc-02/README.md) et [accès initiaux](../bloc-03/README.md). Réserver ADMIN_NAME, ADMIN_PASSWORD_HASH et les variables VAPID au coffre du serveur. Aucun mot de passe par défaut.
3. Dans Vercel → Settings → Environment Variables, définir BACKEND_ORIGIN pour Production avec l’origine publique HTTPS de ce serveur sans chemin, identifiants ni barre finale. Pour Preview, limiter cette variable à une branche de confiance reliée à un autre serveur et une base de test. Ne jamais diriger une prévisualisation non validée vers les données réelles. L’origine figure dans les règles de routage. Relancer le déploiement après tout changement.
4. Vérifier /api/v1/health (server et database à ok), /admin/ sans session, connexion puis déconnexion avec compte de test, présence et lecture du registre après redémarrage. Contrôler Set-Cookie, absence de cache privé, flux /api/v1/events et reconnexion après délai du proxy. Tester le service worker, la consultation hors ligne, les images et les formulaires sur téléphone. Vérifier Web Push séparément après configuration VAPID.

## Automatisation après validation

Dans GitHub → Settings → Rules → Rulesets, protéger main, exiger une pull request et le contrôle verification de Validation V2, interdire les poussées directes. Activer GitHub Actions si nécessaire. Faire valider puis fusionner la V2 avant de connecter main. Vérifier la compatibilité des autres branches avant d’autoriser leurs aperçus.

Dans Vercel → Settings → Git → Connect Git Repository, autoriser l’application Vercel uniquement pour kobekem182-collab/cri-d-espoir-church. Dans Settings → Environments → Production → Branch Tracking, choisir main. Les poussées sur les branches de développement déclenchent les aperçus et chaque fusion validée sur main déclenche la production. La seule présence du fichier YAML ne bloque pas une publication sans règle GitHub. Configurer aussi le déploiement du service Docker depuis main chez son hébergeur. Vérifier sur les deux plateformes le SHA du commit déployé. En cas de problème, revenir aux versions compatibles précédentes sans écraser le disque.

## Contrôles locaux

npm test vérifie l’API, la restauration, les chemins HTML/CSS locaux, les icônes et l’isolation de la sortie. Le test Chromium TEST_BUILD=1 sert la sortie compilée avec Express en local et une base temporaire. Il ne reproduit pas le réseau Vercel. La construction Docker standard utilise docker build -t church . Si un proxy d’entreprise requiert une autorité interne, passer le certificat public à BuildKit via --secret id=ca,src=CHEMIN_PEM.

Captures locales avec données de test · [Accueil](accueil.png) · [Administration mobile](mobile.png)
