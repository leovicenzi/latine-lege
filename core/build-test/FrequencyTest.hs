{-# LANGUAGE OverloadedStrings #-}
module FrequencyTest (runFrequencyTests) where

import Control.Exception (IOException, try)
import Control.Monad (unless, forM)
import Data.Either (isLeft)
import qualified Data.Text as T
import qualified Data.Text.IO as TIO
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial
import LatineLege.Build.Frequency
import qualified LatineLege.Build.JSON as J

assert :: String -> Bool -> IO ()
assert label ok = unless ok (ioError (userError ("FrequencyTest: " ++ label)))
expect :: Either String a -> IO a
expect = either (ioError . userError) pure
field :: T.Text -> J.Value -> J.Value
field k (J.Object fs) = maybe (error ("Missing " ++ T.unpack k)) id (lookup k fs)
field _ _ = error "Expected object"
arr :: J.Value -> [J.Value]
arr (J.Array xs) = xs
arr _ = error "Expected array"
num :: Int -> J.Value
num = J.Number . T.pack . show
-- Objects' insertion order is not part of JSON semantic equality.
equalJSON :: J.Value -> J.Value -> Bool
equalJSON a b = J.renderJSON a == J.renderJSON b

runFrequencyTests :: IO ()
runFrequencyTests = do
  corpus <- expect (parseCorpus [("A","A")] [("A","1\t1\tÁ a b c\n1\t2\tA b d a\n")])
  let annotation s l b = Annotation s l b
      first = Reading "A" 1 1 "A 1,1" [annotation "Á" "a" (Just "a-"),annotation "a" "a" (Just "a-")
             ,annotation "b" "b" Nothing,annotation "c" "c" Nothing]
      second = Reading "A" 1 2 "A 1,2" [annotation "A" "a" (Just "a-"),annotation "b" "b" Nothing
             ,annotation "d" "d" Nothing,annotation "a" "a" (Just "a-")]
      readings = [first,second]
      build = buildReport corpus "scope exactly supplied" 
  report <- expect (build readings)
  assert "scope verbatim" (field "scope" report == J.String "scope exactly supplied")
  let totals = field "totals" report
  mapM_ (\(k,n) -> assert ("totals " ++ T.unpack k) (field k totals == num n))
    [("verses",2),("tokens",8),("distinct_forms",4),("distinct_lemmas",4),("distinct_bases",1),("tokens_with_base",4)]
  let os = arr (field "occurrences" report)
      ps = arr (field "progression" report)
      fs = arr (field "forms" report)
  assert "within verse repeat increments" (field "form" (field "previous_in_reading" (os !! 1)) == num 1)
  assert "within verse excluded from prior verses" (field "form" (field "previous_in_prior_verses" (os !! 1)) == num 0)
  assert "later verse sees prior counts" (field "form" (field "previous_in_prior_verses" (os !! 7)) == num 2
    && field "form" (field "previous_in_reading" (os !! 7)) == num 3)
  assert "null base never fabricated count" (all (\o -> field "base" (field "previous_in_reading" o) == J.Null
    && field "base" (field "previous_in_prior_verses" o) == J.Null) [os !! 2,os !! 3,os !! 5,os !! 6])
  assert "internal repeats not progression reencontros" (field "repeated_forms_from_prior_verses" (ps !! 0) == J.Array [])
  assert "prior repeats sorted distinct" (field "repeated_forms_from_prior_verses" (ps !! 1) == J.Array (map J.String ["a","b"]))
  assert "surface stable dedup and refs first appearance" (field "surfaces" (fs !! 0) == J.Array (map J.String ["Á","a","A"])
    && field "references" (fs !! 0) == J.Array (map J.String ["A 1,1","A 1,2"]))
  assert "rank lexical tie order" (map (field "key") fs == map J.String ["a","b","c","d"]
    && map (field "rank") fs == map num [1,2,3,3])
  reversed <- expect (build [second,first])
  assert "reference dedup not lexical sorting" (field "references" (arr (field "forms" reversed) !! 0)
    == J.Array (map J.String ["A 1,2","A 1,1"]))
  assert "surface dedup not lexical sorting" (field "surfaces" (arr (field "forms" reversed) !! 0)
    == J.Array (map J.String ["A","a","Á"]))
  -- Explicit 1,2,2,4 competition ranking.
  ties <- expect (parseCorpus [("T","T")] [("T","1\t1\ta a a b b c c d\n")])
  tieReport <- expect (buildReport ties "ties" [Reading "T" 1 1 "T" [Annotation w w Nothing | w <- ["a","a","a","b","b","c","c","d"]]])
  assert "competition ranks 1,2,2,4" (map (field "rank") (arr (field "forms" tieReport)) == map num [1,2,2,4])
  let bad label rs = assert label (isLeft (build rs))
      changed a = [first {readingTokens = a : drop 1 (readingTokens first)}]
  bad "duplicate reading address" [first,first]
  bad "missing address" [first {readingVerse = 9}]
  bad "different surface punctuation" (changed (Annotation "Á," "a" Nothing))
  bad "missing token" [first {readingTokens = drop 1 (readingTokens first)}]
  mapM_ (\l -> bad ("invalid lemma " ++ show l) (changed (Annotation "Á" l Nothing))) ["","Á","A","a-","a b","æ"]
  mapM_ (\b -> bad ("invalid base " ++ show b) (changed (Annotation "Á" "a" (Just b)))) ["","a","-","A-","á-","a--","a-b-"]
  let duplicateCorpus = case corpus of Corpus [b] -> Corpus [b,b]; _ -> corpus
  assert "duplicate corpus address" (isLeft (buildReport duplicateCorpus "s" [first]))
  -- Construct malformed segmentation directly: corpus import itself normally
  -- rejects such a token before the report layer is reached.
  let tok = Token "X" 1 1 1 1 1 "a-b" "a-b" False
      malformed = Corpus [Book "X" "X" [Verse 1 1 "a-b" 1 [tok]]]
  assert "report independently checks segmentation" (isLeft (buildReport malformed "s" [Reading "X" 1 1 "X" [Annotation "a-b" "a" Nothing]]))
  empty <- expect (build [])
  assert "empty scope no fabricated bases" (field "tokens_with_base" (field "totals" empty) == num 0 && field "bases" empty == J.Array [])
  logText <- expect (renderLog report)
  assert "new producer" (T.isInfixOf "`sh scripts/construir_haskell.sh build`" logText)
  assert "final newline and null rendered dash" (T.isSuffixOf "\n" logText && T.isInfixOf "0 / 0 / —" logText)
  assert "bad report fails explicitly" (isLeft (renderLog J.Null) && isLeft (renderLog (J.Object [("scope",J.String "s")])) )
  realTests
  putStrLn "FrequencyTest: synthetic and real parity tests passed"

realTests :: IO ()
realTests = do
  probe <- try (TIO.readFile "editorial/livros.tsv") :: IO (Either IOException T.Text)
  candidate <- case probe of
    Right t -> pure (Just ("",t))
    Left _ -> do
      other <- try (TIO.readFile "../editorial/livros.tsv") :: IO (Either IOException T.Text)
      pure (either (const Nothing) (Just . (\t -> ("../",t))) other)
  case candidate of
    Nothing -> putStrLn "FrequencyTest: real corpus unavailable; synthetic tests completed"
    Just (root,catalog) -> do
      let ids = map (T.takeWhile (/='\t')) (T.lines catalog)
      contents <- forM ids $ \bid -> do
        t <- TIO.readFile (root ++ "corpus/vulgate/" ++ T.unpack bid ++ ".txt")
        pure (bid,t)
      corpus <- expect (parseCorpus [(bid,bid) | bid <- ids] contents)
      source <- TIO.readFile (root ++ "editorial/leituras.json") >>= expect . J.parseJSON
      readings <- expect (parseReadings source)
      scope <- expect (asText (field "scope" source))
      report <- expect (buildReport corpus scope readings)
      legacy <- TIO.readFile (root ++ "data/repeticoes.json") >>= expect . J.parseJSON
      assert "entire real report semantic parity" (equalJSON report legacy)
      rendered <- expect (renderLog report)
      oldLog <- TIO.readFile (root ++ "docs/LOG-LEITURAS.md")
      let expected = T.replace "`python3 scripts/frequencia.py`" "`sh scripts/construir_haskell.sh build`" oldLog
      assert "entire real log byte-for-byte except producer" (rendered == expected)
