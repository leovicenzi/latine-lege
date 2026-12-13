{-# LANGUAGE OverloadedStrings #-}
module FlexionsTest (runFlexionsTests) where

import Control.Exception (IOException, try)
import Control.Monad (unless, forM)
import Data.Either (isLeft)
import qualified Data.ByteString as B
import qualified Data.Text as T
import qualified Data.Text.Encoding as TE
import qualified Data.Text.IO as TIO
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial (parseCatalog)
import LatineLege.Build.Flexions
import LatineLege.Build.Hash (sha256)
import qualified LatineLege.Build.JSON as J

assert :: String -> Bool -> IO ()
assert label ok = unless ok (ioError (userError ("FlexionsTest: " ++ label)))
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
set :: T.Text -> J.Value -> J.Value -> J.Value
set key value (J.Object fs) = J.Object ((key,value):filter ((/=key) . fst) fs)
set _ _ _ = error "Expected object"
mapArray :: ([J.Value] -> [J.Value]) -> J.Value -> J.Value
mapArray f = J.Array . f . arr
members :: J.Value -> [(T.Text,J.Value)]
members (J.Object fs) = fs
members _ = error "Expected object"
modify :: T.Text -> (J.Value -> J.Value) -> J.Value -> J.Value
modify key f v = set key (f (field key v)) v
at :: Int -> (J.Value -> J.Value) -> J.Value -> J.Value
at n f (J.Array xs) = J.Array [if i == n then f x else x | (i,x) <- zip [0..] xs]
at _ _ _ = error "Expected array"
reference :: Int -> Int -> T.Text -> J.Value
reference verse word surface = J.Object [("book",J.String "Genesis"),("chapter",num 1),("verse",num verse),("word",num word),("surface",J.String surface)]
form :: T.Text -> J.Value
form k = J.Object [("key",J.String k),("label",J.String k),("analysis",J.String "editorial")]
fingerprint :: T.Text
fingerprint = T.replicate 64 "a"

runFlexionsTests :: IO ()
runFlexionsTests = do
  let verse = "In princípio creávit Deus cælum, et terram."
      contents = "1\t1\t" <> verse <> "\n1\t2\t[creáta] príncipi terrǽque. inque\n1\t3\tIn, in Creavítque terram!\n"
      ids = ["in","principium","creo","deus","caelum","et","terra"]
      keys = ["in","principio","creavit","deus","caelum","et","terram"]
      surfaces = T.words verse
      entry i eid key surface = J.Object
        [("id",J.String eid),("word",num i),("surface",J.String surface),("title",J.String "title"),("paragraphs",J.Array [J.String "context"])
        ,("forms",J.Array (map form (key : case eid of "principium" -> ["principi"]; "creo" -> ["creata","creare"]; "terra" -> ["terrae"]; _ -> [])))
        ,("clitics",J.Object (case eid of "creo" -> [("creavitque",J.String "creavit")]; "terra" -> [("terraeque",J.String "terrae")]; _ -> []))
        ,("exclusions",J.Array (if eid == "principium" then [J.Object [("key",J.String "principi"),("reason",J.String "homograph"),("references",J.Array [reference 2 2 "príncipi"])]] else []))
        ,("examples",J.Array [set "explanation" (J.String "context") (reference 1 i surface)])
        ,("sources",J.Array [J.String "source"])]
      review = set "analysis" (J.String "neutro plural") (reference 2 1 "[creáta]")
      editorial = J.Object [("schema_version",num 1),("id",J.String "genesis-1-1-flexoes"),("verse",J.String verse),("method",J.Array [J.String "explicit inventories"])
        ,("entries",J.Array [entry i eid key s | (i,(eid,key,s)) <- zip [1..] (zip3 ids keys surfaces)])
        ,("context_reviews",J.Object [("creata",J.Array [review])])]
      sources = J.Object [("sources",J.Array [J.Object [("id",J.String "source")]])]
  corpus <- expect (parseCorpus [("Genesis","Genesis")] [("Genesis",contents)])
  let manifest = [("Genesis",fingerprint,TE.encodeUtf8 contents & B.length)]
      (&) x f = f x
      build d = buildFlexions corpus manifest fingerprint d sources
      changeEntry i = modify "entries" . at i
      changeReviews = modify "context_reviews" . modify "creata"
      bad label f = assert label (isLeft (build (f editorial)))
  report <- expect (build editorial)
  let entries = arr (field "entries" report)
      inForm = arr (field "forms" (entries !! 0)) !! 0
      creoForms = arr (field "forms" (entries !! 2))
      terraForms = arr (field "forms" (entries !! 6))
  assert "explicit -que only; inque not inferred" (field "count" inForm == num 3)
  assert "case and punctuation first seen" (map (field "spelling") (arr (field "spellings" inForm)) == map J.String ["In","in"] && field "surface" (field "first" (arr (field "spellings" inForm) !! 0)) == J.String "In")
  assert "exact sample full verse" (field "text" (arr (field "examples" (entries !! 4)) !! 0) == J.String verse)
  assert "bracket split" (field "bracket_count" (creoForms !! 1) == num 1 && field "outside_brackets" (creoForms !! 1) == num 0)
  assert "zero is explicit, not null" (field "count" (creoForms !! 2) == num 0 && field "spellings" (creoForms !! 2) == J.Array [])
  assert "accented ligature retained" (field "spelling" (arr (field "spellings" (terraForms !! 1)) !! 0) == J.String "terrǽque")
  assert "homograph excluded" (field "excluded_count" (arr (field "forms" (entries !! 1)) !! 1) == num 1)
  mapM_ invariant entries
  bad "missing creata review" (changeReviews (const (J.Array [])))
  bad "extra creata review" (changeReviews (mapArray (++ [set "word" (num 2) review])))
  bad "duplicate review" (changeReviews (mapArray (\xs -> xs++xs)))
  bad "unknown analysis" (changeReviews (at 0 (set "analysis" (J.String "masculino"))))
  bad "wrong exclusion surface" (changeEntry 1 (modify "exclusions" (at 0 (modify "references" (at 0 (set "surface" (J.String "principi")))))))
  bad "exclusion outside corpus" (changeEntry 1 (modify "exclusions" (at 0 (modify "references" (at 0 (set "verse" (num 99)))))))
  bad "duplicate exclusion" (changeEntry 1 (modify "exclusions" (at 0 (modify "references" (mapArray (\xs -> xs++xs))))))
  bad "fake clitic" (changeEntry 4 (set "clitics" (J.Object [("caelique",J.String "caelum")])) )
  bad "duplicate form" (changeEntry 0 (modify "forms" (mapArray (\xs -> xs++xs))))
  bad "overlapping membership" (changeEntry 1 (modify "forms" (mapArray (form "in":))))
  bad "unsupported source" (changeEntry 0 (set "sources" (J.Array [J.String "unknown"])))
  bad "source invalid type" (changeEntry 0 (set "sources" (J.Array [J.Null])))
  bad "inexact opening verse" (set "verse" (J.String (verse <> " ")))
  bad "inexact example" (changeEntry 0 (modify "examples" (at 0 (set "surface" (J.String "in")))))
  bad "unknown editorial field" (set "count" (num 100))
  bad "duplicate JSON key via public constructor" (\v -> J.Object (("id",J.String "genesis-1-1-flexoes"):members v))
  assert "wrong manifest order/id" (isLeft (buildFlexions corpus [("Other",fingerprint,1)] fingerprint editorial sources))
  realTests
  putStrLn "FlexionsTest: synthetic validation and full real JSON parity passed"
  where
    invariant e = do
      let forms = arr (field "forms" e)
      mapM_ (\r -> do
        assert "count partition free/que" (integer (field "count" r) == integer (field "free_count" r) + integer (field "enclitic_count" r))
        assert "count partition brackets" (integer (field "count" r) == integer (field "bracket_count" r) + integer (field "outside_brackets" r))
        assert "spelling partition" (integer (field "count" r) == sum (map (integer . field "count") (arr (field "spellings" r))))) forms
      assert "entry sums" (integer (field "count" e) == sum (map (integer . field "count") forms))
    integer (J.Number t) = read (T.unpack t) :: Int
    integer _ = error "Expected integer"

realTests :: IO ()
realTests = do
  probe <- try (TIO.readFile "editorial/livros.tsv") :: IO (Either IOException T.Text)
  (root,catalog) <- case probe of
    Right t -> pure ("",t)
    Left _ -> do
      t <- TIO.readFile "../editorial/livros.tsv"
      pure ("../",t)
  metadata <- expect (parseCatalog catalog)
  bodies <- forM metadata $ \(bid,_) -> do
    bytes <- B.readFile (root ++ "corpus/vulgate/" ++ T.unpack bid ++ ".txt")
    pure (bid,bytes)
  corpus <- expect (parseCorpus metadata [(bid,TE.decodeUtf8 bytes) | (bid,bytes) <- bodies])
  bytes <- B.readFile (root ++ "editorial/adendos/genesis-1-1-flexoes.json")
  editorial <- expect (J.parseJSON (TE.decodeUtf8 bytes))
  sources <- TIO.readFile (root ++ "documental/adendos/genesis-etimologias-fontes.json") >>= expect . J.parseJSON
  let manifest = [(bid,T.pack (sha256 body),B.length body) | (bid,body) <- bodies]
  report <- expect (buildFlexions corpus manifest (T.pack (sha256 bytes)) editorial sources)
  legacy <- TIO.readFile (root ++ "data/adendos/genesis-1-1-flexoes-contagens.json") >>= expect . J.parseJSON
  assert "entire real JSON semantic parity (all arrays stable)" (J.renderJSON report == J.renderJSON legacy)
  assert "real total" (field "total" report == num 83025)
  assert "all 15 reviews and readings" (length (arr (field "creata" (field "context_reviews" report))) == 15 && field "creata_counts" (field "context_reviews" report) == J.Object [("feminino singular",num 5),("neutro plural",num 10)])
