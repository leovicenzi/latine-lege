-- | Version-pinned Unicode operations, independent of GHC's Unicode version.
-- The source text is never modified: these are analytical keys only.
module LatineLege.Build.Unicode
  ( lowerText, normalize, wordsNormalized, unicodeVersion, canonicalNFD
  ) where

import Data.Char (chr, ord)
import Data.IntMap.Strict (IntMap)
import qualified Data.IntMap.Strict as IM
import Data.List (sortOn)
import Data.Text (Text)
import qualified Data.Text as T
import LatineLege.Build.UnicodeTables

unicodeVersion :: Text
unicodeVersion = T.pack "15.0.0"

inRanges :: IntMap Int -> Char -> Bool
inRanges ranges c = case IM.lookupLE (ord c) ranges of
  Just (_, end) -> ord c <= end
  Nothing -> False

-- | Default (not Turkish/Lithuanian) full Unicode lowercase, as str.lower.
-- Unlike casefold this preserves sharp s and long s. Context is evaluated on
-- the original input; Case_Ignorable is skipped even when also Cased.
lowerText :: Text -> Text
lowerText = T.pack . go False . T.unpack
  where
    go _ [] = []
    go before (c:cs) = mapped ++ go next cs
      where
        ignorable = inRanges caseIgnorableRanges c
        next = if ignorable then before else inRanges casedRanges c
        after = case dropWhile (inRanges caseIgnorableRanges) cs of
          d:_ -> inRanges casedRanges d
          [] -> False
        mapped
          | c == '\x03A3' && before && not after = "\x03C2"
          | otherwise = case IM.lookup (ord c) lowerMappings of
              Just xs -> map chr xs
              Nothing -> [c]

combiningClass :: Char -> Int
combiningClass c = IM.findWithDefault 0 (ord c) combiningClasses

-- | Canonical decomposition (not compatibility decomposition), including
-- recursive mappings, algorithmic Hangul and stable canonical ordering.
-- Exposed separately to run the official UAX #15 normalization test vectors.
canonicalNFD :: Text -> Text
canonicalNFD = T.pack . reorder . concatMap decompose . T.unpack
  where
    decompose c
      | n >= 0xAC00 && n < 0xAC00 + 11172 =
          let s = n - 0xAC00
              l = 0x1100 + s `div` 588
              v = 0x1161 + (s `mod` 588) `div` 28
              t = s `mod` 28
          in map chr (if t == 0 then [l, v] else [l, v, 0x11A7 + t])
      | otherwise = case IM.lookup n decompositions of
          Nothing -> [c]
          Just xs -> concatMap (decompose . chr) xs
      where n = ord c
    reorder [] = []
    reorder xs@(c:cs)
      | combiningClass c == 0 = c : reorder cs
      | otherwise =
          let (marks, rest) = span ((/= 0) . combiningClass) xs
          in sortOn combiningClass marks ++ reorder rest

-- | Python's lower -> NFD -> remove category Mn -> expand ae/oe ligatures.
-- Mc and Me are deliberately retained, as are compatibility characters.
normalize :: Text -> Text
normalize = T.concatMap expand . T.filter (not . inRanges nonspacingRanges)
          . canonicalNFD . lowerText
  where
    expand '\x00E6' = T.pack "ae"
    expand '\x0153' = T.pack "oe"
    expand c = T.singleton c

-- | Matches Python re.findall(r'[^\W\d_]+', normalize(text)). Python's
-- Unicode alphanumeric includes Nl/No; decimal digits (Nd) are excluded.
-- Unassigned characters in Unicode 15.0.0 are identity/nonword, not guessed.
wordsNormalized :: Text -> [Text]
wordsNormalized = filter (not . T.null) . T.split (not . inRanges wordRanges) . normalize
