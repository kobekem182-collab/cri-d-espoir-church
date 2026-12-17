# Centre Missionnaire Cri d’Espoir Church — Audit du bloc 01

Base examinée `3e1ad6f`. Les 69 fichiers suivis comprennent 33 images locales, 11 documents HTML, 11 feuilles CSS, 11 scripts et trois fichiers de documentation ou de configuration Git. Aucun gestionnaire de dépendances, processus de compilation, serveur applicatif, schéma de base, API interne, manifeste PWA ou suite de tests dans cette version. Le site se sert directement en HTTP statique. Des images Unsplash et des cartes Google Maps dépendent de services externes.

## Identité conservée

« Délivrer, Former, Envoyer ». Le dépôt indique le révérend Mike Wabantu, un siège à Kinshasa, commune de N’Sele, avenue Tamudele numéro 17, et des contacts par téléphone, SMS et WhatsApp. Ces informations proviennent du site et restent à confirmer auprès de l’église. Logo, photos du bâtiment, portrait, couple pastoral et galerie conservés.

## État des parcours

| Espace | Résultat et limites |
|---|---|
| Accueil | Menu, carrousel et sélection FR, EN, ZH, HI opérationnels. Liens Dons et Jeunesse réparés. Pause manuelle et préférence de mouvement réduit. |
| À propos et Pasteur | Présentation, horaires et contenus locaux. En-tête À propos réaligné. Aucun traitement serveur des demandes pastorales identifié. |
| Inscriptions | Six panneaux et validation locale. Correction de la variable d’année non définie. Aucune transmission persistante des inscriptions ou présences. Genèse reste sans destination et son lien est désactivé. |
| Bibliothèque et boutique | Quatre ouvrages dans le catalogue JS, sept références de boutique. Casse et chemins des images corrigés. Retrait des deux fiches HTML génériques sans ouvrage associé. |
| Dons et commandes | Interfaces locales sans preuve de transaction ni de confirmation serveur. Aucune transaction exécutée. |
| Jeunesse | Référence du couple corrigée. Neuf références à des fichiers absents retirées en gardant les activités et les fonds existants. Photos à fournir pour les formations, la prière, l’évangélisation et les sports. |
| Médias | Introduction fonctionnelle. Les quatre ancres mènent désormais aux cartes de disponibilité et de contact. Aucun flux, programme ou service de rediffusion configuré. |
| Contact | Fond local restauré. Canaux externes non sollicités. Traductions incomplètes, notamment sur Contact et Médias. |
| Administration | Démonstration uniquement. Identifiants comparés dans le JavaScript public, publications dans localStorage, sans synchronisation publique ni contrôle serveur. Ne pas y saisir de données réelles. |

## Continuité

Charger `design.css` après la feuille de chaque page. Garder la clé de préférence `churchLanguage`. Pour les prochains blocs, centraliser les appels dans un client commun, avec une API versionnée, autorisations contrôlées côté serveur et migrations de base de données. Isoler les données des membres des contenus publics. Avant production, remplacer la connexion de démonstration, protéger les données personnelles et vérifier les services externes. Aucun de ces services futurs n’est simulé ici.

## Vérification locale

Depuis la racine, servir avec `python -m http.server 8000 --bind 127.0.0.1`. Les onze scripts passent `node --check`. Contrôle Chromium via Playwright sur HTTP local, mouvement réduit, requêtes HTTPS externes bloquées. Sur les onze pages à 320, 390, 768, 1280 et 1440 px de large, aucun débordement horizontal du document, aucune exception JavaScript et aucune réponse locale 404 observés. Contrôle des chemins HTML locaux et des ancres sur les pages chargées. Ces mesures ne garantissent pas chaque état interactif ni la compatibilité Safari.

À 390 px, ouverture du menu puis Échap, photo suivante, reprise du diaporama, rechargement dans les quatre langues, ouverture de chacune des six démarches, passage de l’introduction Médias et connexion puis déconnexion de démonstration réussis. Aucun envoi de données. Tests sur navigateur simulé, sans téléphone physique.

[Mobile](accueil-390.png) · [Tablette](accueil-768.png) · [Ordinateur](accueil-1440.png)

## Fichiers de l’application modifiés
- admin/index.html
- app.js
- design.css
- index.html
- pages/a-propos.html
- pages/bibliotheque.html
- pages/boutique.css
- pages/boutique.html
- pages/boutique.js
- pages/contact.css
- pages/contact.html
- pages/dons.html
- pages/inscription.html
- pages/inscription.js
- pages/jeunesse.html
- pages/medias.html
- pages/notre-pasteur.html
