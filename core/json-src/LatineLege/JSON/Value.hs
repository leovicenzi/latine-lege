{-# LANGUAGE OverloadedStrings #-}

-- | Shared pure JSON interchange for documentary and static-build components.
-- Only base, text and containers are needed. This is not RFC 8785 canonicalization: number spelling
-- is retained, keys are sorted by Text ordering, and Unicode is not normalized.
module LatineLege.JSON.Value
  ( Value (..)
  , parseJSON
  , renderJSON
  , jsJSON
  , checkNesting
  ) where

import Data.Char (chr, ord)
import Data.List (intersperse, sortOn)
import qualified Data.Set as Set
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.Lazy as TL
import qualified Data.Text.Lazy.Builder as B

-- | Objects retain input order; numbers retain their exact JSON lexeme.
-- Public constructors permit editorial code to construct values directly.
-- Encoder preconditions: Number contains a valid JSON number; Object has unique
-- keys; at most 128 nested containers. Parsing establishes these invariants.
data Value
  = Object [(Text, Value)]
  | Array [Value]
  | String Text
  | Number Text
  | Boolean Bool
  | Null
  deriving (Eq, Show)

type Parser a = Text -> Either Prelude.String (a, Text)

maximumNesting :: Int
maximumNesting = 128

nestingError :: Prelude.String
nestingError = "JSON: nesting limit (128 containers) exceeded"

-- | Establish the encoder's depth precondition for directly constructed values.
-- Count whole-document containers exactly as the byte/text parser does.
checkNesting :: Value -> Either Prelude.String ()
checkNesting = go 0
  where
    go depth (Object members) = container depth (map snd members)
    go depth (Array values) = container depth values
    go _ _ = Right ()
    container depth children
      | depth >= maximumNesting = Left nestingError
      | otherwise = mapM_ (go (depth + 1)) children

-- | Consume the complete input, accepting only the four JSON whitespace chars.
-- A maximum of 128 nested arrays/objects bounds recursive parser stack use.
-- Text is already decoded Unicode; byte-level UTF-8 validation is the caller's
-- responsibility. A BOM is not whitespace. No normalization is performed.
parseJSON :: Text -> Either Prelude.String Value
parseJSON input = do
  (value, rest) <- parseValue 0 (white input)
  if T.null (white rest)
    then Right value
    else Left "JSON: trailing input"

white :: Text -> Text
white = T.dropWhile (\c -> c == ' ' || c == '\t' || c == '\r' || c == '\n')

parseValue :: Int -> Parser Value
parseValue depth input = case T.uncons input of
  Just ('{', rest) -> container (parseObject (depth + 1)) rest
  Just ('[', rest) -> container (parseArray (depth + 1)) rest
  Just ('"', rest) -> do
    (text, remaining) <- parseString rest
    Right (String text, remaining)
  Just ('t', _) -> literal "true" (Boolean True)
  Just ('f', _) -> literal "false" (Boolean False)
  Just ('n', _) -> literal "null" Null
  Just (c, _) | c == '-' || digit c -> do
    (number, rest) <- parseNumber input
    Right (Number number, rest)
  _ -> Left "JSON: expected a value"
  where
    container parser rest
      | depth >= maximumNesting = Left nestingError
      | otherwise = parser (white rest)
    literal token value = case T.stripPrefix token input of
      Just rest -> Right (value, rest)
      Nothing -> Left "JSON: invalid literal"

parseObject :: Int -> Parser Value
parseObject depth input
  | Just rest <- T.stripPrefix "}" input = Right (Object [], rest)
  | otherwise = members Set.empty [] input
  where
    members seen acc source = case T.uncons source of
      Just ('"', rest) -> do
        (key, afterKey) <- parseString rest
        if Set.member key seen
          then Left "JSON: duplicate object key"
          else do
            afterColon <- expect ':' (white afterKey)
            (value, afterValue) <- parseValue depth (white afterColon)
            let acc' = (key, value) : acc
            case T.uncons (white afterValue) of
              Just ('}', remaining) -> Right (Object (reverse acc'), remaining)
              Just (',', remaining) -> members (Set.insert key seen) acc' (white remaining)
              _ -> Left "JSON: expected ',' or '}' in object"
      _ -> Left "JSON: expected quoted object key"

parseArray :: Int -> Parser Value
parseArray depth input
  | Just rest <- T.stripPrefix "]" input = Right (Array [], rest)
  | otherwise = elements [] input
  where
    elements acc source = do
      (value, afterValue) <- parseValue depth source
      let acc' = value : acc
      case T.uncons (white afterValue) of
        Just (']', remaining) -> Right (Array (reverse acc'), remaining)
        Just (',', remaining) -> elements acc' (white remaining)
        _ -> Left "JSON: expected ',' or ']' in array"

expect :: Char -> Text -> Either Prelude.String Text
expect wanted input = case T.uncons input of
  Just (actual, rest) | actual == wanted -> Right rest
  _ -> Left ("JSON: expected " ++ show wanted)

-- The opening quote has already been consumed. Accumulate chunks, not repeated
-- concatenations, so long strings do not require quadratic copying.
parseString :: Parser Text
parseString = loop []
  where
    loop acc source =
      let (plain, rest) = T.span ordinary source
          acc' = plain : acc
      in case T.uncons rest of
        Just ('"', remaining) -> Right (T.concat (reverse acc'), remaining)
        Just ('\\', remaining) -> do
          (escaped, afterEscape) <- escape remaining
          loop (T.singleton escaped : acc') afterEscape
        Just _ -> Left "JSON: raw control character or surrogate in string"
        Nothing -> Left "JSON: unterminated string"
    ordinary c = c /= '"' && c /= '\\' && ord c >= 0x20 && not (surrogate (ord c))

surrogate :: Int -> Bool
surrogate n = n >= 0xd800 && n <= 0xdfff

escape :: Parser Char
escape source = case T.uncons source of
  Just ('"', rest) -> Right ('"', rest)
  Just ('\\', rest) -> Right ('\\', rest)
  Just ('/', rest) -> Right ('/', rest)
  Just ('b', rest) -> Right ('\b', rest)
  Just ('f', rest) -> Right ('\f', rest)
  Just ('n', rest) -> Right ('\n', rest)
  Just ('r', rest) -> Right ('\r', rest)
  Just ('t', rest) -> Right ('\t', rest)
  Just ('u', rest) -> do
    (first, afterFirst) <- hex4 rest
    if first >= 0xd800 && first <= 0xdbff
      then do
        secondStart <- maybe (Left "JSON: high surrogate requires low surrogate") Right
          (T.stripPrefix "\\u" afterFirst)
        (second, afterSecond) <- hex4 secondStart
        if second >= 0xdc00 && second <= 0xdfff
          then Right (chr (0x10000 + (first - 0xd800) * 0x400 + second - 0xdc00), afterSecond)
          else Left "JSON: invalid low surrogate"
      else if surrogate first
        then Left "JSON: unpaired low surrogate"
        else Right (chr first, afterFirst)
  _ -> Left "JSON: unknown or incomplete string escape"

hex4 :: Parser Int
hex4 = go 4 0
  where
    go :: Int -> Int -> Parser Int
    go 0 n rest = Right (n, rest)
    go count n source = case T.uncons source of
      Just (c, rest) | Just v <- hexDigit c -> go (count - 1) (n * 16 + v) rest
      _ -> Left "JSON: expected four hexadecimal digits after \\u"
    hexDigit c
      | c >= '0' && c <= '9' = Just (ord c - ord '0')
      | c >= 'a' && c <= 'f' = Just (ord c - ord 'a' + 10)
      | c >= 'A' && c <= 'F' = Just (ord c - ord 'A' + 10)
      | otherwise = Nothing

digit :: Char -> Bool
digit c = c >= '0' && c <= '9'

parseNumber :: Parser Text
parseNumber source = do
  let (input, remaining) = T.span (\c -> digit c || c `elem` ("-+.eE" :: Prelude.String)) source
      unsigned = case T.stripPrefix "-" input of
        Just rest -> rest
        Nothing -> input
  afterInteger <- case T.uncons unsigned of
    Just ('0', rest)
      | maybe False (digit . fst) (T.uncons rest) -> Left "JSON: leading zero in number"
      | otherwise -> Right rest
    Just (c, rest) | c >= '1' && c <= '9' -> Right (T.dropWhile digit rest)
    _ -> Left "JSON: expected integer digits"
  afterFraction <- case T.stripPrefix "." afterInteger of
    Just rest -> requiredDigits rest
    Nothing -> Right afterInteger
  afterExponent <- case T.uncons afterFraction of
    Just (e, rest) | e == 'e' || e == 'E' ->
      requiredDigits $ case T.uncons rest of
        Just (sign, afterSign) | sign == '+' || sign == '-' -> afterSign
        _ -> rest
    _ -> Right afterFraction
  if T.null afterExponent
    then Right (input, remaining)
    else Left "JSON: invalid number"
  where
    requiredDigits fragment =
      let (digits, rest) = T.span digit fragment
      in if T.null digits then Left "JSON: expected fraction/exponent digits" else Right rest

-- | Deterministic compact JSON. Exact numeric lexemes and Unicode scalars are
-- retained; escaping controls does not change their decoded string values.
renderJSON :: Value -> Text
renderJSON = render False

-- | JSON safe for embedding in an HTML script element: no literal '<' (thus no
-- closing script tag/comment opener), U+2028 or U+2029. This is not HTML-attribute
-- escaping, and does not make executable JavaScript or arbitrary HTML safe.
jsJSON :: Value -> Text
jsJSON = render True

render :: Bool -> Value -> Text
render javascript = TL.toStrict . B.toLazyText . valueBuilder
  where
    valueBuilder (Object members) = enclosed "{" "}"
      [stringBuilder key <> ":" <> valueBuilder value | (key, value) <- sortOn fst members]
    valueBuilder (Array values) = enclosed "[" "]" (map valueBuilder values)
    valueBuilder (String text) = stringBuilder text
    valueBuilder (Number number) = B.fromText number
    valueBuilder (Boolean True) = "true"
    valueBuilder (Boolean False) = "false"
    valueBuilder Null = "null"
    enclosed open close parts = open <> mconcat (intersperse "," parts) <> close
    stringBuilder text = "\"" <> T.foldr (\c rest -> character c <> rest) mempty text <> "\""
    character '"' = "\\\""
    character '\\' = "\\\\"
    character '\b' = "\\b"
    character '\f' = "\\f"
    character '\n' = "\\n"
    character '\r' = "\\r"
    character '\t' = "\\t"
    character c
      | ord c < 0x20 = unicodeEscape (ord c)
      | javascript && (c == '<' || c == '\x2028' || c == '\x2029') = unicodeEscape (ord c)
      | otherwise = B.singleton c
    unicodeEscape n = B.fromString ['\\', 'u', hex (n `div` 4096), hex (n `div` 256 `mod` 16), hex (n `div` 16 `mod` 16), hex (n `mod` 16)]
    hex n = "0123456789abcdef" !! n
