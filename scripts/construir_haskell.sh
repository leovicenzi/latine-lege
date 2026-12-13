#!/bin/sh
# Boot-library-only build: no Cabal index, Python, Aeson, package downloads or network.
set -eu
PROJECT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
CACHE="$PROJECT/core/dist-build"
mkdir -p "$CACHE"
command=${1:-build}
if [ "$#" -gt 3 ]; then echo 'Uso: construir_haskell.sh [build|check|resources|sync|sync-check|verify-legacy|test|compile] [ROOT] [OUTPUT]' >&2; exit 2; fi
root=${2:-$PROJECT}
output=${3:-dist/haskell}
case "$command" in
  build|check|resources|sync|sync-check|verify-legacy|compile) source="$PROJECT/core/build-app/Main.hs"; binary="$CACHE/latine-lege-build"; objects="$CACHE/app" ;;
  test) source="$PROJECT/core/build-test/Main.hs"; binary="$CACHE/static-build-tests"; objects="$CACHE/tests" ;;
  *) echo "Comando desconhecido: $command" >&2; exit 2 ;;
esac
mkdir -p "$objects"
ghc -package-env - -hide-all-packages -no-user-package-db \
  -package base -package text -package bytestring -package containers -package directory -package filepath \
  -O1 -Wall -Werror -i"$PROJECT/core/json-src" -i"$PROJECT/core/build-src" -i"$PROJECT/core/build-test" \
  -outputdir "$objects" "$source" -o "$binary" >&2
case "$command" in
  compile) exit 0 ;;
  test) cd "$root"; exec "$binary" ;;
  resources|sync|sync-check|verify-legacy) exec "$binary" "$command" "$root" ;;
  *) exec "$binary" "$command" "$root" "$output" ;;
esac
