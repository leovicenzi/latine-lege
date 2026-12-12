{-# LANGUAGE OverloadedStrings #-}
module LatineLege.JSON
  ( decodeJSON, canonicalJSON, checkShape, parseDate, parseDecision, parseStatement, parseTarget
  , dateJSON, decisionJSON, statementJSON, targetJSON
  , records, field, textField, textList, entityLists, requireObject, strictObject
  ) where

import Data.Aeson
import Data.Aeson.Types (Parser, Pair, parseEither)
import Data.Aeson.Decoding.ByteString.Lazy (lbsToTokens)
import Data.Aeson.Decoding.Tokens
import qualified Data.Set as S
import qualified Data.Aeson.Key as K
import qualified Data.Aeson.KeyMap as KM
import qualified Data.ByteString.Lazy as BL
import qualified Data.ByteString.Builder as B
import Data.List (sortOn)
import Data.Text (Text)
import qualified Data.Text as T
import Data.Time (UTCTime, ZonedTime, parseTimeM, defaultTimeLocale)
import Data.Char (isHexDigit, isAscii)
import Data.Maybe (isJust)
import Control.Monad (unless, forM_, void)
import LatineLege.Types

decodeJSON :: BL.ByteString -> Either String Value
decodeJSON bytes = do
  _ <- uniqueTokens (lbsToTokens bytes)
  v <- eitherDecode bytes
  parseEither checkShape v
  pure v

-- Aeson Value alone loses duplicate object keys. Check its official token stream
-- first, including escaped-equivalent keys, before constructing the Value.
uniqueTokens :: Tokens k String -> Either String k
uniqueTokens (TkLit _ k) = Right k
uniqueTokens (TkText _ k) = Right k
uniqueTokens (TkNumber _ k) = Right k
uniqueTokens (TkArrayOpen a) = uniqueArray a
uniqueTokens (TkRecordOpen r) = uniqueRecord S.empty r
uniqueTokens (TkErr e) = Left e

uniqueArray :: TkArray k String -> Either String k
uniqueArray (TkArrayEnd k) = Right k
uniqueArray (TkArrayErr e) = Left e
uniqueArray (TkItem t) = uniqueTokens t >>= uniqueArray

uniqueRecord :: S.Set K.Key -> TkRecord k String -> Either String k
uniqueRecord _ (TkRecordEnd k) = Right k
uniqueRecord _ (TkRecordErr e) = Left e
uniqueRecord seen (TkPair key t)
  | key `S.member` seen = Left ("Duplicate JSON key: " ++ show key)
  | otherwise = uniqueTokens t >>= uniqueRecord (S.insert key seen)

-- Object keys are sorted recursively, independently of KeyMap implementation.
canonicalJSON :: Value -> BL.ByteString
canonicalJSON = B.toLazyByteString . go
  where
    go (Object o) = B.char8 '{' <> joinB [B.lazyByteString (encode (K.toText k)) <> B.char8 ':' <> go v | (k,v) <- sortOn (K.toText . fst) (KM.toList o)] <> B.char8 '}'
    go (Array a) = B.char8 '[' <> joinB (map go (foldr (:) [] a)) <> B.char8 ']'
    go v = B.lazyByteString (encode v)
    joinB [] = mempty
    joinB (x:xs) = x <> mconcat [B.char8 ',' <> y | y <- xs]

requireObject :: Value -> Parser Object
requireObject = withObject "record" pure
strictObject :: [Text] -> Value -> Parser Object
strictObject keys v = do
  o <- requireObject v
  let actual = map K.toText (KM.keys o)
  unless (all (`elem` keys) actual && all (`elem` actual) keys) $
    fail ("Record keys must be exactly " ++ show keys ++ "; found " ++ show actual)
  pure o

field :: Value -> Text -> Value
field (Object o) k = maybe Null id (KM.lookup (K.fromText k) o)
field _ _ = Null
textField :: Value -> Text -> Text
textField v k = case field v k of String t -> t; _ -> ""
textList :: Value -> [Text]
textList (Array a) = [t | String t <- foldr (:) [] a]
textList _ = []
records :: Value -> Text -> [Value]
records v key = case field v key of Array a -> foldr (:) [] a; _ -> []

entityLists :: [Text]
entityLists = ["sources","consultations","evidence","works","editions","witnesses","datings","lexemes","forms","occurrences","identifications","relations","attestationReports","gaps","dossiers"]

type Check = Value -> Parser ()
str :: Check
str = withText "text" (const (pure ()))
nonblank :: Check
nonblank = withText "nonempty text" $ \t -> unless (not (T.null (T.strip t))) (fail "Empty text")
ident :: Check
ident = withText "ID" $ \t -> either fail (const (pure ())) (mkId t)
positive :: Check
positive v = do n <- parseJSON v :: Parser Integer; unless (n > 0) (fail "Expected positive integer (no year zero)")
nullable :: Check -> Check
nullable _ Null = pure ()
nullable c v = c v
arr :: Check -> Check
arr c = withArray "list" (mapM_ c)
nonempty :: Check -> Check
nonempty c v = do arr c v; case v of Array a | not (null a) -> pure (); _ -> fail "Empty evidence/candidate list"
enum :: [Text] -> Check
enum xs = withText "enumeration" $ \t -> unless (t `elem` xs) (fail ("Invalid enum: " ++ T.unpack t))
sha :: Check
sha = withText "SHA256" $ \t -> unless (T.length t == 64 && T.all (\c -> isAscii c && isHexDigit c) t) (fail "Invalid SHA256")
stamp :: Check
stamp = withText "ISO8601 timestamp with timezone" $ \t -> do
  let s = T.unpack t
      z = parseTimeM True defaultTimeLocale "%Y-%m-%dT%H:%M:%S%QZ" s :: Maybe UTCTime
      off = parseTimeM True defaultTimeLocale "%Y-%m-%dT%H:%M:%S%Q%Ez" s :: Maybe ZonedTime
  unless (isJust z || isJust off) (fail "Invalid ISO8601 timestamp")
rec :: [(Text,Check)] -> Check
rec spec v = do o <- strictObject (map fst spec) v; forM_ spec $ \(k,c) -> maybe (fail "Missing key") c (KM.lookup (K.fromText k) o)
idrec :: [(Text,Check)] -> Check
idrec xs = rec (("id",ident):xs)
evs :: (Text,Check)
evs = ("evidence",nonempty ident)
status :: (Text,Check)
status = ("status",enum ["reported","reviewed","disputed"])
dateCheck :: Check
dateCheck = void . parseDate

checkShape :: Check
checkShape = rec $ [("schemaVersion",\v -> unless (v == Number 1) (fail "Unsupported schemaVersion")),
  ("snapshot",rec [("id",ident),("description",str),("selection",str),("files",arr (rec [("path",nonblank),("sha256",sha)]))])] ++ map (\(k,c) -> (k,arr c)) specs
  where
    specs =
      [("sources",idrec [("title",nonblank),("url",str),("kind",nonblank),("bibliography",str),("limitations",str)])
      ,("consultations",idrec [("source",ident),("mode",enum ["new_http","cache_rereading","local_material"]),("status",enum ["used","unused","failed","unsuitable"]),("obtainedAt",nullable stamp),("readState",enum ["examined","not_examined","unknown"]),("readAt",nullable stamp),("sha256",nullable sha),("locator",str),("notes",str)])
      ,("evidence",idrec [("source",ident),("consultation",ident),("locator",nonblank),("mode",enum ["direct_reading","secondary_report"]),("excerpt",\v -> do nonblank v; withText "excerpt" (\t -> unless (T.length t <= 1000) (fail "Public excerpt exceeds 1000 characters")) v),("explanation",nonblank),("limitations",str)])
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
      ,("dossiers",rec [("lexeme",ident),("genesisWord",\v -> do positive v; n <- parseJSON v :: Parser Int; unless (n <= 7) (fail "genesisWord outside 1..7")),("contextMeaning",nonblank),("notes",arr (rec [("text",nonblank),evs,("limitations",str)])),("relations",arr ident),("reports",arr ident),("gaps",arr ident)])]

parseId :: Value -> Parser (Id a)
parseId = withText "ID" (either fail pure . mkId)
getId :: Object -> Text -> Parser (Id a)
getId o k = o .: K.fromText k >>= parseId
parseYear :: Value -> Parser Year
parseYear v = do
  o <- strictObject ["era","year"] v
  n <- o .: "year"
  unless (n > 0) (fail "Year zero/negative year")
  e <- o .: "era" >>= parseEra
  pure (Year e n)
parseEra :: Text -> Parser Era
parseEra "BCE" = pure BCE
parseEra "CE" = pure CE
parseEra _ = fail "Unknown era"
parseDate :: Value -> Parser Date
parseDate v = do
  o <- requireObject v
  tag <- o .: "type" :: Parser Text
  let shape ks = void (strictObject ("type":ks) v)
      unary ctor = shape ["value"] >> (ctor <$> (o .: "value" >>= parseDate))
  case tag of
    "unknown" -> shape ["reason"] >> nonblank (field v "reason") >> (Unknown <$> o .: "reason")
    "unresolved" -> shape ["expression"] >> nonblank (field v "expression") >> (UnresolvedDate <$> o .: "expression")
    "year" -> shape ["value"] >> (ExactYear <$> (o .: "value" >>= parseYear))
    "circa" -> shape ["value"] >> (Circa <$> (o .: "value" >>= parseYear))
    "century" -> do
      shape ["century","era","part"]
      n <- o .: "century"; unless (n > 0) (fail "Invalid century")
      e <- o .: "era" >>= parseEra
      p <- o .: "part" :: Parser Text
      part <- case p of "unspecified" -> pure Unspecified; "early" -> pure Early; "middle" -> pure Middle; "late" -> pure Late; _ -> fail "Invalid century part"
      pure (Century n e part)
    "interval" -> do
      shape ["from","to","meaning"]
      a <- o .: "from" >>= parseDate; b <- o .: "to" >>= parseDate
      m <- o .: "meaning" :: Parser Text
      meaning <- case m of "uncertainty" -> pure Uncertainty; "duration" -> pure Duration; _ -> fail "Invalid interval meaning"
      case (bounds a,bounds b) of
        (Just x,Just y) | lower x > upper y -> fail "Reversed date interval"
        _ -> pure ()
      pure (Interval a b meaning)
    "before" -> unary Before
    "after" -> unary After
    "not_later_than" -> unary NotLaterThan
    "not_earlier_than" -> unary NotEarlierThan
    _ -> fail "Unknown date type"

parseDecision :: Value -> Parser Decision
parseDecision v = do
  o <- requireObject v; tag <- o .: "type" :: Parser Text
  case tag of
    "assigned" -> strictObject ["type","lexeme"] v >> (Assigned <$> getId o "lexeme")
    "candidates" -> do
      void (strictObject ["type","lexemes"] v)
      nonempty ident (field v "lexemes")
      ids <- o .: "lexemes" >>= mapM parseId
      unless (length ids == length (unique ids)) (fail "Duplicate candidate")
      pure (Candidates ids)
    "unresolved" -> strictObject ["type","reason"] v >> nonblank (field v "reason") >> (Unresolved <$> o .: "reason")
    _ -> fail "Unknown decision"
  where unique [] = []; unique (x:xs) = x:unique (filter (/=x) xs)

parseTarget :: Value -> Parser DatingTarget
parseTarget v = do
  o <- requireObject v; t <- o .: "type" :: Parser Text
  case t of
    "work_composition" -> strictObject ["type","work"] v >> (WorkComposition <$> getId o "work")
    "witness_production" -> strictObject ["type","witness"] v >> (WitnessProduction <$> getId o "witness")
    "edition_publication" -> strictObject ["type","edition"] v >> (EditionPublication <$> getId o "edition")
    _ -> fail "Invalid date target"

parseStatement :: Value -> Parser Statement
parseStatement v = do
  o <- requireObject v; t <- o .: "type" :: Parser Text
  let pair a b ctor = strictObject ["type",a,b] v >> (ctor <$> getId o a <*> getId o b)
  case t of
    "inherited_from" -> pair "descendant" "ancestor" InheritedFrom
    "borrowed_from" -> pair "descendant" "ancestor" BorrowedFrom
    "derived_from" -> pair "descendant" "ancestor" DerivedFrom
    "cognate_with" -> pair "left" "right" CognateWith
    "contrast_with" -> pair "left" "right" ContrastWith
    "inflection_of" -> pair "form" "lexeme" InflectionOf
    "spelling_variant_of" -> pair "form" "variant" SpellingVariantOf
    _ -> fail "Invalid relation statement"

-- Explicit encoders preserve tagged distinctions (no lossy timestamp coercion).
dateJSON :: Date -> Value
dateJSON d = case d of
  Unknown reason -> tagged "unknown" ["reason" .= reason]
  UnresolvedDate expression -> tagged "unresolved" ["expression" .= expression]
  ExactYear y -> tagged "year" ["value" .= yearJSON y]
  Circa y -> tagged "circa" ["value" .= yearJSON y]
  Century n era part -> tagged "century" ["century" .= n,"era" .= eraText era,"part" .= partText part]
  Interval a b meaning -> tagged "interval" ["from" .= dateJSON a,"to" .= dateJSON b,"meaning" .= (case meaning of Uncertainty -> "uncertainty"; Duration -> "duration" :: Text)]
  Before v -> unary "before" v
  After v -> unary "after" v
  NotLaterThan v -> unary "not_later_than" v
  NotEarlierThan v -> unary "not_earlier_than" v
  where
    unary t v = tagged t ["value" .= dateJSON v]
    yearJSON (Year e n) = object ["era" .= eraText e,"year" .= n]
    eraText BCE = "BCE" :: Text
    eraText CE = "CE"
    partText Unspecified = "unspecified" :: Text
    partText Early = "early"
    partText Middle = "middle"
    partText Late = "late"

tagged :: Text -> [Pair] -> Value
tagged t fields = object (("type" .= t):fields)

decisionJSON :: Decision -> Value
decisionJSON (Assigned l) = tagged "assigned" ["lexeme" .= idText l]
decisionJSON (Candidates ls) = tagged "candidates" ["lexemes" .= map idText ls]
decisionJSON (Unresolved reason) = tagged "unresolved" ["reason" .= reason]

targetJSON :: DatingTarget -> Value
targetJSON (WorkComposition w) = tagged "work_composition" ["work" .= idText w]
targetJSON (WitnessProduction w) = tagged "witness_production" ["witness" .= idText w]
targetJSON (EditionPublication e) = tagged "edition_publication" ["edition" .= idText e]

statementJSON :: Statement -> Value
statementJSON s = case s of
  InheritedFrom d a -> ancestry "inherited_from" d a
  BorrowedFrom d a -> ancestry "borrowed_from" d a
  DerivedFrom d a -> ancestry "derived_from" d a
  CognateWith a b -> peers "cognate_with" a b
  ContrastWith a b -> peers "contrast_with" a b
  InflectionOf f l -> tagged "inflection_of" ["form" .= idText f,"lexeme" .= idText l]
  SpellingVariantOf f v -> tagged "spelling_variant_of" ["form" .= idText f,"variant" .= idText v]
  where
    ancestry t d a = tagged t ["descendant" .= idText d,"ancestor" .= idText a]
    peers t a b = tagged t ["left" .= idText a,"right" .= idText b]
