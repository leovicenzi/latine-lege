{-# LANGUAGE OverloadedStrings #-}
module CorpusTest (runCorpusTests) where

import Control.Exception (IOException, try)
import Control.Monad (forM, unless)
import Data.Either (isLeft)
import qualified Data.Map.Strict as M
import qualified Data.Text as T
import qualified Data.Text.IO as TIO
import LatineLege.Build.Corpus

assert :: String -> Bool -> IO ()
assert label ok = unless ok (ioError (userError ("CorpusTest: " ++ label)))

expect :: Either String a -> IO a
expect = either (ioError . userError) pure

runCorpusTests :: IO ()
runCorpusTests = do
  let meta = [("A", "First"), ("B", "Second")]
      a = "1\t1\tIn princípio [Deus et]\r\n1\t3\tDeus: e\x0301\n2\t1\tcælum\n"
      b = "1\t1\tTerra"
  corpus <- expect (parseCorpus meta [("B", b), ("A", a)])
  assert "synthetic totals" (corpusCounts corpus == CorpusCounts 2 3 4 8 2 7)
  let ts = flattenTokens corpus
  assert "global positions" (map tokenGlobal ts == [1..8])
  assert "verse positions" (map tokenWord ts == [1,2,3,4,1,2,1,1])
  assert "chapter positions" (map tokenChapterWord ts == [1,2,3,4,5,6,1,1])
  assert "brackets" (map tokenBracketed ts == [False,False,True,True,False,False,False,False])
  assert "surface preserved" (tokenSurface (ts !! 4) == "Deus:")
  assert "verse text preserved" (case corpusBooks corpus of
    Book _ _ (v:_) : _ -> verseText v == "In princípio [Deus et]"
    _ -> False)
  assert "verse starts" (map verseWordStart (concatMap bookVerses (corpusBooks corpus)) == [1,5,7,8])
  assert "exact counts" (M.lookup "Deus" (computeExact corpus) == Just 2)
  assert "first occurrence" (fmap tokenGlobal (M.lookup "Deus" (firstOccurrences corpus)) == Just 3)
  assert "no normalization" (graphicalWord "e\x0301" == "e\x0301" && graphicalWord "é" /= graphicalWord "e\x0301")
  assert "case and ligature retained" (graphicalWord "[Cælum:]" == "Cælum")
  assert "leading combining delimiter" (checkedGraphicalWord "\x0301\&a" == Right "a")
  assert "marks attached" (checkedGraphicalWord "a\x0301\x20dd" == Right "a\x0301\x20dd")
  assert "non-letter numbers are delimiters" (checkedGraphicalWord "²aⅫ" == Right "a")
  mapM_ (\s -> assert ("bad graphical word " ++ show s) (isLeft (checkedGraphicalWord s)))
    ["", ":", "\x0301", "in-terra", "a1b", "a\x0301-b"]
  let single text = parseCorpus [("A", "A")] [("A", text)]
  mapM_ (\text -> assert ("invalid TSV " ++ show text) (isLeft (single text)))
    [ "", "\n", "1\t1", "1\t1\ta\textra", "0\t1\ta", "1\t-1\ta"
    , " 1\t1\ta", "1\t1\t", "1\t1\t   ", "1\t1\ta\n\n"
    , "1\t1\ta\n1\t1\tb", "2\t1\ta\n1\t9\tb", "1\t2\ta\n1\t1\tb"
    , "1\t1\ta]\n", "1\t1\t[a\n1\t2\tb]", "1\t1\ta [b"
    , "9999999999999999999999999\t1\ta", "1\t1\tin-terra" ]
  assert "empty metadata" (isLeft (parseCorpus [] []))
  assert "missing book" (isLeft (parseCorpus meta [("A", a)]))
  assert "extra book" (isLeft (parseCorpus [("A", "A")] [("A", a), ("B", b)]))
  assert "duplicate metadata" (isLeft (parseCorpus [("A", "A"), ("A", "Again")] [("A", a)]))
  assert "duplicate files" (isLeft (parseCorpus [("A", "A")] [("A", a), ("A", a)]))
  assert "empty ID" (isLeft (parseCorpus [("", "A")] [("", a)]))
  assert "empty title" (isLeft (parseCorpus [("A", " ")] [("A", a)]))
  nested <- expect (single "1\t1\t[[a] b] c")
  assert "nested brackets match Python" (map tokenBracketed (flattenTokens nested) == [True,True,False])
  spaced <- expect (single "1\t1\ta\x1c\&b\xa0\&c")
  assert "Python whitespace" (map tokenExact (flattenTokens spaced) == ["a","b","c"])
  realCorpusTests
  putStrLn "CorpusTest: synthetic and real corpus tests passed"

-- Uses the editorial catalogue, never Python code or a Python interpreter.
-- No JSON/parser dependency, directory package or shell.
-- Both repository root and core/ are supported; missing real fixture is an error.
realCorpusTests :: IO ()
realCorpusTests = do
  probe <- try (TIO.readFile "editorial/livros.tsv") :: IO (Either IOException T.Text)
  (root, source) <- case probe of
    Right source -> pure ("", source)
    Left _ -> do
      source <- TIO.readFile "../editorial/livros.tsv"
      pure ("../", source)
  let ids = map (T.takeWhile (/='\t')) (T.lines source)
  assert "canonical metadata size" (length ids == 73)
  files <- forM ids $ \bid -> do
    content <- TIO.readFile (root ++ "corpus/vulgate/" ++ T.unpack bid ++ ".txt")
    pure (bid, content)
  corpus <- expect (parseCorpus [(bid,bid) | bid <- ids] files)
  assert "real totals" (corpusCounts corpus == CorpusCounts 73 1334 35809 612431 479 51272)
  let exact = computeExact corpus
      first = firstOccurrences corpus
      ts = flattenTokens corpus
  assert "real count sum" (sum (M.elems exact) == 612431)
  assert "real hapax" (length (filter (==1) (M.elems exact)) == 24942)
  assert "real et count" (M.lookup "et" exact == Just 44453)
  assert "real first seven" (map tokenExact (take 7 ts) == ["In","princípio","creávit","Deus","cælum","et","terram"])
  assert "real first et" (fmap tokenGlobal (M.lookup "et" first) == Just 6)
  assert "real global continuity" (map tokenGlobal ts == [1..612431])
  assert "real last book" (tokenBook (last ts) == "Apocalypsis")
  putStrLn ("CorpusTest: " ++ show (corpusCounts corpus))
