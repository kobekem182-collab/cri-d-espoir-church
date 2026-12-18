#!/usr/bin/env bash
set -eu
umask 077
read -rsp "Mot de passe propriétaire (14 à 256 caractères) : " secret
printf '\n'
read -rsp "Confirmation : " repeat
printf '\n'
[[ "$secret" == "$repeat" ]] || { echo "Confirmation différente"; exit 1; }
printf '%s' "$secret" | node --env-file-if-exists=.env backend/owner.js
