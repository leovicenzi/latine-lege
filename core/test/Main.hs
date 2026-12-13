{-# LANGUAGE OverloadedStrings #-}
module Main (main) where

import qualified Data.ByteString.Lazy as BL
import qualified Data.Text.Encoding as TE
import qualified LatineLege.JSON.Value as Raw
import Data.Text (Text)
import qualified Data.Text as T
import Data.Either (isLeft, isRight)
import Control.Exception (IOException, catch)
import Control.Monad (forM_)
import System.Exit (exitFailure)
import LatineLege.Types
import LatineLege.JSON
import LatineLege.Validation
import LatineLege.Query
import DocumentTest (documentTests)

set :: Text -> Value -> Value -> Value
set k x (Object o) = Object ((k,x) : filter ((/= k) . fst) o)
set _ _ x = x
remove :: Text -> Value -> Value
remove k (Object o) = Object (filter ((/= k) . fst) o)
remove _ x = x
replaceFirst :: Text -> (Value -> Value) -> Value -> Value
replaceFirst k f root = case records root k of
  [] -> root
  x:xs -> set k (Array (f x:xs)) root
str :: Text -> Value
str = String
ident :: Text -> Int -> Text
ident p n = p <> T.pack (show n)
year :: Integer -> Value
year n = Object [("type",String "year"),("value",Object [("era",String "CE"),("year",number n)])]
interval :: Value -> Value -> Value
interval a b = Object [("type",String "interval"),("from",a),("to",b),("meaning",String "uncertainty")]
century :: Text -> Value
century p = Object [("type",String "century"),("century",number (4::Int)),("era",String "CE"),("part",String p)]
ev :: Value
ev = Array [String "ev"]
fixture :: Value
fixture = Object
  [("schemaVersion",number (1::Int)),("snapshot",Object [("id",String "synthetic"),("description",String "ILLUSTRATIVE ONLY: no historical assertions"),("selection",String "Seven synthetic occurrences preserving Gn 1,1 spelling"),("files",Array [])])
  ,("sources",Array [Object [("id",String "src"),("title",String "Synthetic source"),("url",String ""),("kind",String "fixture"),("bibliography",String "not research"),("limitations",String "invented fixture")]])
  ,("consultations",Array [Object [("id",String "con"),("source",String "src"),("mode",String "local_material"),("status",String "used"),("obtainedAt",Null),("readState",String "examined"),("readAt",String "2026-12-11T10:00:00Z"),("sha256",Null),("locator",String "fixture"),("notes",String "synthetic")]])
  ,("evidence",Array [Object [("id",String "ev"),("source",String "src"),("consultation",String "con"),("locator",String "fixture"),("mode",String "direct_reading"),("excerpt",String "Illustrative excerpt only."),("explanation",String "Synthetic test evidence"),("limitations",String "No historical validity")]])
  ,("works",Array [Object [("id",String "work"),("title",String "Synthetic work"),("description",String "")]])
  ,("editions",Array [])
  ,("witnesses",Array [Object [("id",String (ident "w" n)),("kind",String "digital_transcription"),("work",String "work"),("edition",Null),("description",String "synthetic")] | n <- [1..7]])
  ,("datings",Array [])
  ,("lexemes",Array [Object [("id",String (ident "l" n)),("lemma",String word),("language",String "la"),("status",String "attested"),("description",String "synthetic assignment")] | (n,word) <- zip [1..] wordsExact])
  ,("forms",Array [Object [("id",String (ident "f" n)),("spelling",String word),("language",String "la"),("representation",String "exact"),("description",String "")] | (n,word) <- zip [1..] wordsExact])
  ,("occurrences",Array [Object [("id",String (ident "o" n)),("form",String (ident "f" n)),("witness",String (ident "w" n)),("locator",String "Gn 1,1"),("surface",String word),("context",String "In princípio creávit Deus cælum, et terram."),("address",Object [("book",String "Gn"),("chapter",number (1::Int)),("verse",number (1::Int)),("word",number n)]),("evidence",ev),("usage",String "running_text")] | (n,word) <- zip [1..] ["In","princípio","creávit","Deus","cælum,","et","terram."::Text]])
  ,("identifications",Array [Object [("id",String (ident "i" n)),("occurrence",String (ident "o" n)),("decision",Object [("type",String "assigned"),("lexeme",String (ident "l" n))]),("sense",Null),("evidence",ev),("status",String "reviewed"),("explanation",String "synthetic decision")] | n <- [1..7]])
  ,("relations",Array []),("attestationReports",Array []),("gaps",Array []),("dossiers",Array [])]
  where wordsExact = ["In","princípio","creávit","Deus","cælum","et","terram"::Text]

dating :: Text -> Value -> Value -> Value
dating i target expression = Object [("id",String i),("target",target),("expression",expression),("evidence",ev),("explanation",String "Synthetic date only")]
wd :: Int -> Value -> Value
wd n = dating (ident "d" n) (Object [("type",String "witness_production"),("witness",String (ident "w" n))])
report :: Value
report = Object [("id",String "r"),("lexeme",String "l1"),("form",Null),("locator",String "fixture"),("reportedDate",year 5),("dateRole",String "unresolved"),("evidence",ev),("verifiedOccurrence",Null),("description",String "Synthetic secondary claim")]
allSame :: Value -> Value
allSame root = set "identifications" (Array [set "decision" (Object [("type",String "assigned"),("lexeme",String "l1")]) i | i <- records root "identifications"]) root
first :: [a] -> a
first (x:_) = x
first [] = error "Empty synthetic fixture (test bug)"
must :: Either String a -> a
must (Right x) = x
must (Left e) = error e
assert :: String -> Bool -> IO ()
assert name ok = if ok then putStrLn ("PASS " ++ name) else putStrLn ("FAIL " ++ name) >> exitFailure
result :: Either QueryError Value -> Value
result (Right x) = x
result (Left e) = error (show e)
entries :: Value -> Text -> Text -> [Value]
entries v section key = records (field v section) key
main :: IO ()
main = do
  let valid = validateDataset fixture
      d = must valid
      bad name mutation = assert name (isLeft (validateDataset (mutation fixture)))
  assert "synthetic fixture validates" (isRight valid)
  assert "import/export roundtrip" (importDataset (exportDataset d) == Right d)
  assert "canonical idempotence" (fmap exportDataset (importDataset (exportDataset d)) == Right (exportDataset d))
  assert "canonical keys sorted recursively" (canonicalJSON (Object [("z",Object [("b",Boolean True),("a",Boolean False)]),("a",Boolean True)]) == "{\"a\":true,\"z\":{\"a\":false,\"b\":true}}")
  assert "malformed JSON rejected" (isLeft (importDataset "{"))
  forM_ ["{\"x\":1,\"x\":2}", "{\"x\":[{\"a\":1,\"a\":2}]}", "{\"a\":1,\"\\u0061\":2}"] $ \bytes ->
    assert "duplicate JSON keys rejected before Value loses them" (case decodeJSON bytes of
      Left message -> "JSON: duplicate object key" `T.isInfixOf` T.pack message
      Right _ -> False)
  bad "unknown root key" (set "unexpected" Null)
  bad "missing required list" (remove "forms")
  bad "wrong schema version" (set "schemaVersion" (number (2::Int)))
  forM_ [k | k <- entityLists, not (null (records fixture k))] $ \k -> do
    bad ("unknown record key: " ++ T.unpack k) (replaceFirst k (set "unexpected" Null))
    bad ("missing record key: " ++ T.unpack k) (replaceFirst k (remove (if k == "dossiers" then "lexeme" else "id")))
  bad "invalid ID" (replaceFirst "lexemes" (set "id" (str "bad id")))
  bad "duplicate ID" (\v -> set "forms" (Array (first (records v "forms"):records v "forms")) v)
  bad "invalid foreign key" (replaceFirst "occurrences" (set "form" (str "missing")))
  bad "typed foreign key" (replaceFirst "occurrences" (set "form" (str "l1")))
  bad "empty evidence" (replaceFirst "occurrences" (set "evidence" (Array [])))
  bad "failed consultation" (replaceFirst "consultations" (set "status" (str "failed")))
  bad "unused consultation" (replaceFirst "consultations" (set "status" (str "unused")))
  bad "unread consultation" (replaceFirst "consultations" (set "readState" (str "not_examined") . set "readAt" Null))
  bad "unknown reading is not examination" (replaceFirst "consultations" (set "readState" (str "unknown") . set "readAt" Null))
  bad "timestamp cannot stand in for examination" (replaceFirst "consultations" (set "status" (str "unused") . set "readState" (str "not_examined")))
  assert "examined source with unknown reading time accepted" (isRight (validateDataset (replaceFirst "consultations" (set "readAt" Null) fixture)))
  bad "bad timestamp" (replaceFirst "consultations" (set "readAt" (str "2026-12-11")))
  assert "ISO8601 timezone offset accepted" (isRight (validateDataset (replaceFirst "consultations" (set "readAt" (str "2026-12-11T10:00:00+01:00")) fixture)))
  bad "bad hash" (replaceFirst "consultations" (set "sha256" (str "abc")))
  bad "source mismatch" (\v -> let src = set "id" (str "src2") (first (records v "sources")) in replaceFirst "evidence" (set "source" (str "src2")) (set "sources" (Array (src:records v "sources")) v))
  bad "secondary only primary assertion" (replaceFirst "evidence" (set "mode" (str "secondary_report")))
  bad "public excerpt bounded" (replaceFirst "evidence" (set "excerpt" (str (T.replicate 1001 "a"))))
  bad "multiple identifications" (\v -> set "identifications" (Array (set "id" (str "extra") (first (records v "identifications")):records v "identifications")) v)
  bad "duplicate candidates" (replaceFirst "identifications" (set "decision" (Object [("type",String "candidates"),("lexemes",Array [String "l1",String "l1"])])))
  bad "empty candidates" (replaceFirst "identifications" (set "decision" (Object [("type",String "candidates"),("lexemes",Array [])])))
  bad "unresolved needs reason" (replaceFirst "identifications" (set "decision" (Object [("type",String "unresolved"),("reason",String "")])))
  assert "unknown lemma counts error" (isLeft (counts d (Just "missing")))
  assert "unknown lemma dossier error" (isLeft (dossier d "missing"))
  assert "unknown lemma earliest error" (isLeft (earliest d "missing" WitnessAxis))
  let c = result (counts d Nothing)
  assert "seven selected occurrences counted" (field c "occurrencesInFilter" == number (7::Int))
  assert "seven graphic counts" (length (records c "graphicSurfaceCounts") == 7)
  assert "punctuation and ligatures preserved" (any (\v -> field v "text" == str "cælum,") (records c "graphicSurfaceCounts"))
  assert "no normalization of accented spelling" (textField (first (drop 1 (records fixture "forms"))) "spelling" == "princípio")
  let withAmbiguity = set "identifications" (Array (zipWith modify [1::Int ..] (records fixture "identifications"))) fixture
      modify 1 = set "decision" (Object [("type",String "candidates"),("lexemes",Array [String "l1",String "l2"])])
      modify 2 = set "status" (str "disputed")
      modify 3 = set "decision" (Object [("type",String "unresolved"),("reason",String "Insufficient evidence")])
      modify _ = id
      ac = result (counts (must (validateDataset withAmbiguity)) Nothing)
  assert "accepted excludes candidate/disputed/unresolved" (length (records ac "acceptedIdentifications") == 4)
  assert "candidate reported separately" (length (records ac "candidateIdentifications") == 1)
  assert "disputed reported separately" (length (records ac "disputedIdentifications") == 1)
  assert "unresolved reported separately" (length (records ac "unresolvedIdentifications") == 1)
  assert "candidate not counted as accepted lexeme" (null (records (result (counts (must (validateDataset withAmbiguity)) (Just "l1"))) "acceptedLexemeCounts"))
  assert "year zero rejected" (isLeft (parseDate (year 0)))
  assert "negative year rejected" (isLeft (parseDate (year (-1))))
  assert "bad range rejected" (isLeft (parseDate (interval (year 500) (year 400))))
  assert "unknown temporal key rejected" (isLeft (parseDate (set "extra" Null (year 5))))
  assert "BCE order" (bounds (ExactYear (Year BCE 2)) == Just (Bounds (-1) (-1)) && bounds (ExactYear (Year BCE 1)) == Just (Bounds 0 0))
  assert "BCE century bounds" (bounds (Century 1 BCE Unspecified) == Just (Bounds (-99) 0))
  assert "CE century bounds" (bounds (Century 4 CE Unspecified) == Just (Bounds 301 400))
  assert "partial century imprecise" (bounds (Century 4 CE Early) == Nothing)
  assert "circa imprecise" (bounds (Circa (Year CE 400)) == Nothing)
  assert "duration not instant attestation" (bounds (Interval (ExactYear (Year CE 1)) (ExactYear (Year CE 5)) Duration) == Nothing)
  assert "open date not artificially bounded" (bounds (Before (ExactYear (Year CE 400))) == Nothing)
  let workDate = dating "dw" (Object [("type",String "work_composition"),("work",String "work")]) (year 10)
      dates = [wd 1 (interval (year 100) (year 200)),wd 2 (interval (year 150) (year 250)),wd 3 (year 300),wd 4 (century "unspecified"),wd 5 (set "type" (str "circa") (year 80)),wd 6 (century "early"),workDate]
      temporal = must (validateDataset (allSame (set "datings" (Array dates) (set "attestationReports" (Array [report]) fixture))))
      we = result (earliest temporal "l1" WitnessAxis)
      wo = result (earliest temporal "l1" WorkAxis)
      re = result (earliest temporal "l1" ReportedAxis)
  assert "overlapping ranges retained on frontier" (length (entries we "directOccurrences" "frontier") == 2)
  assert "later bounded entries separate" (length (entries we "directOccurrences" "laterBounded") == 2)
  assert "undated/circa/partial-century separate" (length (entries we "directOccurrences" "undatedOrImprecise") == 3)
  assert "work axis separate from witness dates" (length (entries wo "directOccurrences" "frontier") == 7)
  let reportedRole resultV role = field (field (field resultV "reportedEntries") "byDateRole") role
  assert "unresolved report role never definite" (null (records (reportedRole re "unresolved") "frontier") && length (records (reportedRole re "unresolved") "undatedOrImprecise") == 1)
  assert "witness axis incompatible reports explicitly ineligible" (length (records we "ineligibleReports") == 1 && null (entries we "reportedEntries" "undatedOrImprecise"))
  assert "reported axis does not reclassify occurrences" (null (entries re "directOccurrences" "frontier"))
  let noDates = result (earliest d "l1" WitnessAxis)
  assert "consultation timestamp never dates occurrence" (null (entries noDates "directOccurrences" "frontier") && length (entries noDates "directOccurrences" "undatedOrImprecise") == 1)
  let rp = set "dateRole" (str "witness_production") report
      rd = must (validateDataset (set "attestationReports" (Array [rp]) fixture))
  assert "secondary reports separate from direct occurrence frontier" (length (entries (result (earliest rd "l1" WitnessAxis)) "reportedEntries" "frontier") == 1 && null (entries (result (earliest rd "l1" WitnessAxis)) "directOccurrences" "frontier"))
  let dossierV = Object [("lexeme",String "l1"),("genesisWord",number (1::Int)),("contextMeaning",String "Illustrative"),("notes",Array [Object [("text",String "Supported synthetic note"),("evidence",ev),("limitations",String "not research")]]),("relations",Array []),("reports",Array [String "r"]),("gaps",Array [])]
      dd = must (validateDataset (set "dossiers" (Array [dossierV]) (datasetJSON rd)))
      dr = result (dossier dd "l1")
  assert "dossier evidence traceability" (length (records (field dr "provenance") "evidence") == 1 && length (records (field dr "provenance") "consultations") == 1 && length (records (field dr "provenance") "sources") == 1)
  assert "dossier missing report rejected" (isLeft (validateDataset (set "attestationReports" (Array []) (datasetJSON dd))))
  assert "dossier empty note evidence rejected" (isLeft (validateDataset (set "dossiers" (Array [set "notes" (Array [Object [("text",String "bad"),("evidence",Array []),("limitations",String "")]]) dossierV]) (datasetJSON rd))))
  let temporalConstructors = [Unknown "unknown",UnresolvedDate "source wording",ExactYear (Year BCE 44),Circa (Year CE 400),Century 4 CE Middle,Interval (ExactYear (Year BCE 2)) (ExactYear (Year CE 3)) Uncertainty,Before (ExactYear (Year CE 10)),After (ExactYear (Year CE 10)),NotLaterThan (ExactYear (Year CE 10)),NotEarlierThan (ExactYear (Year CE 10))]
  forM_ temporalConstructors $ \date -> assert ("temporal sum roundtrip: " ++ show date) (parseDate (dateJSON date) == Right date)
  let l1 = must (mkId "l1")
      l2 = must (mkId "l2")
      f1 = must (mkId "f1")
      f2 = must (mkId "f2")
      statements = [InheritedFrom l1 l2,BorrowedFrom l1 l2,DerivedFrom l1 l2,CognateWith l1 l2,ContrastWith l1 l2,InflectionOf f1 l1,SpellingVariantOf f1 f2]
      decisions = [Assigned l1,Candidates [l1,l2],Unresolved "unresolved"]
      targets = [WorkComposition (must (mkId "work")),WitnessProduction (must (mkId "w1")),EditionPublication (must (mkId "ed"))]
  forM_ statements $ \s -> assert ("relation sum roundtrip: " ++ show s) (parseStatement (statementJSON s) == Right s)
  forM_ decisions $ \a -> assert ("assignment sum roundtrip: " ++ show a) (parseDecision (decisionJSON a) == Right a)
  forM_ targets $ \t -> assert ("dating target roundtrip: " ++ show t) (parseTarget (targetJSON t) == Right t)
  let relation = Object [("id",String "rel"),("statement",statementJSON (InheritedFrom l1 l2)),("evidence",ev),("status",String "reported"),("explanation",String "Synthetic relation"),("limitations",String "not research")]
      rich = set "relations" (Array [relation]) $ set "editions" (Array [Object [("id",String "ed"),("title",String "Synthetic edition"),("description",String "")]]) $ set "gaps" (Array [Object [("id",String "gap"),("lexeme",Null),("kind",String "research"),("description",String "Synthetic gap"),("nextAction",String "Read source")]]) (datasetJSON dd)
  assert "linked relation validates" (isRight (validateDataset rich))
  forM_ entityLists $ \k -> do
    assert ("strict keys in every entity: " ++ T.unpack k) (isLeft (validateDataset (replaceFirst k (set "unknown" Null) (if k == "datings" then set "datings" (Array [wd 1 (year 100)]) rich else rich))))
  assert "relation missing ancestor rejected" (isLeft (validateDataset (replaceFirst "relations" (set "statement" (Object [("type",String "inherited_from"),("descendant",String "l1"),("ancestor",String "missing")])) rich)))
  assert "secondary-only report allowed" (isRight (validateDataset (set "occurrences" (Array []) (set "identifications" (Array []) (replaceFirst "evidence" (set "mode" (str "secondary_report")) (datasetJSON rd))))))
  assert "reconstruction not assigned as attested occurrence" (isLeft (validateDataset (replaceFirst "lexemes" (set "status" (str "reconstructed")) fixture)))
  assert "verified report mismatched assignment rejected" (isLeft (validateDataset (set "attestationReports" (Array [set "verifiedOccurrence" (str "o2") report]) fixture)))
  assert "verified report mismatched form rejected" (isLeft (validateDataset (set "attestationReports" (Array [set "form" (str "f2") (set "verifiedOccurrence" (str "o1") report)]) fixture)))
  assert "verified report matching assignment accepted" (isRight (validateDataset (set "attestationReports" (Array [set "verifiedOccurrence" (str "o1") report]) fixture)))
  let reportedAssignmentRoot = replaceFirst "identifications" (set "status" (str "reported")) fixture
      reportedAssignmentData = must (validateDataset reportedAssignmentRoot)
      reportedCounts = result (counts reportedAssignmentData Nothing)
      reportedEarliest = result (earliest reportedAssignmentData "l1" WitnessAxis)
  assert "reported assigned not accepted" (length (records reportedCounts "acceptedIdentifications") == 6 && length (records reportedCounts "reportedIdentifications") == 1)
  assert "reported assigned excluded from default earliest" (null (entries reportedEarliest "directOccurrences" "undatedOrImprecise") && length (records reportedEarliest "reportedAssignmentEntries") == 1)
  let roleReport i role date = set "id" (str i) (set "dateRole" (str role) (set "reportedDate" date report))
      roleReports = [roleReport "rWork" "work_composition" (year 1),roleReport "rWitness" "witness_production" (year 2000),roleReport "rEdition" "edition_publication" (year 1598),report]
      rolesDataset = must (validateDataset (set "attestationReports" (Array roleReports) fixture))
      rolesEarliest = result (earliest rolesDataset "l1" ReportedAxis)
      witnessReports = result (earliest rolesDataset "l1" WitnessAxis)
  forM_ ["work_composition","witness_production","edition_publication"] $ \role ->
    assert ("reported frontier isolated by dateRole: " ++ T.unpack role) (length (records (reportedRole rolesEarliest role) "frontier") == 1)
  assert "no combined cross-role frontier" (field (field rolesEarliest "reportedEntries") "frontier" == Null)
  assert "incompatible role reports never witness competitors" (length (entries witnessReports "reportedEntries" "frontier") == 1 && length (records witnessReports "ineligibleReports") == 3)
  let secondaryEvidence = set "id" (str "evSecondary") (set "mode" (str "secondary_report") (first (records fixture "evidence")))
      secondaryRoot = set "evidence" (Array (secondaryEvidence:records fixture "evidence")) fixture
      secondaryRelation = set "evidence" (Array [String "evSecondary"]) relation
      secondaryIdentification = replaceFirst "identifications" (set "evidence" (Array [String "evSecondary"]) . set "status" (str "reported")) secondaryRoot
      secondaryDate = set "evidence" (Array [String "evSecondary"]) (dating "editionDate" (Object [("type",String "edition_publication"),("edition",String "ed")]) (year 1598))
      catalogueRoot = set "editions" (field rich "editions") $ set "datings" (Array [secondaryDate]) $ replaceFirst "witnesses" (set "edition" (str "ed")) secondaryRoot
      catalogueDataset = must (validateDataset catalogueRoot)
  assert "secondary etymological relation is legitimate" (isRight (validateDataset (set "relations" (Array [secondaryRelation]) secondaryRoot)))
  assert "secondary reported identification is legitimate" (isRight (validateDataset secondaryIdentification))
  assert "catalogue publication dating legitimate, witness still undated" (length (entries (result (earliest catalogueDataset "l1" WitnessAxis)) "directOccurrences" "undatedOrImprecise") == 1 && null (entries (result (earliest catalogueDataset "l1" WitnessAxis)) "directOccurrences" "frontier"))
  assert "publication dating never work composition" (null (entries (result (earliest catalogueDataset "l1" WorkAxis)) "directOccurrences" "frontier"))
  forM_ [(a,b) | a <- [1..10],b <- [a..10]] $ \(a,b) ->
    assert ("bounded uncertainty envelope " ++ show (a,b)) (fmap bounds (parseDate (interval (year a) (year b))) == Right (Just (Bounds a b)))
  jsonTests
  constructionTests
  documentTests (set "datings" (Array [wd 1 (year 100)]) rich)
  dossierTests
  putStrLn "All core tests passed."

-- Exercise the shared syntax parser separately from documentary schema checks.
-- A malformed object must fail for its JSON defect, not just for missing fields.
jsonTests :: IO ()
jsonTests = do
  forM_ ["{\"x\":1,\"x\":2}","{\"x\":[{\"a\":1,\"\\u0061\":2}]}","{\"\\u0061\":1,\"a\":2}","{\"😀\":1,\"\\uD83D\\uDE00\":2}"] $ \input ->
    assert "shared parser rejects duplicate decoded keys" (Raw.parseJSON input == Left "JSON: duplicate object key")
  forM_ ["\xfeff{}","{} null","true false","[]x","\x00a0{}"] $ \input ->
    assert ("BOM/trailing/non-JSON whitespace rejected: " ++ show input) (isLeft (Raw.parseJSON input))
  assert "JSON whitespace accepted" (Raw.parseJSON " \r\n\t[] \t\r\n" == Right (Array []))
  forM_ ["", "[", "{", "[1,]", "{\"x\":1,}", "{x:1}", "{\"x\" 1}", "[1 2]", "[1}", "{\"x\":]", "tru", "False", "/*comment*/null"] $ \input ->
    assert ("malformed JSON syntax rejected: " ++ T.unpack input) (isLeft (Raw.parseJSON input))
  forM_ ["\"\\uD800\"","\"\\uDC00\"","\"\\uD800x\"","\"\\uD800\\u0041\"","\"\\uDC00\\uD800\"","\"\\uZZZZ\"","\"\\u123\"","\"\\x20\"","\"unterminated"] $ \input ->
    assert ("invalid string escape rejected: " ++ show input) (isLeft (Raw.parseJSON input))
  forM_ ['\0'..'\x1f'] $ \c ->
    assert ("unescaped control rejected: " ++ show c) (isLeft (Raw.parseJSON ("\"a" <> T.singleton c <> "b\"")))
  assert "surrogate pair decodes to astral character" (Raw.parseJSON "\"\\uD83D\\uDE00\"" == Right (String "😀"))
  assert "JSON escapes decode without text normalization" (Raw.parseJSON "\"\\\"\\\\\\/\\b\\f\\n\\r\\t\\u00e6\\u0065\\u0301\"" == Right (String "\"\\/\b\f\n\r\tæé"))
  let nested n = T.replicate n "[" <> "null" <> T.replicate n "]"
      nestedObjects n = T.replicate n "{\"x\":" <> "null" <> T.replicate n "}"
  forM_ [nested,nestedObjects] $ \nest -> do
    assert "128 nested containers accepted" (isRight (Raw.parseJSON (nest 128)))
    assert "129 nested containers rejected for limit" (case Raw.parseJSON (nest 129) of
      Left message -> "nesting limit" `T.isInfixOf` T.pack message
      Right _ -> False)
  forM_ ["+1","01","-01",".1","1.","1e","1e+","1e-","--1","NaN","Infinity","0x1","1_0","١"] $ \input ->
    assert ("invalid JSON number rejected: " ++ T.unpack input) (isLeft (Raw.parseJSON input))
  forM_ ["0","-0","123456789012345678901234567890","1.0","1e0","1E+0","-2.5e-3"] $ \input -> do
    let parsed = Raw.parseJSON input
    assert ("number lexeme preserved: " ++ T.unpack input) (parsed == Right (Number input))
    assert ("shared numeric serialization roundtrip: " ++ T.unpack input) (fmap (Raw.parseJSON . Raw.renderJSON) parsed == Right parsed)
  forM_ ["1","1.0","1e0","1E+0","10e-1","0.1e1"] $ \lexeme -> do
    assert ("exact integral numeric conversion: " ++ T.unpack lexeme) (integer (Number lexeme) == Right 1)
    let variant = set "schemaVersion" (Number lexeme) fixture
        imported = importDataset (BL.fromStrict (TE.encodeUtf8 (Raw.renderJSON variant)))
    assert ("schema number variant validates: " ++ T.unpack lexeme) (isRight (validateDataset variant) && isRight imported)
    assert ("schema number variant export stabilizes: " ++ T.unpack lexeme) (case imported of
      Left _ -> False
      Right d -> fmap exportDataset (importDataset (exportDataset d)) == Right (exportDataset d))
    let date = Object [("type",String "year"),("value",Object [("era",String "CE"),("year",Number lexeme)])]
    assert ("date number variant parsed exactly: " ++ T.unpack lexeme) (parseDate date == Right (ExactYear (Year CE 1)))
    let dateRoot = set "datings" (Array [wd 1 date]) fixture
    assert ("date number variant import/export: " ++ T.unpack lexeme) (case importDataset (BL.fromStrict (TE.encodeUtf8 (Raw.renderJSON dateRoot))) of
      Left _ -> False
      Right d -> fmap exportDataset (importDataset (exportDataset d)) == Right (exportDataset d))
  forM_ ["1.1","1e-1","0.0000000000000000000000000001","9007199254740993.1"] $ \lexeme -> do
    assert ("fraction is not an integer: " ++ T.unpack lexeme) (isLeft (integer (Number lexeme)))
    assert ("fractional date rejected: " ++ T.unpack lexeme) (isLeft (parseDate (Object [("type",String "year"),("value",Object [("era",String "CE"),("year",Number lexeme)])])))
  assert "large integer precision retained" (integer (Number "9007199254740993") == Right 9007199254740993)
  forM_ [String "1",Boolean True,Null,Array [],Object []] $ \v -> assert "non-number cannot be integer" (isLeft (integer v))
  let payloads = [[0x80],[0xc0,0xaf],[0xe2,0x82],[0xed,0xa0,0x80],[0xf4,0x90,0x80,0x80],[0xff]]
  forM_ payloads $ \invalid -> do
    let bytes = "{\"x\":\"" <> BL.pack invalid <> "\"}"
    assert "strict UTF-8 rejects invalid bytes" (case decodeJSON bytes of
      Left message -> "UTF" `T.isInfixOf` T.pack message
      Right _ -> False)
    assert "import rejects invalid UTF-8" (isLeft (importDataset bytes))
  forM_ ["\xfeff", " null", "\x00a0"] $ \suffix ->
    assert "dataset trailing BOM/value/whitespace rejected" (isLeft (importDataset (canonicalJSON fixture <> BL.fromStrict (TE.encodeUtf8 suffix))))
  assert "dataset leading BOM rejected" (isLeft (importDataset (BL.pack [0xef,0xbb,0xbf] <> canonicalJSON fixture)))
  let astralExcerpt n = replaceFirst "evidence" (set "excerpt" (String (T.replicate n "😀"))) fixture
  assert "1000 astral excerpt characters accepted" (isRight (validateDataset (astralExcerpt 1000)))
  assert "1001 astral excerpt characters rejected" (isLeft (validateDataset (astralExcerpt 1001)))
  assert "1000 astral excerpt characters import via UTF-8" (isRight (importDataset (canonicalJSON (astralExcerpt 1000))))
  assert "1001 astral excerpt characters rejected via UTF-8" (isLeft (importDataset (canonicalJSON (astralExcerpt 1001))))
  let unicode = String "In princípio creávit Deus cælum, et terram. 😀 é"
  assert "exact Unicode text serialization roundtrip" (Raw.parseJSON (Raw.renderJSON unicode) == Right unicode)

-- Direct Value construction must establish the same interchange invariants as
-- byte import, including whole-document depth rather than date-only depth.
constructionTests :: IO ()
constructionTests = do
  let duplicate key value = case value of
        Object members -> Object ((key,field value key):members)
        _ -> value
      reverseKeys (Object members) = Object (reverse [(k,reverseKeys v) | (k,v) <- members])
      reverseKeys (Array values) = Array (map reverseKeys values)
      reverseKeys value = value
  assert "constructed duplicate root member rejected" (isLeft (validateDataset (duplicate "schemaVersion" fixture)))
  assert "constructed duplicate nested record member rejected" (isLeft (validateDataset (set "snapshot" (duplicate "id" (field fixture "snapshot")) fixture)))
  assert "constructed duplicate tagged-sum member rejected" (isLeft (validateDataset (set "datings" (Array [wd 1 (duplicate "type" (year 1))]) fixture)))
  assert "Dataset equality ignores recursive object order" (validateDataset fixture == validateDataset (reverseKeys fixture))
  assert "Dataset equality ignores integral number spelling" (validateDataset fixture == validateDataset (set "schemaVersion" (Number "0.1e1") fixture))
  assert "Dataset equality preserves array order" (validateDataset fixture /= validateDataset (set "forms" (Array (reverse (records fixture "forms"))) fixture))
  let nestedDate n = iterate (\value -> Object [("type",String "before"),("value",value)]) (dateJSON (Unknown "Depth fixture only")) !! n
      dated n = set "datings" (Array [wd 1 (nestedDate n)]) fixture
      -- root + datings array + dating record + leaf date = four containers.
      boundary = dated 124
      excessive = dated 125
      -- Deliberately serialize invalid-depth test inputs without documentary
      -- validation, so import is independently challenged by the same bytes.
      rawBytes = BL.fromStrict . TE.encodeUtf8 . Raw.renderJSON
      acceptedBoundary = validateDataset boundary
  assert "constructed whole-document depth 128 accepted" (isRight acceptedBoundary)
  assert "import whole-document depth 128 accepted" (isRight (importDataset (rawBytes boundary)))
  assert "constructed depth-boundary dataset reimports" (case acceptedBoundary of
    Left _ -> False
    Right d -> importDataset (exportDataset d) == Right d)
  assert "constructed whole-document depth 129 rejected" (isLeft (validateDataset excessive))
  assert "import whole-document depth 129 rejected" (isLeft (importDataset (rawBytes excessive)))
  assert "constructed deeply recursive date rejected before schema recursion" (isLeft (validateDataset (dated 10000)))

-- Cabal runs in core/; direct GHC test execution also works from the repo root.
-- Missing dossier input is a failure, never a reason to omit the real-data checks.
readDossier :: IO (FilePath, BL.ByteString)
readDossier = load "../documental/etymology/genesis-1-1.json" `catch` fallback
  where
    load path = do
      bytes <- BL.readFile path
      BL.length bytes `seq` pure (path, bytes)
    fallback :: IOException -> IO (FilePath, BL.ByteString)
    fallback _ = load "documental/etymology/genesis-1-1.json"

dossierTests :: IO ()
dossierTests = do
  (path, bytes) <- readDossier
  let imported = importDataset bytes
  assert "actual dossier validates/imports" (isRight imported)
  let d = must imported
      exported = exportDataset d
      reimported = importDataset exported
  assert "actual dossier import/export roundtrip" (reimported == Right d)
  assert "actual dossier canonical export idempotent" (fmap exportDataset reimported == Right exported)
  assert "actual dossier text/records preserved canonically" (fmap canonicalJSON (decodeJSON bytes) == Right (canonicalJSON (datasetJSON d)))
  assert "actual dossier selected occurrence population" (length (records (datasetJSON d) "occurrences") == 27)
  forM_ (records (datasetJSON d) "dossiers") $ \entry -> do
    let lemma = textField entry "lexeme"
    assert ("actual dossier query/provenance: " ++ T.unpack lemma) (case dossier d lemma of
      Left _ -> False
      Right answer -> not (null (records (field answer "provenance") "evidence")))
    assert ("actual dossier counts query: " ++ T.unpack lemma) (isRight (counts d (Just lemma)))
    forM_ [WitnessAxis,WorkAxis,ReportedAxis] $ \axis ->
      assert ("actual dossier earliest query: " ++ T.unpack lemma ++ " / " ++ show axis) (isRight (earliest d lemma axis))
  after <- BL.readFile path
  assert "actual dossier source bytes unchanged" (after == bytes)
