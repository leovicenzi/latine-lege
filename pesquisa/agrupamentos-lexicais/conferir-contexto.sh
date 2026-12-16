#!/bin/sh
# Executar na raiz; não requer os analisadores ou os arquivos externos.
set -eu
scope=pesquisa/agrupamentos-lexicais
tmp=$(mktemp -d "${TMPDIR:-/tmp}/ll-contexto.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/$scope" "$tmp/build"
ghc --make -v0 -Wall -Werror -icore/build-src -icore/json-src -outputdir "$tmp/build" \
  -main-is Contexto "$scope/Contexto.hs" "$scope/Piloto.hs" -o "$tmp/audit"
"$tmp/audit" > "$tmp/out"
grep -Fxq '[175,6,4,165,2]' "$tmp/out"
tail -n +1 "$tmp/out"
awk -F '\t' 'NR >= 4 { n[$1]=$3; total+=$3 }
  END { exit !(total==6 && n["os:osso"]==1 && n["os:boca"]==1 && n["creo"]==2 && n["creator"]==1 && n["princeps"]==1) }' "$tmp/out"
ln -s "$PWD/editorial" "$tmp/editorial"
ln -s "$PWD/corpus" "$tmp/corpus"
cp "$scope/reserva-gn2.tsv" "$scope/contrastes.tsv" "$tmp/$scope/"
reject() {
  awk -F '\t' -v OFS='\t' "$1" "$scope/decisoes.tsv" > "$tmp/$scope/decisoes.tsv"
  if (cd "$tmp" && ./audit) > "$tmp/failure" 2>&1; then
    echo "Mutação aceita: $1" >&2; exit 1
  fi
  grep -Fq "$2" "$tmp/failure" || { tail -5 "$tmp/failure" >&2; exit 1; }
}
reject 'NR==2{print} {print}' 'Decisão duplicada'
reject 'NR!=2' 'Exigir exatamente'
reject 'NR==2{$5="Os"} {print}' 'Superfície ou motivo inválido'
reject 'NR==2{$7="os:boca"} {print}' 'Divergência da referência'
reject 'NR==4{$7="principium"} {print}' 'contradiz exclusão contextual'
reject 'NR==7{$7="creo"} {print}' 'contradiz exclusão contextual'
reject 'NR==8{$8="video|video"} {print}' 'Alternativas insuficientes ou duplicadas'
reject 'NR==8{$6="revisto";$7="video";$8="-"} {print}' 'Divergência da referência'
reject 'NR==3{$9=""} {print}' 'sem justificativa'
reject 'NR==5{$7="credo"} {print}' 'Lexema fora do piloto'
echo 'Contagens e dez rejeições contextuais conferidas.'
