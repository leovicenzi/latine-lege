#!/bin/sh
# Documentary core with GHC boot libraries only. No Cabal/index/downloads needed.
set -eu
PROJECT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
CACHE="$PROJECT/core/dist-build"
if [ "$#" -gt 1 ]; then echo 'Uso: nucleo_haskell.sh [compile|test]' >&2; exit 2; fi
case "${1:-compile}" in
  compile) source="$PROJECT/core/app/Main.hs"; binary="$CACHE/latine-lege-core"; objects="$CACHE/core-app" ;;
  test) source="$PROJECT/core/test/Main.hs"; binary="$CACHE/core-tests"; objects="$CACHE/core-tests-objects" ;;
  *) echo 'Uso: nucleo_haskell.sh [compile|test]' >&2; exit 2 ;;
esac
mkdir -p "$objects"
ghc -package-env - -hide-all-packages -no-user-package-db \
  -package base -package text -package bytestring -package containers -package time \
  -O1 -Wall -Werror -i"$PROJECT/core/json-src" -i"$PROJECT/core/src" -i"$PROJECT/core/test" \
  -outputdir "$objects" "$source" -o "$binary" >&2
if [ "${1:-compile}" = test ]; then cd "$PROJECT"; exec "$binary"; fi
