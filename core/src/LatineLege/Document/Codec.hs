{-# LANGUAGE OverloadedStrings #-}
-- | The sole schema-v1 record decoder, and lossless explicit domain encoders.
-- Referential and examination constraints belong to dataset validation.
module LatineLege.Document.Codec
  ( parseDocument, documentJSON, snapshotJSON, sourceJSON, consultationJSON
  , evidenceJSON, workJSON, editionJSON, witnessJSON, datingJSON, lexemeJSON
  , formJSON, occurrenceJSON, identificationJSON, relationJSON, reportJSON
  , gapJSON, dossierJSON, dateRoleText
  ) where

import Control.Monad (unless)
import Data.List.NonEmpty (NonEmpty(..))
import qualified Data.List.NonEmpty as NE
import Data.Text (Text)
import qualified Data.Text as T
import LatineLege.Document
import LatineLege.JSON.Primitives
import qualified LatineLege.JSON.Value as Raw
import LatineLege.Types

type Members = [(Text, Value)]

-- Every getter requires the key even when its value may be null.
at :: (Value -> Either String a) -> Members -> Text -> Either String a
at parser members key = getValue members key >>= parser

text :: Members -> Text -> Either String Text
text = getText

wording :: Members -> Text -> Either String Text
wording = at $ \value -> nonblank value >> asText value

optional :: (Value -> Either String a) -> Value -> Either String (Maybe a)
optional _ Null = pure Nothing
optional parser value = Just <$> parser value

list :: (Value -> Either String a) -> Members -> Text -> Either String [a]
list parser = at (\value -> asArray value >>= traverse parser)

evidenceIds :: Members -> Either String (NonEmpty (Id Evidence))
evidenceIds members = do
  values <- list parseId members "evidence"
  case values of
    [] -> Left "Empty evidence/candidate list"
    first:rest -> pure (first :| rest)

positiveInteger :: Value -> Either String Integer
positiveInteger value = positive value >> integer value

timestamp :: Value -> Either String Timestamp
timestamp value = stamp value >> (Timestamp <$> asText value)

hash :: Value -> Either String SHA256
hash value = sha value >> (SHA256 <$> asText value)

parseDocument :: Value -> Either String Document
parseDocument value = do
  Raw.checkNesting value
  members <- strictObject
    ["schemaVersion","snapshot","sources","consultations","evidence","works"
    ,"editions","witnesses","datings","lexemes","forms","occurrences"
    ,"identifications","relations","attestationReports","gaps","dossiers"] value
  version <- getInteger members "schemaVersion"
  unless (version == 1) (Left "Unsupported schemaVersion")
  Document <$> at parseSnapshot members "snapshot"
    <*> list parseSource members "sources"
    <*> list parseConsultation members "consultations"
    <*> list parseEvidence members "evidence"
    <*> list parseWork members "works"
    <*> list parseEdition members "editions"
    <*> list parseWitness members "witnesses"
    <*> list parseDating members "datings"
    <*> list parseLexeme members "lexemes"
    <*> list parseForm members "forms"
    <*> list parseOccurrence members "occurrences"
    <*> list parseIdentification members "identifications"
    <*> list parseRelation members "relations"
    <*> list parseReport members "attestationReports"
    <*> list parseGap members "gaps"
    <*> list parseDossier members "dossiers"

parseSnapshot :: Value -> Either String Snapshot
parseSnapshot value = do
  members <- strictObject ["id","description","selection","files"] value
  Snapshot <$> getId members "id" <*> text members "description"
    <*> text members "selection" <*> list parseSnapshotFile members "files"

parseSnapshotFile :: Value -> Either String SnapshotFile
parseSnapshotFile value = do
  members <- strictObject ["path","sha256"] value
  SnapshotFile <$> wording members "path" <*> at hash members "sha256"

parseSource :: Value -> Either String SourceRecord
parseSource value = do
  members <- strictObject ["id","title","url","kind","bibliography","limitations"] value
  SourceRecord <$> getId members "id" <*> wording members "title"
    <*> text members "url" <*> wording members "kind"
    <*> text members "bibliography" <*> text members "limitations"

parseConsultation :: Value -> Either String ConsultationRecord
parseConsultation value = do
  members <- strictObject ["id","source","mode","status","obtainedAt","readState","readAt","sha256","locator","notes"] value
  ConsultationRecord <$> getId members "id" <*> getId members "source"
    <*> at parseAcquisitionMode members "mode" <*> at parseConsultationStatus members "status"
    <*> at (optional timestamp) members "obtainedAt" <*> at parseReadState members "readState"
    <*> at (optional timestamp) members "readAt" <*> at (optional hash) members "sha256"
    <*> text members "locator" <*> text members "notes"

parseEvidence :: Value -> Either String EvidenceRecord
parseEvidence value = do
  members <- strictObject ["id","source","consultation","locator","mode","excerpt","explanation","limitations"] value
  EvidenceRecord <$> getId members "id" <*> getId members "source"
    <*> getId members "consultation" <*> wording members "locator"
    <*> at parseEvidenceMode members "mode" <*> at excerpt members "excerpt"
    <*> wording members "explanation" <*> text members "limitations"
  where
    excerpt raw = do
      nonblank raw
      content <- asText raw
      unless (T.length content <= 1000) (Left "Public excerpt exceeds 1000 characters")
      pure content

parseWork :: Value -> Either String WorkRecord
parseWork value = do
  members <- strictObject ["id","title","description"] value
  WorkRecord <$> getId members "id" <*> wording members "title" <*> text members "description"

parseEdition :: Value -> Either String EditionRecord
parseEdition value = do
  members <- strictObject ["id","title","description"] value
  EditionRecord <$> getId members "id" <*> wording members "title" <*> text members "description"

parseWitness :: Value -> Either String WitnessRecord
parseWitness value = do
  members <- strictObject ["id","kind","work","edition","description"] value
  WitnessRecord <$> getId members "id" <*> at parseWitnessKind members "kind"
    <*> at (optional parseId) members "work" <*> at (optional parseId) members "edition"
    <*> text members "description"

parseDating :: Value -> Either String DatingRecord
parseDating value = do
  members <- strictObject ["id","target","expression","evidence","explanation"] value
  DatingRecord <$> getId members "id" <*> at parseTarget members "target"
    <*> at parseDate members "expression" <*> evidenceIds members <*> wording members "explanation"

parseLexeme :: Value -> Either String LexemeRecord
parseLexeme value = do
  members <- strictObject ["id","lemma","language","status","description"] value
  LexemeRecord <$> getId members "id" <*> wording members "lemma"
    <*> wording members "language" <*> at parseLexemeStatus members "status" <*> text members "description"

parseForm :: Value -> Either String FormRecord
parseForm value = do
  members <- strictObject ["id","spelling","language","representation","description"] value
  FormRecord <$> getId members "id" <*> wording members "spelling" <*> wording members "language"
    <*> wording members "representation" <*> text members "description"

parseAddress :: Value -> Either String Address
parseAddress value = do
  members <- strictObject ["book","chapter","verse","word"] value
  Address <$> wording members "book" <*> at positiveInteger members "chapter"
    <*> at positiveInteger members "verse" <*> at positiveInteger members "word"

parseOccurrence :: Value -> Either String OccurrenceRecord
parseOccurrence value = do
  members <- strictObject ["id","form","witness","locator","surface","context","address","evidence","usage"] value
  OccurrenceRecord <$> getId members "id" <*> getId members "form" <*> getId members "witness"
    <*> wording members "locator" <*> wording members "surface" <*> text members "context"
    <*> at (optional parseAddress) members "address" <*> evidenceIds members <*> at parseUsage members "usage"

parseIdentification :: Value -> Either String IdentificationRecord
parseIdentification value = do
  members <- strictObject ["id","occurrence","decision","sense","evidence","status","explanation"] value
  IdentificationRecord <$> getId members "id" <*> getId members "occurrence"
    <*> at parseDecision members "decision" <*> at (optional asText) members "sense"
    <*> evidenceIds members <*> at parseStatus members "status" <*> wording members "explanation"

parseRelation :: Value -> Either String RelationRecord
parseRelation value = do
  members <- strictObject ["id","statement","evidence","status","explanation","limitations"] value
  RelationRecord <$> getId members "id" <*> at parseStatement members "statement"
    <*> evidenceIds members <*> at parseStatus members "status"
    <*> wording members "explanation" <*> text members "limitations"

parseReport :: Value -> Either String ReportRecord
parseReport value = do
  members <- strictObject ["id","lexeme","form","locator","reportedDate","dateRole","evidence","verifiedOccurrence","description"] value
  ReportRecord <$> getId members "id" <*> getId members "lexeme" <*> at (optional parseId) members "form"
    <*> wording members "locator" <*> at parseDate members "reportedDate" <*> at parseDateRole members "dateRole"
    <*> evidenceIds members <*> at (optional parseId) members "verifiedOccurrence" <*> wording members "description"

parseGap :: Value -> Either String GapRecord
parseGap value = do
  members <- strictObject ["id","lexeme","kind","description","nextAction"] value
  GapRecord <$> getId members "id" <*> at (optional parseId) members "lexeme"
    <*> wording members "kind" <*> wording members "description" <*> wording members "nextAction"

parseNote :: Value -> Either String Note
parseNote value = do
  members <- strictObject ["text","evidence","limitations"] value
  Note <$> wording members "text" <*> evidenceIds members <*> text members "limitations"

parseDossier :: Value -> Either String DossierRecord
parseDossier value = do
  members <- strictObject ["lexeme","genesisWord","contextMeaning","notes","relations","reports","gaps"] value
  DossierRecord <$> getId members "lexeme" <*> at genesisWord members "genesisWord"
    <*> wording members "contextMeaning" <*> list parseNote members "notes"
    <*> list parseId members "relations" <*> list parseId members "reports" <*> list parseId members "gaps"
  where
    genesisWord raw = do
      position <- positiveInteger raw
      unless (position <= 7) (Left "genesisWord outside 1..7")
      pure position

-- Each closed vocabulary maps directly to its domain constructors. Editorial
-- language/kind/representation fields deliberately do not use these decoders.
parseAcquisitionMode :: Value -> Either String AcquisitionMode
parseAcquisitionMode value = asText value >>= \name -> case name of
  "new_http" -> pure NewHTTP
  "cache_rereading" -> pure CacheRereading
  "local_material" -> pure LocalMaterial
  _ -> Left "Invalid acquisition mode"

parseConsultationStatus :: Value -> Either String ConsultationStatus
parseConsultationStatus value = asText value >>= \name -> case name of
  "used" -> pure Used
  "unused" -> pure Unused
  "failed" -> pure Failed
  "unsuitable" -> pure Unsuitable
  _ -> Left "Invalid consultation status"

parseReadState :: Value -> Either String ReadState
parseReadState value = asText value >>= \name -> case name of
  "examined" -> pure Examined
  "not_examined" -> pure NotExamined
  "unknown" -> pure ReadingUnknown
  _ -> Left "Invalid read state"

parseEvidenceMode :: Value -> Either String EvidenceMode
parseEvidenceMode value = asText value >>= \name -> case name of
  "direct_reading" -> pure DirectReading
  "secondary_report" -> pure SecondaryReport
  _ -> Left "Invalid evidence mode"

parseWitnessKind :: Value -> Either String WitnessKind
parseWitnessKind value = asText value >>= \name -> case name of
  "digital_transcription" -> pure DigitalTranscription
  "manuscript" -> pure Manuscript
  "printed_copy" -> pure PrintedCopy
  _ -> Left "Invalid witness kind"

parseLexemeStatus :: Value -> Either String LexemeStatus
parseLexemeStatus value = asText value >>= \name -> case name of
  "attested" -> pure Attested
  "reconstructed" -> pure Reconstructed
  _ -> Left "Invalid lexeme status"

parseUsage :: Value -> Either String Usage
parseUsage value = asText value >>= \name -> case name of
  "running_text" -> pure RunningText
  "quotation" -> pure Quotation
  "lexicographic_mention" -> pure LexicographicMention
  _ -> Left "Invalid usage"

parseStatus :: Value -> Either String Status
parseStatus value = asText value >>= \name -> case name of
  "reported" -> pure Reported
  "reviewed" -> pure Reviewed
  "disputed" -> pure Disputed
  _ -> Left "Invalid status"

parseDateRole :: Value -> Either String DateRole
parseDateRole value = asText value >>= \name -> case name of
  "work_composition" -> pure WorkCompositionRole
  "witness_production" -> pure WitnessProductionRole
  "edition_publication" -> pure EditionPublicationRole
  "unresolved" -> pure UnresolvedRole
  _ -> Left "Invalid date role"

acquisitionModeText :: AcquisitionMode -> Text
acquisitionModeText NewHTTP = "new_http"
acquisitionModeText CacheRereading = "cache_rereading"
acquisitionModeText LocalMaterial = "local_material"

consultationStatusText :: ConsultationStatus -> Text
consultationStatusText Used = "used"
consultationStatusText Unused = "unused"
consultationStatusText Failed = "failed"
consultationStatusText Unsuitable = "unsuitable"

readStateText :: ReadState -> Text
readStateText Examined = "examined"
readStateText NotExamined = "not_examined"
readStateText ReadingUnknown = "unknown"

evidenceModeText :: EvidenceMode -> Text
evidenceModeText DirectReading = "direct_reading"
evidenceModeText SecondaryReport = "secondary_report"

witnessKindText :: WitnessKind -> Text
witnessKindText DigitalTranscription = "digital_transcription"
witnessKindText Manuscript = "manuscript"
witnessKindText PrintedCopy = "printed_copy"

lexemeStatusText :: LexemeStatus -> Text
lexemeStatusText Attested = "attested"
lexemeStatusText Reconstructed = "reconstructed"

usageText :: Usage -> Text
usageText RunningText = "running_text"
usageText Quotation = "quotation"
usageText LexicographicMention = "lexicographic_mention"

statusText :: Status -> Text
statusText Reported = "reported"
statusText Reviewed = "reviewed"
statusText Disputed = "disputed"

dateRoleText :: DateRole -> Text
dateRoleText WorkCompositionRole = "work_composition"
dateRoleText WitnessProductionRole = "witness_production"
dateRoleText EditionPublicationRole = "edition_publication"
dateRoleText UnresolvedRole = "unresolved"

idJSON :: Id a -> Value
idJSON = String . idText

maybeJSON :: (a -> Value) -> Maybe a -> Value
maybeJSON = maybe Null

listJSON :: (a -> Value) -> [a] -> Value
listJSON encoder = Array . map encoder

evidenceJSONIds :: NonEmpty (Id Evidence) -> Value
evidenceJSONIds = listJSON idJSON . NE.toList

documentJSON :: Document -> Value
documentJSON document = Object
  [("schemaVersion",number (1 :: Integer))
  ,("snapshot",snapshotJSON (documentSnapshot document))
  ,("sources",listJSON sourceJSON (documentSources document))
  ,("consultations",listJSON consultationJSON (documentConsultations document))
  ,("evidence",listJSON evidenceJSON (documentEvidence document))
  ,("works",listJSON workJSON (documentWorks document))
  ,("editions",listJSON editionJSON (documentEditions document))
  ,("witnesses",listJSON witnessJSON (documentWitnesses document))
  ,("datings",listJSON datingJSON (documentDatings document))
  ,("lexemes",listJSON lexemeJSON (documentLexemes document))
  ,("forms",listJSON formJSON (documentForms document))
  ,("occurrences",listJSON occurrenceJSON (documentOccurrences document))
  ,("identifications",listJSON identificationJSON (documentIdentifications document))
  ,("relations",listJSON relationJSON (documentRelations document))
  ,("attestationReports",listJSON reportJSON (documentReports document))
  ,("gaps",listJSON gapJSON (documentGaps document))
  ,("dossiers",listJSON dossierJSON (documentDossiers document))]

snapshotJSON :: Snapshot -> Value
snapshotJSON snapshot = Object
  [("id",idJSON (snapshotId snapshot)),("description",String (snapshotDescription snapshot))
  ,("selection",String (snapshotSelection snapshot)),("files",listJSON snapshotFileJSON (snapshotFiles snapshot))]

snapshotFileJSON :: SnapshotFile -> Value
snapshotFileJSON file = Object
  [("path",String (snapshotFilePath file)),("sha256",String (sha256Text (snapshotFileHash file)))]

sourceJSON :: SourceRecord -> Value
sourceJSON source = Object
  [("id",idJSON (sourceId source)),("title",String (sourceTitle source))
  ,("url",String (sourceURL source)),("kind",String (sourceKind source))
  ,("bibliography",String (sourceBibliography source)),("limitations",String (sourceLimitations source))]

consultationJSON :: ConsultationRecord -> Value
consultationJSON consultation = Object
  [("id",idJSON (consultationId consultation)),("source",idJSON (consultationSource consultation))
  ,("mode",String (acquisitionModeText (consultationMode consultation)))
  ,("status",String (consultationStatusText (consultationStatus consultation)))
  ,("obtainedAt",maybeJSON (String . timestampText) (consultationObtainedAt consultation))
  ,("readState",String (readStateText (consultationReadState consultation)))
  ,("readAt",maybeJSON (String . timestampText) (consultationReadAt consultation))
  ,("sha256",maybeJSON (String . sha256Text) (consultationHash consultation))
  ,("locator",String (consultationLocator consultation)),("notes",String (consultationNotes consultation))]

evidenceJSON :: EvidenceRecord -> Value
evidenceJSON evidence = Object
  [("id",idJSON (evidenceId evidence)),("source",idJSON (evidenceSource evidence))
  ,("consultation",idJSON (evidenceConsultation evidence)),("locator",String (evidenceLocator evidence))
  ,("mode",String (evidenceModeText (evidenceMode evidence))), ("excerpt",String (evidenceExcerpt evidence))
  ,("explanation",String (evidenceExplanation evidence)),("limitations",String (evidenceLimitations evidence))]

workJSON :: WorkRecord -> Value
workJSON work = Object
  [("id",idJSON (workId work)),("title",String (workTitle work)),("description",String (workDescription work))]

editionJSON :: EditionRecord -> Value
editionJSON edition = Object
  [("id",idJSON (editionId edition)),("title",String (editionTitle edition)),("description",String (editionDescription edition))]

witnessJSON :: WitnessRecord -> Value
witnessJSON witness = Object
  [("id",idJSON (witnessId witness)),("kind",String (witnessKindText (witnessKind witness)))
  ,("work",maybeJSON idJSON (witnessWork witness)),("edition",maybeJSON idJSON (witnessEdition witness))
  ,("description",String (witnessDescription witness))]

datingJSON :: DatingRecord -> Value
datingJSON dating = Object
  [("id",idJSON (datingId dating)),("target",targetJSON (datingTarget dating))
  ,("expression",dateJSON (datingExpression dating)),("evidence",evidenceJSONIds (datingEvidence dating))
  ,("explanation",String (datingExplanation dating))]

lexemeJSON :: LexemeRecord -> Value
lexemeJSON lexeme = Object
  [("id",idJSON (lexemeId lexeme)),("lemma",String (lexemeLemma lexeme)),("language",String (lexemeLanguage lexeme))
  ,("status",String (lexemeStatusText (lexemeStatus lexeme))),("description",String (lexemeDescription lexeme))]

formJSON :: FormRecord -> Value
formJSON form = Object
  [("id",idJSON (formId form)),("spelling",String (formSpelling form)),("language",String (formLanguage form))
  ,("representation",String (formRepresentation form)),("description",String (formDescription form))]

addressJSON :: Address -> Value
addressJSON address = Object
  [("book",String (addressBook address)),("chapter",number (addressChapter address))
  ,("verse",number (addressVerse address)),("word",number (addressWord address))]

occurrenceJSON :: OccurrenceRecord -> Value
occurrenceJSON occurrence = Object
  [("id",idJSON (occurrenceId occurrence)),("form",idJSON (occurrenceForm occurrence))
  ,("witness",idJSON (occurrenceWitness occurrence)),("locator",String (occurrenceLocator occurrence))
  ,("surface",String (occurrenceSurface occurrence)),("context",String (occurrenceContext occurrence))
  ,("address",maybeJSON addressJSON (occurrenceAddress occurrence)),("evidence",evidenceJSONIds (occurrenceEvidence occurrence))
  ,("usage",String (usageText (occurrenceUsage occurrence)))]

identificationJSON :: IdentificationRecord -> Value
identificationJSON identification = Object
  [("id",idJSON (identificationId identification)),("occurrence",idJSON (identificationOccurrence identification))
  ,("decision",decisionJSON (identificationDecision identification)),("sense",maybeJSON String (identificationSense identification))
  ,("evidence",evidenceJSONIds (identificationEvidence identification)),("status",String (statusText (identificationStatus identification)))
  ,("explanation",String (identificationExplanation identification))]

relationJSON :: RelationRecord -> Value
relationJSON relation = Object
  [("id",idJSON (relationId relation)),("statement",statementJSON (relationStatement relation))
  ,("evidence",evidenceJSONIds (relationEvidence relation)),("status",String (statusText (relationStatus relation)))
  ,("explanation",String (relationExplanation relation)),("limitations",String (relationLimitations relation))]

reportJSON :: ReportRecord -> Value
reportJSON report = Object
  [("id",idJSON (reportId report)),("lexeme",idJSON (reportLexeme report)),("form",maybeJSON idJSON (reportForm report))
  ,("locator",String (reportLocator report)),("reportedDate",dateJSON (reportDate report))
  ,("dateRole",String (dateRoleText (reportDateRole report))),("evidence",evidenceJSONIds (reportEvidence report))
  ,("verifiedOccurrence",maybeJSON idJSON (reportVerifiedOccurrence report)),("description",String (reportDescription report))]

gapJSON :: GapRecord -> Value
gapJSON gap = Object
  [("id",idJSON (gapId gap)),("lexeme",maybeJSON idJSON (gapLexeme gap)),("kind",String (gapKind gap))
  ,("description",String (gapDescription gap)),("nextAction",String (gapNextAction gap))]

noteJSON :: Note -> Value
noteJSON note = Object
  [("text",String (noteText note)),("evidence",evidenceJSONIds (noteEvidence note)),("limitations",String (noteLimitations note))]

dossierJSON :: DossierRecord -> Value
dossierJSON dossier = Object
  [("lexeme",idJSON (dossierLexeme dossier)),("genesisWord",number (dossierGenesisWord dossier))
  ,("contextMeaning",String (dossierContextMeaning dossier)),("notes",listJSON noteJSON (dossierNotes dossier))
  ,("relations",listJSON idJSON (dossierRelations dossier)),("reports",listJSON idJSON (dossierReports dossier))
  ,("gaps",listJSON idJSON (dossierGaps dossier))]
