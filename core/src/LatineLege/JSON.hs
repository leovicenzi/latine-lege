{-# LANGUAGE OverloadedStrings #-}
module LatineLege.JSON
  ( Value(..), decodeJSON, canonicalJSON, checkShape, parseDate, parseDecision, parseStatement, parseTarget
  , dateJSON, decisionJSON, statementJSON, targetJSON, number, integer
  , records, field, textField, textList, entityLists, requireObject, strictObject
  ) where

import Control.Monad (unless, forM_, void)
import Data.Char (isHexDigit, isAscii, ord)
import qualified Data.ByteString.Lazy as BL
import Data.List (sortOn)
import Data.Maybe (isJust)
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.Encoding as TE
import Data.Time (UTCTime, ZonedTime, parseTimeM, defaultTimeLocale)
import qualified LatineLege.JSON.Value as JSON
import LatineLege.JSON.Value (Value(..))
import LatineLege.Types

-- | Decode bytes strictly before parsing. The shared parser rejects duplicate
-- decoded keys (including escaped-equivalent keys) and invalid Unicode scalars.
decodeJSON :: BL.ByteString -> Either String Value
decodeJSON bytes = do
  text <- either (Left . show) Right (TE.decodeUtf8' (BL.toStrict bytes))
  value <- JSON.parseJSON text
  checkShape value
  pure (canonicalValue value)

-- | Documentary canonicalization, not RFC 8785: sort object keys and normalize
-- integral numeric spellings. All schema-approved numbers are integral. String
-- contents and array order are retained exactly, without Unicode normalization.
canonicalJSON :: Value -> BL.ByteString
canonicalJSON = BL.fromStrict . TE.encodeUtf8 . JSON.renderJSON . canonicalValue

canonicalValue :: Value -> Value
canonicalValue (Object members) = Object (sortOn fst [(k, canonicalValue v) | (k,v) <- members])
canonicalValue (Array values) = Array (map canonicalValue values)
canonicalValue v@(Number _) = either (const v) number (integer v)
canonicalValue v = v

number :: Integral a => a -> Value
number = Number . T.pack . show . toInteger

-- | Interpret an integral JSON decimal exactly, without floating-point rounding
-- or machine-Int bounds. Negative powers must be cancelled by trailing decimal
-- zeros before constructing an Integer; zero needs no exponent-sized allocation.
-- A huge positive exponent on a nonzero coefficient necessarily requires a huge
-- Integer. There is deliberately no historical-year magnitude restriction here.
integer :: Value -> Either String Integer
integer (Number lexeme) = do
  -- Constructors are public, so check the numeric grammar even for direct calls.
  parsed <- JSON.parseJSON lexeme
  unless (parsed == Number lexeme) (Left "Expected JSON number")
  let (mantissa, exponentPart) = T.break (\c -> c == 'e' || c == 'E') lexeme
      (negative, unsigned) = case T.stripPrefix "-" mantissa of
        Just rest -> (True, rest)
        Nothing -> (False, mantissa)
      (whole, fractionPart) = T.break (== '.') unsigned
      fraction = T.drop 1 fractionPart
      digits = whole <> fraction
      decimalExponent = if T.null exponentPart then 0 else signedDecimal (T.drop 1 exponentPart)
      power = decimalExponent - toInteger (T.length fraction)
      significant = T.dropWhile (== '0') digits
      applySign n = if negative then negate n else n
  if T.null significant then pure 0
  else if power >= 0 then pure (applySign (decimal significant * 10 ^ power))
  else do
    let trailingZeros = T.length significant - T.length (T.dropWhileEnd (== '0') significant)
        needed = negate power
    unless (needed <= toInteger trailingZeros) (Left "Expected integral JSON number")
    pure (applySign (decimal (T.take (T.length significant - fromInteger needed) significant)))
  where
    decimal = T.foldl' (\n c -> n * 10 + toInteger (ord c - ord '0')) 0
    signedDecimal text = case T.uncons text of
      Just ('-', rest) -> negate (decimal rest)
      Just ('+', rest) -> decimal rest
      _ -> decimal text
integer _ = Left "Expected integer"

requireObject :: Value -> Either String [(Text,Value)]
requireObject (Object members) = Right members
requireObject _ = Left "Expected record"

strictObject :: [Text] -> Value -> Either String [(Text,Value)]
strictObject keys value = do
  members <- requireObject value
  let actual = map fst members
  unless (sortOn id actual == sortOn id keys) $
    Left ("Record keys must be exactly " ++ show keys ++ "; found " ++ show actual)
  pure members

-- Typed getters deliberately distinguish missing keys from explicit nulls.
getValue :: [(Text,Value)] -> Text -> Either String Value
getValue members key = maybe (Left ("Missing key: " ++ T.unpack key)) Right (lookup key members)

asText :: Value -> Either String Text
asText (String text) = Right text
asText _ = Left "Expected text"

asArray :: Value -> Either String [Value]
asArray (Array values) = Right values
asArray _ = Left "Expected list"

getText :: [(Text,Value)] -> Text -> Either String Text
getText members key = getValue members key >>= asText

getInteger :: [(Text,Value)] -> Text -> Either String Integer
getInteger members key = getValue members key >>= integer

getArray :: [(Text,Value)] -> Text -> Either String [Value]
getArray members key = getValue members key >>= asArray

field :: Value -> Text -> Value
field (Object members) key = maybe Null id (lookup key members)
field _ _ = Null

textField :: Value -> Text -> Text
textField value key = case field value key of String text -> text; _ -> ""

textList :: Value -> [Text]
textList (Array values) = [text | String text <- values]
textList _ = []

records :: Value -> Text -> [Value]
records value key = case field value key of Array values -> values; _ -> []

entityLists :: [Text]
entityLists = ["sources","consultations","evidence","works","editions","witnesses","datings","lexemes","forms","occurrences","identifications","relations","attestationReports","gaps","dossiers"]

type Check = Value -> Either String ()

str :: Check
str = void . asText

nonblank :: Check
nonblank value = do
  text <- asText value
  unless (not (T.null (T.strip text))) (Left "Empty text")

ident :: Check
ident = void . parseId

positive :: Check
positive value = do
  n <- integer value
  unless (n > 0) (Left "Expected positive integer (no year zero)")

nullable :: Check -> Check
nullable _ Null = pure ()
nullable check value = check value

arr :: Check -> Check
arr check value = asArray value >>= mapM_ check

nonempty :: Check -> Check
nonempty check value = do
  values <- asArray value
  unless (not (null values)) (Left "Empty evidence/candidate list")
  mapM_ check values

enum :: [Text] -> Check
enum options value = do
  text <- asText value
  unless (text `elem` options) (Left ("Invalid enum: " ++ T.unpack text))

sha :: Check
sha value = do
  text <- asText value
  unless (T.length text == 64 && T.all (\c -> isAscii c && isHexDigit c) text) (Left "Invalid SHA256")

stamp :: Check
stamp value = do
  text <- asText value
  let s = T.unpack text
      z = parseTimeM True defaultTimeLocale "%Y-%m-%dT%H:%M:%S%QZ" s :: Maybe UTCTime
      off = parseTimeM True defaultTimeLocale "%Y-%m-%dT%H:%M:%S%Q%Ez" s :: Maybe ZonedTime
  unless (isJust z || isJust off) (Left "Invalid ISO8601 timestamp")

rec :: [(Text,Check)] -> Check
rec spec value = do
  members <- strictObject (map fst spec) value
  forM_ spec $ \(key,check) -> getValue members key >>= check

idrec :: [(Text,Check)] -> Check
idrec fields = rec (("id",ident):fields)

evs :: (Text,Check)
evs = ("evidence",nonempty ident)

status :: (Text,Check)
status = ("status",enum ["reported","reviewed","disputed"])

dateCheck :: Check
dateCheck = void . parseDate

checkShape :: Check
checkShape value = JSON.checkNesting value >> schemaShape value

schemaShape :: Check
schemaShape = rec $ [("schemaVersion",\v -> do n <- integer v; unless (n == 1) (Left "Unsupported schemaVersion")),
  ("snapshot",rec [("id",ident),("description",str),("selection",str),("files",arr (rec [("path",nonblank),("sha256",sha)]))])] ++ map (\(k,c) -> (k,arr c)) specs
  where
    specs =
      [("sources",idrec [("title",nonblank),("url",str),("kind",nonblank),("bibliography",str),("limitations",str)])
      ,("consultations",idrec [("source",ident),("mode",enum ["new_http","cache_rereading","local_material"]),("status",enum ["used","unused","failed","unsuitable"]),("obtainedAt",nullable stamp),("readState",enum ["examined","not_examined","unknown"]),("readAt",nullable stamp),("sha256",nullable sha),("locator",str),("notes",str)])
      ,("evidence",idrec [("source",ident),("consultation",ident),("locator",nonblank),("mode",enum ["direct_reading","secondary_report"]),("excerpt",\v -> do nonblank v; t <- asText v; unless (T.length t <= 1000) (Left "Public excerpt exceeds 1000 characters")),("explanation",nonblank),("limitations",str)])
      ,("works",idrec [("title",nonblank),("description",str)])
      ,("editions",idrec [("title",nonblank),("description",str)])
      ,("witnesses",idrec [("kind",enum ["digital_transcription","manuscript","printed_copy"]),("work",nullable ident),("edition",nullable ident),("description",str)])
      ,("datings",idrec [("target",void . parseTarget),("expression",dateCheck),evs,("explanation",nonblank)])
      ,("lexemes",idrec [("lemma",nonblank),("language",nonblank),("status",enum ["attested","reconstructed"]),("description",str)])
      ,("forms",idrec [("spelling",nonblank),("language",nonblank),("representation",nonblank),("description",str)])
      ,("occurrences",idrec [("form",ident),("witness",ident),("locator",nonblank),("surface",nonblank),("context",str),("address",nullable (rec [("book",nonblank),("chapter",positive),("verse",positive),("word",positive)])),evs,("usage",enum ["running_text","quotation","lexicographic_mention"])])
      ,("identifications",idrec [("occurrence",ident),("decision",void . parseDecision),("sense",nullable str),evs,status,("explanation",nonblank)])
      ,("relations",idrec [("statement",void . parseStatement),evs,status,("explanation",nonblank),("limitations",str)])
      ,("attestationReports",idrec [("lexeme",ident),("form",nullable ident),("locator",nonblank),("reportedDate",dateCheck),("dateRole",enum ["work_composition","witness_production","edition_publication","unresolved"]),evs,("verifiedOccurrence",nullable ident),("description",nonblank)])
      ,("gaps",idrec [("lexeme",nullable ident),("kind",nonblank),("description",nonblank),("nextAction",nonblank)])
      ,("dossiers",rec [("lexeme",ident),("genesisWord",\v -> do positive v; n <- integer v; unless (n <= 7) (Left "genesisWord outside 1..7")),("contextMeaning",nonblank),("notes",arr (rec [("text",nonblank),evs,("limitations",str)])),("relations",arr ident),("reports",arr ident),("gaps",arr ident)])]

parseId :: Value -> Either String (Id a)
parseId value = asText value >>= mkId

getId :: [(Text,Value)] -> Text -> Either String (Id a)
getId members key = getValue members key >>= parseId

parseYear :: Value -> Either String Year
parseYear value = do
  members <- strictObject ["era","year"] value
  n <- getInteger members "year"
  unless (n > 0) (Left "Year zero/negative year")
  era <- getText members "era" >>= parseEra
  pure (Year era n)

parseEra :: Text -> Either String Era
parseEra "BCE" = pure BCE
parseEra "CE" = pure CE
parseEra _ = Left "Unknown era"

parseDate :: Value -> Either String Date
parseDate value = do
  members <- requireObject value
  tag <- getText members "type"
  let shape keys = void (strictObject ("type":keys) value)
      nested key = getValue members key >>= parseDate
      year = getValue members "value" >>= parseYear
      unary ctor = shape ["value"] >> (ctor <$> nested "value")
      wording key ctor = do
        shape [key]
        text <- getText members key
        nonblank (String text)
        pure (ctor text)
  case tag of
    "unknown" -> wording "reason" Unknown
    "unresolved" -> wording "expression" UnresolvedDate
    "year" -> shape ["value"] >> (ExactYear <$> year)
    "circa" -> shape ["value"] >> (Circa <$> year)
    "century" -> do
      shape ["century","era","part"]
      n <- getInteger members "century"
      unless (n > 0) (Left "Invalid century")
      era <- getText members "era" >>= parseEra
      partName <- getText members "part"
      part <- case partName of
        "unspecified" -> pure Unspecified
        "early" -> pure Early
        "middle" -> pure Middle
        "late" -> pure Late
        _ -> Left "Invalid century part"
      pure (Century n era part)
    "interval" -> do
      shape ["from","to","meaning"]
      a <- nested "from"
      b <- nested "to"
      meaningName <- getText members "meaning"
      meaning <- case meaningName of
        "uncertainty" -> pure Uncertainty
        "duration" -> pure Duration
        _ -> Left "Invalid interval meaning"
      case (bounds a,bounds b) of
        (Just x,Just y) | lower x > upper y -> Left "Reversed date interval"
        _ -> pure ()
      pure (Interval a b meaning)
    "before" -> unary Before
    "after" -> unary After
    "not_later_than" -> unary NotLaterThan
    "not_earlier_than" -> unary NotEarlierThan
    _ -> Left "Unknown date type"

parseDecision :: Value -> Either String Decision
parseDecision value = do
  members <- requireObject value
  tag <- getText members "type"
  case tag of
    "assigned" -> strictObject ["type","lexeme"] value >> (Assigned <$> getId members "lexeme")
    "candidates" -> do
      void (strictObject ["type","lexemes"] value)
      values <- getArray members "lexemes"
      nonempty ident (Array values)
      ids <- mapM parseId values
      unless (length ids == length (unique ids)) (Left "Duplicate candidate")
      pure (Candidates ids)
    "unresolved" -> do
      void (strictObject ["type","reason"] value)
      reason <- getText members "reason"
      nonblank (String reason)
      pure (Unresolved reason)
    _ -> Left "Unknown decision"
  where
    unique [] = []
    unique (x:xs) = x:unique (filter (/=x) xs)

parseTarget :: Value -> Either String DatingTarget
parseTarget value = do
  members <- requireObject value
  tag <- getText members "type"
  case tag of
    "work_composition" -> strictObject ["type","work"] value >> (WorkComposition <$> getId members "work")
    "witness_production" -> strictObject ["type","witness"] value >> (WitnessProduction <$> getId members "witness")
    "edition_publication" -> strictObject ["type","edition"] value >> (EditionPublication <$> getId members "edition")
    _ -> Left "Invalid date target"

parseStatement :: Value -> Either String Statement
parseStatement value = do
  members <- requireObject value
  tag <- getText members "type"
  let pair a b ctor = strictObject ["type",a,b] value >> (ctor <$> getId members a <*> getId members b)
  case tag of
    "inherited_from" -> pair "descendant" "ancestor" InheritedFrom
    "borrowed_from" -> pair "descendant" "ancestor" BorrowedFrom
    "derived_from" -> pair "descendant" "ancestor" DerivedFrom
    "cognate_with" -> pair "left" "right" CognateWith
    "contrast_with" -> pair "left" "right" ContrastWith
    "inflection_of" -> pair "form" "lexeme" InflectionOf
    "spelling_variant_of" -> pair "form" "variant" SpellingVariantOf
    _ -> Left "Invalid relation statement"

-- Explicit encoders preserve tagged distinctions and exact documentary strings.
dateJSON :: Date -> Value
dateJSON date = case date of
  Unknown reason -> tagged "unknown" [("reason",String reason)]
  UnresolvedDate expression -> tagged "unresolved" [("expression",String expression)]
  ExactYear year -> tagged "year" [("value",yearJSON year)]
  Circa year -> tagged "circa" [("value",yearJSON year)]
  Century n era part -> tagged "century" [("century",number n),("era",String (eraText era)),("part",String (partText part))]
  Interval a b meaning -> tagged "interval" [("from",dateJSON a),("to",dateJSON b),("meaning",String (case meaning of Uncertainty -> "uncertainty"; Duration -> "duration"))]
  Before value -> unary "before" value
  After value -> unary "after" value
  NotLaterThan value -> unary "not_later_than" value
  NotEarlierThan value -> unary "not_earlier_than" value
  where
    unary tag value = tagged tag [("value",dateJSON value)]
    yearJSON (Year era n) = Object [("era",String (eraText era)),("year",number n)]
    eraText BCE = "BCE"
    eraText CE = "CE"
    partText Unspecified = "unspecified"
    partText Early = "early"
    partText Middle = "middle"
    partText Late = "late"

tagged :: Text -> [(Text,Value)] -> Value
tagged tag members = Object (("type",String tag):members)

decisionJSON :: Decision -> Value
decisionJSON (Assigned lexeme) = tagged "assigned" [("lexeme",String (idText lexeme))]
decisionJSON (Candidates lexemes) = tagged "candidates" [("lexemes",Array (map (String . idText) lexemes))]
decisionJSON (Unresolved reason) = tagged "unresolved" [("reason",String reason)]

targetJSON :: DatingTarget -> Value
targetJSON (WorkComposition work) = tagged "work_composition" [("work",String (idText work))]
targetJSON (WitnessProduction witness) = tagged "witness_production" [("witness",String (idText witness))]
targetJSON (EditionPublication edition) = tagged "edition_publication" [("edition",String (idText edition))]

statementJSON :: Statement -> Value
statementJSON statement = case statement of
  InheritedFrom d a -> ancestry "inherited_from" d a
  BorrowedFrom d a -> ancestry "borrowed_from" d a
  DerivedFrom d a -> ancestry "derived_from" d a
  CognateWith a b -> peers "cognate_with" a b
  ContrastWith a b -> peers "contrast_with" a b
  InflectionOf f l -> tagged "inflection_of" [("form",String (idText f)),("lexeme",String (idText l))]
  SpellingVariantOf f v -> tagged "spelling_variant_of" [("form",String (idText f)),("variant",String (idText v))]
  where
    ancestry tag d a = tagged tag [("descendant",String (idText d)),("ancestor",String (idText a))]
    peers tag a b = tagged tag [("left",String (idText a)),("right",String (idText b))]
