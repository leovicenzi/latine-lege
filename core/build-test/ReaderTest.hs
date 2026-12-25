{-# LANGUAGE OverloadedStrings #-}
module ReaderTest (runReaderTests) where

import Control.Monad (forM, unless)
import qualified Data.ByteString as BS
import Data.Either (isLeft)
import Data.List (sort)
import qualified Data.Text as T
import qualified Data.Text.Encoding as TE
import qualified Data.Text.IO as TIO
import System.Directory (listDirectory)
import LatineLege.Build.ChapterGuide (assembleGuide, verseAddresses)
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial
import LatineLege.Build.Frequency (buildReport)
import LatineLege.Build.Hash (sha256)
import LatineLege.Build.Indices (buildIndexes, globalFrequency)
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Reader

assert :: String -> Bool -> IO ()
assert label ok = unless ok (ioError (userError ("ReaderTest: " ++ label)))
expect :: Either String a -> IO a
expect = either (ioError . userError) pure
jsonFile :: FilePath -> IO J.Value
jsonFile path = TIO.readFile path >>= expect . J.parseJSON
field :: T.Text -> J.Value -> Either String J.Value
field key (J.Object fs) = required fs key
field _ _ = Left "Expected object in reader test"

-- Compare the COMPLETE surrounding HTML, not selected DOM nodes. Only object
-- member order within the embedded JSON is allowed to differ; arrays retain
-- their order and the entire decoded bootstrap must be equal.
splitBootstrap :: T.Text -> Either String (T.Text,J.Value,T.Text)
splitBootstrap html = do
  let marker = "<script id=\"bootstrap\" type=\"application/json\">"
      (before,start) = T.breakOn marker html
      (payload,after) = T.breakOn "</script>" (T.drop (T.length marker) start)
  unless (not (T.null start) && not (T.null after)) (Left "Missing bootstrap script")
  value <- J.parseJSON payload
  pure (before <> marker,value,after)

reverseObjects :: J.Value -> J.Value
reverseObjects (J.Object fs) = J.Object (reverse [(k,reverseObjects v) | (k,v) <- fs])
reverseObjects (J.Array xs) = J.Array (map reverseObjects xs)
reverseObjects scalar = scalar

runReaderTests :: IO ()
runReaderTests = do
  metadata <- TIO.readFile "editorial/livros.tsv" >>= expect . parseCatalog
  contents <- forM metadata $ \(bid,_) -> do
    text <- TIO.readFile ("corpus/vulgate/" ++ T.unpack bid ++ ".txt")
    pure (bid,text)
  corpus <- expect (parseCorpus metadata contents)
  readingJSON <- jsonFile "editorial/leituras.json"
  readings <- expect (parseReadings readingJSON)
  lessonFiles <- sort . filter (T.isSuffixOf ".json" . T.pack) <$> listDirectory "editorial/licoes"
  lessonJSON <- mapM (jsonFile . ("editorial/licoes/" ++)) lessonFiles
  lessons <- expect (parseLessons lessonJSON)
  validated <- expect (validateLessons corpus readings lessons)
  template <- TIO.readFile "templates/index.html"
  golden <- TIO.readFile "index.html"
  (goldBefore,goldBoot,goldAfter) <- expect (splitBootstrap golden)
  let (grammarStart,grammarRest) = T.breakOn "<section id=\"grammar-dashboard\"" golden
      (grammarBody,grammarEnd) = T.breakOn "</section>" grammarRest
      grammar = grammarBody <> "</section>"
  assert "grammar fixture present" (not (T.null grammarStart) && not (T.null grammarEnd))
  familyBytes <- BS.readFile "editorial/familias.json"
  families <- expect (TE.decodeUtf8' familyBytes `eitherDecode` J.parseJSON)
  indexes <- expect (buildIndexes corpus (T.pack (sha256 familyBytes)) families)
  scope <- expect (field "scope" readingJSON >>= asText)
  report <- expect (buildReport corpus scope readings)
  let frequency = globalFrequency corpus
      freshFrequencyJS = "window.LatineLegeCorpusFrequency = " <> J.jsJSON frequency <> ";\n"
  paths <- expect (assetReferences template)
  hashes <- forM paths $ \path -> do
    hash <- if path == "assets/corpus-frequency.js"
      then pure (sha256 (TE.encodeUtf8 freshFrequencyJS))
      else sha256 <$> BS.readFile (T.unpack path)
    pure (path,T.pack hash)
  guideInputs <- mapM jsonFile
    ["editorial/gramatica-contextual.json","editorial/adendos/genesis-etimologias.json","editorial/adendos/genesis-1-3-etimologias.json"
    ,"editorial/apoio-gn-1/arvores-gn-1.json","editorial/apoio-gn-1/construcoes-gn-1-7.json","editorial/apoio-gn-1/capitulo-gn-1.json"]
  guide@(Guide rows trees _) <- case guideInputs of
    [inventory,base,extension,treeData,early,later] -> do
      assert "missing guide verse rejected" (isLeft (assembleGuide corpus readings validated inventory base extension treeData early (J.Array [])))
      let verses = [v | b <- corpusBooks corpus, bookId b == "Genesis", v <- bookVerses b, verseChapter v == 1]
          checkExtra surface addresses = verseAddresses verses readings inventory (J.Object [("et",J.Object
            [("occurrences",J.Array [J.Array [J.String surface,J.String "Conjunção",J.Array addresses]])])])
          address i = J.Array [J.Number "8",J.Number i]
      assert "extra address matches a reviewed surface" (not (isLeft (checkExtra "et" [address "5"])))
      assert "extra address preserves case" (isLeft (checkExtra "Et" [address "5"]))
      assert "extra address cannot overwrite grammar" (isLeft (checkExtra "Deus" [address "2"]))
      assert "extra address cannot repeat" (isLeft (checkExtra "et" [address "5",address "5"]))
      assert "extra address cannot be zero" (isLeft (checkExtra "et" [address "0"]))
      let mutateTree old new = do
            let original = J.renderJSON treeData
                changed = T.replace old new original
            assert "tree mutation changed fixture" (original /= changed)
            altered <- expect (J.parseJSON changed)
            assert ("invalid tree mutation rejected: " ++ T.unpack old) (isLeft (assembleGuide corpus readings validated inventory base extension altered early later))
      mutateTree "[3,6,\"facta\"" "[3,7,\"facta\""
      mutateTree "[3,4,\"lux.\"" "[3,8,\"lux.\""
      let changePeers ids = mutateTree "para o céu e para a terra.\",[5,7]" ("para o céu e para a terra.\"," <> ids)
      mapM_ changePeers ["[]","[0]","[8]","[6]","[5,5]","[\"5\"]","[5],[7]"]
      mutateTree "[19,20,21,22]" "[0,20,21,22]"
      mutateTree "\"contrast\":\"semen\"" "\"contrast\":\" \""
      mutateTree "\"suffix\":\"-oso\"" "\"suffix\":\"-\""
      let badPrefix = mutateTree "\"prefix\":\"des-\""
      mapM_ badPrefix ["\"prefix\":\"-\"","\"prefix\":\"des\"","\"prefix\":\"-des\"","\"prefix\":\"des -\""
                     ,"\"prefix\":\"des-\",\"suffix\":\"-er\"","\"prefix\":\"des-\",\"component\":\"des\""]
      mutateTree "\"loan\":[\"en\",\"genre\"" "\"prefix\":\"des-\",\"loan\":[\"en\",\"genre\""
      mutateTree "\"component\":\"ce\"" "\"component\":\" \""
      mutateTree "\"component\":\"ce\"" "\"component\":\"-ce\""
      mutateTree "\"component\":\"ce\"" "\"component\":\"ce\",\"suffix\":\"-ce\""
      mutateTree "\"derived\":[\"ro\",\"căci\"" "\"derived\":[\"it\",\"căci\""
      mutateTree "\"loan\":[\"en\",\"genre\"" "\"component\":\"ce\",\"loan\":[\"en\",\"genre\""
      mutateTree "\"derived\":[\"pt\",\"lenhoso\"" "\"derived\":[\"fr\",\"lenhoso\""
      mutateTree "\"derived\":[\"pt\",\"lenhoso\"" "\"derived\":[\"pt\",\"lenho\""
      mutateTree "\"loan\":[\"en\",\"genre\"" "\"loan\":[\"fr\",\"genre\""
      mutateTree "\"pequeno sino\"]" "\"pequeno sino\",[\"sino\"]]"
      -- Count both selectable terms of a pair, not just its stem.
      mutateTree "[\"it\",\"legno\",\"madeira\"]" "[\"it\",\"legno\",\"madeira\"],[\"pt\",\"x\",\"extra\"]"
      expect (assembleGuide corpus readings validated inventory base extension treeData early later)
    _ -> ioError (userError "ReaderTest: guide fixtures missing")
  assert "31 guide rows, all 538 positions addressed" (either (const False) ((==31) . length) (asArray rows)
    && T.count "<figure" trees == 538 && not ("<template></template>" `T.isInfixOf` trees))
  assert "every occurrence has a local focus, with distinct water and light comparisons"
    (T.count "<p class=\"etym-focus\"" trees == 538
      && T.count "data-contrast=\"aqua\"" trees == 10 && T.count "data-contrast=\"lux\"" trees == 6)
  assert "directed readings for the 79 et and 16 in positions"
    (T.count "data-contrast=\"et\" data-read-with=" trees == 79
      && T.count "data-contrast=\"in\" data-read-with=" trees == 16)
  assert "sum and facio: 29 and 22 local readings, eight directed groups, six day-ending pairs"
    (T.count "Eram em latim também é plural?" trees == 29 && T.count "Por que faciéntem e depois fáciens?" trees == 22
      && T.count "data-contrast=\"ordem-realizacao\" data-read-with=" trees == 8
      && T.count "<strong>Passagem do dia · " trees == 12)
  assert "eleven relatives and eleven possessives; four juxta/secundum readings plus the prior pair"
    (T.count "data-contrast=\"qui\" data-read-with=" trees == 10
      && T.count "data-contrast=\"suus\"" trees == 11 && T.count "data-contrast=\"conforme\"" trees == 6
      && T.count "<strong lang=\"fr\">quibus</strong>" trees == 11
      && T.count "<strong lang=\"pt\">sui generis</strong>" trees == 11)
  assert "nine super readings, six purposes and three speech openings"
    (T.count "data-contrast=\"sub\" data-read-with=" trees == 9
      && T.count "data-contrast=\"ut\" data-read-with=" trees == 6
      && T.count "data-contrast=\"aio\" data-read-with=" trees == 3
      && T.count "data-path=\"dō ut dēs (lat.)\"" trees == 6
      && T.count "<b class=\"etym-link\">-ário</b><strong lang=\"pt\">adagiário</strong>" trees == 3)
  assert "Genesis 1:2 distinguishes the two void verbs, the two face loans and conjectural abyss intermediaries"
    (all (\route -> T.count ("data-path=\"" <> route <> "\"") trees == 1)
      ["vacuāre|ēvacuāre","facia","faccia","*abysmus","*abismus|abisme (fr. ant.)"]
      && T.count "<b class=\"etym-link\">-al</b><strong lang=\"pt\">abissal</strong>" trees == 1)
  assert "two orders and two names; derivation, prefixation and composition in Genesis 1:9–10"
    (T.count "data-contrast=\"aguas-seco\"" trees == 2
      && T.count "data-contrast=\"nomes\" data-read-with=" trees == 2
      && T.count "<b class=\"etym-link\" data-prefix>des-</b><strong lang=\"pt\">desaparecer</strong>" trees == 1
      && T.count "<b class=\"etym-link\">-ez</b><strong lang=\"pt\">aridez</strong>" trees == 2
      && T.count "<b class=\"etym-link\">+ tenant</b><strong lang=\"fr\">lieutenant</strong>" trees == 1)
  assert "itaque and itidem are Latin formations, not translations"
    (all (\word -> T.count ("<strong lang=\"la\">" <> word <> "</strong>") trees == 6) ["itaque","itidem"])
  assert "only the six conjunctions lead to the Romanian compound"
    (T.count "<b class=\"etym-link\">+ ce</b><strong lang=\"ro\">căci</strong>" trees == 6)
  assert "Italian numerals go through two distinct expressions with ac"
    (all (\word -> T.count ("data-path=\"decem ac " <> word <> "\"") trees == 4) ["septem","novem"])
  assert "both autem occurrences lead through a Latin phrase to Catalan and French"
    (T.count "<strong lang=\"ca\">tuàutem</strong>" trees == 2
      && T.count "<strong lang=\"fr\">tu autem</strong>" trees == 2
      && T.count "data-path=\"Tu autem… (lat.)\"" trees == 4)
  assert "Sardinian forms of the distributive remain parallel"
    (all (\word -> T.count ("<strong lang=\"sc\">" <> word <> "</strong>") trees == 1) ["uniskis","unukis"])
  let render = readerPageWithGuide (Just guide)
  page <- expect (render template corpus readings validated indexes frequency report grammar hashes)
  (before,boot,after) <- expect (splitBootstrap page)
  assert "all HTML outside bootstrap identical in bytes" (before == goldBefore && after == goldAfter)
  assert "complete bootstrap semantic equality, arrays ordered" (J.renderJSON boot == J.renderJSON goldBoot)
  assert "complete report preserved" =<< (pure . (== J.renderJSON report) . J.renderJSON =<< expect (field "report" boot))
  mapM_ (\reorder -> do
    reordered <- expect (render template corpus readings validated (reorder indexes)
      (reorder frequency) (reorder report) grammar hashes)
    assert "object-key-order independent reader" (reordered == page))
    [reverseObjects, either error id . J.parseJSON . J.renderJSON]
  prepared <- expect (preparedLessons readings lessons)
  assert "all metadata/reviews/merged annotations preserved" =<<
    (pure . (== J.renderJSON prepared) . J.renderJSON =<< expect (field "lessons" goldBoot))
  (first,remainingLessons,firstVerse,remainingValidated) <- case (lessons,validated) of
    (l:ls,(_,v):vs) -> pure (l,ls,v,vs)
    _ -> ioError (userError "ReaderTest: missing initial lesson")
  let injected = first {lessonIntro = "{{BOOTSTRAP}} <&\"'\x2028\x2029", lessonScene = "<p>{{UNKNOWN}}</p>"}
      changed = (injected,firstVerse) : remainingValidated
  injectedPage <- expect (render template corpus readings changed indexes frequency report grammar hashes)
  assert "single-pass substitution never interprets inserted markers"
    ("<p>{{UNKNOWN}}</p>" `T.isInfixOf` injectedPage && "{{BOOTSTRAP}} &lt;&amp;&quot;&#x27;" `T.isInfixOf` injectedPage)
  assert "JS-safe bootstrap escapes" ("\\u003c" `T.isInfixOf` injectedPage && "\\u2028" `T.isInfixOf` injectedPage && "\\u2029" `T.isInfixOf` injectedPage)
  assert "unknown marker rejected" (isLeft (render (template <> "{{UNKNOWN}}") corpus readings validated indexes frequency report grammar hashes))
  assert "unclosed marker rejected" (isLeft (render (template <> "{{BOOTSTRAP") corpus readings validated indexes frequency report grammar hashes))
  let newAsset = first {lessonScene = "<script src=\"assets/new.js\"></script>"}
  assert "new editorial asset must have fresh planned hash" (isLeft
    (render template corpus readings ((newAsset,firstVerse):remainingValidated) indexes frequency report grammar hashes))
  assert "surface mismatch rejected" (isLeft (preparedLessons readings (first {lessonWords=[]}:remainingLessons)))
  assert "metadata mismatch rejected" (isLeft (preparedLessons readings (first {lessonReference="wrong"}:remainingLessons)))
  assert "missing annotation rejected" (isLeft (preparedLessons (drop 1 readings) lessons))
  withoutPrimary <- expect (preparedLessons readings (first {lessonPrimaryReview=Nothing}:remainingLessons))
  firstWithoutPrimary <- expect (field (lessonId first) withoutPrimary)
  assert "absent primary_review is omitted, not null" (isLeft (field "primary_review" firstWithoutPrimary))
  let withPrimary = first {lessonPrimaryReview=case lessonReviews first of r:_ -> Just (reviewId r); [] -> Nothing}
  withPrimaryJSON <- expect (preparedLessons readings (withPrimary:remainingLessons))
  firstWithPrimary <- expect (field (lessonId first) withPrimaryJSON >>= field "primary_review" >>= asText)
  assert "explicit primary_review preserved" (Just firstWithPrimary == lessonPrimaryReview withPrimary)
  assert "token disagreement rejected" (isLeft (render template corpus readings validated indexes
    (J.Object [("tokens",J.Number "0")]) report grammar hashes))
  let freshIndexes = case indexes of
        J.Object fs -> J.Object (("schema_version",J.Number "999") : filter ((/= "schema_version") . fst) fs)
        other -> other
  freshPage <- expect (render template corpus readings validated freshIndexes frequency report grammar hashes)
  (_,freshBoot,_) <- expect (splitBootstrap freshPage)
  freshURL <- expect (field "indexes" freshBoot >>= field "src" >>= asText)
  assert "index URL hash comes from freshly serialized planned JS"
    (freshURL == "assets/indices-data.js?v=" <> T.pack (sha256 (TE.encodeUtf8
      ("window.LatineLegeIndexes = " <> J.jsJSON freshIndexes <> ";\n"))))
  assert "missing hash rejected" (isLeft (versionAssets [] "<script src=\"assets/a.js\"></script>"))
  assert "unsafe asset paths rejected" (isLeft (assetReferences "<script src=\"assets/../a.js\"></script>"))
  assert "duplicate asset hashes rejected" (isLeft (versionAssets [("assets/a.js",T.replicate 64 "0"),("assets/a.js",T.replicate 64 "0")] ""))
  discovered <- expect (assetReferences "<link href=\"assets/a.css\"><script src=\"assets/b.js?v=old\"></script><script src=\"assets/a.css\"></script>")
  assert "unique unversioned references only" (discovered == ["assets/a.css"])
  versioned <- expect (versionAssets [("assets/a.css",T.replicate 64 "0")]
    "<link href=\"assets/a.css\"><script src=\"assets/b.js?v=old\"></script>")
  assert "already versioned URLs untouched" (versioned == "<link href=\"assets/a.css?v=" <> T.replicate 64 "0" <> "\"><script src=\"assets/b.js?v=old\"></script>")
  assert "word buttons are zero-based, positions one-based, whole first chapter"
    ("data-token=\"0\" data-position=\"1\"" `T.isInfixOf` page && "id=\"verse-31\"" `T.isInfixOf` page)
  assert "initial review and library accessible"
    ("data-mark-construction=" `T.isInfixOf` supportHTML first True
      && not ("data-mark-construction=" `T.isInfixOf` supportHTML first False)
      && "adendos/genesis-1-1/index.html\" target=\"_blank\"" `T.isInfixOf` page)
  where
    eitherDecode decoded parse = case decoded of
      Left err -> Left (show err)
      Right text -> parse text
