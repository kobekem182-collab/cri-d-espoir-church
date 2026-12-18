#!/usr/bin/env bash
set -eu
umask 077
if [[ "${1:-}" == --generate ]]; then
  [[ -t 1 ]] || { echo "Utilisez directement le terminal privé de Termux." >&2; exit 1; }
  secret=$(node -e "process.stdout.write(require('node:crypto').randomBytes(15).toString('base64url'))")
  printf '%s' "$secret" | node --env-file-if-exists=.env backend/owner.js
  if [[ "${2:-}" == --copy ]] && command -v termux-clipboard-set >/dev/null &&
    printf '%s' "$secret" | timeout 5 termux-clipboard-set 2>/dev/null; then
    echo "Mot de passe copié. Collez-le dans Chrome puis videz le presse-papiers."
  else
    printf 'Copiez uniquement la ligne suivante et gardez-la privée.\n%s\n' "$secret"
  fi
  unset secret
  exit 0
fi
read -rsp "Mot de passe propriétaire (14 à 256 caractères) : " secret
printf '\n'
read -rsp "Confirmation : " repeat
printf '\n'
[[ "$secret" == "$repeat" ]] || { echo "Confirmation différente"; exit 1; }
printf '%s' "$secret" | node --env-file-if-exists=.env backend/owner.js
