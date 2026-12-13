{-# LANGUAGE OverloadedStrings #-}
module EtymologyTest (runEtymologyTests) where

import Control.Monad (forM_, unless)
import Data.Either (isLeft)
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.IO as TIO
import LatineLege.Build.Etymology
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.RenderSupport (field, textField, arrayField)

assert :: String -> Bool -> IO ()
assert label ok = unless ok (ioError (userError ("EtymologyTest: " ++ label)))

expect :: Either String a -> IO a
expect = either (ioError . userError) pure

readJSON :: FilePath -> IO J.Value
readJSON path = TIO.readFile path >>= expect . J.parseJSON

replace :: Text -> J.Value -> J.Value -> J.Value
replace key value (J.Object pairs) = J.Object [(k,if k == key then value else v) | (k,v) <- pairs]
replace _ _ scalar = scalar

at :: Text -> (J.Value -> J.Value) -> J.Value -> J.Value
at key f (J.Object pairs) = J.Object [(k,if k == key then f v else v) | (k,v) <- pairs]
at _ _ scalar = scalar

first :: (J.Value -> J.Value) -> J.Value -> J.Value
first f (J.Array (x:xs)) = J.Array (f x:xs)
first _ scalar = scalar

reverseObjects :: J.Value -> J.Value
reverseObjects (J.Object pairs) = J.Object (reverse [(k,reverseObjects v) | (k,v) <- pairs])
reverseObjects (J.Array values) = J.Array (map reverseObjects values)
reverseObjects scalar = scalar

section :: Text -> Either String Text
section page = case T.breakOn "<section id=\"etimologia\">" page of
  (_,rest) | T.null rest -> Left "missing etymology section"
  (_,rest) -> case T.breakOn "</section>" rest of
    (_,end) | T.null end -> Left "missing etymology section end"
    (body,_) -> Right (body <> "</section>")

runEtymologyTests :: IO ()
runEtymologyTests = do
  dat <- readJSON "editorial/adendos/genesis-etimologias.json"
  sources <- readJSON "documental/adendos/genesis-etimologias-fontes.json"
  audit <- readJSON "documental/adendos/genesis-etimologias-consultas.json"
  extra <- readJSON "editorial/adendos/genesis-1-3-etimologias.json"
  extraSources <- readJSON "documental/adendos/genesis-1-3-etimologias-fontes.json"
  extraAudit <- readJSON "documental/adendos/genesis-1-3-etimologias-consultas.json"
  let extension = (extra,extraSources,extraAudit)
  forM_ ["genesis-1-1","genesis-1-2","genesis-1-3"] $ \slug -> do
    let third = slug == "genesis-1-3"
        verseData = if third then extra else dat
        ext = if third then Just extension else Nothing
    verse <- expect (field verseData "verses" >>= (`field` slug) >>= (`textField` "verse"))
    model <- expect (prepareEtymology slug verse dat sources audit ext)
    actual <- expect (renderEtymology model)
    page <- TIO.readFile ("adendos/" ++ T.unpack slug ++ "/index.html")
    existing <- expect (section page)
    assert (T.unpack slug ++ " literal full-section parity") (actual == existing)
    -- Maps are compatibility objects; arrays (including attempts) retain order.
    assert "entry/source accessors are object maps" (isObject (etymologyEntries model) && isObject (etymologySources model))
    baseAttempts <- expect (arrayField audit "attempts")
    moreAttempts <- if third then expect (arrayField extraAudit "attempts") else pure []
    mergedAttempts <- expect (arrayField (etymologyAudit model) "attempts")
    assert "audit array order preserved" (mergedAttempts == baseAttempts ++ moreAttempts)
    baseEntries <- expect (arrayField dat "entries")
    extraEntries <- if third then expect (arrayField extra "entries") else pure []
    mergedEntries <- expect (arrayField (etymologyData model) "entries")
    assert "extension entry array append order preserved" (mergedEntries == baseEntries ++ extraEntries)
    forM_ [reverseObjects, canonical] $ \reorder -> do
      let reorderedExtension = fmap (\(a,b,c) -> (reorder a,reorder b,reorder c)) ext
      reordered <- expect (prepareEtymology slug verse (reorder dat) (reorder sources) (reorder audit) reorderedExtension)
      rendered <- expect (renderEtymology reordered)
      assert "all JSON object orders irrelevant" (rendered == actual)
      assert "compatibility data semantic equality" (J.renderJSON (etymologyData model) == J.renderJSON (etymologyData reordered))
    assert "corpus quote must match exactly" (isLeft (prepareEtymology slug (verse <> " ") dat sources audit ext))
  verse <- expect (field dat "verses" >>= (`field` "genesis-1-1") >>= (`textField` "verse"))
  let prepare d s a = prepareEtymology "genesis-1-1" verse d s a Nothing
      rejected label d s a = assert label (isLeft (prepare d s a))
      entryChange = at "entries" . first
      relativeChange f = entryChange (at "relatives" (first f))
      wordChange f = at "verses" (at "genesis-1-1" (at "words" (first f)))
      sourceChange = at "sources" . first
      auditChange = at "attempts" . first
      str = J.String
  forM_ [J.Boolean True,J.Number "2",J.Null] $ \bad -> do
    rejected "strict data schema" (replace "schema_version" bad dat) sources audit
    rejected "strict source schema" dat (replace "schema_version" bad sources) audit
    rejected "strict audit schema" dat sources (replace "schema_version" bad audit)
  forM_ ["","bad_id","é","unsafe\"","a/b"] $ \bad -> do
    rejected "safe entry IDs" (entryChange (replace "id" (str bad)) dat) sources audit
    rejected "safe source IDs" dat (sourceChange (replace "id" (str bad)) sources) audit
    rejected "safe audit IDs" dat sources (auditChange (replace "id" (str bad)) audit)
  forM_ ["entries","sources","attempts"] $ \key -> do
    let duplicate (J.Array (x:xs)) = J.Array (x:x:xs)
        duplicate scalar = scalar
    case key of
      "entries" -> rejected "duplicate entries" (at key duplicate dat) sources audit
      "sources" -> rejected "duplicate sources" dat (at key duplicate sources) audit
      _ -> rejected "duplicate audit" dat sources (at key duplicate audit)
  forM_ ["lemma","formation","history","warnings","relatives","sources"] $ \key ->
    rejected ("entry completeness: " ++ T.unpack key) (entryChange (replace key J.Null) dat) sources audit
  forM_ ["formation","history","warnings"] $ \key ->
    rejected "paragraph must be nonempty string" (entryChange (replace key (J.Array [str ""])) dat) sources audit
  forM_ [("language",str "xx"),("relation",str "inventada"),("term",str ""),("via",str ""),("certainty",str ""),
         ("sources",J.Array [str "missing"])] $ \(key,bad) ->
    rejected "relative classifications and evidence" (relativeChange (replace key bad) dat) sources audit
  -- Add a valid but unreferenced source; a matching audit alone cannot make it used.
  sourceRows <- expect (arrayField sources "sources")
  attemptRows <- expect (arrayField audit "attempts")
  case (sourceRows,attemptRows) of
    (s:_,a:_) -> rejected "all sources must be used" dat
      (replace "sources" (J.Array (sourceRows ++ [replace "id" (str "unused-test") s])) sources)
      (replace "attempts" (J.Array (attemptRows ++ [replace "id" (str "unused-test") a])) audit)
    _ -> ioError (userError "missing test sources/audit")
  rejected "unknown entry reference" (wordChange (replace "entry" (str "missing")) dat) sources audit
  forM_ [("word",J.Boolean True),("word",J.Number "0"),("surface",str "in"),("form",str ""),("return_to",str "")] $ \(key,bad) ->
    rejected "exact coverage and contextual payload" (wordChange (replace key bad) dat) sources audit
  forM_ [("url",str "http://example.test"),("sha256",str "short"),("title",str ""),("kind",str ""),("supports",str ""),("accessed_at",str "")] $ \(key,bad) ->
    rejected "source metadata" dat (sourceChange (replace key bad) sources) audit
  forM_ [("status",J.Boolean True),("status",J.Number "403"),("assessment",str "obtida"),("url",str "https://different.test"),("sha256",str (T.replicate 64 "0"))] $ \(key,bad) ->
    rejected "used source audit exact match" dat sources (auditChange (replace key bad) audit)
  rejected "missing entry sources" (entryChange (replace "sources" (J.Array [])) dat) sources audit
  -- wpt-em is globally valid and used by the first relative, but ls-in alone
  -- on its parent must not implicitly authorize that relative's evidence.
  let absentParent = entryChange (replace "sources" (J.Array [str "ls-in"])) dat
  rejected "comparison sources must belong to entry" absentParent sources audit
  duplicateVerses <- expect (field dat "verses")
  assert "extension duplicate verse" (isLeft (prepareEtymology "genesis-1-1" verse dat sources audit
    (Just (replace "verses" duplicateVerses extra,extraSources,extraAudit))))
  forM_ [(replace "schema_version" (J.Boolean True) extra,extraSources,extraAudit),
         (extra,replace "schema_version" (J.Boolean True) extraSources,extraAudit),
         (extra,extraSources,replace "schema_version" (J.Boolean True) extraAudit)] $ \badExtension ->
    assert "extension schemas are strict" (isLeft (prepareEtymology "genesis-1-1" verse dat sources audit (Just badExtension)))
  forM_ [(at "entries" (first (replace "id" (str "in"))) extra,extraSources,extraAudit),
         (extra,at "sources" (first (replace "id" (str "lat-in"))) extraSources,extraAudit),
         (extra,extraSources,at "attempts" (first (replace "id" (str "lat-in"))) extraAudit)] $ \badExtension ->
    assert "extension IDs unique across both layers" (isLeft (prepareEtymology "genesis-1-1" verse dat sources audit (Just badExtension)))
  -- Reassign a position without breaking surface coverage: 'in' now has no
  -- occurrence anywhere, even though every word still references a valid entry.
  rejected "all lemmas need occurrences" (wordChange (replace "entry" (str "terra")) dat) sources audit
  let reorderArray (J.Array values) = J.Array (reverse values)
      reorderArray scalar = scalar
      reordered = at "entries" reorderArray dat
  reorderedModel <- expect (prepare reordered sources audit)
  originalModel <- expect (prepare dat sources audit)
  reorderedHTML <- expect (renderEtymology reorderedModel)
  originalHTML <- expect (renderEtymology originalModel)
  assert "entry declaration order never changes page order" (reorderedHTML == originalHTML)
  let escaped = entryChange (replace "lemma" (str "<&'\"")) dat
  escapedModel <- expect (prepare escaped sources audit)
  escapedHTML <- expect (renderEtymology escapedModel)
  assert "prose escapes exactly as html.escape" ("&lt;&amp;&#x27;&quot;" `T.isInfixOf` escapedHTML)
  -- The compatibility accessors preserve editorial arrays rather than sorting
  -- prose, comparisons or attempts to make rendering appear deterministic.
  assert "data accessor retains the full base data" (etymologyData originalModel == dat)
  assert "audit accessor retains all failed/unselected attempts" (etymologyAudit originalModel == audit)
  let separatedVerse = T.intercalate "\x001c" (T.words verse)
      whitespaceData = at "verses" (at "genesis-1-1" (replace "verse" (str separatedVerse))) dat
  whitespaceModel <- expect (prepareEtymology "genesis-1-1" separatedVerse whitespaceData sources audit Nothing)
  whitespaceHTML <- expect (renderEtymology whitespaceModel)
  assert "Python whitespace coverage without normalizing surface forms" (whitespaceHTML == originalHTML)
  putStrLn "Etymology: three literal HTML sections, order independence, validation regressions passed"
  where
    canonical value = either (const J.Null) id (J.parseJSON (J.renderJSON value))
    isObject (J.Object _) = True
    isObject _ = False
