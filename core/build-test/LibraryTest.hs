{-# LANGUAGE OverloadedStrings #-}
-- | IO lives in tests/caller only. Golden fragments isolate this renderer from
-- the independently ported etymology and fresh flexion calculation modules.
module LibraryTest (runLibraryTests) where

import Control.Monad (forM_, unless)
import qualified Data.ByteString as BS
import Data.Either (isLeft)
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.IO as TIO
import LatineLege.Build.Library
import LatineLege.Build.Corpus
import LatineLege.Build.Hash (sha256)
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Render (escapeHTML)
import LatineLege.Build.RenderSupport (arrayField, textField, stringsField)

assert :: String -> Bool -> IO ()
assert label ok = unless ok (ioError (userError ("LibraryTest: " ++ label)))

expect :: Either String a -> IO a
expect = either (ioError . userError) pure

load :: FilePath -> IO J.Value
load path = TIO.readFile path >>= expect . J.parseJSON

replace :: Text -> J.Value -> J.Value -> J.Value
replace key value (J.Object fields) = J.Object ((key,value):filter ((/=key) . fst) fields)
replace _ _ value = value

modify :: Text -> (J.Value -> J.Value) -> J.Value -> J.Value
modify key f (J.Object fields) = J.Object [(k,if k==key then f value else value) | (k,value) <- fields]
modify _ _ value = value

at :: Int -> (J.Value -> J.Value) -> J.Value -> J.Value
at index f (J.Array values) = J.Array [if i==index then f value else value | (i,value) <- zip [0..] values]
at _ _ value = value

reverseObjects :: J.Value -> J.Value
reverseObjects (J.Object fields) = J.Object (reverse [(k,reverseObjects v) | (k,v) <- fields])
reverseObjects (J.Array values) = J.Array (map reverseObjects values)
reverseObjects value = value

section :: Text -> Text -> Either String Text
section ident page = do
  let marker = "<section id=\"" <> ident <> "\">"
      (_,start) = T.breakOn marker page
      (body,end) = T.breakOn "</section>" start
  if T.null start || T.null end then Left "missing golden section" else Right (body <> "</section>")

runLibraryTests :: IO ()
runLibraryTests = do
  corpusText <- TIO.readFile "corpus/vulgate/Genesis.txt"
  Corpus books <- expect (parseCorpus [("Genesis","Gênesis")] [("Genesis",corpusText)])
  verses <- case books of
    [book] -> pure (bookVerses book)
    _ -> ioError (userError "unexpected corpus book")
  hashes <- traverse (\name -> do
    bytes <- BS.readFile ("assets/" ++ T.unpack name)
    pure (name,T.pack (sha256 bytes))) ["style.css","adendo.css","adendo.js"]
  expansion <- (,,) <$> load "editorial/adendos/genesis-1-1-medieval.json"
    <*> load "documental/adendos/genesis-1-1-medieval-fontes.json"
    <*> load "documental/adendos/genesis-1-1-medieval-consultas.json"
  forM_ [1..3 :: Int] $ \number -> do
    let slug = "genesis-1-" <> T.pack (show number)
        path layer suffix = layer ++ "/adendos/" ++ T.unpack slug ++ suffix
        extra = if number == 1 then Just expansion else Nothing
    verse <- case [verseText v | v <- verses, verseChapter v == 1, verseNumber v == number] of
      [text] -> pure text
      _ -> ioError (userError "missing corpus verse")
    dat <- load (path "editorial" ".json")
    audit <- load (path "documental" "-consultas.json")
    lesson <- load ("editorial/licoes/Genesis-1-" ++ show number ++ ".json")
    matos <- expect (textField lesson "translation")
    golden <- TIO.readFile ("adendos/" ++ T.unpack slug ++ "/index.html")
    template <- TIO.readFile (if number == 1 then "templates/adendo-genesis.html" else "templates/adendo-" ++ T.unpack slug ++ ".html")
    etymology <- expect (section "etimologia" golden)
    flexion <- if number == 1 then expect (section "flexoes" golden) else pure ""
    let prepare d a x = prepareLibrary slug verse matos d a x
        render lib = renderLibrary lib etymology flexion template hashes
        reject label d a x = assert (T.unpack slug ++ ": " ++ label) (isLeft (prepare d a x))
    library <- expect (prepare dat audit extra)
    actual <- expect (render library)
    assert (T.unpack slug ++ ": whole page byte parity") (actual == golden)
    forM_ [reverseObjects, id] $ \reorder -> do
      let reorderedExtra = fmap (\(x,s,a) -> (reorder x,reorder s,reorder a)) extra
      reordered <- expect (prepare (reorder dat) (reorder audit) reorderedExtra)
      output <- expect (render reordered)
      assert "JSON object order does not alter page bytes" (output == golden)
      assert "merged JSON content independent of object order"
        (J.renderJSON (libraryData reordered) == J.renderJSON (libraryData library)
          && J.renderJSON (libraryAudit reordered) == J.renderJSON (libraryAudit library))
    -- Every source paragraph, including accent/ligature-bearing quotations and
    -- editorial Unicode, must survive escaping without normalization.
    forM_ ["comments","receptions"] $ \key -> do
      rows <- expect (arrayField (libraryData library) key)
      forM_ rows $ \row -> do
        paras <- expect (stringsField row "paragraphs")
        forM_ paras $ \paragraph -> assert "exact source paragraph preserved"
          (("<p>" <> escapeHTML paragraph <> "</p>") `T.isInfixOf` actual)
    let first key f = modify key (at 0 f) dat
        second key f = modify key (at 1 f) dat
    reject "unknown slug" (replace "id" (J.String "other") dat) audit extra
    reject "schema" (replace "schema_version" (J.Number "2") dat) audit extra
    reject "audit schema" dat (replace "schema_version" (J.Number "2") audit) extra
    reject "exact verse, no normalization" (replace "verse" (J.String (verse <> " ")) dat) audit extra
    reject "malformed words" (replace "words" J.Null dat) audit extra
    reject "word order/coverage" (first "words" (replace "word" (J.Number "2"))) audit extra
    reject "unsafe ID" (first "sources" (replace "id" (J.String "bad\""))) audit extra
    sourceRows <- expect (arrayField dat "sources")
    sourceID <- case sourceRows of
      row:_ -> expect (textField row "id")
      _ -> ioError (userError "missing sources")
    reject "duplicate ID" (second "sources" (replace "id" (J.String sourceID))) audit extra
    reject "missing source reference" (first "words" (replace "sources" (J.Array []))) audit extra
    reject "unknown source reference" (first "words" (replace "sources" (J.Array [J.String "unknown"]))) audit extra
    reject "unknown word comment" (first "words" (replace "comments" (J.Array [J.String "unknown"]))) audit extra
    reject "fragment not exact substring" (first "words" (replace "examples" (J.Array [J.Array [J.String "jogo",J.String "THIS IS NOT THE VERSE"]]))) audit extra
    reject "malformed example pair" (first "words" (replace "examples" (J.Array [J.Array [J.String "jogo"]]))) audit extra
    reject "quotation language" (first "editions" (replace "language" (J.String "xx"))) audit extra
    reject "edition length" (first "editions" (replace "quote" (J.String (T.replicate 251 "a")))) audit extra
    reject "comment quotation limit" (first "comments" (replace "quote" (J.String (T.replicate 251 "a")))) audit extra
    reject "comment paragraphs type" (first "comments" (replace "paragraphs" (J.String "not an array"))) audit extra
    reject "comment paragraphs empty" (first "comments" (replace "paragraphs" (J.Array []))) audit extra
    reject "exercise answer" (first "exercises" (replace "answer" (J.String ""))) audit extra
    reject "source metadata" (first "sources" (replace "supports" (J.String ""))) audit extra
    -- All externally consulted sources must agree with the historical audit.
    let damageConsulted key value = modify "sources" (mapArray (\row ->
          if textField row "status" == Right "consultada" then replace key value row else row)) dat
    reject "source URL scheme" (damageConsulted "url" (J.String "http://example.test")) audit extra
    reject "source SHA length" (damageConsulted "sha256" (J.String "short")) audit extra
    reject "source SHA must match audit" (damageConsulted "sha256" (J.String (T.replicate 64 "0"))) audit extra
    reject "source URL must match audit" (damageConsulted "url" (J.String "https://example.test")) audit extra
    reject "HTTP200 audit required" dat (modify "attempts" (mapArray (replace "status" (J.Number "404"))) audit) extra
    reject "audit usage required" dat (modify "attempts" (mapArray (replace "assessment" (J.String "not used"))) audit) extra
    assert "unreplaced marker is an error" (isLeft (renderLibrary library etymology flexion "{{UNKNOWN}}" hashes))
    optionalAssets <- expect (renderLibrary library etymology flexion template [])
    assert "assets optional and offline" ("../../assets/style.css\"" `T.isInfixOf` optionalAssets)
    prefixedAssets <- expect (renderLibrary library etymology flexion template [("../../assets/" <> name,digest) | (name,digest) <- hashes])
    assert "prefixed asset paths" (prefixedAssets == actual)
    if number /= 1 then reject "expansion only allowed for first verse" dat audit (Just expansion)
      else do
        reject "first verse expansion mandatory" dat audit Nothing
        let (x,s,a) = expansion
            badX label f = reject label dat audit (Just (f x,s,a))
        badX "expansion source_file exact" (replace "source_file" (J.String "other.json"))
        badX "expansion schema" (replace "schema_version" (J.Number "2"))
        reject "sources expansion schema" dat audit (Just (x,replace "schema_version" (J.Number "2") s,a))
        reject "audit expansion schema" dat audit (Just (x,s,replace "schema_version" (J.Number "2") a))
        badX "missing anchor" (modify "timeline_insertions" (at 0 (replace "before" (J.String "not a date"))))
        badX "word update order" (modify "word_updates" (at 0 (replace "word" (J.Number "2"))))
        badX "word update length" (modify "word_updates" (mapArray id . dropLast))
        milestones <- expect (arrayField dat "milestones")
        case milestones of
          row:_ -> do
            before <- expect (textField row "date")
            let ambiguousData = replace "milestones" (J.Array (row:milestones)) dat
                anchored = modify "timeline_insertions" (at 0 (replace "before" (J.String before))) x
            reject "ambiguous anchor" ambiguousData audit (Just (anchored,s,a))
          _ -> ioError (userError "missing milestones")
  putStrLn "LibraryTest: three complete pages, source paragraphs, object order and invalid mutations passed"
  where
    mapArray f (J.Array rows) = J.Array (map f rows)
    mapArray _ other = other
    dropLast (J.Array rows) = J.Array (take (length rows - 1) rows)
    dropLast other = other
