# Cri d’Espoir Church

Site public et administration centrale du Centre Missionnaire Cri d’Espoir Church.

## Démarrage

Installez **Node.js 24 ou supérieur**, ouvrez le dossier du dépôt dans VS Code et lancez ces commandes dans le terminal intégré.

```bash
npm ci
npm run compte -- central "Votre nom complet"
npm start
```

Le terminal demande le mot de passe avec saisie masquée. Utilisez un secret individuel d’au moins 14 caractères. Ouvrez `http://localhost:3000/admin/` et connectez-vous avec le nom configuré. Le site public est sur `http://localhost:3000/`. Si par « Go Server » vous entendez l’extension Live Server de VS Code, utilisez `npm start` pour ce projet. Le serveur Node sert le site et les fonctions de connexion, de commentaires et de radio sur le même port.

```bash
npm run compte -- youth "Nom du responsable jeunesse"
npm run compte -- remove "Nom d’une personne sortante"
```

Relancer la commande avec le même nom permet de changer le rôle ou le mot de passe et révoque ses sessions. Les mots de passe sont salés et hachés avec scrypt dans SQLite. Après la mise à jour, créez les comptes nominatifs sur le serveur existant. Les données de l’église restent dans le même dossier `CHURCH_DATA`.

| Variable | Usage |
| --- | --- |
| `PORT`, `HOST` | Port et interface d’écoute |
| `CHURCH_DATA` | Dossier persistant pour SQLite, photos et enregistrements audio |
| `CHURCH_SECURE_COOKIE=1` | Cookies administrateur réservés à HTTPS |
| `CHURCH_ORIGIN` | Origine HTTPS publique si le proxy réécrit l’en-tête Host |
| `CHURCH_SMTP_URL`, `CHURCH_QR_FROM` | Serveur SMTP et adresse expéditrice pour envoyer le QR aux membres qui renseignent leur courriel |
| `CHURCH_TRANSLATION_URL`, `CHURCH_TRANSLATION_KEY` | URL complète de l’endpoint LibreTranslate `/translate` et éventuelle clé API. Activez les modèles fr, en, zh et hi sur le fournisseur. |
| `CHURCH_SMS_ACCOUNT_SID`, `CHURCH_SMS_AUTH_TOKEN`, `CHURCH_SMS_VERIFY_SID` | Compte et service Twilio Verify pour confirmer le téléphone d’un visiteur |

En hébergement, utilisez HTTPS, un volume persistant privé pour `CHURCH_DATA` et un seul processus Node. Le direct radio utilise le microphone du navigateur avec WebM/Opus et une réponse HTTP continue. Laissez le proxy transmettre les segments sans mise en mémoire tampon. Sauvegardez régulièrement la base avec l’API de sauvegarde SQLite et copiez le dossier média.

## Administration

- L’éditeur affiche les publications dans la rubrique sélectionnée. Les catégories Accueil, Actualités et Événements alimentent l’accueil. Les contenus Pasteur alimentent sa page. Une mise en ligne exige les textes français, anglais, chinois et hindi. L’éditeur peut remplir les champs vides lorsque LibreTranslate est configuré.
- Les dossiers des membres et visiteurs sont consultables dans le registre. Le QR des membres est proposé au téléchargement après l’enregistrement. Les visiteurs reçoivent une référence de confirmation. Lorsque Twilio Verify est configuré, l’enregistrement visiteur exige aussi la validation du code SMS.
- Planifiez les cultes par groupe et par créneau. Le registre permet de retrouver un membre par nom ou QR et de préremplir son pointage dans l’administration. Le pointage depuis le site public est disponible pendant le créneau du culte.
- Le studio enregistre le microphone et rend la rediffusion disponible dans Médias à la fin de l’émission.

## Galerie, commentaires et contacts

Publiez une photo depuis Galerie ou Galerie Jeunesse. Le propriétaire peut l’archiver pour la retirer du site tout en conservant sa fiche et ses commentaires, ou supprimer définitivement la publication. La suppression retire ses commentaires et efface le fichier hébergé localement lorsqu’il ne sert plus à une autre publication.

Les commentaires sont ouverts aux visiteurs et passent par la file de modération. L’administration centrale voit toutes les rubriques et toutes les connexions de la semaine. Le compte Jeunesse accède à ses propres contenus, commentaires et connexions d’équipe.

Les rubriques Vision Jeunesse et À propos permettent de publier un nouveau texte dans les quatre langues. Le plus récemment modifié devient le texte public de la section. Les coordonnées du site se modifient depuis Coordonnées publiques. Dans Vidéos et TV/Direct, choisissez Vidéo pour une URL de fichier lisible par le navigateur, ou Lien pour renvoyer vers une page de diffusion externe.
