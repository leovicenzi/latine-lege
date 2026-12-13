# Latine Lege — Haskell core

## New source/editorial/static-build pipeline

`build-src/LatineLege/Build/` and `build-app/` implement the first migrated construction stages. They consume the corpus plus `../editorial/`, generate the three indexes/concordances, normalized/exact frequencies, annotated progression, flexion/grammar inventories, grammatical dashboards and static lessons/book payloads, and use only GHC boot libraries. Semantic grammatical axes and pending/decided analyses have explicit types; explanatory fields remain editorial JSON. `analyses` declares the material inputs; absent configuration means a partial build with no grammatical claims. Python index/frequency/flexion/grammar/library/etymology generators and production bridges have been removed. Reader and all three library pages now use maintained pure Haskell renderers with explicit publication inputs. `sync`/`sync-check` operate only on known generated root routes; authored assets/corpus/editorial inputs are never synchronized over. Python remains an independent test oracle and optional legacy exec wrapper, not a content-generation dependency. Build directly without Cabal, Aeson, Python or package downloads via `sh ../scripts/construir_haskell.sh build`; `test`, `check` and `verify-legacy` are also supported. The Pages workflow publishes the validated migrated outputs; audit/research files are still assembled by a distribution whitelist, not by a second content generator. See [migration scope, contracts and limits](../docs/MIGRACAO-HASKELL.md).

The following documentation concerns the documentary research library in `src/`. It no longer uses Aeson: both components depend on the single parser/encoder in `json-src/LatineLege/JSON/Value.hs`. The existing `Build.JSON` module only re-exports it. Domain validation and build orchestration remain independent; these are not two competing editorial datasets.

## Documentary research library and CLI

A pure, reusable research-data validation/query library, plus an offline JSON CLI. This is **not a front-end dependency**, a new atlas, a global lexicon, or a historical truth validator. Nothing here loads into the reader. There is no runtime network, database, Python, browser, model, geolocation, inferred word-birth year, or route/genealogy inference.

The interchange contract is [SCHEMA.md](SCHEMA.md). `cabal.project.freeze` pins the GHC 9.14.1 boot-library plan. Both project files disable external package repositories; no Hackage index or package download is required. The parent project curates `../data/etymology/genesis-1-1.json` separately; the core never edits it. `test/synthetic.json` is an explicitly illustrative fixture, **not historical research**. Its source text preserves `In princípio creávit Deus cælum, et terram.` and its seven one-based addresses; generic validation does not assume that every dataset contains these seven words.

## Build and check

Tested with GHC 9.14.1 and, optionally, cabal-install 3.18.2.0. Documentary dependencies are only GHC boot libraries: `base`, `text`, `containers`, `bytestring`, `time`, plus the internal shared JSON component. No Aeson or transitive external packages remain. Installing GHC itself may require network; compiling and running with an installed GHC do not.

Without Cabal, from the repository root:

```sh
sh scripts/nucleo_haskell.sh compile
sh scripts/nucleo_haskell.sh test
LATINE_LEGE_CORE="$PWD/core/dist-build/latine-lege-core" sh core/test/cli.sh
core/dist-build/latine-lege-core validate data/etymology/genesis-1-1.json
```

The script hides all unlisted packages and the user package DB, with `-Wall -Werror`. The CLI smoke test accepts an explicit `LATINE_LEGE_CORE`; otherwise it uses the optional Cabal build below.

```sh
cd core
cabal build --offline all
cabal test --offline all --test-show-details=direct
sh test/cli.sh

cabal run latine-lege-core -- validate ../data/etymology/genesis-1-1.json
cabal run latine-lege-core -- summary ../data/etymology/genesis-1-1.json
cabal run latine-lege-core -- dossier ../data/etymology/genesis-1-1.json la-principium
cabal run latine-lege-core -- counts ../data/etymology/genesis-1-1.json
cabal run latine-lege-core -- counts ../data/etymology/genesis-1-1.json la-principium
cabal run latine-lege-core -- earliest ../data/etymology/genesis-1-1.json la-principium
cabal run latine-lege-core -- earliest ../data/etymology/genesis-1-1.json la-principium --axis work
cabal run latine-lege-core -- earliest ../data/etymology/genesis-1-1.json la-principium --axis reported
cabal run latine-lege-core -- export ../data/etymology/genesis-1-1.json
```

Replace `la-principium` with the dataset's **lexeme ID**, not an approximate lemma string. For a self-contained smoke run use `test/synthetic.json` and ID `l1`. With Cabal 3.18, commands also work from the repository root using `cabal run --project-dir=core latine-lege-core -- …`; data paths remain relative to the invoking directory. Use `--project-dir`, not the relative `--project-file=core/cabal.project` form (the latter does not set the package base directory correctly with this Cabal version). For machine-readable stdout without Cabal's build messages, build once and invoke the executable path printed by `cabal list-bin exe:latine-lege-core` (inside `core`).

The CLI emits deterministic JSON, with recursively sorted object keys (array order and exact strings retained). This is the core's canonical encoding, **not a claim of RFC 8785 compliance**. Strict UTF-8 decoding and the shared local parser reject invalid scalars, duplicate decoded keys (including escaped-equivalent keys), BOMs, trailing input and nesting beyond 128 containers. The entire dataset is validated before *any* query/export. All schema numbers are integral: decimal/exponent spellings such as `1.0` and `1e0` are accepted exactly, without `Double`, and documentary export writes ordinary integer notation. This differs from the build encoder, which retains numeric lexemes. Object keys are sorted and arrays/text remain exact. Current real/synthetic CLI outputs have no byte differences from the previous Aeson implementation. There is no additional fixed input-byte or historical-year magnitude quota; arbitrarily large positive exponents on nonzero numbers can demand substantial memory/CPU, so this is not an adversarial-input resource sandbox. Bad arguments, unreadable paths, decode failures, invalid data and unknown lexeme IDs produce a clean stderr diagnostic and nonzero exit code. Export does not write back to the input.

## Pure library APIs

- `LatineLege.Types`: nominal-role `Id entity` with hidden positional constructor, `mkId` and ordinary read-only `idText` (no record-update bypass), distinct entity markers, typed `Date`, `DatingTarget`, `Decision`, `Statement`, `Axis`, `Status`. Dates deliberately have **no `Ord` instance**. `bounds` supplies only conservative bounded estimates.
- `LatineLege.Document`: explicit schema-v1 records for the snapshot, files, sources, consultations, evidence, works, editions, witnesses, datings, lexemes, forms, addresses, occurrences, identifications, relations, reports, gaps, notes and dossiers. `Document` stores no JSON payloads. References use nominal `Id entity`; required evidence uses `NonEmpty`; nullable data uses `Maybe`; closed wire vocabularies have ADTs. Editorial wording, language and open kind/representation vocabularies remain exact text. Timestamps and hashes retain their original spelling in distinct wrappers, not a normalized UTC time or historical year.
- `LatineLege.Document.Codec`: `parseDocument :: Value -> Either String Document`, `documentJSON`, and explicit per-record encoders. This is the **sole record-schema implementation**: strict keys, positive/exact integers, excerpts, timestamps, nullable fields and whole-document depth are checked here using shared scalar/tagged-sum primitives. Parsing establishes structure but **does not check cross references**.
- `LatineLege.JSON`: compatibility interchange boundary with local `Value(..)`, `decodeJSON`, canonical encoding and tagged-sum helpers (`parseDate`/`dateJSON`, etc.). `checkShape` delegates to the typed decoder; the old record schema table is removed, not retained in parallel. `JSON.Primitives` is internal, not a second domain model.
- `LatineLege.Validation`: opaque `Dataset` containing **only a typed `Document`**. `importDataset :: ByteString -> Either String Dataset` and `validateDataset :: Value -> Either String Dataset` check the entire codec contract and typed reference/evidence rules before constructing it. `datasetDocument` is an ordinary read-only function, **not an exported record selector**: callers cannot replace the validated payload through record update. There is no unchecked constructor/coercion API. `datasetJSON` and `exportDataset` encode the typed data. `lookupEntity` is only a legacy output adapter for ID-bearing lists; unknown lists and dossiers return `Nothing`. In particular, an old accidental empty-ID match on a singleton dossier list is no longer supported; use `dossier` or typed access for dossier identity.
- `LatineLege.Query`: `summary`, `counts`, `dossier`, `earliest`. Queries read typed records and match domain constructors; they do not reparse JSON fields/dates. JSON is built only for output. Queries are pure; lexeme-dependent queries return `Either QueryError Value`. No IO or hidden external service is used.

Domain constructors are editable data, not an alternative validation gate. They can describe invalid scalar values/references; only a `Dataset` authorizes queries. Typed records and a successful import do not certify examination, source authenticity, historical truth or completeness. This migration covers the **schema-v1 documentary tree**, not every editorial JSON file in the wider project. Canonical CLI payload parity is not a promise that derived `Show` or incidental in-memory JSON object ordering stays identical.

Example library use:

```haskell
case importDataset bytes of
  Left problem -> putStrLn problem
  Right dataset -> case earliest dataset "la-principium" WitnessAxis of
    Left problem -> print problem
    Right answer -> BL.putStr (canonicalJSON answer)
```

## Interpretation and safety boundaries

**Scope:** all counts describe *only selected occurrences in this snapshot*. Exact surface counts include punctuation; exact form-spelling counts use the explicitly recorded form, not accent removal, lowercasing, ligature expansion, or fuzzy matching. `formCounts` additionally distinguishes form IDs. Accepted assignments are `assigned` with `reviewed` status only. Assigned `reported` records have their own `reportedIdentifications` bucket and do not enter curated counts or the default earliest frontier; candidates, disputed, unresolved and absent identifications are separate. One current identification per occurrence prevents double counting. A lexeme filter includes relevant candidate/disputed records but never counts them as accepted. An unresolved identification cannot be attributed to a particular lexeme and therefore appears only in unfiltered counts. A reconstructed lexeme cannot receive a positively assigned textual occurrence.

**Chronology:** default `witness` axis uses only the occurrence's witness-production datings. `work` uses only that witness's linked work-composition datings, never as a proxy for witness production. `reported` uses secondary attestation reports with explicit date role. Every result keeps direct occurrence candidates and reported claims in separate sections, with original expressions, IDs, evidence, consultation and source records. On the reported axis, `reportedEntries.byDateRole` contains **separate** frontier/later/imprecise partitions for work composition, witness production, edition publication and unresolved roles. These never compete in a cross-role frontier. On witness/work axes, incompatible-role reports (including unresolved role) are visible in `ineligibleReports`, never dated competitors. Reported claims do not enter the direct-occurrence frontier. Unreviewed assigned records remain visible in `reportedAssignmentEntries` but not that frontier. A verified report link requires a reviewed matching identification and a compatible form.

Only full exact years, full centuries and bounded uncertainty intervals provide ranges. Circa, unknown/unresolved wording, partial centuries, open dates and duration intervals remain imprecise, with no invented tolerances or subcentury cutoffs. Multiple datings for one candidate produce the envelope of their bounds; if any dating is imprecise the candidate remains imprecise. Conflicting datings are not silently adjudicated. The frontier retains every bounded candidate not strictly preceded by another candidate's entire interval (`earlier.upper < candidate.lower`), so overlapping ranges remain visible. Later bounded entries and imprecise/undated entries are separate; the existence of imprecise candidates prevents any claim of absolute earliest use.

Input historical years must be positive with explicit BCE/CE; zero and negative input years are rejected. Returned bound integers are **chronological coordinates**, not historical era labels: `1 BCE = 0`, `2 BCE = -1`, `1 CE = 1`. This adjacency convention makes BCE/CE ordering correct without inventing a historical year zero. The original era-labelled dates always accompany bounds.

**Evidence:** every assertion's evidence references must exist. Consultations supporting evidence must be `used` with `readState:"examined"`; source IDs must agree. An unknown reading timestamp remains `readAt:null`, rather than being manufactured from the integration date. Unexamined/unknown reading states cannot support evidence; a timestamp alone is not examination. Actual occurrences require directly read evidence. Datings, identifications and etymological relations can legitimately rely on scholarly secondary evidence, with their mode and epistemic status preserved; they are not forcibly recast as attestation reports. For example, an inspected occurrence plus an unknown witness-production date and a separate catalogue-supported edition-publication date is representable without pretending that a title-page was inspected. Reading a dictionary is not direct inspection of the manuscript it cites. Timestamps never date an occurrence. Source body examination is declared metadata, not something a validator can independently certify. SHA256 strings are syntax-checked, **not recomputed against temporary bodies or filesystem files**. Evidence excerpts must be nonblank and at most 1000 Unicode characters. Full source bodies belong in temporary research storage, not this package or public datasets.

The parent project has not selected a license for new code/notes. The Cabal declaration is `license: NONE`; no BSD or other blanket license is granted by this package metadata. Dependencies retain their own licenses.

Automated integrity checks do not certify philological conclusions, chronology, source authenticity, completeness, or mastery. Dossiers expose supported editorial notes and their linked provenance; they do not turn uncertainty into equality or a map.

## Tests

`cabal test` exercises strict shapes and foreign keys, unknown IDs, evidence/consultation consistency and examined bodies, excerpt limits, distinct graphic forms, reviewed/reported/candidate/disputed/unresolved counts, reconstructed assignments, secondary scholarly relations/catalogue dating, separate reported-role frontiers, all temporal/relation/decision/target sums, BCE/year-zero handling, reversed and overlapping ranges, conservative centuries/circa/open/duration dates, work/witness/report separation, verified-report links, dossier provenance, and deterministic JSON roundtrips. Synthetic interval cases provide additional bounded-envelope checks without a test-framework dependency.

`sh test/cli.sh` invokes the actual built executable for every command, default/explicit axes, export/reimport stability, missing/unreadable inputs, malformed/invalid data, unknown lexemes and invalid/missing arguments. Build artifacts remain under ignored `dist-newstyle/` or `dist-build/`; no compiled binaries should be committed. Project integration lives in `../.github/workflows/haskell-core.yml`, `../tests/test_etymology_core.py` and `../scripts/verificar_etimologia_core.py`; the existing reader/build does not depend on this documentary domain component. Both use the same local JSON implementation, independently of Aeson/Cabal. There are 567 documentary assertions, including consistent whole-document depth boundaries for byte import/direct construction, direct-constructor duplicate-key rejection, object/number-independent dataset equality, exact large integers and decimal/exponent dates, malformed UTF-8, nesting limits, astral excerpt boundaries, and real dossier roundtrips. Independent executable checks also run with an empty `PATH` and verify that source bytes/mtimes remain unchanged. All 236 complete real/synthetic query payloads were compared to the pre-migration binary (`8cab091`): zero semantic or byte differences. The typed decoder also matched the previous schema's acceptance/rejection on 62,819 systematically mutated inputs. Independent review compared a further 2,680 CLI mutation cases, with zero mismatches and 1,936 full-response comparisons for accepted variants. Retained tests require every field of every entity kind, reject duplicate members/identities, and verify exact timestamps, nullable examination times and typed codec roundtrips. Compile probes reject cross-entity ID assignment/coercion, unvalidated-document queries, external Dataset/ID record update and Document-to-Dataset coercion, while permitting read-only typed access. All 142 Python tests pass without skips. This is migration evidence, not a second retained production implementation.
