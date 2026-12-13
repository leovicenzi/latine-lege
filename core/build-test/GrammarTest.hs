{-# LANGUAGE OverloadedStrings #-}
module GrammarTest (runGrammarTests) where

import Control.Exception (IOException, try)
import Control.Monad (unless, forM)
import qualified Data.ByteString as B
import Data.Either (isLeft)
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.IO as TIO
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial (parseCatalog)
import LatineLege.Build.Grammar
import LatineLege.Build.Hash (sha256)
import qualified LatineLege.Build.JSON as J

assert :: String -> Bool -> IO ()
assert label ok = unless ok (ioError (userError ("GrammarTest: " ++ label)))
expect :: Either String a -> IO a
expect = either (ioError . userError) pure
field :: Text -> J.Value -> J.Value
field k (J.Object fs) = maybe (error ("Missing test field " ++ T.unpack k)) id (lookup k fs)
field _ _ = error "Expected test object"
set :: Text -> J.Value -> J.Value -> J.Value
set k v (J.Object fs) = J.Object (filter ((/= k) . fst) fs ++ [(k,v)])
set _ _ _ = error "Expected test object"
delete :: Text -> J.Value -> J.Value
delete k (J.Object fs) = J.Object (filter ((/= k) . fst) fs)
delete _ _ = error "Expected test object"
arr :: J.Value -> [J.Value]
arr (J.Array xs) = xs
arr _ = error "Expected test array"
firstChange :: Text -> (J.Value -> J.Value) -> J.Value -> J.Value
firstChange k f value = case arr (field k value) of
  x:xs -> set k (J.Array (f x:xs)) value
  [] -> error "Empty test fixture array"
duplicate :: Text -> J.Value -> J.Value
duplicate k value = case arr (field k value) of
  x:xs -> set k (J.Array (x:x:xs)) value
  [] -> error "Empty test fixture array"
num :: Int -> J.Value
num = J.Number . T.pack . show
strings :: [Text] -> J.Value
strings = J.Array . map J.String

runGrammarTests :: IO ()
runGrammarTests = do
  probe <- try (TIO.readFile "editorial/livros.tsv") :: IO (Either IOException Text)
  (root,catalogText) <- case probe of
    Right t -> pure ("",t)
    Left _ -> do t <- TIO.readFile "../editorial/livros.tsv"; pure ("../",t)
  catalog <- expect (parseCatalog catalogText)
  contents <- forM catalog $ \(bid,_) -> do
    raw <- TIO.readFile (root ++ "corpus/vulgate/" ++ T.unpack bid ++ ".txt")
    pure (bid,raw)
  corpus <- expect (parseCorpus catalog contents)
  manifest <- forM catalog $ \(bid,_) -> do
    raw <- B.readFile (root ++ "corpus/vulgate/" ++ T.unpack bid ++ ".txt")
    pure (bid,T.pack (sha256 raw),B.length raw)
  let load p = TIO.readFile (root ++ p) >>= expect . J.parseJSON
      hashFile p = T.pack . sha256 <$> B.readFile (root ++ p)
  editorial <- load "editorial/gramatica-contextual.json"
  sources <- load "documental/gramatica-fontes.json"
  flexions <- load "data/adendos/genesis-1-1-flexoes-contagens.json"
  expected <- load "data/gramatica-contagens.json"
  esha <- hashFile "editorial/gramatica-contextual.json"
  ssha <- hashFile "documental/gramatica-fontes.json"
  let build d = buildGrammar corpus manifest esha ssha d sources flexions
      bad label change = assert label (isLeft (build (change editorial)))
  report <- expect (build editorial)
  assert "entire semantic JSON report parity (175 forms, suffixes, contexts, audit)"
    (J.renderJSON report == J.renderJSON expected)
  mapM_ (\(k,n) -> assert (T.unpack k) (field k report == num n))
    [("tokens",612431),("bracket_tokens",479),("reviewed_tokens",538),("unit_tokens",111),("reviewed_unit_tokens",114)]
  mapM_ (\k -> assert ("null " ++ T.unpack k) (field k report == J.Null))
    ["global_case_counts","global_clause_tense_counts","global_verb_lemma_ranking"]
  bad "schema" (set "schema_version" (num 2))
  bad "case axes" (set "cases" (J.Array []))
  bad "duplicate signature" (duplicate "signatures")
  bad "duplicate contextual lemma" (duplicate "contextual_lemmas")
  bad "duplicate verb" (duplicate "verbs")
  bad "duplicate form" (firstChange "verbs" (duplicate "forms"))
  bad "empty inventory" (firstChange "verbs" (set "forms" (J.Array [])))
  mapM_ (\f -> bad ("invalid normalized/exact form " ++ T.unpack f)
    (firstChange "verbs" (firstChange "forms" (set "form" (J.String f))))) ["EST","ést","a-b","a b","","æ"]
  bad "bad signature" (firstChange "verbs" (firstChange "forms" (set "signature" (J.String "invented"))))
  bad "ambiguity requires note" (firstChange "verbs" (firstChange "forms" (delete "note" . set "signature" (J.String "ambiguous"))))
  bad "duplicate noun" (duplicate "nouns")
  bad "noun surface exact punctuation" (firstChange "nouns" (set "surface" (J.String "principio")))
  bad "noun case" (firstChange "nouns" (set "case" (J.String "invented")))
  bad "noun declension" (firstChange "nouns" (set "declension" (J.String "6")))
  bad "noun number" (firstChange "nouns" (set "number" (J.String "dual")))
  bad "noun decided/options exclusive" (firstChange "nouns" (set "case_options" (strings ["dat","abl"])))
  bad "pending missing options" (firstChange "pending_nouns" (delete "case_options"))
  bad "pending duplicate options" (firstChange "pending_nouns" (set "case_options" (strings ["dat","dat"])))
  bad "pending case forbidden" (firstChange "pending_nouns" (set "case" (J.String "dat")))
  bad "pending note" (firstChange "pending_nouns" (set "note" (J.String "")))
  bad "duplicate unit" (duplicate "units")
  bad "unit lemma" (firstChange "units" (set "lemma" (J.String "invented")))
  bad "unit mood/voice" (firstChange "units" (set "voice" (J.String "deponent")))
  bad "unit decided/options exclusive" (firstChange "units" (set "tense_options" (strings ["present","perfect"])))
  bad "pending tense options" (firstChange "pending_units" (set "tense_options" (strings ["present"])))
  bad "pending tense forbidden" (firstChange "pending_units" (set "tense" (J.String "present")))
  bad "pending tense missing options" (firstChange "pending_units" (delete "tense_options"))
  mapM_ (\spanValue -> bad ("strict spans " ++ show spanValue) (firstChange "units" (set "span" spanValue)))
    [J.Array [num 0,num 1],J.Array [num 3,num 2],J.Array [J.Boolean True,num 2]
    ,J.Array [J.Number "1.0",num 2],J.Array [num 1,num 9999],J.Array [num 1]]
  bad "strict noun integer" (firstChange "nouns" (set "word" (J.Boolean True)))
  bad "source not used" (firstChange "lexical_decisions" (set "sources" (strings ["not-read"])))
  bad "lexical note" (firstChange "lexical_decisions" (delete "note"))
  bad "scope duplicate" (set "reviewed_scope" (J.Object [("label",J.String "s"),("refs",strings ["Genesis:1:1","Genesis:1:1"])]))
  bad "scope missing" (set "reviewed_scope" (J.Object [("label",J.String "s"),("refs",strings ["Genesis:99:1"])]))
  bad "scope empty label" (set "reviewed_scope" (set "label" (J.String "") (field "reviewed_scope" editorial)))
  let badSources label s = assert label (isLeft (buildGrammar corpus manifest esha ssha editorial s flexions))
  badSources "malformed source" (set "attempts" (J.Array [J.Null]) sources)
  badSources "used source HTTP evidence" (firstChange "attempts" (set "status" (num 404)) sources)
  badSources "used source hash evidence" (firstChange "attempts" (set "sha256" (J.String (T.replicate 64 "G"))) sources)
  badSources "reused must be array" (set "reused" J.Null sources)
  mapM_ (\p -> badSources ("unsafe reused " ++ T.unpack p) (set "reused" (strings [p]) sources))
    ["/tmp/x","../x","a/../b","a//b","a\\b","C:x",""]
  -- The review scope is data, not hard-coded to chapter 1 or its seven lessons.
  let shortRefs = ["Genesis:1:" <> T.pack (show i) | i <- [1::Int ..7]]
      short = foldl (\d k -> set k (J.Array [r | r <- arr (field k d),field "ref" r `elem` map J.String shortRefs]) d)
        (set "reviewed_scope" (J.Object [("label",J.String "Gn 1,1–7"),("refs",strings shortRefs)]) editorial)
        ["nouns","units","pending_nouns","pending_units","exclusions"]
  small <- expect (build short)
  assert "declared reduced scope" (field "reviewed_tokens" small == num 91 && length (arr (field "nouns" small)) == 33 && length (arr (field "units" small)) == 20)
  syntheticTests editorial sources flexions
  putStrLn "GrammarTest: full real parity and invalid/synthetic mutations passed"

syntheticTests :: J.Value -> J.Value -> J.Value -> IO ()
syntheticTests template sources flexions = do
  let ids = ["B" <> T.pack (show i) | i <- [1::Int ..73]]
      catalog = [(bid,bid) | bid <- ids]
      -- parseCorpus TSV requires exactly two structural tabs; construct a
      -- validated token stream once, then retain custom inter-token whitespace.
      simpleRows = [(bid,"1\t1\tA,  B.\n") | bid <- ids]
  corpus <- expect (parseCorpus catalog simpleRows)
  let whitespaceCorpus = Corpus [b {bookVerses = [v {verseText = "A,  \tB."} | v <- bookVerses b]} | b <- corpusBooks corpus]
      ref = "B1:1:1"
      unit = J.Object [("ref",J.String ref),("span",J.Array [num 1,num 2]),("surface",J.String "A,  \tB.")
        ,("lemma",J.String "sum"),("mood",J.String "indicative"),("voice",J.String "active"),("tense",J.String "present")]
      base = foldl (\d k -> set k (J.Array []) d) template ["nouns","pending_nouns","pending_units","examples","exclusions","lexical_decisions"]
      editorial = set "units" (J.Array [unit]) $ set "reviewed_scope" (J.Object [("label",J.String "synthetic"),("refs",strings [ref])]) base
      manifest = [(bid,"unused synthetic hash",0) | bid <- ids]
      build d = buildGrammar whitespaceCorpus manifest "e" "s" d sources flexions
  report <- expect (build editorial)
  assert "original whitespace is sliced, not unwords" (field "surface" (case arr (field "units" report) of x:_ -> x; [] -> J.Null) == J.String "A,  \tB.")
  assert "collapsed whitespace rejected" (isLeft (build (firstChange "units" (set "surface" (J.String "A, B.")) editorial)))
  let noun = J.Object [("ref",J.String ref),("word",num 1),("surface",J.String "A,"),("declension",J.String "1"),("number",J.String "sg"),("case",J.String "nom")]
  assert "noun/unit overlap rejected" (isLeft (build (set "nouns" (J.Array [noun]) editorial)))
  let policy = J.Object [("x",J.String "editorial exclusion")]
      exclusion = J.Object [("ref",J.String ref),("x",J.Array [J.Array [num 1,J.String "A,"]])]
      excluded = set "exclusion_policy" policy . set "exclusions" (J.Array [exclusion])
  assert "unit/exclusion overlap" (isLeft (build (excluded editorial)))
  assert "duplicate exclusion" (isLeft (build (duplicate "exclusions" (excluded editorial))))
  assert "unknown exclusion policy category" (isLeft (build (set "exclusion_policy" (J.Object []) (excluded editorial))))
  assert "canonical manifest ordering checked" (isLeft (buildGrammar whitespaceCorpus (reverse manifest) "e" "s" editorial sources flexions))
