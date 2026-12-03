# Cri d’Espoir Church

Site public et administration centrale du Centre Missionnaire Cri d’Espoir Church.

## Démarrage

Node.js 24 ou supérieur. Depuis la racine du dépôt, installez les dépendances avec `npm ci`. Définissez `CHURCH_ADMIN_PASSWORD` avec un secret d'au moins 12 caractères dans les variables du serveur, puis lancez `npm start`. Le site écoute sur le port 3000 et l'administration est accessible à `/admin/`. Le nom de connexion est `responsable` par défaut.

| Variable | Usage |
| --- | --- |
| `CHURCH_ADMIN_NAME` | Nom de connexion de l’administration |
| `CHURCH_ADMIN_PASSWORD` | Mot de passe d’administration |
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
