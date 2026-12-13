-- | Schema-v1 documentary records. No JSON payloads live in this domain tree.
-- Constructors describe data; only the opaque validated Dataset authorizes
-- queries. Scalar/referential constraints are established at that boundary.
module LatineLege.Document where

import Data.List.NonEmpty (NonEmpty)
import Data.Text (Text)
import LatineLege.Types

-- Keep timestamp and hash spelling: parsing them must not rewrite quotations,
-- offsets, precision, examination metadata, or the actual source byte hash.
newtype Timestamp = Timestamp { timestampText :: Text } deriving (Eq, Show)
newtype SHA256 = SHA256 { sha256Text :: Text } deriving (Eq, Show)

data AcquisitionMode = NewHTTP | CacheRereading | LocalMaterial deriving (Eq, Show)
data ConsultationStatus = Used | Unused | Failed | Unsuitable deriving (Eq, Show)
data ReadState = Examined | NotExamined | ReadingUnknown deriving (Eq, Show)
data EvidenceMode = DirectReading | SecondaryReport deriving (Eq, Show)
data WitnessKind = DigitalTranscription | Manuscript | PrintedCopy deriving (Eq, Show)
data LexemeStatus = Attested | Reconstructed deriving (Eq, Show)
data Usage = RunningText | Quotation | LexicographicMention deriving (Eq, Show)
data DateRole = WorkCompositionRole | WitnessProductionRole | EditionPublicationRole | UnresolvedRole deriving (Eq, Show)

data SnapshotFile = SnapshotFile
  { snapshotFilePath :: Text, snapshotFileHash :: SHA256 } deriving (Eq, Show)
data Snapshot = Snapshot
  { snapshotId :: Id Snapshot, snapshotDescription :: Text, snapshotSelection :: Text
  , snapshotFiles :: [SnapshotFile] } deriving (Eq, Show)
data SourceRecord = SourceRecord
  { sourceId :: Id Source, sourceTitle :: Text, sourceURL :: Text, sourceKind :: Text
  , sourceBibliography :: Text, sourceLimitations :: Text } deriving (Eq, Show)
data ConsultationRecord = ConsultationRecord
  { consultationId :: Id Consultation, consultationSource :: Id Source
  , consultationMode :: AcquisitionMode, consultationStatus :: ConsultationStatus
  , consultationObtainedAt :: Maybe Timestamp, consultationReadState :: ReadState
  , consultationReadAt :: Maybe Timestamp, consultationHash :: Maybe SHA256
  , consultationLocator :: Text, consultationNotes :: Text } deriving (Eq, Show)
data EvidenceRecord = EvidenceRecord
  { evidenceId :: Id Evidence, evidenceSource :: Id Source
  , evidenceConsultation :: Id Consultation, evidenceLocator :: Text
  , evidenceMode :: EvidenceMode, evidenceExcerpt :: Text, evidenceExplanation :: Text
  , evidenceLimitations :: Text } deriving (Eq, Show)
data WorkRecord = WorkRecord
  { workId :: Id Work, workTitle :: Text, workDescription :: Text } deriving (Eq, Show)
data EditionRecord = EditionRecord
  { editionId :: Id Edition, editionTitle :: Text, editionDescription :: Text } deriving (Eq, Show)
data WitnessRecord = WitnessRecord
  { witnessId :: Id Witness, witnessKind :: WitnessKind, witnessWork :: Maybe (Id Work)
  , witnessEdition :: Maybe (Id Edition), witnessDescription :: Text } deriving (Eq, Show)
data DatingRecord = DatingRecord
  { datingId :: Id Dating, datingTarget :: DatingTarget, datingExpression :: Date
  , datingEvidence :: NonEmpty (Id Evidence), datingExplanation :: Text } deriving (Eq, Show)
data LexemeRecord = LexemeRecord
  { lexemeId :: Id Lexeme, lexemeLemma :: Text, lexemeLanguage :: Text
  , lexemeStatus :: LexemeStatus, lexemeDescription :: Text } deriving (Eq, Show)
data FormRecord = FormRecord
  { formId :: Id Form, formSpelling :: Text, formLanguage :: Text
  , formRepresentation :: Text, formDescription :: Text } deriving (Eq, Show)
data Address = Address
  { addressBook :: Text, addressChapter :: Integer, addressVerse :: Integer
  , addressWord :: Integer } deriving (Eq, Show)
data OccurrenceRecord = OccurrenceRecord
  { occurrenceId :: Id Occurrence, occurrenceForm :: Id Form
  , occurrenceWitness :: Id Witness, occurrenceLocator :: Text, occurrenceSurface :: Text
  , occurrenceContext :: Text, occurrenceAddress :: Maybe Address
  , occurrenceEvidence :: NonEmpty (Id Evidence), occurrenceUsage :: Usage } deriving (Eq, Show)
data IdentificationRecord = IdentificationRecord
  { identificationId :: Id Identification, identificationOccurrence :: Id Occurrence
  , identificationDecision :: Decision, identificationSense :: Maybe Text
  , identificationEvidence :: NonEmpty (Id Evidence), identificationStatus :: Status
  , identificationExplanation :: Text } deriving (Eq, Show)
data RelationRecord = RelationRecord
  { relationId :: Id Relation, relationStatement :: Statement
  , relationEvidence :: NonEmpty (Id Evidence), relationStatus :: Status
  , relationExplanation :: Text, relationLimitations :: Text } deriving (Eq, Show)
data ReportRecord = ReportRecord
  { reportId :: Id Report, reportLexeme :: Id Lexeme, reportForm :: Maybe (Id Form)
  , reportLocator :: Text, reportDate :: Date, reportDateRole :: DateRole
  , reportEvidence :: NonEmpty (Id Evidence), reportVerifiedOccurrence :: Maybe (Id Occurrence)
  , reportDescription :: Text } deriving (Eq, Show)
data GapRecord = GapRecord
  { gapId :: Id Gap, gapLexeme :: Maybe (Id Lexeme), gapKind :: Text
  , gapDescription :: Text, gapNextAction :: Text } deriving (Eq, Show)
data Note = Note
  { noteText :: Text, noteEvidence :: NonEmpty (Id Evidence)
  , noteLimitations :: Text } deriving (Eq, Show)
data DossierRecord = DossierRecord
  { dossierLexeme :: Id Lexeme, dossierGenesisWord :: Integer, dossierContextMeaning :: Text
  , dossierNotes :: [Note], dossierRelations :: [Id Relation]
  , dossierReports :: [Id Report], dossierGaps :: [Id Gap] } deriving (Eq, Show)

data Document = Document
  { documentSnapshot :: Snapshot, documentSources :: [SourceRecord]
  , documentConsultations :: [ConsultationRecord], documentEvidence :: [EvidenceRecord]
  , documentWorks :: [WorkRecord], documentEditions :: [EditionRecord]
  , documentWitnesses :: [WitnessRecord], documentDatings :: [DatingRecord]
  , documentLexemes :: [LexemeRecord], documentForms :: [FormRecord]
  , documentOccurrences :: [OccurrenceRecord], documentIdentifications :: [IdentificationRecord]
  , documentRelations :: [RelationRecord], documentReports :: [ReportRecord]
  , documentGaps :: [GapRecord], documentDossiers :: [DossierRecord] } deriving (Eq, Show)
