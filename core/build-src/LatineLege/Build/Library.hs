{-# LANGUAGE OverloadedStrings #-}
-- | Pure boundary for the three editorial Genesis libraries.  Dates, paragraphs
-- and array order are documentary input, not inferred chronology or philology.
-- The caller owns IO, hashes and freshly calculated etymology/flexion fragments.
module LatineLege.Build.Library
  ( Library, prepareLibrary, libraryData, libraryAudit, renderLibrary ) where

import Control.Monad (unless, forM_, foldM)
import Data.Char (isAsciiLower, isAsciiUpper, isDigit, isSpace, ord)
import qualified Data.Map.Strict as M
import qualified Data.Set as S
import Data.Text (Text)
import qualified Data.Text as T
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Render (escapeHTML)
import LatineLege.Build.RenderSupport

-- The constructor is private: every renderer receives fully checked editorial
-- relationships. Keeping merged JSON also preserves the public export contract.
data Library = Library
  { libraryData :: J.Value
  , libraryAudit :: J.Value
  , librarySlug :: Text
  , libraryContent :: [(Text,Text)]
  }

type Rows = M.Map Text J.Value

languages :: [(Text,Text)]
languages = [("la","Latim"),("pt","Português"),("es","Espanhol"),("fr","Francês"),
  ("it","Italiano"),("en","Inglês"),("ca","Catalão"),("gl","Galego / galego-português"),("ro","Romeno")]

require :: Bool -> String -> Checked ()
require ok message = unless ok (Left ("library: " ++ message))

setField :: Text -> J.Value -> J.Value -> Checked J.Value
setField key value (J.Object fields) = Right (J.Object ((key,value) : filter ((/=key) . fst) fields))
setField _ _ _ = Left "library: expected object"

appendField :: Text -> J.Value -> J.Value -> Checked J.Value
appendField key extra base = do
  old <- arrayField base key
  new <- arrayField extra key
  setField key (J.Array (old ++ new)) base

schema :: Bool -> J.Value -> Checked ()
schema defaultOne value = do
  version <- optional value "schema_version"
  n <- maybe (if defaultOne then Right 1 else Left "library: missing schema_version") asInteger version
  require (n == 1) "incompatible schema"

-- Insertion is relative to one exact textual anchor. Never sort these rows by
-- date: edition, translation, composition and access have different axes.
mergeExpansion :: J.Value -> J.Value -> (J.Value,J.Value,J.Value) -> Checked (J.Value,J.Value)
mergeExpansion base audit (expansion,sources,extraAudit) = do
  sourceFile <- textField expansion "source_file"
  require (sourceFile == "genesis-1-1-medieval-fontes.json") "unexpected expansion source_file"
  mapM_ (schema False) [expansion,sources,extraAudit]
  extended <- foldM (\dat key -> appendField key expansion dat) base ["method","editions","comments"]
  withSources <- appendField "sources" sources extended
  receptions <- field expansion "receptions"
  withReceptions <- setField "receptions" receptions withSources
  insertions <- arrayField expansion "timeline_insertions"
  timeline <- arrayField base "milestones" >>= \rows -> foldM insert rows insertions
  withTimeline <- setField "milestones" (J.Array timeline) withReceptions
  updates <- arrayField expansion "word_updates"
  positions <- traverse (`integerField` "word") updates
  require (positions == [1..7]) "expansion must update seven words in order"
  wordsBefore <- arrayField base "words"
  originalPositions <- traverse (`integerField` "word") wordsBefore
  require (originalPositions == [1..7]) "expansion word positions do not match base"
  wordsAfter <- sequence [appendField "examples" update word >>= appendField "comments" update | (update,word) <- zip updates wordsBefore]
  merged <- setField "words" (J.Array wordsAfter) withTimeline
  mergedAudit <- appendField "attempts" extraAudit audit
  pure (merged,mergedAudit)
  where
    insert rows insertion = do
      before <- textField insertion "before"
      dates <- traverse (`textField` "date") rows
      require (length (filter (==before) dates) == 1) "missing or ambiguous timeline anchor"
      additions <- arrayField insertion "rows"
      let (prefix,suffix) = splitAt (length (takeWhile (/=before) dates)) rows
      pure (prefix ++ additions ++ suffix)

uniqueRows :: String -> [J.Value] -> Checked Rows
uniqueRows label rows = do
  ids <- traverse (`textField` "id") rows
  require (all valid ids && length ids == S.size (S.fromList ids)) ("invalid/duplicate IDs: " ++ label)
  pure (M.fromList (zip ids rows))
  where
    valid t = not (T.null t) && T.all (\c -> isAsciiLower c || isAsciiUpper c || (isDigit c && c <= '9') || c == '-') t

findRow :: Text -> Rows -> Checked J.Value
findRow key rows = maybe (Left ("library: unknown reference " ++ T.unpack key)) Right (M.lookup key rows)

nonempty :: J.Value -> [Text] -> Checked ()
nonempty row keys = forM_ keys $ \key -> do
  value <- textField row key
  require (not (T.null value)) ("empty field " ++ T.unpack key)

language :: Text -> Checked Text
language key = lookupLabel key languages

quotationLanguage :: J.Value -> Checked Text
quotationLanguage row = optional row "quote_language" >>= maybe (textField row "language") asText

checkQuotation :: J.Value -> Checked ()
checkQuotation row = do
  quote <- optional row "quote"
  case quote of
    Nothing -> pure ()
    Just J.Null -> pure ()
    Just value -> do
      text <- asText value
      lang <- quotationLanguage row
      _ <- language lang
      require (not (T.null text) && length (T.unpack text) <= 250) "invalid brief quotation"

prepareLibrary :: Text -> Text -> Text -> J.Value -> J.Value -> Maybe (J.Value,J.Value,J.Value) -> Either String Library
prepareLibrary slug verse matos base originalAudit expansion = do
  require (slug `elem` ["genesis-1-1","genesis-1-2","genesis-1-3"]) "unknown library"
  (dat,audit) <- case (slug,expansion) of
    ("genesis-1-1",Just extra) -> mergeExpansion base originalAudit extra
    ("genesis-1-1",Nothing) -> Left "library: missing medieval expansion"
    (_,Nothing) -> Right (base,originalAudit)
    (_,Just _) -> Left "library: unexpected medieval expansion"
  schema False dat
  schema True audit
  ident <- textField dat "id"
  exact <- textField dat "verse"
  require (ident == slug && exact == verse) "library does not match verse"
  sourceRows <- arrayField dat "sources"
  editionRows <- arrayField dat "editions"
  commentRows <- arrayField dat "comments"
  exercises <- arrayField dat "exercises"
  receptions <- arrayField dat "receptions"
  milestones <- arrayField dat "milestones"
  wordsInOrder <- arrayField dat "words"
  attempts <- arrayField audit "attempts"
  sources <- uniqueRows "sources" sourceRows
  editions <- uniqueRows "editions" editionRows
  comments <- uniqueRows "comments" commentRows
  _ <- uniqueRows "exercises" exercises
  _ <- uniqueRows "receptions" receptions
  attemptsById <- uniqueRows "attempts" attempts
  gameQuote <- findRow "jogo" editions >>= (`textField` "quote")
  matosQuote <- findRow "matos" editions >>= (`textField` "quote")
  require (gameQuote == verse && matosQuote == matos) "local quotation differs from lesson"
  forM_ sourceRows $ \source -> do
    status <- textField source "status"
    url <- textField source "url"
    if status == "local"
      then require (url == "../../docs/PROVENIENCIA.md") "unexpected local source"
      else do
        digest <- textField source "sha256"
        -- This is the legacy evidence contract (length, not authentication).
        require (status == "consultada" && T.isPrefixOf "https:" url && T.length digest == 64) "source lacks consultation evidence"
        identSource <- textField source "id"
        attempt <- findRow identSource attemptsById
        code <- integerField attempt "status"
        assessment <- textField attempt "assessment"
        attemptedHash <- textField attempt "sha256"
        attemptedURL <- textField attempt "url"
        require (code == 200 && assessment == "consultada e utilizada" && attemptedHash == digest && attemptedURL == url) "source differs from access audit"
        nonempty source ["accessed_at"]
    nonempty source ["title","kind","locus","supports"]
  cited <- fmap concat $ traverse (\row -> do
    refs <- stringsField row "sources"
    require (not (null refs) && all (`M.member` sources) refs) "missing/invalid source reference"
    pure refs) (milestones ++ editionRows ++ wordsInOrder ++ commentRows ++ exercises ++ receptions)
  require (S.fromList cited == M.keysSet sources) "unused source"
  forM_ (commentRows ++ receptions) $ \row -> do
    nonempty row ["locus","date","kind","limit"]
    paras <- stringsField row "paragraphs"
    require (not (null paras)) "comment/reception lacks paragraphs"
    checkQuotation row
  forM_ receptions $ \row -> do
    nonempty row ["title"]
    _ <- textField row "language" >>= language
    pure ()
  forM_ editionRows $ \row -> do
    _ <- textField row "language" >>= language
    nonempty row ["name","date","origin","base","quote","note"]
    quote <- textField row "quote"
    require (length (T.unpack quote) <= 250) "edition quotation exceeds brief limit"
  positions <- traverse (`integerField` "word") wordsInOrder
  require (positions == [1 .. fromIntegral (length (verseWords verse))]) "library must cover all word positions in order"
  forM_ wordsInOrder $ \row -> do
    links <- stringsField row "comments"
    require (all (`M.member` comments) links) "unknown comment"
    examples <- arrayField row "examples" >>= traverse pair
    forM_ examples $ \(sid,fragment) -> do
      quote <- findRow sid editions >>= (`textField` "quote")
      require (not (T.null fragment) && fragment `T.isInfixOf` quote) "fragment does not match edition quotation"
  mapM_ (\row -> nonempty row ["question","answer"]) exercises
  -- Decode all presentation fields now, so malformed structures fail at the
  -- boundary instead of crashing later in a lazy renderer.
  content <- renderContent slug verse dat audit sources editions comments
  pure (Library dat audit slug content)

-- Rendering is ordinary compositional HTML, not an evaluation of JSON code.
-- Text escaping is shared with other build renderers; arrays stay in source order.
e :: Text -> Text
e = escapeHTML

-- Match the legacy str.split() boundary without changing the quoted verse.
-- Python also recognizes the information separators and NEXT LINE as spaces.
verseWords :: Text -> [Text]
verseWords = filter (not . T.null) . T.split (\c -> isSpace c || c == '\x85' || (ord c >= 0x1c && ord c <= 0x1f))

escaped :: J.Value -> Text -> Checked Text
escaped = escapedField

refsHTML :: Rows -> J.Value -> Checked Text
refsHTML sources row = do
  ids <- stringsField row "sources"
  links <- traverse (\sid -> do
    title <- findRow sid sources >>= (`escaped` "title")
    pure ("<a href=\"#fonte-" <> e sid <> "\">" <> title <> "</a>")) ids
  pure ("<p class=\"ad-refs\">Fontes: " <> T.intercalate " · " links <> "</p>")

quotationHTML :: J.Value -> Checked Text
quotationHTML row = do
  value <- optional row "quote"
  case value of
    Nothing -> pure ""
    Just J.Null -> pure ""
    Just q -> do
      quote <- asText q
      lang <- quotationLanguage row
      pure ("<p class=\"ad-tag\">Citação breve do testemunho identificado</p><blockquote lang=\"" <> lang <> "\">" <> e quote <> "</blockquote>")

-- Failed acquisitions can have no HTTP response at all; null is not HTTP 0.
auditStatus :: J.Value -> Checked (Maybe Integer)
auditStatus row = do
  value <- field row "status"
  case value of
    J.Null -> pure Nothing
    _ -> Just <$> asInteger value

listHTML :: [Text] -> Text
listHTML values = "<ul>" <> T.concat ["<li>" <> e t <> "</li>" | t <- values] <> "</ul>"

renderContent :: Text -> Text -> J.Value -> J.Value -> Rows -> Rows -> Rows -> Checked [(Text,Text)]
renderContent slug verse dat audit sources editions commentsById = do
  milestones <- arrayField dat "milestones" >>= concatMapM milestone
  translations <- arrayField dat "editions" >>= concatMapM edition
  wordsHTML <- arrayField dat "words" >>= concatMapM word
  receptions <- arrayField dat "receptions" >>= concatMapM reception
  comments <- arrayField dat "comments" >>= concatMapM comment
  exercises <- arrayField dat "exercises" >>= concatMapM exercise
  bibliography <- arrayField dat "sources" >>= concatMapM source
  title <- escaped dat "title"
  scope <- escaped dat "scope"
  method <- listHTML <$> stringsField dat "method"
  pending <- listHTML <$> stringsField dat "pending"
  attempts <- arrayField audit "attempts"
  statuses <- traverse auditStatus attempts
  acquisitions <- traverse (\row -> optional row "acquisition" >>= maybe (Right "") asText) attempts
  let count key = plainInteger . fromIntegral . length <$> arrayField dat key
  editionCount <- count "editions"
  commentCount <- count "comments"
  receptionCount <- count "receptions"
  sourceCount <- count "sources"
  let n = plainInteger . fromIntegral
      reused = length (filter (T.isPrefixOf "cache verificado") acquisitions)
      start = editionCount <> " testemunhos de tradução · " <> commentCount <> " comentários · " <> receptionCount
      counts | reused > 0 = start <> " fichas de transmissão · " <> sourceCount <> " fontes utilizadas · "
                 <> n (length attempts) <> " registros de evidência: " <> n (length attempts - reused)
                 <> " novas obtenções e " <> n reused <> " releituras de cache, sem nova requisição HTTP"
             | otherwise = start <> " fichas de recepção e transmissão · " <> sourceCount <> " fontes utilizadas · "
                 <> n (length attempts) <> " tentativas de obtenção registradas, " <> n (length (filter (/= Just 200) statuses)) <> " sem HTTP 200"
  pure [("EDITION_COUNT",editionCount),("TITLE",title),("VERSE",e verse),("SCOPE",scope),("METHOD",method),
    ("TIMELINE","<ol class=\"ad-timeline\">" <> milestones <> "</ol>"),("TRANSLATIONS",translations),
    ("WORDS",wordsHTML),("COMMENTS",comments),("RECEPTIONS",receptions),("EXERCISES",exercises),
    ("SOURCES",bibliography),("PENDING",pending),("COUNTS",counts)]
  where
    refs = refsHTML sources
    milestone row = do
      date <- escaped row "date"; title <- escaped row "title"; note <- escaped row "note"; links <- refs row
      pure ("<li><strong>" <> date <> "</strong><h3>" <> title <> "</h3><p>" <> note <> "</p>" <> links <> "</li>")
    edition row = do
      ident <- escaped row "id"; lang <- textField row "language"; label <- language lang
      name <- escaped row "name"; date <- escaped row "date"; quote <- escaped row "quote"
      origin <- escaped row "origin"; base <- escaped row "base"; note <- escaped row "note"; links <- refs row
      pure ("<details class=\"ad-edition\" id=\"edicao-" <> ident <> "\"><summary><span class=\"ad-tag\">" <> label
        <> "</span> " <> name <> " · " <> date <> "</summary><blockquote lang=\"" <> lang <> "\">" <> quote
        <> "</blockquote><dl><dt>Origem da tradição</dt><dd>" <> origin <> "</dd><dt>Base / filiação</dt><dd>" <> base
        <> "</dd></dl><p>" <> note <> "</p>" <> links <> "</details>")
    example value = do
      (sid,fragment) <- pair value
      editionRow <- findRow sid editions
      lang <- textField editionRow "language"; label <- language lang
      name <- escaped editionRow "name"; date <- escaped editionRow "date"
      pure ("<li><strong lang=\"" <> lang <> "\">" <> e fragment <> "</strong><a href=\"#edicao-" <> e sid <> "\">"
        <> label <> " · " <> name <> "<small>" <> date <> "</small></a></li>")
    word row = do
      position <- integerField row "word"
      let pos = plainInteger position
      surface <- case drop (fromIntegral position - 1) (verseWords verse) of
        token:_ | position > 0 -> Right token
        _ -> Left "library: invalid word position"
      title <- escaped row "title"; role <- escaped row "role"; summary <- escaped row "summary"
      examples <- arrayField row "examples" >>= concatMapM example
      ids <- stringsField row "comments"
      links <- traverse (\cid -> do
        author <- findRow cid commentsById >>= (`escaped` "author")
        pure ("<a href=\"#comentario-" <> e cid <> "\">" <> author <> "</a>")) ids
      changes <- escaped row "changes"; warning <- escaped row "warning"; references <- refs row
      let flexlink = if slug == "genesis-1-1" then "<p><a href=\"#flexoes-" <> pos <> "\">Outras flexões e contagens na Bíblia</a></p>" else ""
      pure ("<article id=\"palavra-" <> pos <> "\" class=\"ad-word\"><h2>" <> title <> "</h2><p class=\"ad-tag\">" <> role
        <> "</p><p>" <> summary <> "</p><p><a href=\"#etimologia-" <> pos <> "\">Etimologia de " <> e surface
        <> " · formação, história e parentes</a></p>" <> flexlink <> "<details><summary>Comparar as traduções e aprofundar</summary><ul class=\"ad-comparisons\">"
        <> examples <> "</ul><p>" <> changes <> "</p><p class=\"ad-caution\">" <> warning <> "</p><p>Comentários relacionados: "
        <> T.intercalate " · " links <> "</p>" <> references <> "</details></article>")
    reception row = do
      ident <- escaped row "id"; title <- escaped row "title"; kind <- escaped row "kind"
      date <- escaped row "date"; locus <- escaped row "locus"; quote <- quotationHTML row
      paras <- paragraphs <$> stringsField row "paragraphs"; limit <- escaped row "limit"; links <- refs row
      pure ("<details class=\"ad-reception\" id=\"recepcao-" <> ident <> "\"><summary>" <> title <> "</summary><p class=\"ad-tag\">"
        <> kind <> "</p><p><strong>" <> date <> "</strong> · " <> locus <> "</p>" <> quote <> paras
        <> "<p class=\"ad-caution\">" <> limit <> "</p>" <> links <> "</details>")
    comment row = do
      ident <- escaped row "id"; author <- escaped row "author"; title <- escaped row "title"; kind <- escaped row "kind"
      work <- escaped row "work"; locus <- escaped row "locus"; date <- escaped row "date"; quote <- quotationHTML row
      paras <- paragraphs <$> stringsField row "paragraphs"; limit <- escaped row "limit"; back <- escaped row "return_to"; links <- refs row
      pure ("<details class=\"ad-comment\" id=\"comentario-" <> ident <> "\"><summary>" <> author <> " · " <> title
        <> "</summary><p class=\"ad-tag\">" <> kind <> "</p><p><strong>" <> work <> "</strong> · " <> locus <> " · " <> date
        <> "</p>" <> quote <> paras <> "<p class=\"ad-caution\">" <> limit <> "</p><p><strong>Volta à leitura:</strong> "
        <> back <> "</p>" <> links <> "</details>")
    exercise row = do
      ident <- escaped row "id"; question <- escaped row "question"; answer <- escaped row "answer"; links <- refs row
      pure ("<article class=\"ad-exercise\" id=\"" <> ident <> "\"><h3>" <> question
        <> "</h3><details><summary>Conferir a comparação · sem pontos</summary><p>" <> answer <> "</p>" <> links <> "</details></article>")
    source row = do
      ident <- escaped row "id"; title <- escaped row "title"; kind <- escaped row "kind"; locus <- escaped row "locus"
      supports <- escaped row "supports"; url <- escaped row "url"; status <- textField row "status"
      accessed <- if status == "local" then pure "Fonte local" else ("Consultada em " <>) . e . T.take 10 <$> textField row "accessed_at"
      pure ("<li id=\"fonte-" <> ident <> "\"><h3>" <> title <> "</h3><p>" <> kind <> " · " <> locus <> "</p><p>"
        <> supports <> "</p><p><a href=\"" <> url <> "\">Consultar a fonte</a> · " <> accessed <> "</p></li>")

renderLibrary :: Library -> Text -> Text -> Text -> [(Text,Text)] -> Either String Text
renderLibrary library etymology flexions template assets = do
  let content = libraryContent library ++ [("ETYMOLOGIES",etymology),
        ("FLEXIONS",if librarySlug library == "genesis-1-1" then flexions else "")]
      filled = foldl' (\html (key,value) -> T.replace ("{{" <> key <> "}}") value html) template content
      path asset | "../../assets/" `T.isPrefixOf` asset = asset
                 | "assets/" `T.isPrefixOf` asset = "../../" <> asset
                 | otherwise = "../../assets/" <> asset
      hashed = foldl' (\html (asset,digest) -> T.replace (path asset <> "\"") (path asset <> "?v=" <> digest <> "\"") html) filled assets
  require (not ("{{" `T.isInfixOf` hashed)) "unsubstituted template marker"
  pure hashed
