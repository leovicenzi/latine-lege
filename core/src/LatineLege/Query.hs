{-# LANGUAGE OverloadedStrings #-}
module LatineLege.Query (QueryError(..), summary, counts, dossier, earliest) where

import Data.Text (Text)
import qualified Data.Map.Strict as M
import qualified Data.Set as S
import Data.Maybe (mapMaybe)
import LatineLege.Types
import LatineLege.JSON
import LatineLege.Validation

newtype QueryError = UnknownLexeme Text deriving (Eq, Show)
ensureLexeme :: Dataset -> Text -> Either QueryError Value
ensureLexeme d l = maybe (Left (UnknownLexeme l)) Right (lookupEntity d "lexemes" l)
scope :: Dataset -> Value
scope d = Object
  [("snapshot", field root "snapshot")
  ,("population", String "selected occurrences only; not a global census")
  ,("selectedOccurrenceCount", number (length (records root "occurrences")))]
  where root = datasetJSON d

summary :: Dataset -> Value
summary d = Object [("scope", scope d), ("entityCounts", Object totals)]
  where root = datasetJSON d
        totals = [(k, number (length (records root k))) | k <- entityLists]

accepted :: Value -> Bool
accepted i = textField i "status" == "reviewed" && textField (field i "decision") "type" == "assigned"
mentions :: Text -> Value -> Bool
mentions l i = let dec = field i "decision" in textField dec "lexeme" == l || l `elem` textList (field dec "lexemes")

-- Count only explicitly selected records, preserving exact recorded strings.
textCounts :: Text -> [Text] -> [Value]
textCounts key texts =
  [Object [(key, String text), ("count", number count)]
  | (text,count) <- M.toAscList (M.fromListWith (+) [(t,1::Int) | t <- texts])]

counts :: Dataset -> Maybe Text -> Either QueryError Value
counts d wanted = do
  mapM_ (ensureLexeme d) wanted
  let root = datasetJSON d
      allOs = records root "occurrences"
      allIs = records root "identifications"
      selectedIs = filter (\i -> maybe True (`mentions` i) wanted) allIs
      acceptedIs = filter accepted selectedIs
      os = case wanted of
        Nothing -> allOs
        Just _ -> [o | o <- allOs, any (\i -> field i "occurrence" == field o "id") selectedIs]
      spelling form = maybe Null (`field` "spelling") (lookupEntity d "forms" form)
      formTotals = M.toAscList (M.fromListWith (+) [(textField o "form",1::Int) | o <- os])
      formCounts = [Object [("form", String f), ("spelling", spelling f), ("count", number n)] | (f,n) <- formTotals]
      assigned = textCounts "lexeme" [textField (field i "decision") "lexeme" | i <- acceptedIs]
      reported i = textField i "status" == "reported" && textField (field i "decision") "type" == "assigned"
      candidate i = textField i "status" /= "disputed" && textField (field i "decision") "type" == "candidates"
      unresolved i = textField i "status" /= "disputed" && textField (field i "decision") "type" == "unresolved"
      without = [field o "id" | o <- os, not (any (\i -> field i "occurrence" == field o "id") allIs)]
      graphicForms = textCounts "text" [maybe "" (`textField` "spelling") (lookupEntity d "forms" (textField o "form")) | o <- os]
  pure $ Object
    [("scope", scope d), ("lexemeFilter", maybe Null String wanted)
    ,("occurrencesInFilter", number (length os))
    ,("graphicSurfaceCounts", Array (textCounts "text" (map (`textField` "surface") os)))
    ,("graphicFormCounts", Array graphicForms), ("formCounts", Array formCounts)
    ,("acceptedLexemeCounts", Array assigned), ("acceptedIdentifications", Array acceptedIs)
    ,("reportedIdentifications", Array (filter reported selectedIs))
    ,("candidateIdentifications", Array (filter candidate selectedIs))
    ,("disputedIdentifications", Array (filter (\i -> textField i "status" == "disputed") selectedIs))
    ,("unresolvedIdentifications", Array (filter unresolved selectedIs))
    ,("withoutIdentification", Array without)]

-- Evidence closure includes the consultation and bibliographic source, not just IDs.
provenance :: Dataset -> [Text] -> Value
provenance d ids = Object [("evidence", Array es), ("consultations", Array cs), ("sources", Array ss)]
  where
    pick list keys = [v | v <- records (datasetJSON d) list, textField v "id" `S.member` S.fromList keys]
    es = pick "evidence" ids
    cs = pick "consultations" (map (`textField` "consultation") es)
    ss = pick "sources" (map (`textField` "source") es)

dossier :: Dataset -> Text -> Either QueryError Value
dossier d l = do
  lexeme <- ensureLexeme d l
  let ds = filter (\v -> textField v "lexeme" == l) (records (datasetJSON d) "dossiers")
      links list key = mapMaybe (lookupEntity d list) (concatMap (textList . (`field` key)) ds)
      rs = links "relations" "relations"
      reports = links "attestationReports" "reports"
      gs = links "gaps" "gaps"
      evs = concatMap (textList . (`field` "evidence")) (concatMap (`records` "notes") ds ++ rs ++ reports)
  pure $ Object
    [("scope", scope d), ("lexeme", lexeme), ("dossiers", Array ds)
    ,("relations", Array rs), ("reports", Array reports), ("gaps", Array gs)
    ,("provenance", provenance d evs)]

-- A candidate has a conservative inclusive interval, or remains imprecise/undated.
-- Combining multiple dating claims uses their envelope, never an arbitrary minimum.
data Candidate = Candidate Value (Maybe Bounds)
combineBounds :: [Value] -> Maybe Bounds
combineBounds [] = Nothing
combineBounds values = do
  bs <- mapM (\v -> either (const Nothing) bounds (parseDate v)) values
  pure (Bounds (minimum (map lower bs)) (maximum (map upper bs)))
renderCandidate :: Candidate -> Value
renderCandidate (Candidate value b) = Object [("entry", value), ("conservativeBounds", maybe Null boundsJSON b)]
  where boundsJSON (Bounds l u) = Object [("fromChronologicalYear", number l), ("toChronologicalYear", number u)]
partitionCandidates :: [Candidate] -> Value
partitionCandidates xs = Object
  [("frontier", Array (map renderCandidate frontier))
  ,("laterBounded", Array (map renderCandidate later))
  ,("undatedOrImprecise", Array (map renderCandidate imprecise))]
  where
    bounded = [c | c@(Candidate _ (Just _)) <- xs]
    imprecise = [c | c@(Candidate _ Nothing) <- xs]
    dominated (Candidate _ (Just b)) = any (\(Candidate _ mb) -> maybe False (\a -> upper a < lower b) mb) bounded
    dominated _ = False
    frontier = filter (not . dominated) bounded
    later = filter dominated bounded

earliest :: Dataset -> Text -> Axis -> Either QueryError Value
earliest d l axis = do
  _ <- ensureLexeme d l
  let root = datasetJSON d
      ids = [i | i <- records root "identifications", accepted i, textField (field i "decision") "lexeme" == l]
      os = [o | o <- records root "occurrences", any (\i -> field i "occurrence" == field o "id") ids]
      occurrenceCandidate o =
        let witness = maybe Null id (lookupEntity d "witnesses" (textField o "witness"))
            target t = case axis of
              WitnessAxis -> textField t "type" == "witness_production" && field t "witness" == field o "witness"
              WorkAxis -> textField t "type" == "work_composition" && field witness "work" /= Null && field t "work" == field witness "work"
              ReportedAxis -> False
            dates = [dt | dt <- records root "datings", target (field dt "target")]
            is = filter (\i -> field i "occurrence" == field o "id") ids
            evs = concatMap (textList . (`field` "evidence")) (o:dates ++ is)
            v = Object
              [("occurrence", o), ("witness", witness), ("identifications", Array is)
              ,("datings", Array dates), ("provenance", provenance d evs)]
        in Candidate v (combineBounds (map (`field` "expression") dates))
      reports = [r | r <- records root "attestationReports", textField r "lexeme" == l]
      reportEligible r = case axis of
        WitnessAxis -> textField r "dateRole" == "witness_production"
        WorkAxis -> textField r "dateRole" == "work_composition"
        ReportedAxis -> textField r "dateRole" /= "unresolved"
      reportCandidate r = Candidate
        (Object [("report", r), ("provenance", provenance d (textList (field r "evidence")))])
        (if reportEligible r then combineBounds [field r "reportedDate"] else Nothing)
      reportResults = case axis of
        ReportedAxis -> Object [("byDateRole", Object
          [(role, partitionCandidates (map reportCandidate (filter (\r -> textField r "dateRole" == role) reports)))
          | role <- ["work_composition","witness_production","edition_publication","unresolved"]])]
        _ -> partitionCandidates (map reportCandidate (filter reportEligible reports))
      reportedAssignments = [i | i <- records root "identifications", textField i "status" == "reported", textField (field i "decision") "type" == "assigned", textField (field i "decision") "lexeme" == l]
      reportedEntry i = Object
        [("identification", i), ("occurrence", maybe Null id (lookupEntity d "occurrences" (textField i "occurrence")))
        ,("provenance", provenance d (textList (field i "evidence")))]
      ineligible = if axis == ReportedAxis then [] else map (renderCandidate . reportCandidate) (filter (not . reportEligible) reports)
      axisName = case axis of WitnessAxis -> "witness"; WorkAxis -> "work"; ReportedAxis -> "reported"
  pure $ Object
    [("scope", scope d), ("lexeme", String l), ("axis", String axisName)
    ,("interpretation", String "Earliest within selected evidence, not word birth or first-ever use. Overlap retained; no work-to-witness or consultation-to-attestation date inference. Bounds use astronomical coordinates internally: 1 BCE = 0, 1 CE = 1; input dates never have year zero.")
    ,("directOccurrences", partitionCandidates (if axis == ReportedAxis then [] else map occurrenceCandidate os))
    ,("reportedEntries", reportResults), ("ineligibleReports", Array ineligible)
    ,("reportedAssignmentEntries", Array (map reportedEntry reportedAssignments))]
