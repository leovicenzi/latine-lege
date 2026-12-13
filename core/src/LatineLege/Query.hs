{-# LANGUAGE OverloadedStrings #-}
module LatineLege.Query (QueryError(..), summary, counts, dossier, earliest) where

import Data.List (find, sortOn)
import qualified Data.List.NonEmpty as NE
import Data.Text (Text)
import qualified Data.Map.Strict as M
import qualified Data.Set as S
import Data.Maybe (mapMaybe)
import LatineLege.Types
import LatineLege.Document
import LatineLege.Document.Codec
import LatineLege.JSON.Primitives (Value(..), number)
import LatineLege.Validation (Dataset, datasetDocument)

newtype QueryError = UnknownLexeme Text deriving (Eq, Show)

-- Match the API's text before taking the validated, nominally typed ID into
-- query logic. Malformed as well as absent IDs remain UnknownLexeme errors.
ensureLexeme :: Dataset -> Text -> Either QueryError LexemeRecord
ensureLexeme d l = maybe (Left (UnknownLexeme l)) Right
  (find ((== l) . idText . lexemeId) (documentLexemes (datasetDocument d)))

lookupRecord :: (record -> Id entity) -> [record] -> Id entity -> Maybe record
lookupRecord key values wanted = find ((== wanted) . key) values

scope :: Dataset -> Value
scope d = Object
  [("snapshot", snapshotJSON (documentSnapshot doc))
  ,("population", String "selected occurrences only; not a global census")
  ,("selectedOccurrenceCount", number (length (documentOccurrences doc)))]
  where doc = datasetDocument d

summary :: Dataset -> Value
summary d = Object [("scope", scope d), ("entityCounts", Object totals)]
  where
    doc = datasetDocument d
    total name values = (name, number (length values))
    totals =
      [total "sources" (documentSources doc)
      ,total "consultations" (documentConsultations doc)
      ,total "evidence" (documentEvidence doc)
      ,total "works" (documentWorks doc)
      ,total "editions" (documentEditions doc)
      ,total "witnesses" (documentWitnesses doc)
      ,total "datings" (documentDatings doc)
      ,total "lexemes" (documentLexemes doc)
      ,total "forms" (documentForms doc)
      ,total "occurrences" (documentOccurrences doc)
      ,total "identifications" (documentIdentifications doc)
      ,total "relations" (documentRelations doc)
      ,total "attestationReports" (documentReports doc)
      ,total "gaps" (documentGaps doc)
      ,total "dossiers" (documentDossiers doc)]

accepted :: IdentificationRecord -> Bool
accepted i = identificationStatus i == Reviewed && case identificationDecision i of
  Assigned _ -> True
  _ -> False

mentions :: Id Lexeme -> IdentificationRecord -> Bool
mentions l i = case identificationDecision i of
  Assigned assigned -> assigned == l
  Candidates candidates -> l `elem` candidates
  Unresolved _ -> False

-- Count only explicitly selected records, preserving exact recorded strings.
textCounts :: Text -> [Text] -> [Value]
textCounts key texts =
  [Object [(key, String text), ("count", number count)]
  | (text,count) <- M.toAscList (M.fromListWith (+) [(t,1::Int) | t <- texts])]

counts :: Dataset -> Maybe Text -> Either QueryError Value
counts d wanted = do
  wantedLexeme <- traverse (ensureLexeme d) wanted
  let doc = datasetDocument d
      allOs = documentOccurrences doc
      allIs = documentIdentifications doc
      selectedIs = filter (\i -> maybe True (\l -> mentions (lexemeId l) i) wantedLexeme) allIs
      acceptedIs = filter accepted selectedIs
      selectedOccurrences = S.fromList (map identificationOccurrence selectedIs)
      os = case wantedLexeme of
        Nothing -> allOs
        Just _ -> filter ((`S.member` selectedOccurrences) . occurrenceId) allOs
      form = lookupRecord formId (documentForms doc)
      -- The response's historical ordering is textual ID order, not an
      -- incidental ordering of a future Id representation.
      formTotals = sortOn (idText . fst) (M.toList (M.fromListWith (+)
        [(occurrenceForm o,1::Int) | o <- os]))
      formCounts = [Object [("form", String (idText f))
        ,("spelling", maybe Null (String . formSpelling) (form f))
        ,("count", number n)] | (f,n) <- formTotals]
      assigned = textCounts "lexeme"
        [idText l | i <- acceptedIs, Assigned l <- [identificationDecision i]]
      reported i = identificationStatus i == Reported && case identificationDecision i of
        Assigned _ -> True
        _ -> False
      candidate i = identificationStatus i /= Disputed && case identificationDecision i of
        Candidates _ -> True
        _ -> False
      unresolved i = identificationStatus i /= Disputed && case identificationDecision i of
        Unresolved _ -> True
        _ -> False
      identifiedOccurrences = S.fromList (map identificationOccurrence allIs)
      without = [String (idText (occurrenceId o)) | o <- os
        , occurrenceId o `S.notMember` identifiedOccurrences]
      graphicForms = textCounts "text"
        [maybe "" formSpelling (form (occurrenceForm o)) | o <- os]
      renderIs = Array . map identificationJSON
  pure $ Object
    [("scope", scope d), ("lexemeFilter", maybe Null String wanted)
    ,("occurrencesInFilter", number (length os))
    ,("graphicSurfaceCounts", Array (textCounts "text" (map occurrenceSurface os)))
    ,("graphicFormCounts", Array graphicForms), ("formCounts", Array formCounts)
    ,("acceptedLexemeCounts", Array assigned), ("acceptedIdentifications", renderIs acceptedIs)
    ,("reportedIdentifications", renderIs (filter reported selectedIs))
    ,("candidateIdentifications", renderIs (filter candidate selectedIs))
    ,("disputedIdentifications", renderIs (filter ((== Disputed) . identificationStatus) selectedIs))
    ,("unresolvedIdentifications", renderIs (filter unresolved selectedIs))
    ,("withoutIdentification", Array without)]

-- Resolve the closure by membership, retaining the original document order
-- rather than traversal order (including repeated references).
provenance :: Dataset -> [Id Evidence] -> Value
provenance d ids = Object
  [("evidence", Array (map evidenceJSON es))
  ,("consultations", Array (map consultationJSON cs))
  ,("sources", Array (map sourceJSON ss))]
  where
    doc = datasetDocument d
    wantedEvidence = S.fromList ids
    es = filter ((`S.member` wantedEvidence) . evidenceId) (documentEvidence doc)
    wantedConsultations = S.fromList (map evidenceConsultation es)
    cs = filter ((`S.member` wantedConsultations) . consultationId) (documentConsultations doc)
    wantedSources = S.fromList (map evidenceSource es)
    ss = filter ((`S.member` wantedSources) . sourceId) (documentSources doc)

dossier :: Dataset -> Text -> Either QueryError Value
dossier d l = do
  lexeme <- ensureLexeme d l
  let doc = datasetDocument d
      ds = filter ((== lexemeId lexeme) . dossierLexeme) (documentDossiers doc)
      rs = mapMaybe (lookupRecord relationId (documentRelations doc)) (concatMap dossierRelations ds)
      reports = mapMaybe (lookupRecord reportId (documentReports doc)) (concatMap dossierReports ds)
      gs = mapMaybe (lookupRecord gapId (documentGaps doc)) (concatMap dossierGaps ds)
      evs = concatMap (NE.toList . noteEvidence) (concatMap dossierNotes ds)
        ++ concatMap (NE.toList . relationEvidence) rs
        ++ concatMap (NE.toList . reportEvidence) reports
  pure $ Object
    [("scope", scope d), ("lexeme", lexemeJSON lexeme), ("dossiers", Array (map dossierJSON ds))
    ,("relations", Array (map relationJSON rs)), ("reports", Array (map reportJSON reports))
    ,("gaps", Array (map gapJSON gs)), ("provenance", provenance d evs)]

-- Value is only an output payload: every chronological decision uses Date and
-- Bounds directly, never a reparsed serialization of a documentary record.
data Candidate = Candidate Value (Maybe Bounds)

-- Combining dating claims uses their envelope; any imprecise claim prevents
-- a bounded result. Dates intentionally have no total ordering.
combineBounds :: [Date] -> Maybe Bounds
combineBounds [] = Nothing
combineBounds dates = do
  bs <- mapM bounds dates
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
  lexeme <- ensureLexeme d l
  let doc = datasetDocument d
      selectedLexeme = lexemeId lexeme
      ids = [i | i <- documentIdentifications doc, accepted i, mentions selectedLexeme i]
      selectedOccurrences = S.fromList (map identificationOccurrence ids)
      os = filter ((`S.member` selectedOccurrences) . occurrenceId) (documentOccurrences doc)
      occurrenceCandidate o =
        let witness = lookupRecord witnessId (documentWitnesses doc) (occurrenceWitness o)
            target t = case (axis, t) of
              (WitnessAxis, WitnessProduction w) -> w == occurrenceWitness o
              (WorkAxis, WorkComposition w) -> (witness >>= witnessWork) == Just w
              _ -> False
            dates = filter (target . datingTarget) (documentDatings doc)
            is = filter ((== occurrenceId o) . identificationOccurrence) ids
            evs = NE.toList (occurrenceEvidence o)
              ++ concatMap (NE.toList . datingEvidence) dates
              ++ concatMap (NE.toList . identificationEvidence) is
            v = Object
              [("occurrence", occurrenceJSON o), ("witness", maybe Null witnessJSON witness)
              ,("identifications", Array (map identificationJSON is))
              ,("datings", Array (map datingJSON dates)), ("provenance", provenance d evs)]
        in Candidate v (combineBounds (map datingExpression dates))
      reports = filter ((== selectedLexeme) . reportLexeme) (documentReports doc)
      reportEligible r = case axis of
        WitnessAxis -> reportDateRole r == WitnessProductionRole
        WorkAxis -> reportDateRole r == WorkCompositionRole
        ReportedAxis -> reportDateRole r /= UnresolvedRole
      reportCandidate r = Candidate
        (Object [("report", reportJSON r), ("provenance", provenance d (NE.toList (reportEvidence r)))])
        (if reportEligible r then combineBounds [reportDate r] else Nothing)
      reportResults = case axis of
        ReportedAxis -> Object [("byDateRole", Object
          [(dateRoleText role, partitionCandidates (map reportCandidate (filter ((== role) . reportDateRole) reports)))
          | role <- [WorkCompositionRole,WitnessProductionRole,EditionPublicationRole,UnresolvedRole]])]
        _ -> partitionCandidates (map reportCandidate (filter reportEligible reports))
      reportedAssignments = [i | i <- documentIdentifications doc, identificationStatus i == Reported
        , Assigned assigned <- [identificationDecision i], assigned == selectedLexeme]
      reportedEntry i = Object
        [("identification", identificationJSON i)
        ,("occurrence", maybe Null occurrenceJSON
          (lookupRecord occurrenceId (documentOccurrences doc) (identificationOccurrence i)))
        ,("provenance", provenance d (NE.toList (identificationEvidence i)))]
      ineligible = if axis == ReportedAxis then [] else map (renderCandidate . reportCandidate) (filter (not . reportEligible) reports)
      axisName = case axis of WitnessAxis -> "witness"; WorkAxis -> "work"; ReportedAxis -> "reported"
  pure $ Object
    [("scope", scope d), ("lexeme", String l), ("axis", String axisName)
    ,("interpretation", String "Earliest within selected evidence, not word birth or first-ever use. Overlap retained; no work-to-witness or consultation-to-attestation date inference. Bounds use astronomical coordinates internally: 1 BCE = 0, 1 CE = 1; input dates never have year zero.")
    ,("directOccurrences", partitionCandidates (if axis == ReportedAxis then [] else map occurrenceCandidate os))
    ,("reportedEntries", reportResults), ("ineligibleReports", Array ineligible)
    ,("reportedAssignmentEntries", Array (map reportedEntry reportedAssignments))]
