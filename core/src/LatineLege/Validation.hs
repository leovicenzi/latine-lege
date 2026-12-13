{-# LANGUAGE OverloadedStrings #-}
module LatineLege.Validation
  ( Dataset, datasetDocument, datasetJSON, importDataset, validateDataset
  , exportDataset, lookupEntity ) where

import qualified Data.ByteString.Lazy as BL
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Map.Strict as M
import qualified Data.Set as S
import Data.Foldable (toList)
import Control.Monad (forM_, unless, when)
import LatineLege.JSON.Primitives (Value(..), parseJSONBytes, canonicalJSON)
import LatineLege.Document
import LatineLege.Document.Codec
import LatineLege.Types

-- The sole constructor is private, and the sole construction path passes both
-- the strict documentary codec and typed reference/evidence validation.
newtype Dataset = Dataset Document deriving (Eq, Show)

-- An ordinary function, not an exported record selector: a selector would let
-- clients bypass validation using record update despite the hidden constructor.
datasetDocument :: Dataset -> Document
datasetDocument (Dataset document) = document

datasetJSON :: Dataset -> Value
datasetJSON = documentJSON . datasetDocument

importDataset :: BL.ByteString -> Either String Dataset
importDataset bytes = parseJSONBytes bytes >>= validateDataset

exportDataset :: Dataset -> BL.ByteString
exportDataset = canonicalJSON . datasetJSON

-- Legacy output adapter only. Entity names never participate in validation;
-- each branch selects a typed list and encodes the selected typed record.
lookupEntity :: Dataset -> Text -> Text -> Maybe Value
lookupEntity dataset list ident = case list of
  "sources" -> select sourceId sourceJSON (documentSources d)
  "consultations" -> select consultationId consultationJSON (documentConsultations d)
  "evidence" -> select evidenceId evidenceJSON (documentEvidence d)
  "works" -> select workId workJSON (documentWorks d)
  "editions" -> select editionId editionJSON (documentEditions d)
  "witnesses" -> select witnessId witnessJSON (documentWitnesses d)
  "datings" -> select datingId datingJSON (documentDatings d)
  "lexemes" -> select lexemeId lexemeJSON (documentLexemes d)
  "forms" -> select formId formJSON (documentForms d)
  "occurrences" -> select occurrenceId occurrenceJSON (documentOccurrences d)
  "identifications" -> select identificationId identificationJSON (documentIdentifications d)
  "relations" -> select relationId relationJSON (documentRelations d)
  "attestationReports" -> select reportId reportJSON (documentReports d)
  "gaps" -> select gapId gapJSON (documentGaps d)
  _ -> Nothing -- Dossiers have no id; unknown lists likewise have no entity.
  where
    d = datasetDocument dataset
    select key encode xs = case filter ((== ident) . idText . key) xs of
      [record] -> Just (encode record)
      _ -> Nothing

validateDataset :: Value -> Either String Dataset
validateDataset raw = do
  document <- parseDocument raw
  validateReferences document
  pure (Dataset document)

-- All maps retain their nominal Id tag. In particular, a lexeme ID cannot be
-- looked up in a form table even when their original strings happen to agree.
uniqueTable :: Text -> Text -> (a -> Id tag) -> [a]
            -> Either String (M.Map (Id tag) a)
uniqueTable list key getId xs = do
  let table = M.fromList [(getId x, x) | x <- xs]
  unless (length xs == M.size table)
    (Left ("Duplicate " ++ T.unpack list ++ " " ++ T.unpack key))
  pure table

reference :: Text -> M.Map (Id tag) a -> Id tag -> Either String a
reference list table ident = case M.lookup ident table of
  Just record -> Right record
  Nothing -> Left ("Invalid reference to " ++ T.unpack list ++ ": " ++ show (String (idText ident)))

validateReferences :: Document -> Either String ()
validateReferences d = do
  sources <- uniqueTable "sources" "id" sourceId (documentSources d)
  consultations <- uniqueTable "consultations" "id" consultationId (documentConsultations d)
  evidence <- uniqueTable "evidence" "id" evidenceId (documentEvidence d)
  works <- uniqueTable "works" "id" workId (documentWorks d)
  editions <- uniqueTable "editions" "id" editionId (documentEditions d)
  witnesses <- uniqueTable "witnesses" "id" witnessId (documentWitnesses d)
  _ <- uniqueTable "datings" "id" datingId (documentDatings d)
  lexemes <- uniqueTable "lexemes" "id" lexemeId (documentLexemes d)
  forms <- uniqueTable "forms" "id" formId (documentForms d)
  occurrences <- uniqueTable "occurrences" "id" occurrenceId (documentOccurrences d)
  _ <- uniqueTable "identifications" "id" identificationId (documentIdentifications d)
  relations <- uniqueTable "relations" "id" relationId (documentRelations d)
  reports <- uniqueTable "attestationReports" "id" reportId (documentReports d)
  gaps <- uniqueTable "gaps" "id" gapId (documentGaps d)
  _ <- uniqueTable "dossiers" "lexeme" dossierLexeme (documentDossiers d)
  let ref list table ident = reference list table ident >> pure ()
      ev = mapM_ (ref "evidence" evidence)
  forM_ (documentConsultations d) $ \c -> do
    ref "sources" sources (consultationSource c)
    unless (consultationReadAt c == Nothing || consultationReadState c == Examined)
      (Left "A reading timestamp requires examined readState")
    unless (consultationStatus c /= Used || consultationReadState c == Examined)
      (Left "Used consultation requires an examined body, not an invented timestamp")
  forM_ (documentEvidence d) $ \e -> do
    ref "sources" sources (evidenceSource e)
    c <- reference "consultations" consultations (evidenceConsultation e)
    unless (evidenceSource e == consultationSource c)
      (Left "Evidence/consultation source mismatch")
    unless (consultationStatus c == Used && consultationReadState c == Examined)
      (Left "Evidence requires a used consultation with examined body (readState)")
  forM_ (documentWitnesses d) $ \w -> do
    mapM_ (ref "works" works) (witnessWork w)
    mapM_ (ref "editions" editions) (witnessEdition w)
  forM_ (documentDatings d) $ \dating -> do
    ev (datingEvidence dating)
    case datingTarget dating of
      WorkComposition work -> ref "works" works work
      WitnessProduction witness -> ref "witnesses" witnesses witness
      EditionPublication edition -> ref "editions" editions edition
  forM_ (documentOccurrences d) $ \o -> do
    ref "forms" forms (occurrenceForm o)
    ref "witnesses" witnesses (occurrenceWitness o)
    es <- mapM (reference "evidence" evidence) (toList (occurrenceEvidence o))
    unless (any ((== DirectReading) . evidenceMode) es)
      (Left "Actual occurrences require directly read evidence")
  let assignments = documentIdentifications d
      assignedOccurrences = map identificationOccurrence assignments
  unless (length assignedOccurrences == S.size (S.fromList assignedOccurrences))
    (Left "Multiple current identifications for one occurrence")
  forM_ assignments $ \i -> do
    ref "occurrences" occurrences (identificationOccurrence i)
    ev (identificationEvidence i)
    case identificationDecision i of
      Assigned lexeme -> do
        l <- reference "lexemes" lexemes lexeme
        when (lexemeStatus l == Reconstructed)
          (Left "An occurrence cannot be assigned to an unattested reconstruction")
      Candidates candidates -> mapM_ (ref "lexemes" lexemes) candidates
      Unresolved _ -> pure ()
  forM_ (documentRelations d) $ \r -> do
    ev (relationEvidence r)
    case relationStatement r of
      InheritedFrom descendant ancestor -> ref "lexemes" lexemes descendant >> ref "lexemes" lexemes ancestor
      BorrowedFrom descendant ancestor -> ref "lexemes" lexemes descendant >> ref "lexemes" lexemes ancestor
      DerivedFrom descendant ancestor -> ref "lexemes" lexemes descendant >> ref "lexemes" lexemes ancestor
      CognateWith left right -> ref "lexemes" lexemes left >> ref "lexemes" lexemes right
      ContrastWith left right -> ref "lexemes" lexemes left >> ref "lexemes" lexemes right
      InflectionOf form lexeme -> ref "forms" forms form >> ref "lexemes" lexemes lexeme
      SpellingVariantOf form variant -> ref "forms" forms form >> ref "forms" forms variant
  forM_ (documentReports d) $ \r -> do
    ref "lexemes" lexemes (reportLexeme r)
    mapM_ (ref "forms" forms) (reportForm r)
    ev (reportEvidence r)
    forM_ (reportVerifiedOccurrence r) $ \ident -> do
      o <- reference "occurrences" occurrences ident
      unless (maybe True (== occurrenceForm o) (reportForm r))
        (Left "Report verified occurrence has different form")
      let matching i = identificationOccurrence i == ident
            && identificationStatus i == Reviewed
            && identificationDecision i == Assigned (reportLexeme r)
      unless (any matching assignments)
        (Left "Report verified occurrence lacks a reviewed matching lexeme identification")
  forM_ (documentGaps d) $ \g -> mapM_ (ref "lexemes" lexemes) (gapLexeme g)
  forM_ (documentDossiers d) $ \dossier -> do
    ref "lexemes" lexemes (dossierLexeme dossier)
    forM_ (dossierNotes dossier) (ev . noteEvidence)
    mapM_ (ref "relations" relations) (dossierRelations dossier)
    linkedReports <- mapM (reference "attestationReports" reports) (dossierReports dossier)
    linkedGaps <- mapM (reference "gaps" gaps) (dossierGaps dossier)
    forM_ linkedReports $ \r ->
      unless (reportLexeme r == dossierLexeme dossier)
        (Left "Dossier links report for a different lexeme")
    forM_ linkedGaps $ \g ->
      unless (maybe True (== dossierLexeme dossier) (gapLexeme g))
        (Left "Dossier links gap for a different lexeme")
