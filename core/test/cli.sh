#!/bin/sh
# Developer-only smoke test; no Python, browser, database or network.
set -eu
cd "$(dirname "$0")/.."
if [ -n "${LATINE_LEGE_CORE:-}" ]; then
  bin=$LATINE_LEGE_CORE
else
  cabal build --offline exe:latine-lege-core >/dev/null
  bin=$(cabal list-bin exe:latine-lege-core)
fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
fixture=test/synthetic.json
"$bin" validate "$fixture" >"$tmp/valid"
grep -q '"valid":true' "$tmp/valid"
"$bin" summary "$fixture" >"$tmp/summary"
grep -q '"selectedOccurrenceCount":7' "$tmp/summary"
"$bin" counts "$fixture" >"$tmp/counts"
grep -q 'cælum,' "$tmp/counts"
"$bin" counts "$fixture" l1 >"$tmp/lexeme"
"$bin" dossier "$fixture" l1 >"$tmp/dossier"
for axis in witness work reported; do
  "$bin" earliest "$fixture" l1 --axis "$axis" >"$tmp/$axis"
  grep -q "\"axis\":\"$axis\"" "$tmp/$axis"
done
"$bin" earliest "$fixture" l1 >"$tmp/default"
cmp "$tmp/default" "$tmp/witness"
"$bin" export "$fixture" >"$tmp/export"
"$bin" validate "$tmp/export" >/dev/null
"$bin" export "$tmp/export" >"$tmp/export2"
cmp "$tmp/export" "$tmp/export2"
printf '{"schemaVersion":1,"unknown":true}\n' >"$tmp/invalid"
printf '{' >"$tmp/malformed"
expect_failure() {
  if "$bin" "$@" >"$tmp/out" 2>"$tmp/err"; then
    echo "Expected failure: $*" >&2
    exit 1
  fi
  test -s "$tmp/err"
  test ! -s "$tmp/out"
}
for file in "$tmp/invalid" "$tmp/malformed" "$tmp/missing"; do
  for cmd in validate summary export counts; do expect_failure "$cmd" "$file"; done
  for cmd in dossier earliest; do expect_failure "$cmd" "$file" l1; done
done
expect_failure counts "$fixture" unknown
expect_failure dossier "$fixture" unknown
expect_failure earliest "$fixture" unknown
expect_failure earliest "$fixture" l1 --axis invalid
expect_failure
expect_failure validate
expect_failure nonsense "$fixture"
echo 'PASS CLI commands, canonical roundtrip, default axis, error handling'
