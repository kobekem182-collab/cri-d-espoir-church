# Photographies de l’accueil

Dans **Administration → Tableau de bord → Accueil · Diaporama**, choisir les photos, puis régler le temps de lecture et la durée de transition. Le bouton **Prévisualiser le diaporama** affiche la sélection en cours dans le même lecteur que sur le site. Après une modification, relancer la prévisualisation. **Publier le diaporama** demande confirmation.

Le réglage initial est de sept secondes par photo et 1 250 ms par transition. La pause du visiteur reste locale. La préférence système de réduction des animations coupe la lecture automatique au chargement et les déplacements à la navigation. La page reste défilable verticalement.

Les six fichiers officiels `images/eglise-*.jpeg` constituent la sélection initiale. Une sélection déjà enregistrée dans SQLite reste prioritaire. L’éditeur accepte une à douze photos, dont cinq au maximum sont proposées simultanément en vignettes. Les anciennes légendes ne sont plus affichées. Les informations personnalisées de la page d’accueil apparaissent en dehors de la scène.

## Intégration

- `GET /api/v1/slides` conserve le format tableau existant. La propriété facultative `playback` de la première entrée contient `seconds` (3 à 60), `speed` en millisecondes (300 à 3 000) et `auto` (booléen).
- `PUT /api/v1/admin/slides` conserve les permissions et le stockage de la sélection dans `front_layout`. La publication émet l’événement `slides`.
- Le cache public contient les six photos locales et les fichiers du lecteur. Les photos ajoutées via l’API et les changements administratifs demandent une connexion.

## Vérification locale

Après installation des dépendances et de Playwright pour Python avec Chromium, exécuter `npm test`, puis `CAPTURES=/tmp/accueil python tests/browser.py`. Les tests utilisent une base temporaire et un compte de test. Le parcours inclut les vérifications de `tests/cinema.py`.

[Ordinateur](ordinateur.png) · [Mobile](accueil.png) · [Transition en cours](transition.png) · [Prévisualisation dans l’administration](apercu.png)
