{-# LANGUAGE OverloadedStrings #-}
module IndicesTest (runIndicesTests) where

import Control.Monad (unless, forM)
import Control.Exception (IOException, try)
import Data.Either (isLeft)
import qualified Data.Text as T
import qualified Data.Text.IO as TIO
import LatineLege.Build.Corpus
import LatineLege.Build.Indices
import qualified LatineLege.Build.JSON as J

assert :: String -> Bool -> IO ()
assert label ok = unless ok (ioError (userError ("IndicesTest: " ++ label)))
expect :: Either String a -> IO a
expect = either (ioError . userError) pure
first :: [a] -> a
first (x:_) = x
first [] = error "expected nonempty test result"
field :: T.Text -> J.Value -> J.Value
field key (J.Object fs) = maybe (error ("missing " ++ T.unpack key)) id (lookup key fs)
field _ _ = error "expected object"
num :: Int -> J.Value
num = J.Number . T.pack . show
ints :: [Int] -> J.Value
ints = J.Array . map num
arr :: J.Value -> [J.Value]
arr (J.Array xs) = xs
arr _ = error "expected array"
families :: [(T.Text,T.Text,[T.Text])] -> J.Value
families xs = J.Object [("sources",J.Null),("families",J.Array
  [J.Object [("key",J.String k),("label",J.String l),("forms",J.Array (map J.String ws))] | (k,l,ws) <- xs])]

runIndicesTests :: IO ()
runIndicesTests = do
  corpus <- expect (parseCorpus [("A","A"),("B","B")]
    [("A","1\t1\tTerra terram terra Terra: É E\x0301\n2\t3\tÆ ae æ\n")
    ,("B","1\t7\tterra TERRAM os os\n")])
  let rules = families [("terra","terra",["terra","terram"])]
  result <- expect (buildIndexes corpus "supplied-hash" rules)
  let fs = arr (field "forms" result)
      gs = arr (field "groups" result)
      ls = arr (field "lowercase_groups" result)
      summary = field "summary" result
  assert "fingerprint passed through" (field "family_revision" result == J.String "supplied-hash")
  assert "exact first IDs and punctuation" (take 3 fs ==
    [J.Array [J.String "Terra",num 1,ints [1,4]]
    ,J.Array [J.String "terram",num 1,ints [2]]
    ,J.Array [J.String "terra",num 1,ints [3,10]]])
  assert "per-occurrence family members in first-seen order" (field "forms" (first gs) == ints [1,2,3,9])
  assert "family positions" (field "positions" (first gs) == ints [1,2,3,4,10,11])
  assert "proposed not orthographic" (field "status" (first gs) == J.String "proposed"
    && field "status" (gs !! 1) == J.String "orthographic")
  assert "NFD variants exact distinct but fallback merged" (field "forms" (gs !! 1) == ints [4,5])
  assert "ligature fallback merged independently of lower" (field "forms" (gs !! 2) == ints [6,7,8])
  assert "lowercase first seen exact order" (map (field "label") ls ==
    map J.String ["terra","terram","é","e\x0301","æ","ae","os"])
  assert "lowercase membership is not occurrence order" (field "forms" (first ls) == ints [1,3])
  assert "lowercase ID vector" (field "lowercase_ids" result == ints [1,2,1,3,4,5,6,5,2,7])
  assert "homographs are not guessed" (field "positions" (last gs) == ints [12,13])
  assert "locations original references" (field "locations" result == J.Array
    [ints [1,0,1,1,6],ints [7,0,2,3,3],ints [10,1,1,7,4]])
  mapM_ (\(key,n) -> assert ("summary " ++ T.unpack key) (field key summary == num n))
    [("books",2),("chapters",3),("verses",3),("tokens",13),("exact_types",10)
    ,("lowercase_types",7),("group_types",4),("normalized_types",5)
    ,("proposed_families",1),("proposed_tokens",6),("proposed_exact_types",4)
    ,("pending_groups",3),("exact_hapax",7),("lowercase_hapax",3),("group_hapax",0)
    ,("top10_exact_tokens",13)]
  assert "frequency histogram" (field "frequency_distribution" summary == J.Array [ints [1,7],ints [2,3]])
  let bookRows = arr (field "books" result)
  assert "per-book populations are distinct" (map (field "tokens") bookRows == map num [9,4]
    && map (field "exact_types") bookRows == map num [8,3]
    && map (field "lowercase_types") bookRows == map num [6,3]
    && map (field "group_types") bookRows == map num [3,2])
  let frequency = globalFrequency corpus
  assert "normalized global frequency sorted by count then key" (field "forms" frequency == J.Array
    [J.Array [J.String w,num n] | (w,n) <- [("terra",4),("ae",3),("e",2),("os",2),("terram",2)]])
  assert "global normalized population" (field "tokens" frequency == num 13 && field "distinct_forms" frequency == num 5)
  let bad xs = isLeft (buildIndexes corpus "hash" (families xs))
  assert "duplicate within family" (bad [("a","A",["terra","terra"])])
  assert "duplicate between families" (bad [("a","A",["terra"]),("b","B",["terra"])])
  assert "duplicate family key" (bad [("a","A",[]),("a","B",[])])
  assert "empty key" (bad [("","A",[])])
  mapM_ (\w -> assert ("invalid family word " ++ show w) (bad [("a","A",[w])]))
    ["", "Terra", "térra", "æ", "terra:", "a-b", "a b", "a1b"]
  assert "missing semantic field" (isLeft (buildIndexes corpus "hash" (J.Object [])))
  assert "malformed family array" (isLeft (buildIndexes corpus "hash" (J.Object [("families",J.Null)])))
  assert "segmentation ambiguity rejected at corpus boundary" (isLeft (parseCorpus [("A","A")] [("A","1\t1\ta-b")]))
  orthographic <- expect (buildIndexes corpus "other" (families []))
  assert "changing rules changes provisional only" (field "forms" orthographic /= field "forms" result
    && field "lowercase_groups" orthographic == field "lowercase_groups" result
    && field "lowercase_ids" orthographic == field "lowercase_ids" result)
  unicodeCorpus <- expect (parseCorpus [("U","U")]
    [("U","1\t1\tß ss ſ s İ i I Σ ΟΣ ος\n")])
  unicode <- expect (buildIndexes unicodeCorpus "unicode" (families []))
  assert "lowercase not casefold and final sigma context" (map (field "label") (arr (field "lowercase_groups" unicode)) ==
    map J.String ["ß","ss","ſ","s","i\x0307","i","σ","ος"])
  assert "special lowercase member order" (field "lowercase_ids" unicode == ints [1,2,3,4,5,6,6,7,8,8])
  realTests
  putStrLn "IndicesTest: synthetic and real corpus tests passed"

realTests :: IO ()
realTests = do
  probe <- try (TIO.readFile "editorial/livros.tsv") :: IO (Either IOException T.Text)
  (root,source) <- case probe of
    Right s -> pure ("",s)
    Left _ -> do s <- TIO.readFile "../editorial/livros.tsv"; pure ("../",s)
  let ids = map (T.takeWhile (/='\t')) (T.lines source)
  contents <- forM ids $ \bid -> do
    text <- TIO.readFile (root ++ "corpus/vulgate/" ++ T.unpack bid ++ ".txt")
    pure (bid,text)
  corpus <- expect (parseCorpus [(bid,bid) | bid <- ids] contents)
  rules <- TIO.readFile (root ++ "editorial/familias.json") >>= expect . J.parseJSON
  result <- expect (buildIndexes corpus "test-hash" rules)
  let summary = field "summary" result
  mapM_ (\(key,n) -> assert ("real " ++ T.unpack key) (field key summary == num n))
    [("books",73),("chapters",1334),("verses",35809),("tokens",612431)
    ,("exact_types",51272),("lowercase_types",46570),("group_types",46259)
    ,("normalized_types",46316),("exact_hapax",24942),("lowercase_hapax",21741)
    ,("group_hapax",21556),("proposed_families",13),("proposed_tokens",14113)
    ,("proposed_exact_types",107),("pending_groups",46246)]
  let fs = arr (field "forms" result)
  assert "real first seven" (map (first . arr) (take 7 fs) ==
    map J.String ["In","princípio","creávit","Deus","cælum","et","terram"])
  assert "real et positions count" (length (arr (last (arr (fs !! 5)))) == 44453)
  let global = globalFrequency corpus
  assert "real normalized total" (field "tokens" global == num 612431 && field "distinct_forms" global == num 46316)
