# Administration et présences

[Tableau de bord](tableau.png) · [Registre](registre.png) · [Arrivée](arrivee.png) · [Mobile](mobile.png)

Captures Chromium locales avec des entrées fictives sur base temporaire. Le format des champs de date natifs dépend du navigateur.

## Utilisation

Dans Présences, choisir Nouvelle arrivée, renseigner le nom et le grade ou l’équipe. Protocole et Ouvriers figurent dans les suggestions. Les autres grades peuvent être saisis librement. Sélectionner Sortie sur la ligne concernée pour clôturer le service. Les heures, préremplies et modifiables, correspondent à Kinshasa. Pour une sortie après minuit, retrouver la fiche au jour d’arrivée. Les compteurs du tableau portent uniquement sur les arrivées du jour et sont actualisés toutes les 30 secondes. Cliquer sur une équipe ouvre ses présences encore en cours.

Le pointage est réservé au personnel autorisé dans l’administration. Ne pas partager le compte administrateur. Un homonyme doit être distingué par un identifiant ajouté au nom. Deux personnes portant exactement le même nom ne peuvent avoir de service ouvert simultanément. Les présences du personnel sont distinctes des inscriptions aux événements.

## API et conservation

Effectuer une sauvegarde avant mise à niveau. La migration additive 003 crée staff_shifts et attribue la permission attendance au rôle admin. Aucun droit pour le rôle editor. Les routes authentifiées utilisent le même contrôle d’origine que les publications.

- GET /api/v1/admin/attendance?date=AAAA-MM-JJ retourne les entrées du jour, les grades connus et l’heure locale.
- POST /api/v1/admin/attendance accepte person, grade, arrival et éventuellement departure. Format local AAAA-MM-JJThh:mm.
- PATCH /api/v1/admin/attendance/:id accepte departure. Les horaires futurs ou inversés sont refusés. Un chevauchement ou une seconde clôture renvoie 409.

Les opérations sont journalisées par référence. Le registre contient des données personnelles persistantes. Définir une durée de conservation, une procédure de rectification et un calendrier de suppression avant exploitation réelle. La purge des journaux du serveur ne supprime pas les pointages.
