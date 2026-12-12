{-# LANGUAGE OverloadedStrings #-}
module LatineLege.Query (QueryError(..), summary, counts, dossier, earliest) where

import Data.Aeson
import Data.Aeson.Types (parseEither)
import qualified Data.Aeson.Key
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
scope d = object ["snapshot" .= field root "snapshot", "population" .= ("selected occurrences only; not a global census" :: Text), "selectedOccurrenceCount" .= length (records root "occurrences")]
  where root = datasetJSON d

summary :: Dataset -> Value
summary d = object ["scope" .= scope d, "entityCounts" .= object [fromText k .= length (records root k) | k <- entityLists]]
  where root = datasetJSON d
        fromText = Data.Aeson.Key.fromText

accepted :: Value -> Bool
accepted i = textField i "status" == "reviewed" && textField (field i "decision") "type" == "assigned"
mentions :: Text -> Value -> Bool
mentions l i = let dec = field i "decision" in textField dec "lexeme" == l || l `elem` textList (field dec "lexemes")

counts :: Dataset -> Maybe Text -> Either QueryError Value
counts d wanted = do
  mapM_ (ensureLexeme d) wanted
  let root = datasetJSON d
      allOs = records root "occurrences"
      allIs = records root "identifications"
      selectedIs = filter (\i -> maybe True (`mentions` i) wanted) allIs
      acceptedIs = filter accepted selectedIs
      os = case wanted of Nothing -> allOs; Just _ -> [o | o <- allOs, any (\i -> field i "occurrence" == field o "id") selectedIs]
      graphic k = [object ["text" .= spelling,"count" .= n] | (spelling,n) <- M.toAscList (M.fromListWith (+) [(textField o k,1::Int) | o <- os])]
      graphicForms = [object ["text" .= spelling,"count" .= n] | (spelling,n) <- M.toAscList (M.fromListWith (+) [(maybe "" (`textField` "spelling") (lookupEntity d "forms" (textField o "form")),1::Int) | o <- os])]
      formCounts = [object ["form" .= f,"spelling" .= maybe Null (`field` "spelling") (lookupEntity d "forms" f),"count" .= n] | (f,n) <- M.toAscList (M.fromListWith (+) [(textField o "form",1::Int) | o <- os])]
      assigned = [object ["lexeme" .= l,"count" .= n] | (l,n) <- M.toAscList (M.fromListWith (+) [(textField (field i "decision") "lexeme",1::Int) | i <- acceptedIs])]
  pure $ object ["scope" .= scope d,"lexemeFilter" .= wanted,"occurrencesInFilter" .= length os,
    "graphicSurfaceCounts" .= graphic "surface","graphicFormCounts" .= graphicForms,"formCounts" .= formCounts,"acceptedLexemeCounts" .= assigned,
    "acceptedIdentifications" .= acceptedIs,
    "reportedIdentifications" .= filter (\i -> textField i "status" == "reported" && textField (field i "decision") "type" == "assigned") selectedIs,
    "candidateIdentifications" .= filter (\i -> textField i "status" /= "disputed" && textField (field i "decision") "type" == "candidates") selectedIs,
    "disputedIdentifications" .= filter (\i -> textField i "status" == "disputed") selectedIs,
    "unresolvedIdentifications" .= filter (\i -> textField i "status" /= "disputed" && textField (field i "decision") "type" == "unresolved") selectedIs,
    "withoutIdentification" .= [field o "id" | o <- os, not (any (\i -> field i "occurrence" == field o "id") allIs)]]

-- Evidence closure includes the consultation and bibliographic source, not just IDs.
provenance :: Dataset -> [Text] -> Value
provenance d ids = object ["evidence" .= es,"consultations" .= cs,"sources" .= ss]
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
  pure $ object ["scope" .= scope d,"lexeme" .= lexeme,"dossiers" .= ds,"relations" .= rs,"reports" .= reports,"gaps" .= gs,"provenance" .= provenance d evs]

-- A candidate has a conservative inclusive interval, or remains imprecise/undated.
-- Combining multiple dating claims uses their envelope, never an arbitrary minimum.
data Candidate = Candidate Value (Maybe Bounds)
combineBounds :: [Value] -> Maybe Bounds
combineBounds [] = Nothing
combineBounds values = do
  bs <- mapM (\v -> either (const Nothing) bounds (parseEither parseDate v)) values
  pure (Bounds (minimum (map lower bs)) (maximum (map upper bs)))
renderCandidate :: Candidate -> Value
renderCandidate (Candidate value b) = object ["entry" .= value,"conservativeBounds" .= fmap (\(Bounds l u) -> object ["fromChronologicalYear" .= l,"toChronologicalYear" .= u]) b]
partitionCandidates :: [Candidate] -> Value
partitionCandidates xs = object ["frontier" .= map renderCandidate frontier,"laterBounded" .= map renderCandidate later,"undatedOrImprecise" .= map renderCandidate imprecise]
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
      ids = [i | i <- records root "identifications",accepted i, textField (field i "decision") "lexeme" == l]
      os = [o | o <- records root "occurrences",any (\i -> field i "occurrence" == field o "id") ids]
      occurrenceCandidate o =
        let witness = maybe Null id (lookupEntity d "witnesses" (textField o "witness"))
            target t = case axis of
              WitnessAxis -> textField t "type" == "witness_production" && field t "witness" == field o "witness"
              WorkAxis -> textField t "type" == "work_composition" && field witness "work" /= Null && field t "work" == field witness "work"
              ReportedAxis -> False
            dates = [dt | dt <- records root "datings", target (field dt "target")]
            is = filter (\i -> field i "occurrence" == field o "id") ids
            evs = concatMap (textList . (`field` "evidence")) (o:dates ++ is)
            v = object ["occurrence" .= o,"witness" .= witness,"identifications" .= is,"datings" .= dates,"provenance" .= provenance d evs]
        in Candidate v (combineBounds (map (`field` "expression") dates))
      reports = [r | r <- records root "attestationReports",textField r "lexeme" == l]
      reportEligible r = case axis of
        WitnessAxis -> textField r "dateRole" == "witness_production"
        WorkAxis -> textField r "dateRole" == "work_composition"
        ReportedAxis -> textField r "dateRole" /= "unresolved"
      reportCandidate r = Candidate (object ["report" .= r,"provenance" .= provenance d (textList (field r "evidence"))])
        (if reportEligible r then combineBounds [field r "reportedDate"] else Nothing)
      reportResults = case axis of
        ReportedAxis -> object ["byDateRole" .= object [Data.Aeson.Key.fromText role .= partitionCandidates (map reportCandidate (filter (\r -> textField r "dateRole" == role) reports)) | role <- ["work_composition","witness_production","edition_publication","unresolved"]]]
        _ -> partitionCandidates (map reportCandidate (filter reportEligible reports))
      reportedAssignments = [i | i <- records root "identifications",textField i "status" == "reported",textField (field i "decision") "type" == "assigned",textField (field i "decision") "lexeme" == l]
      axisName = case axis of WitnessAxis -> "witness"; WorkAxis -> "work"; ReportedAxis -> "reported" :: Text
  pure $ object ["scope" .= scope d,"lexeme" .= l,"axis" .= axisName,
    "interpretation" .= ("Earliest within selected evidence, not word birth or first-ever use. Overlap retained; no work-to-witness or consultation-to-attestation date inference. Bounds use astronomical coordinates internally: 1 BCE = 0, 1 CE = 1; input dates never have year zero." :: Text),
    "directOccurrences" .= partitionCandidates (if axis == ReportedAxis then [] else map occurrenceCandidate os),
    "reportedEntries" .= reportResults,
    "ineligibleReports" .= (if axis == ReportedAxis then [] else map (renderCandidate . reportCandidate) (filter (not . reportEligible) reports)),
    "reportedAssignmentEntries" .= [object ["identification" .= i,"occurrence" .= lookupEntity d "occurrences" (textField i "occurrence"),"provenance" .= provenance d (textList (field i "evidence"))] | i <- reportedAssignments]]
