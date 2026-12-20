{-# LANGUAGE OverloadedStrings #-}
-- | Final reader composition. All IO, input validation and asset planning belong
-- to the caller; no persisted report or previously generated JS is read here.
module LatineLege.Build.Reader
  ( readerPage, readerPageWithGuide, Guide(..), preparedLessons, chapterHTML, supportHTML
  , assetReferences, versionAssets
  ) where

import Control.Monad (unless)
import Data.List (nub)
import qualified Data.Map.Strict as M
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.Encoding as TE
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial
import LatineLege.Build.Hash (sha256)
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Render (bookPayload, catalogue, escapeHTML)

number :: Int -> Text
number = T.pack . show
num :: Int -> J.Value
num = J.Number . number

readingId :: Reading -> Text
readingId r = T.intercalate ":" [readingBook r, number (readingChapter r), number (readingVerse r)]

-- | Preserve every lesson field, including an optional (not invented) primary
-- review. The explicit occurrence annotations are merged only after checking
-- address, reference and surface equality; there is no lexical inference.
preparedLessons :: [Reading] -> [Lesson] -> Either String J.Value
preparedLessons readings lessons = do
  let records = M.fromList [(readingId r,r) | r <- readings]
      ids = map lessonId lessons
      reviews = [reviewId r | l <- lessons, r <- lessonReviews l]
  unless (M.size records == length readings && length (nub ids) == length ids
          && M.keysSet records == M.keysSet (M.fromList [(k,()) | k <- ids]))
    (Left "Lessons and annotations differ or contain duplicate IDs")
  unless (length (nub reviews) == length reviews) (Left "Duplicate review ID")
  J.Object <$> mapM (prepare records) lessons
  where
    prepare records l = do
      r <- maybe (Left "Missing lesson annotation") Right (M.lookup (lessonId l) records)
      unless ((lessonBook l,lessonChapter l,lessonVerse l,lessonReference l) ==
              (readingBook r,readingChapter r,readingVerse r,readingReference r))
        (Left "Lesson/annotation metadata mismatch")
      unless (map supportSurface (lessonWords l) == map annotationSurface (readingTokens r))
        (Left "Lesson/annotation surfaces differ")
      case lessonPrimaryReview l of
        Just key -> unless (key `elem` map reviewId (lessonReviews l)) (Left "Unknown primary review")
        Nothing -> pure ()
      pure (lessonId l,J.Object $
        [("id",J.String (lessonId l)),("book",J.String (lessonBook l))
        ,("chapter",num (lessonChapter l)),("verse",num (lessonVerse l))
        ,("reference",J.String (lessonReference l)),("title",J.String (lessonTitle l))
        ,("novelty",J.String (lessonNovelty l)),("intro",J.String (lessonIntro l))
        ,("translation",J.String (lessonTranslation l)),("reading",J.String (lessonReading l))
        ,("scene_html",J.String (lessonScene l)),("notes_html",J.Array (map J.String (lessonNotes l)))
        ,("words",J.Array (zipWith word (lessonWords l) (readingTokens r)))
        ,("reviews",J.Array [J.Object [("id",J.String (reviewId card))
          ,("question_html",J.String (reviewQuestion card)),("answer_html",J.String (reviewAnswer card))]
          | card <- lessonReviews l])]
        ++ maybe [] (\p -> [("primary_review",J.String p)]) (lessonPrimaryReview l))
    word w a = J.Object [("surface",J.String (supportSurface w)),("gloss",J.String (supportGloss w))
      ,("hint",J.String (supportHint w)),("lemma",J.String (annotationLemma a))
      ,("base",maybe J.Null J.String (annotationBase a))]

chapterHTML :: [Verse] -> Text
chapterHTML = T.intercalate "\n" . map verse
  where
    verse v = "<p class=\"verse-line\" id=\"verse-" <> n <> "\" data-verse=\"" <> n
      <> "\"><button class=\"verse-number\" data-select-verse=\"" <> n
      <> "\" aria-label=\"Selecionar versículo " <> n <> "\">" <> n
      <> "</button> <span class=\"verse-words\">" <> T.intercalate " "
        ["<button class=\"word\" data-token=\"" <> number i <> "\" data-position=\""
          <> number (verseWordStart v+i) <> "\" type=\"button\">" <> escapeHTML (tokenSurface t) <> "</button>"
          | (i,t) <- zip [0..] (verseTokens v)] <> "</span></p>"
      where n = number (verseNumber v)

-- | Initial accessible support uses the same typed lesson as the bootstrap.
-- Editorial scene/notes are trusted HTML, never reconstructed from JSON.
supportHTML :: Lesson -> Bool -> Text
supportHTML l interactive = T.intercalate "\n"
  [ addendum <> "<p class=\"label\">Apoio preparado · " <> esc (lessonReference l) <> "</p>"
  , "<h3>" <> esc (lessonTitle l) <> "</h3><p class=\"novelty\">" <> esc (lessonNovelty l) <> "</p>"
  , "<p>" <> esc (lessonIntro l) <> "</p>"
  , "<div class=\"actions\">" <> reviewButton <> "</div>"
  , "<details><summary>Tradução corrida e alinhamento</summary><p class=\"label\">Leitura própria</p><p class=\"translation\">" <> esc (lessonReading l) <> "</p><div class=\"tokens\">" <> T.concat (map word (lessonWords l)) <> "</div><p class=\"muted\">As glosas são apoio, não uma tradução automática. Parênteses indicam acréscimos em português.</p></details>"
  , "<details><summary>Matos Soares · " <> esc (lessonReference l) <> "</summary><p class=\"translation\">" <> esc (lessonTranslation l) <> "</p><small>Breve citação de referência, preservada como no corpus local. As explicações são próprias.</small></details>"
  , "<details><summary>Quem faz o quê?</summary>" <> lessonScene l <> "</details>"
  , "<details><summary>Aprofundar e rever construções</summary>" <> T.concat (lessonNotes l) <> "</details>" ]
  where
    esc = escapeHTML
    firstReview = case lessonPrimaryReview l of
      Just p | not (T.null p) -> Just p
      _ -> case lessonReviews l of r:_ -> Just (reviewId r); [] -> Nothing
    reviewButton = case firstReview of
      Just p | interactive -> "<button data-mark-construction=\"" <> esc p <> "\">Revisar esta construção</button>"
      _ -> ""
    addendum
      | lessonId l `elem` ["Genesis:1:1","Genesis:1:2","Genesis:1:3"] =
        "<p><a href=\"adendos/genesis-1-" <> n <> "/index.html\" target=\"_blank\" rel=\"noopener\">Biblioteca de Gn 1," <> n <> " · traduções e santos (nova aba)</a></p>"
      | otherwise = ""
      where n = number (lessonVerse l)
    word w = "<div class=\"token\"><b lang=\"la\">" <> esc (supportSurface w)
      <> "</b><span>" <> esc (supportGloss w) <> "</span><small>" <> esc (supportHint w) <> "</small></div>"

data Guide = Guide J.Value Text Text

readerPage :: Text -> Corpus -> [Reading] -> [(Lesson,Verse)]
           -> J.Value -> J.Value -> J.Value -> Text -> [(Text,Text)] -> Either String Text
readerPage = readerPageWithGuide Nothing

readerPageWithGuide :: Maybe Guide -> Text -> Corpus -> [Reading] -> [(Lesson,Verse)]
                    -> J.Value -> J.Value -> J.Value -> Text -> [(Text,Text)] -> Either String Text
readerPageWithGuide guide template corpus readings validated indexes frequency report grammar hashes = do
  prepared <- preparedLessons readings (map fst validated)
  indexTokens <- field "summary" indexes >>= field "tokens"
  frequencyTokens <- field "tokens" frequency
  unless (indexTokens == frequencyTokens) (Left "Index/frequency token totals differ")
  schema <- field "schema_version" indexes
  genesis <- case filter ((=="Genesis") . bookId) (corpusBooks corpus) of
    [b] -> Right b
    _ -> Left "Reader requires Genesis"
  initialVerses <- field "1" (bookPayload genesis)
  initialLesson <- case [l | (l,_) <- validated, lessonId l == "Genesis:1:1"] of
    [l] -> Right l
    _ -> Left "Reader requires prepared Genesis:1:1"
  progression <- field "progression" report >>= asArray
  logItems <- mapM logItem progression
  let indexSource = "window.LatineLegeIndexes = " <> J.jsJSON indexes <> ";\n"
      indexURL = "assets/indices-data.js?v=" <> T.pack (sha256 (TE.encodeUtf8 indexSource))
      boot = J.Object
        [("indexes",J.Object [("src",J.String indexURL),("schema_version",schema)])
        ,("version",num 1),("catalog",catalogue corpus),("lessons",prepared),("report",report)
        ,("initial",J.Object [("book",J.String "Genesis"),("chapter",num 1),("verse",num 1),("verses",initialVerses)])]
      Guide guideData treeTemplates staticGuide = maybe (Guide J.Null "" "") id guide
      options = T.concat ["<option value=\"" <> escapeHTML (bookId b) <> "\">" <> escapeHTML (bookTitle b) <> "</option>" | b <- corpusBooks corpus]
  composed <- substitute
    [("GRAMMAR_DASHBOARD",grammar),("BOOK_OPTIONS",options)
    ,("INITIAL_CHAPTER",chapterHTML (filter ((==1) . verseChapter) (bookVerses genesis)))
    ,("INITIAL_SUPPORT",supportHTML initialLesson True)
    ,("EDITORIAL_LOG","<ol>" <> T.concat logItems <> "</ol>"),("BOOTSTRAP",J.jsJSON boot)
    ,("GUIDE_DATA",J.jsJSON guideData),("TREE_TEMPLATES",treeTemplates),("STATIC_GUIDE",staticGuide)] template
  versionAssets hashes composed
  where
    logItem item = do
      ref <- field "reference" item >>= asText
      added <- field "added_tokens" item >>= integerText
      cumulative <- field "cumulative_tokens" item >>= integerText
      pure ("<li>" <> escapeHTML ref <> ": +" <> added <> " ocorrências; " <> cumulative <> " acumuladas no conteúdo preparado.</li>")
    integerText (J.Number t) | not (T.null t) && T.all (\c -> c >= '0' && c <= '9') t = Right t
    integerText _ = Left "Expected nonnegative progression count"

field :: Text -> J.Value -> Either String J.Value
field key (J.Object fs) = required fs key
field _ _ = Left "Expected reader JSON object"

-- Single pass over the template, never over inserted editorial values. This
-- rejects unknown/unclosed template markers without interpreting literal {{...}}
-- inside trusted lesson HTML, translations or bootstrap strings.
substitute :: [(Text,Text)] -> Text -> Either String Text
substitute values = go
  where
    go source = case T.breakOn "{{" source of
      (prefix,rest) | T.null rest -> Right prefix
      (prefix,rest) -> case T.breakOn "}}" (T.drop 2 rest) of
        (_,end) | T.null end -> Left "Unclosed reader template marker"
        (key,end) -> do
          value <- maybe (Left ("Unknown reader template marker: " ++ T.unpack key)) Right (lookup key values)
          suffix <- go (T.drop 2 end)
          pure (prefix <> value <> suffix)

-- These are source-level src/href references, intentionally not a general HTML
-- parser. Match the existing double-quoted contract; leave already versioned
-- URLs untouched. Validate before the caller uses any path for filesystem IO.
-- The scanner also visits inserted trusted HTML during final composition.
assetReferences :: Text -> Either String [Text]
assetReferences source = nub . map fst . filter (not . T.null . fst) <$> assetPieces source

versionAssets :: [(Text,Text)] -> Text -> Either String Text
versionAssets hashes source = do
  unless (length (nub (map fst hashes)) == length hashes) (Left "Duplicate asset hash path")
  mapM_ validateHash hashes
  pieces <- assetPieces source
  T.concat <$> mapM version pieces
  where
    validateHash (path,hash) = do
      _ <- safeAsset path
      unless (T.length hash == 64 && T.all (`elem` ("0123456789abcdef" :: String)) hash)
        (Left "Invalid asset SHA-256")
    version (path,text)
      | T.null path = Right text
      | otherwise = case lookup path hashes of
          Nothing -> Left ("No planned asset hash: " ++ T.unpack path)
          Just hash -> Right (text <> "?v=" <> hash)

-- Each piece is either literal text or the complete opening attribute through
-- its unversioned path (the closing quote remains in the following literal).
assetPieces :: Text -> Either String [(Text,Text)]
assetPieces = go
  where
    go source = case nextAttribute source of
      Nothing -> Right [("",source)]
      Just (prefix,attribute,rest) -> do
        let (url,end) = T.breakOn "\"" rest
        if T.null end then Left "Unclosed asset attribute" else do
          let candidate = "assets/" `T.isPrefixOf` url
                && not (T.any (`elem` ("?#" :: String)) url)
                && any (`T.isSuffixOf` url) [".js",".css"]
          path <- if candidate then safeAsset url else Right ""
          suffix <- go end
          pure (("",prefix) : (path,attribute <> url) : suffix)
    nextAttribute source = choose (T.breakOn "src=\"" source) (T.breakOn "href=\"" source)
      where
        choose (a,ar) (b,br)
          | T.null ar && T.null br = Nothing
          | T.null br || (not (T.null ar) && T.length a <= T.length b) = Just (a,"src=\"",T.drop 5 ar)
          | otherwise = Just (b,"href=\"",T.drop 6 br)

safeAsset :: Text -> Either String Text
safeAsset path = do
  _ <- relativePath path
  unless ("assets/" `T.isPrefixOf` path && any (`T.isSuffixOf` path) [".js",".css"]
          && not (T.any (\c -> c <= ' ' || c `elem` ("\"'<>?#&%" :: String)) path))
    (Left "Unsafe asset reference")
  pure path
