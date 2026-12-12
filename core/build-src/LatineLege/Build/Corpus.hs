{-# LANGUAGE BangPatterns #-}
{-# LANGUAGE OverloadedStrings #-}
-- | Lossless, pure import of the distributed TSV corpus, not linguistic analysis.
-- Equality is exact Unicode sequence equality. No NFC, lowercase, ligature
-- expansion, enclitic removal or lexical inference occurs in this module.
-- All source tokens are included, including the current corpus's 479 bracketed
-- tokens (editorial notes, titles and the Ecclesiasticus prologue). A bracket
-- flag is descriptive, not a claim that the remaining text is a critical edition.
-- Current validated totals: 73 books / 1334 chapters / 35809 verses /
-- 612431 tokens / 51272 exact types. Python's 46570 lowercase types belong to
-- another layer: Text.toLower/Char.toLower are NOT assumed to match str.lower.
module LatineLege.Build.Corpus
  ( Corpus(..), Book(..), Verse(..), Token(..), CorpusCounts(..)
  , parseCorpus, graphicalWord, checkedGraphicalWord, flattenTokens
  , computeExact, firstOccurrences, corpusCounts
  ) where

import Data.Char (GeneralCategory(..), generalCategory, isSpace, ord)
import qualified Data.List as L
import qualified Data.Map.Strict as M
import qualified Data.Set as S
import Data.Text (Text)
import qualified Data.Text as T

newtype Corpus = Corpus { corpusBooks :: [Book] } deriving (Eq, Show)
data Book = Book
  { bookId :: !Text, bookTitle :: !Text, bookVerses :: [Verse]
  } deriving (Eq, Show)
data Verse = Verse
  { verseChapter :: !Int, verseNumber :: !Int, verseText :: !Text
  , verseWordStart :: !Int, verseTokens :: [Token]
  } deriving (Eq, Show)
data Token = Token
  { tokenBook :: !Text, tokenChapter :: !Int, tokenVerse :: !Int
  , tokenWord :: !Int, tokenChapterWord :: !Int, tokenGlobal :: !Int
  , tokenSurface :: !Text, tokenExact :: !Text, tokenBracketed :: !Bool
  } deriving (Eq, Show)
data CorpusCounts = CorpusCounts
  { countBooks :: !Int, countChapters :: !Int, countVerses :: !Int
  , countTokens :: !Int, countBracketed :: !Int, countExactTypes :: !Int
  } deriving (Eq, Show)

letter :: Char -> Bool
letter c = generalCategory c `elem`
  [UppercaseLetter, LowercaseLetter, TitlecaseLetter, ModifierLetter, OtherLetter]

mark :: Char -> Bool
mark c = generalCategory c `elem` [NonSpacingMark, SpacingCombiningMark, EnclosingMark]

-- | Matches scripts/indices.py exact_word, NOT the older regex
-- [^\\W\\d_]+: combining marks continue an already-started letter segment.
-- Leading marks are delimiters; two letter segments demand editorial review.
-- Unicode classification uses the GHC Unicode tables; newly assigned characters
-- may differ from a different Python Unicode version. Current corpus is tested.
checkedGraphicalWord :: Text -> Either String Text
checkedGraphicalWord surface =
  case reverse (finish current segments) of
    [word] -> Right (T.pack word)
    _ -> Left ("Segmentacao exige revisao: " ++ show surface)
  where
    (current, segments) = T.foldl' step ([], []) surface
    finish [] acc = acc
    finish cs acc = reverse cs : acc
    step (cs, acc) c
      | letter c || (mark c && not (null cs)) = (c:cs, acc)
      | otherwise = ([], finish cs acc)

-- | Partial convenience counterpart of Python exact_word (which raises on bad
-- input). Importing untrusted input must use checkedGraphicalWord/parseCorpus.
graphicalWord :: Text -> Text
graphicalWord = either error id . checkedGraphicalWord

-- Python str.split() additionally treats the four ASCII information separators
-- as whitespace. No whitespace or punctuation is altered in verseText.
pythonSpace :: Char -> Bool
pythonSpace c = isSpace c || (ord c >= 0x1c && ord c <= 0x1f)

parseCorpus :: [(Text, Text)] -> [(Text, Text)] -> Either String Corpus
parseCorpus metadata contents = do
  if null metadata then Left "Empty book metadata" else Right ()
  checkIds "metadata" metadata
  checkIds "corpus" contents
  let files = M.fromList contents
  if S.fromList (map fst metadata) /= M.keysSet files
    then Left "Book ID sets do not match metadata" else Right ()
  (_, books) <- L.foldl' (step files) (Right (1, [])) metadata
  pure (Corpus (reverse books))
  where
    checkIds label rows
      | any (T.null . T.strip . fst) rows = Left ("Empty book ID in " ++ label)
      | length rows /= S.size (S.fromList (map fst rows)) = Left ("Duplicate book ID in " ++ label)
      | otherwise = Right ()
    step files acc (bid, title) = do
      (!global, books) <- acc
      if T.null (T.strip title) then Left ("Empty title: " ++ T.unpack bid) else Right ()
      content <- maybe (Left "Missing book") Right (M.lookup bid files)
      (next, verses) <- parseBook bid global content
      pure (next, Book bid title verses : books)

parseBook :: Text -> Int -> Text -> Either String (Int, [Verse])
parseBook bid initial content
  | T.null content = Left ("Empty book: " ++ T.unpack bid)
  | otherwise = do
      (_, _, _, next, verses) <- L.foldl' lineStep (Right (0, 0, 0, initial, []))
                                  (zip [1 :: Int ..] (T.lines content))
      pure (next, reverse verses)
  where
    lineStep acc (lineNo, raw) = do
      (!prevCh, !prevV, !chapterWords, !global, verses) <- acc
      let line = maybe raw id (T.stripSuffix "\r" raw)
          context = T.unpack bid ++ ":" ++ show lineNo ++ ": "
          problem msg = Left (context ++ msg)
      case T.splitOn "\t" line of
        [chText, vText, text] -> do
          ch <- either problem Right (positive chText)
          v <- either problem Right (positive vText)
          if (ch, v) <= (prevCh, prevV)
            then problem "Duplicate or out-of-order chapter/verse" else Right ()
          let surfaces = filter (not . T.null) (T.split pythonSpace text)
              offset = if ch == prevCh then chapterWords else 0
          if null surfaces then problem "Empty verse text" else Right ()
          (depth, _, revTokens) <- L.foldl' (tokenStep context ch v offset global)
                                      (Right (0 :: Int, 0, [])) surfaces
          if depth /= 0 then problem "Unclosed brackets (may not cross verses)" else Right ()
          let tokens = reverse revTokens
              n = length tokens
          pure (ch, v, offset + n, global + n,
                Verse ch v text global tokens : verses)
        _ -> problem "Expected exactly three TSV columns"
    tokenStep context ch v offset global acc surface = do
      (!depth, !n, tokens) <- acc
      exact <- either (Left . (context ++)) Right (checkedGraphicalWord surface)
      (depth', inside) <- either (Left . (context ++)) Right
                          (T.foldl' bracket (Right (depth, False)) surface)
      let w = n + 1
      pure (depth', w, Token bid ch v w (offset + w) (global + n)
                            surface exact inside : tokens)
    bracket acc c = do
      (!depth, !inside) <- acc
      case c of
        '[' -> Right (depth + 1, inside)
        ']' | depth == 0 -> Left "Unmatched closing bracket"
            | otherwise -> Right (depth - 1, inside)
        _ -> Right (depth, inside || (depth > 0 && letter c))

positive :: Text -> Either String Int
positive text
  | T.null text || not (T.all (\c -> c >= '0' && c <= '9') text) = bad
  | otherwise = do
      n <- T.foldl' digit (Right 0) text
      if n > 0 then Right n else bad
  where
    bad = Left ("Expected positive ASCII integer: " ++ show text)
    digit acc c = do
      n <- acc
      let d = ord c - ord '0'
      if n > (maxBound - d) `div` 10 then Left "Reference integer overflow"
        else Right (n * 10 + d)

flattenTokens :: Corpus -> [Token]
flattenTokens = concatMap (concatMap verseTokens . bookVerses) . corpusBooks

computeExact :: Corpus -> M.Map Text Int
computeExact = L.foldl' (\m t -> M.insertWith (+) (tokenExact t) 1 m) M.empty . flattenTokens

firstOccurrences :: Corpus -> M.Map Text Token
firstOccurrences = L.foldl' (\m t -> M.insertWith (\_ old -> old) (tokenExact t) t m)
                         M.empty . flattenTokens

corpusCounts :: Corpus -> CorpusCounts
corpusCounts corpus = CorpusCounts (length books) chapters verses tokens bracketed
                                    (M.size (computeExact corpus))
  where
    books = corpusBooks corpus
    chapters = sum [S.size (S.fromList (map verseChapter (bookVerses b))) | b <- books]
    verses = sum (map (length . bookVerses) books)
    (tokens, bracketed) = L.foldl' (\(!n, !b) t -> (n + 1, b + if tokenBracketed t then 1 else 0))
                               (0, 0) (flattenTokens corpus)
