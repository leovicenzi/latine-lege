{-# LANGUAGE OverloadedStrings #-}
-- | Checked JSON boundary and deterministic presentation primitives.
-- Renderers use ordinary Haskell values after decoding, never JSON expressions.
module LatineLege.Build.RenderSupport where

import qualified Data.ByteString as BS
import Data.Char (isAlphaNum)
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.Encoding as TE
import Text.Read (readMaybe)
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Render (escapeHTML)

type Checked a = Either String a

field :: J.Value -> Text -> Checked J.Value
field (J.Object pairs) key = maybe (Left ("render: missing key " ++ T.unpack key)) Right (lookup key pairs)
field _ _ = Left "render: expected object"

optional :: J.Value -> Text -> Checked (Maybe J.Value)
optional (J.Object pairs) key = Right (lookup key pairs)
optional _ _ = Left "render: expected object"

asText :: J.Value -> Checked Text
asText (J.String t) = Right t
asText _ = Left "render: expected string"

asInteger :: J.Value -> Checked Integer
asInteger (J.Number t) = maybe (Left "render: expected integer") Right (readMaybe (T.unpack t))
asInteger _ = Left "render: expected integer"

asArray :: J.Value -> Checked [J.Value]
asArray (J.Array xs) = Right xs
asArray _ = Left "render: expected array"

asBool :: J.Value -> Checked Bool
asBool (J.Boolean b) = Right b
asBool _ = Left "render: expected boolean"

textField :: J.Value -> Text -> Checked Text
textField row key = field row key >>= asText

integerField :: J.Value -> Text -> Checked Integer
integerField row key = field row key >>= asInteger

arrayField :: J.Value -> Text -> Checked [J.Value]
arrayField row key = field row key >>= asArray

stringsField :: J.Value -> Text -> Checked [Text]
stringsField row key = arrayField row key >>= traverse asText

noteField :: J.Value -> Checked Text
noteField row = optional row "note" >>= maybe (Right "") asText

escapedField :: J.Value -> Text -> Checked Text
escapedField row key = escapeHTML <$> textField row key

numberField :: J.Value -> Text -> Checked Text
numberField row key = number <$> integerField row key

plainInteger :: Integer -> Text
plainInteger = T.pack . show

number :: Integer -> Text
number n | n < 0 = "-" <> number (negate n)
number n = let t = plainInteger n; (a,b) = T.splitAt (T.length t `mod` 3) t
               groups u | T.null u = []
                        | otherwise = let (p,q)=T.splitAt 3 u in p:groups q
           in T.intercalate "." ([a | not (T.null a)] ++ groups b)

-- | Decimal half-even rounding using only Integer arithmetic.
fixed :: Int -> Integer -> Integer -> Checked Text
fixed digits numerator denominator
  | denominator <= 0 = Left "render: nonpositive denominator"
  | digits < 0 = Left "render: negative decimal precision"
  | otherwise =
      let scale = 10 ^ digits
          (whole,remainder) = (abs numerator * scale) `quotRem` denominator
          rounded = whole + if 2*remainder > denominator || (2*remainder == denominator && odd whole) then 1 else 0
          (a,b) = rounded `quotRem` scale
      in Right ((if numerator < 0 then "-" else "") <> plainInteger a <> if digits==0 then "" else "." <> T.justifyRight digits '0' (plainInteger b))

percentage :: Integer -> Integer -> Checked Text
percentage _ 0 = Right "—"
percentage count total = (<> "%") . T.replace "." "," <$> fixed 2 (100*count) total

urlEncode :: Bool -> Text -> Text
urlEncode slash t = T.concat (map byte (BS.unpack (TE.encodeUtf8 t)))
  where
    byte w = let c=toEnum (fromIntegral w) in
      if w < 128 && (isAlphaNum c || c `elem` ("_.-~" :: String) || (slash && c=='/'))
      then T.singleton c else T.pack ['%',hex (fromIntegral w `div` 16),hex (fromIntegral w `mod` 16)]
    hex k = toEnum (fromEnum '0' + k + if k < 10 then 0 else 7)

concatMapM :: (a -> Checked Text) -> [a] -> Checked Text
concatMapM f = fmap T.concat . traverse f

paragraphs :: [Text] -> Text
paragraphs = T.concat . map (\p -> "<p>" <> escapeHTML p <> "</p>")

pair :: J.Value -> Checked (Text,Text)
pair (J.Array [a,b]) = (,) <$> asText a <*> asText b
pair _ = Left "render: expected pair of strings"

triple :: J.Value -> Checked (Text,Text,Text)
triple (J.Array [a,b,c]) = (,,) <$> asText a <*> asText b <*> asText c
triple _ = Left "render: expected triple of strings"

lookupLabel :: Text -> [(Text,Text)] -> Checked Text
lookupLabel key labels = maybe (Left ("render: unknown label " ++ T.unpack key)) Right (lookup key labels)
