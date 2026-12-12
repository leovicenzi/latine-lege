{-# LANGUAGE OverloadedStrings #-}
module Main (main) where

import Data.Aeson
import Data.Aeson.Types (parseEither)
import qualified Data.Aeson.Key as K
import qualified Data.Aeson.KeyMap as KM
import Data.Text (Text)
import qualified Data.Text as T
import Data.Either (isLeft, isRight)
import Control.Monad (forM_)
import System.Exit (exitFailure)
import LatineLege.Types
import LatineLege.JSON
import LatineLege.Validation
import LatineLege.Query

set :: Text -> Value -> Value -> Value
set k x (Object o) = Object (KM.insert (K.fromText k) x o)
set _ _ x = x
remove :: Text -> Value -> Value
remove k (Object o) = Object (KM.delete (K.fromText k) o)
remove _ x = x
replaceFirst :: Text -> (Value -> Value) -> Value -> Value
replaceFirst k f root = case records root k of
  [] -> root
  x:xs -> set k (toJSON (f x:xs)) root
str :: Text -> Value
str = String
ident :: Text -> Int -> Text
ident p n = p <> T.pack (show n)
year :: Integer -> Value
year n = object ["type" .= ("year"::Text),"value" .= object ["era" .= ("CE"::Text),"year" .= n]]
interval :: Value -> Value -> Value
interval a b = object ["type" .= ("interval"::Text),"from" .= a,"to" .= b,"meaning" .= ("uncertainty"::Text)]
century :: Text -> Value
century p = object ["type" .= ("century"::Text),"century" .= (4::Int),"era" .= ("CE"::Text),"part" .= p]
ev :: [Text]
ev = ["ev"]
fixture :: Value
fixture = object
  ["schemaVersion" .= (1::Int),"snapshot" .= object ["id" .= ("synthetic"::Text),"description" .= ("ILLUSTRATIVE ONLY: no historical assertions"::Text),"selection" .= ("Seven synthetic occurrences preserving Gn 1,1 spelling"::Text),"files" .= ([]::[Value])]
  ,"sources" .= [object ["id" .= ("src"::Text),"title" .= ("Synthetic source"::Text),"url" .= (""::Text),"kind" .= ("fixture"::Text),"bibliography" .= ("not research"::Text),"limitations" .= ("invented fixture"::Text)]]
  ,"consultations" .= [object ["id" .= ("con"::Text),"source" .= ("src"::Text),"mode" .= ("local_material"::Text),"status" .= ("used"::Text),"obtainedAt" .= Null,"readState" .= ("examined"::Text),"readAt" .= ("2026-12-11T10:00:00Z"::Text),"sha256" .= Null,"locator" .= ("fixture"::Text),"notes" .= ("synthetic"::Text)]]
  ,"evidence" .= [object ["id" .= ("ev"::Text),"source" .= ("src"::Text),"consultation" .= ("con"::Text),"locator" .= ("fixture"::Text),"mode" .= ("direct_reading"::Text),"excerpt" .= ("Illustrative excerpt only."::Text),"explanation" .= ("Synthetic test evidence"::Text),"limitations" .= ("No historical validity"::Text)]]
  ,"works" .= [object ["id" .= ("work"::Text),"title" .= ("Synthetic work"::Text),"description" .= (""::Text)]]
  ,"editions" .= ([]::[Value])
  ,"witnesses" .= [object ["id" .= ident "w" n,"kind" .= ("digital_transcription"::Text),"work" .= ("work"::Text),"edition" .= Null,"description" .= ("synthetic"::Text)] | n <- [1..7]]
  ,"datings" .= ([]::[Value])
  ,"lexemes" .= [object ["id" .= ident "l" n,"lemma" .= word,"language" .= ("la"::Text),"status" .= ("attested"::Text),"description" .= ("synthetic assignment"::Text)] | (n,word) <- zip [1..] wordsExact]
  ,"forms" .= [object ["id" .= ident "f" n,"spelling" .= word,"language" .= ("la"::Text),"representation" .= ("exact"::Text),"description" .= (""::Text)] | (n,word) <- zip [1..] wordsExact]
  ,"occurrences" .= [object ["id" .= ident "o" n,"form" .= ident "f" n,"witness" .= ident "w" n,"locator" .= ("Gn 1,1"::Text),"surface" .= word,"context" .= ("In princípio creávit Deus cælum, et terram."::Text),"address" .= object ["book" .= ("Gn"::Text),"chapter" .= (1::Int),"verse" .= (1::Int),"word" .= n],"evidence" .= ev,"usage" .= ("running_text"::Text)] | (n,word) <- zip [1..] ["In","princípio","creávit","Deus","cælum,","et","terram."::Text]]
  ,"identifications" .= [object ["id" .= ident "i" n,"occurrence" .= ident "o" n,"decision" .= object ["type" .= ("assigned"::Text),"lexeme" .= ident "l" n],"sense" .= Null,"evidence" .= ev,"status" .= ("reviewed"::Text),"explanation" .= ("synthetic decision"::Text)] | n <- [1..7]]
  ,"relations" .= ([]::[Value]),"attestationReports" .= ([]::[Value]),"gaps" .= ([]::[Value]),"dossiers" .= ([]::[Value])]
  where wordsExact = ["In","princípio","creávit","Deus","cælum","et","terram"::Text]

dating :: Text -> Value -> Value -> Value
dating i target expression = object ["id" .= i,"target" .= target,"expression" .= expression,"evidence" .= ev,"explanation" .= ("Synthetic date only"::Text)]
wd :: Int -> Value -> Value
wd n = dating (ident "d" n) (object ["type" .= ("witness_production"::Text),"witness" .= ident "w" n])
report :: Value
report = object ["id" .= ("r"::Text),"lexeme" .= ("l1"::Text),"form" .= Null,"locator" .= ("fixture"::Text),"reportedDate" .= year 5,"dateRole" .= ("unresolved"::Text),"evidence" .= ev,"verifiedOccurrence" .= Null,"description" .= ("Synthetic secondary claim"::Text)]
allSame :: Value -> Value
allSame root = set "identifications" (toJSON [set "decision" (object ["type" .= ("assigned"::Text),"lexeme" .= ("l1"::Text)]) i | i <- records root "identifications"]) root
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
  assert "canonical keys sorted recursively" (canonicalJSON (object ["z" .= object ["b" .= True,"a" .= False],"a" .= True]) == "{\"a\":true,\"z\":{\"a\":false,\"b\":true}}")
  assert "malformed JSON rejected" (isLeft (importDataset "{"))
  forM_ ["{\"x\":1,\"x\":2}", "{\"x\":[{\"a\":1,\"a\":2}]}", "{\"a\":1,\"\\u0061\":2}"] $ \bytes ->
    assert "duplicate JSON keys rejected before Value loses them" (case decodeJSON bytes of
      Left message -> "Duplicate JSON key" `T.isInfixOf` T.pack message
      Right _ -> False)
  bad "unknown root key" (set "unexpected" Null)
  bad "missing required list" (remove "forms")
  bad "wrong schema version" (set "schemaVersion" (Number 2))
  forM_ [k | k <- entityLists, not (null (records fixture k))] $ \k -> do
    bad ("unknown record key: " ++ T.unpack k) (replaceFirst k (set "unexpected" Null))
    bad ("missing record key: " ++ T.unpack k) (replaceFirst k (remove (if k == "dossiers" then "lexeme" else "id")))
  bad "invalid ID" (replaceFirst "lexemes" (set "id" (str "bad id")))
  bad "duplicate ID" (\v -> set "forms" (toJSON (first (records v "forms"):records v "forms")) v)
  bad "invalid foreign key" (replaceFirst "occurrences" (set "form" (str "missing")))
  bad "typed foreign key" (replaceFirst "occurrences" (set "form" (str "l1")))
  bad "empty evidence" (replaceFirst "occurrences" (set "evidence" (toJSON ([]::[Text]))))
  bad "failed consultation" (replaceFirst "consultations" (set "status" (str "failed")))
  bad "unused consultation" (replaceFirst "consultations" (set "status" (str "unused")))
  bad "unread consultation" (replaceFirst "consultations" (set "readState" (str "not_examined") . set "readAt" Null))
  bad "unknown reading is not examination" (replaceFirst "consultations" (set "readState" (str "unknown") . set "readAt" Null))
  bad "timestamp cannot stand in for examination" (replaceFirst "consultations" (set "status" (str "unused") . set "readState" (str "not_examined")))
  assert "examined source with unknown reading time accepted" (isRight (validateDataset (replaceFirst "consultations" (set "readAt" Null) fixture)))
  bad "bad timestamp" (replaceFirst "consultations" (set "readAt" (str "2026-12-11")))
  assert "ISO8601 timezone offset accepted" (isRight (validateDataset (replaceFirst "consultations" (set "readAt" (str "2026-12-11T10:00:00+01:00")) fixture)))
  bad "bad hash" (replaceFirst "consultations" (set "sha256" (str "abc")))
  bad "source mismatch" (\v -> let src = set "id" (str "src2") (first (records v "sources")) in replaceFirst "evidence" (set "source" (str "src2")) (set "sources" (toJSON (src:records v "sources")) v))
  bad "secondary only primary assertion" (replaceFirst "evidence" (set "mode" (str "secondary_report")))
  bad "public excerpt bounded" (replaceFirst "evidence" (set "excerpt" (str (T.replicate 1001 "a"))))
  bad "multiple identifications" (\v -> set "identifications" (toJSON (set "id" (str "extra") (first (records v "identifications")):records v "identifications")) v)
  bad "duplicate candidates" (replaceFirst "identifications" (set "decision" (object ["type" .= ("candidates"::Text),"lexemes" .= ["l1","l1"::Text]])))
  bad "empty candidates" (replaceFirst "identifications" (set "decision" (object ["type" .= ("candidates"::Text),"lexemes" .= ([]::[Text])])))
  bad "unresolved needs reason" (replaceFirst "identifications" (set "decision" (object ["type" .= ("unresolved"::Text),"reason" .= (""::Text)])))
  assert "unknown lemma counts error" (isLeft (counts d (Just "missing")))
  assert "unknown lemma dossier error" (isLeft (dossier d "missing"))
  assert "unknown lemma earliest error" (isLeft (earliest d "missing" WitnessAxis))
  let c = result (counts d Nothing)
  assert "seven selected occurrences counted" (field c "occurrencesInFilter" == Number 7)
  assert "seven graphic counts" (length (records c "graphicSurfaceCounts") == 7)
  assert "punctuation and ligatures preserved" (any (\v -> field v "text" == str "cælum,") (records c "graphicSurfaceCounts"))
  assert "no normalization of accented spelling" (textField (first (drop 1 (records fixture "forms"))) "spelling" == "princípio")
  let withAmbiguity = set "identifications" (toJSON (zipWith modify [1::Int ..] (records fixture "identifications"))) fixture
      modify 1 = set "decision" (object ["type" .= ("candidates"::Text),"lexemes" .= ["l1","l2"::Text]])
      modify 2 = set "status" (str "disputed")
      modify 3 = set "decision" (object ["type" .= ("unresolved"::Text),"reason" .= ("Insufficient evidence"::Text)])
      modify _ = id
      ac = result (counts (must (validateDataset withAmbiguity)) Nothing)
  assert "accepted excludes candidate/disputed/unresolved" (length (records ac "acceptedIdentifications") == 4)
  assert "candidate reported separately" (length (records ac "candidateIdentifications") == 1)
  assert "disputed reported separately" (length (records ac "disputedIdentifications") == 1)
  assert "unresolved reported separately" (length (records ac "unresolvedIdentifications") == 1)
  assert "candidate not counted as accepted lexeme" (null (records (result (counts (must (validateDataset withAmbiguity)) (Just "l1"))) "acceptedLexemeCounts"))
  assert "year zero rejected" (isLeft (parseEither parseDate (year 0)))
  assert "negative year rejected" (isLeft (parseEither parseDate (year (-1))))
  assert "bad range rejected" (isLeft (parseEither parseDate (interval (year 500) (year 400))))
  assert "unknown temporal key rejected" (isLeft (parseEither parseDate (set "extra" Null (year 5))))
  assert "BCE order" (bounds (ExactYear (Year BCE 2)) == Just (Bounds (-1) (-1)) && bounds (ExactYear (Year BCE 1)) == Just (Bounds 0 0))
  assert "BCE century bounds" (bounds (Century 1 BCE Unspecified) == Just (Bounds (-99) 0))
  assert "CE century bounds" (bounds (Century 4 CE Unspecified) == Just (Bounds 301 400))
  assert "partial century imprecise" (bounds (Century 4 CE Early) == Nothing)
  assert "circa imprecise" (bounds (Circa (Year CE 400)) == Nothing)
  assert "duration not instant attestation" (bounds (Interval (ExactYear (Year CE 1)) (ExactYear (Year CE 5)) Duration) == Nothing)
  assert "open date not artificially bounded" (bounds (Before (ExactYear (Year CE 400))) == Nothing)
  let workDate = dating "dw" (object ["type" .= ("work_composition"::Text),"work" .= ("work"::Text)]) (year 10)
      dates = [wd 1 (interval (year 100) (year 200)),wd 2 (interval (year 150) (year 250)),wd 3 (year 300),wd 4 (century "unspecified"),wd 5 (set "type" (str "circa") (year 80)),wd 6 (century "early"),workDate]
      temporal = must (validateDataset (allSame (set "datings" (toJSON dates) (set "attestationReports" (toJSON [report]) fixture))))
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
      rd = must (validateDataset (set "attestationReports" (toJSON [rp]) fixture))
  assert "secondary reports separate from direct occurrence frontier" (length (entries (result (earliest rd "l1" WitnessAxis)) "reportedEntries" "frontier") == 1 && null (entries (result (earliest rd "l1" WitnessAxis)) "directOccurrences" "frontier"))
  let dossierV = object ["lexeme" .= ("l1"::Text),"genesisWord" .= (1::Int),"contextMeaning" .= ("Illustrative"::Text),"notes" .= [object ["text" .= ("Supported synthetic note"::Text),"evidence" .= ev,"limitations" .= ("not research"::Text)]],"relations" .= ([]::[Text]),"reports" .= ["r"::Text],"gaps" .= ([]::[Text])]
      dd = must (validateDataset (set "dossiers" (toJSON [dossierV]) (datasetJSON rd)))
      dr = result (dossier dd "l1")
  assert "dossier evidence traceability" (length (records (field dr "provenance") "evidence") == 1 && length (records (field dr "provenance") "consultations") == 1 && length (records (field dr "provenance") "sources") == 1)
  assert "dossier missing report rejected" (isLeft (validateDataset (set "attestationReports" (toJSON ([]::[Value])) (datasetJSON dd))))
  assert "dossier empty note evidence rejected" (isLeft (validateDataset (set "dossiers" (toJSON [set "notes" (toJSON [object ["text" .= ("bad"::Text),"evidence" .= ([]::[Text]),"limitations" .= (""::Text)]]) dossierV]) (datasetJSON rd))))
  let temporalConstructors = [Unknown "unknown",UnresolvedDate "source wording",ExactYear (Year BCE 44),Circa (Year CE 400),Century 4 CE Middle,Interval (ExactYear (Year BCE 2)) (ExactYear (Year CE 3)) Uncertainty,Before (ExactYear (Year CE 10)),After (ExactYear (Year CE 10)),NotLaterThan (ExactYear (Year CE 10)),NotEarlierThan (ExactYear (Year CE 10))]
  forM_ temporalConstructors $ \date -> assert ("temporal sum roundtrip: " ++ show date) (parseEither parseDate (dateJSON date) == Right date)
  let l1 = must (mkId "l1")
      l2 = must (mkId "l2")
      f1 = must (mkId "f1")
      f2 = must (mkId "f2")
      statements = [InheritedFrom l1 l2,BorrowedFrom l1 l2,DerivedFrom l1 l2,CognateWith l1 l2,ContrastWith l1 l2,InflectionOf f1 l1,SpellingVariantOf f1 f2]
      decisions = [Assigned l1,Candidates [l1,l2],Unresolved "unresolved"]
      targets = [WorkComposition (must (mkId "work")),WitnessProduction (must (mkId "w1")),EditionPublication (must (mkId "ed"))]
  forM_ statements $ \s -> assert ("relation sum roundtrip: " ++ show s) (parseEither parseStatement (statementJSON s) == Right s)
  forM_ decisions $ \a -> assert ("assignment sum roundtrip: " ++ show a) (parseEither parseDecision (decisionJSON a) == Right a)
  forM_ targets $ \t -> assert ("dating target roundtrip: " ++ show t) (parseEither parseTarget (targetJSON t) == Right t)
  let relation = object ["id" .= ("rel"::Text),"statement" .= statementJSON (InheritedFrom l1 l2),"evidence" .= ev,"status" .= ("reported"::Text),"explanation" .= ("Synthetic relation"::Text),"limitations" .= ("not research"::Text)]
      rich = set "relations" (toJSON [relation]) $ set "editions" (toJSON [object ["id" .= ("ed"::Text),"title" .= ("Synthetic edition"::Text),"description" .= (""::Text)]]) $ set "gaps" (toJSON [object ["id" .= ("gap"::Text),"lexeme" .= Null,"kind" .= ("research"::Text),"description" .= ("Synthetic gap"::Text),"nextAction" .= ("Read source"::Text)]]) (datasetJSON dd)
  assert "linked relation validates" (isRight (validateDataset rich))
  forM_ entityLists $ \k -> do
    assert ("strict keys in every entity: " ++ T.unpack k) (isLeft (validateDataset (replaceFirst k (set "unknown" Null) (if k == "datings" then set "datings" (toJSON [wd 1 (year 100)]) rich else rich))))
  assert "relation missing ancestor rejected" (isLeft (validateDataset (replaceFirst "relations" (set "statement" (object ["type" .= ("inherited_from"::Text),"descendant" .= ("l1"::Text),"ancestor" .= ("missing"::Text)])) rich)))
  assert "secondary-only report allowed" (isRight (validateDataset (set "occurrences" (toJSON ([]::[Value])) (set "identifications" (toJSON ([]::[Value])) (replaceFirst "evidence" (set "mode" (str "secondary_report")) (datasetJSON rd))))))
  assert "reconstruction not assigned as attested occurrence" (isLeft (validateDataset (replaceFirst "lexemes" (set "status" (str "reconstructed")) fixture)))
  assert "verified report mismatched assignment rejected" (isLeft (validateDataset (set "attestationReports" (toJSON [set "verifiedOccurrence" (str "o2") report]) fixture)))
  assert "verified report mismatched form rejected" (isLeft (validateDataset (set "attestationReports" (toJSON [set "form" (str "f2") (set "verifiedOccurrence" (str "o1") report)]) fixture)))
  assert "verified report matching assignment accepted" (isRight (validateDataset (set "attestationReports" (toJSON [set "verifiedOccurrence" (str "o1") report]) fixture)))
  let reportedAssignmentRoot = replaceFirst "identifications" (set "status" (str "reported")) fixture
      reportedAssignmentData = must (validateDataset reportedAssignmentRoot)
      reportedCounts = result (counts reportedAssignmentData Nothing)
      reportedEarliest = result (earliest reportedAssignmentData "l1" WitnessAxis)
  assert "reported assigned not accepted" (length (records reportedCounts "acceptedIdentifications") == 6 && length (records reportedCounts "reportedIdentifications") == 1)
  assert "reported assigned excluded from default earliest" (null (entries reportedEarliest "directOccurrences" "undatedOrImprecise") && length (records reportedEarliest "reportedAssignmentEntries") == 1)
  let roleReport i role date = set "id" (str i) (set "dateRole" (str role) (set "reportedDate" date report))
      roleReports = [roleReport "rWork" "work_composition" (year 1),roleReport "rWitness" "witness_production" (year 2000),roleReport "rEdition" "edition_publication" (year 1598),report]
      rolesDataset = must (validateDataset (set "attestationReports" (toJSON roleReports) fixture))
      rolesEarliest = result (earliest rolesDataset "l1" ReportedAxis)
      witnessReports = result (earliest rolesDataset "l1" WitnessAxis)
  forM_ ["work_composition","witness_production","edition_publication"] $ \role ->
    assert ("reported frontier isolated by dateRole: " ++ T.unpack role) (length (records (reportedRole rolesEarliest role) "frontier") == 1)
  assert "no combined cross-role frontier" (field (field rolesEarliest "reportedEntries") "frontier" == Null)
  assert "incompatible role reports never witness competitors" (length (entries witnessReports "reportedEntries" "frontier") == 1 && length (records witnessReports "ineligibleReports") == 3)
  let secondaryEvidence = set "id" (str "evSecondary") (set "mode" (str "secondary_report") (first (records fixture "evidence")))
      secondaryRoot = set "evidence" (toJSON (secondaryEvidence:records fixture "evidence")) fixture
      secondaryRelation = set "evidence" (toJSON ["evSecondary"::Text]) relation
      secondaryIdentification = replaceFirst "identifications" (set "evidence" (toJSON ["evSecondary"::Text]) . set "status" (str "reported")) secondaryRoot
      secondaryDate = set "evidence" (toJSON ["evSecondary"::Text]) (dating "editionDate" (object ["type" .= ("edition_publication"::Text),"edition" .= ("ed"::Text)]) (year 1598))
      catalogueRoot = set "editions" (field rich "editions") $ set "datings" (toJSON [secondaryDate]) $ replaceFirst "witnesses" (set "edition" (str "ed")) secondaryRoot
      catalogueDataset = must (validateDataset catalogueRoot)
  assert "secondary etymological relation is legitimate" (isRight (validateDataset (set "relations" (toJSON [secondaryRelation]) secondaryRoot)))
  assert "secondary reported identification is legitimate" (isRight (validateDataset secondaryIdentification))
  assert "catalogue publication dating legitimate, witness still undated" (length (entries (result (earliest catalogueDataset "l1" WitnessAxis)) "directOccurrences" "undatedOrImprecise") == 1 && null (entries (result (earliest catalogueDataset "l1" WitnessAxis)) "directOccurrences" "frontier"))
  assert "publication dating never work composition" (null (entries (result (earliest catalogueDataset "l1" WorkAxis)) "directOccurrences" "frontier"))
  forM_ [(a,b) | a <- [1..10],b <- [a..10]] $ \(a,b) ->
    assert ("bounded uncertainty envelope " ++ show (a,b)) (fmap bounds (parseEither parseDate (interval (year a) (year b))) == Right (Just (Bounds a b)))
  putStrLn "All core tests passed."
