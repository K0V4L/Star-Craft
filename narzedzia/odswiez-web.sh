#!/usr/bin/env bash
# Odświeża folder web/ z roboczego folderu gry i sprawdza, czy nic prywatnego nie trafia do publicznego repozytorium.
# Użycie: narzedzia/odswiez-web.sh <folder gry>
set -euo pipefail
src=${1:?podaj folder gry}; web="$(cd "$(dirname "$0")/.." && pwd)/web"
[ -f "$src/index.html" ] && [ -f "$src/js/main.js" ] || { echo "To nie jest folder gry: $src"; exit 1; }
mkdir -p "$web"
# Pliki licencji istnieją tylko w repozytorium.
find "$web" -mindepth 1 -maxdepth 1 ! -name 'LICEN*.txt' -exec rm -rf {} +
cp -r "$src/." "$web/"
find "$web" -name __pycache__ -prune -exec rm -rf {} +
find "$web" -type f -exec chmod 644 {} +
diff -rq -x 'LICEN*.txt' -x __pycache__ "$src" "$web"
if grep -rnIE '/Users/[a-z]|[A-Za-z0-9._%+-]+@(gmail|icloud|outlook|hotmail|wp|o2|onet|interia)\.|gh[pousr]_[A-Za-z0-9]{20}|github_pat_|sk-[A-Za-z0-9_-]{20}|AKIA[A-Z0-9]{16}|BEGIN [A-Z ]*PRIVATE KEY' "$web"; then
  echo "STOP: powyższe wygląda na dane prywatne lub klucz."; exit 1
fi
# Kontrola kodu, gdy LINT wskazuje folder z `npm i eslint@9 globals`.
if [ -n "${LINT:-}" ]; then
  out=$(cd "$LINT" && node "$web/tools/lint.mjs" "$web/js")
  if grep '!!' <<<"$out"; then echo "STOP: błędy w kodzie gry."; exit 1; fi
fi
echo "Gotowe: $(find "$web" -type f | wc -l) plików, $(du -sh "$web" | cut -f1)"
