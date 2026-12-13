{-# LANGUAGE OverloadedStrings #-}
{-# LANGUAGE RoleAnnotations #-}
module LatineLege.Types
  ( Id, mkId, idText, Source, Consultation, Evidence, Work, Edition, Witness, Lexeme, Form, Occurrence, Relation, Dating, Identification, Report, Gap
  , Era(..), Year(..), Part(..), IntervalMeaning(..), Date(..), Bounds(..), bounds, chronologicalYear
  , Decision(..), Statement(..), DatingTarget(..), Axis(..), Status(..)
  ) where

import Data.Text (Text)
import qualified Data.Text as T
import Data.Char (isAscii, isAlpha, isAlphaNum)

-- Phantom types prevent mixing entity references in client code.
type role Id nominal
newtype Id a = Id Text deriving (Eq, Ord, Show)
-- Ordinary read access, not a record selector that could bypass mkId.
idText :: Id a -> Text
idText (Id text) = text
data Source
data Consultation
data Evidence
data Work
data Edition
data Witness
data Lexeme
data Form
data Occurrence
data Relation
data Dating
data Identification
data Report
data Gap

mkId :: Text -> Either String (Id a)
mkId t | not (T.null t) && asciiAlpha (T.head t) && T.all valid t = Right (Id t)
       | otherwise = Left ("Invalid ID: " ++ T.unpack t)
  where asciiAlpha c = isAscii c && isAlpha c
        valid c = isAscii c && (isAlphaNum c || c `elem` ("_.:-" :: String))

data Era = BCE | CE deriving (Eq, Show)
data Year = Year Era Integer deriving (Eq, Show)
data Part = Unspecified | Early | Middle | Late deriving (Eq, Show)
data IntervalMeaning = Uncertainty | Duration deriving (Eq, Show)
data Date = Unknown Text | ExactYear Year | Circa Year | Century Integer Era Part
          | Interval Date Date IntervalMeaning | Before Date | After Date
          | NotLaterThan Date | NotEarlierThan Date | UnresolvedDate Text deriving (Eq, Show)
-- No Ord Date: overlapping and imprecise expressions are not totally ordered.
data Bounds = Bounds { lower :: Integer, upper :: Integer } deriving (Eq, Show)
chronologicalYear :: Year -> Integer
chronologicalYear (Year CE n) = n
chronologicalYear (Year BCE n) = 1 - n

bounds :: Date -> Maybe Bounds
bounds (ExactYear y) = let n = chronologicalYear y in Just (Bounds n n)
bounds (Century n CE Unspecified) = Just (Bounds ((n-1)*100+1) (n*100))
bounds (Century n BCE Unspecified) = Just (Bounds (1-n*100) (1-((n-1)*100+1)))
bounds (Interval a b Uncertainty) = do
  Bounds l _ <- bounds a
  Bounds _ u <- bounds b
  if l <= u then Just (Bounds l u) else Nothing
bounds _ = Nothing

data Decision = Assigned (Id Lexeme) | Candidates [Id Lexeme] | Unresolved Text deriving (Eq, Show)
data Statement = InheritedFrom (Id Lexeme) (Id Lexeme)
               | BorrowedFrom (Id Lexeme) (Id Lexeme)
               | DerivedFrom (Id Lexeme) (Id Lexeme)
               | CognateWith (Id Lexeme) (Id Lexeme)
               | ContrastWith (Id Lexeme) (Id Lexeme)
               | InflectionOf (Id Form) (Id Lexeme)
               | SpellingVariantOf (Id Form) (Id Form) deriving (Eq, Show)
data DatingTarget = WorkComposition (Id Work) | WitnessProduction (Id Witness)
                  | EditionPublication (Id Edition) deriving (Eq, Show)
data Axis = WitnessAxis | WorkAxis | ReportedAxis deriving (Eq, Show)
data Status = Reported | Reviewed | Disputed deriving (Eq, Show)
