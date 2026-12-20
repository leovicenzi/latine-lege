{-# LANGUAGE OverloadedStrings #-}
-- Typed editorial overlay. No lexical, grammatical or historical inference.
module LatineLege.Build.Editorial
  ( Project(..), AnalysesPaths(..), PublicationPaths(..), GuidePaths(..), LibraryPaths(..), DocumentPaths(..), Lesson(..), WordSupport(..), Review(..), Reading(..), Annotation(..)
  , parseProject, parseCatalog, parseReadings, parseLessons, validateLessons
  , objectFields, required, asText, asArray, asInteger, textField, intField, relativePath, analysisInputPath
  ) where

import Control.Monad (unless, forM, (>=>))
import Data.List (nub, sort)
import qualified Data.Map.Strict as M
import Data.Text (Text)
import qualified Data.Text as T
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Corpus

-- These paths are relative to the project, not trusted arbitrary filesystem paths.
data Project = Project
  { sourceId :: Text, sourceDirectory :: FilePath, catalogPath :: FilePath
  , sourceLimitations :: Text, readingsPath :: FilePath, lessonsDirectory :: FilePath
  , analysesPaths :: Maybe AnalysesPaths, publicationPaths :: Maybe PublicationPaths
  , distributionPath :: Maybe FilePath
  } deriving (Eq, Show)
data AnalysesPaths = AnalysesPaths
  { flexionsPath :: FilePath, etymologySourcesPath :: FilePath
  , grammarPath :: FilePath, grammarSourcesPath :: FilePath
  } deriving (Eq,Show)
data DocumentPaths = DocumentPaths
  { documentDataPath :: FilePath, documentSourcesPath :: FilePath, documentAuditPath :: FilePath
  } deriving (Eq,Show)
data LibraryPaths = LibraryPaths
  { librarySlug :: Text, libraryDataPath :: FilePath, libraryAuditPath :: FilePath, libraryTemplatePath :: FilePath
  , libraryExpansion :: Maybe DocumentPaths, libraryEtymologyExtension :: Maybe DocumentPaths
  } deriving (Eq,Show)
data PublicationPaths = PublicationPaths
  { publicationReaderTemplate :: FilePath, publicationEtymology :: DocumentPaths, publicationLibraries :: [LibraryPaths]
  , publicationGuide :: Maybe GuidePaths
  } deriving (Eq,Show)
data GuidePaths = GuidePaths
  { guideEarlyPath :: FilePath, guideLaterPath :: FilePath, guideTreesPath :: FilePath, guideGrammarPath :: FilePath
  } deriving (Eq,Show)
data Annotation = Annotation { annotationSurface :: Text, annotationLemma :: Text, annotationBase :: Maybe Text } deriving (Eq,Show)
data Reading = Reading { readingBook :: Text, readingChapter :: Int, readingVerse :: Int, readingReference :: Text, readingTokens :: [Annotation] } deriving (Eq,Show)
data WordSupport = WordSupport { supportSurface :: Text, supportGloss :: Text, supportHint :: Text } deriving (Eq,Show)
data Review = Review { reviewId :: Text, reviewQuestion :: Text, reviewAnswer :: Text } deriving (Eq,Show)
data Lesson = Lesson
  { lessonId :: Text, lessonBook :: Text, lessonChapter :: Int, lessonVerse :: Int
  , lessonReference :: Text, lessonTitle :: Text, lessonNovelty :: Text, lessonIntro :: Text
  , lessonTranslation :: Text, lessonReading :: Text, lessonScene :: Text
  , lessonWords :: [WordSupport], lessonNotes :: [Text], lessonReviews :: [Review]
  , lessonPrimaryReview :: Maybe Text
  } deriving (Eq,Show)

objectFields :: [Text] -> [Text] -> J.Value -> Either String [(Text,J.Value)]
objectFields mandatory optional (J.Object fields) = do
  -- Public pure callers can construct Objects without using the JSON parser.
  unless (length (nub (map fst fields)) == length fields)
    (Left "Duplicate editorial fields")
  unless (all (`elem` map fst fields) mandatory && all (`elem` (mandatory++optional)) (map fst fields))
    (Left ("Unexpected/missing editorial fields: " ++ show (map fst fields)))
  pure fields
objectFields _ _ _ = Left "Expected editorial object"
required :: [(Text,J.Value)] -> Text -> Either String J.Value
required fields key = maybe (Left ("Missing field " ++ T.unpack key)) Right (lookup key fields)
asText :: J.Value -> Either String Text
asText (J.String t) = Right t
asText _ = Left "Expected text"
asArray :: J.Value -> Either String [J.Value]
asArray (J.Array xs) = Right xs
asArray _ = Left "Expected array"
asInteger :: J.Value -> Either String Int
asInteger (J.Number t)
  | not (T.null t) && T.all (\c -> c >= '0' && c <= '9') t =
    let n = T.foldl' (\a c -> a*10+toInteger (fromEnum c-fromEnum '0')) 0 t
    in if n > 0 && n <= toInteger (maxBound :: Int) then Right (fromInteger n) else Left "Expected bounded positive integer"
asInteger _ = Left "Expected positive integer"
textField :: [(Text,J.Value)] -> Text -> Either String Text
textField fs k = required fs k >>= asText
intField :: [(Text,J.Value)] -> Text -> Either String Int
intField fs k = required fs k >>= asInteger
nonempty :: Text -> Either String Text
nonempty t | T.null (T.strip t) = Left "Empty editorial identifier/text"
           | otherwise = Right t
relativePath :: Text -> Either String FilePath
relativePath t = do
  _ <- nonempty t
  unless (not (T.isPrefixOf "/" t) && not (T.any (\c -> c == '\\' || c == ':' || c == '\0') t)
          && all (`notElem` ["", ".", ".."]) (T.splitOn "/" t)) (Left "Unsafe project-relative path")
  pure (T.unpack t)

-- Analytical inputs belong only to the active source layers. Public mirrors
-- and archived experiments are never calculation inputs.
analysisInputPath :: Text -> Either String FilePath
analysisInputPath t = do
  path <- relativePath t
  unless (any (`T.isPrefixOf` t) ["editorial/","documental/"]) (Left "Analyses must use editorial/ or documental/, never public mirrors or archives")
  pure path

parseProject :: J.Value -> Either String Project
parseProject v = do
  fs <- objectFields ["schema_version","textual_source","editorial"] ["analyses","publication","distribution"] v
  version <- intField fs "schema_version"
  unless (version == 1) (Left "Unsupported project schema")
  src <- required fs "textual_source" >>= objectFields ["id","directory","catalog","kind","limitations"] []
  kind <- textField src "kind"
  unless (kind == "digital_transcription") (Left "This importer supports digital_transcription, not an autograph claim")
  ed <- required fs "editorial" >>= objectFields ["readings","lessons"] []
  analyses <- case lookup "analyses" fs of
    Nothing -> Right Nothing
    Just value -> do
      fields <- objectFields ["flexions","etymology_sources","grammar","grammar_sources"] [] value
      paths <- mapM (\key -> textField fields key >>= analysisInputPath) ["flexions","etymology_sources","grammar","grammar_sources"]
      case paths of
        [a,b,c,d] -> Right (Just (AnalysesPaths a b c d))
        _ -> Left "Invalid internal analysis paths"
  publication <- traverse parsePublication (lookup "publication" fs)
  unless (publication == Nothing || analyses /= Nothing) (Left "Publication requires freshly calculated analyses")
  distribution <- traverse (asText >=> distributionConfig) (lookup "distribution" fs)
  Project <$> (textField src "id" >>= nonempty) <*> (textField src "directory" >>= relativePath)
          <*> (textField src "catalog" >>= relativePath) <*> textField src "limitations"
          <*> (textField ed "readings" >>= relativePath) <*> (textField ed "lessons" >>= relativePath) <*> pure analyses <*> pure publication <*> pure distribution
  where
    distributionConfig text = do
      path <- relativePath text
      unless (T.isPrefixOf "editorial/" text) (Left "Distribution configuration must be under editorial/")
      pure path

parsePublication :: J.Value -> Either String PublicationPaths
parsePublication value = do
  fields <- objectFields ["reader_template","etymology","libraries"] ["genesis_guide"] value
  template <- textField fields "reader_template" >>= templatePath
  etymology <- required fields "etymology" >>= documents
  libraries <- required fields "libraries" >>= asArray >>= mapM library
  unless (map librarySlug libraries == ["genesis-1-1","genesis-1-2","genesis-1-3"])
    (Left "Publication must declare the three existing libraries in order; no atlas or new lessons")
  guide <- traverse guidePaths (lookup "genesis_guide" fields)
  pure (PublicationPaths template etymology libraries guide)
  where
    guidePaths v = do
      fs <- objectFields ["early","later","trees","grammar"] [] v
      GuidePaths <$> input fs "early" <*> input fs "later" <*> input fs "trees" <*> input fs "grammar"
    documents v = do
      fields <- objectFields ["data","sources","audit"] [] v
      DocumentPaths <$> input fields "data" <*> input fields "sources" <*> input fields "audit"
    input fields key = textField fields key >>= analysisInputPath
    templatePath text = do
      path <- relativePath text
      unless (T.isPrefixOf "templates/" text && T.isSuffixOf ".html" text) (Left "Publication templates must be HTML sources under templates/")
      pure path
    optionalDocuments J.Null = Right Nothing
    optionalDocuments v = Just <$> documents v
    library v = do
      fields <- objectFields ["slug","data","audit","template","expansion","etymology_extension"] [] v
      LibraryPaths <$> textField fields "slug" <*> input fields "data" <*> input fields "audit"
        <*> (textField fields "template" >>= templatePath)
        <*> (required fields "expansion" >>= optionalDocuments) <*> (required fields "etymology_extension" >>= optionalDocuments)

parseCatalog :: Text -> Either String [(Text,Text)]
parseCatalog input = do
  rows <- mapM row (T.lines input)
  unless (not (null rows) && length (nub (map fst rows)) == length rows) (Left "Empty/duplicate book catalogue")
  pure rows
  where
    row line = case T.splitOn "\t" (T.dropWhileEnd (=='\r') line) of
      [key,title] -> do
        _ <- nonempty key; _ <- nonempty title
        unless (not (T.any (`elem` ("/\\.:\0" :: String)) key)) (Left "Unsafe book filename")
        pure (key,title)
      _ -> Left "Book catalogue requires id TAB title"

parseReadings :: J.Value -> Either String [Reading]
parseReadings v = do
  fs <- objectFields ["schema_version","scope","verses"] [] v
  version <- intField fs "schema_version"
  unless (version == 1) (Left "Unsupported reading schema")
  _ <- textField fs "scope" >>= nonempty
  xs <- required fs "verses" >>= asArray >>= mapM reading
  unless (length (nub (map address xs)) == length xs) (Left "Duplicate annotated verse")
  pure xs
  where
    address r = (readingBook r, readingChapter r, readingVerse r)
    reading x = do
      fs <- objectFields ["book","chapter","verse","reference","token_container","tokens"] [] x
      _ <- textField fs "token_container" >>= nonempty
      Reading <$> textField fs "book" <*> intField fs "chapter" <*> intField fs "verse"
              <*> textField fs "reference" <*> (required fs "tokens" >>= asArray >>= mapM annotation)
    annotation x = do
      fs <- objectFields ["surface","lemma","base"] [] x
      b <- required fs "base"
      base <- case b of J.Null -> Right Nothing; _ -> Just <$> (asText b >>= nonempty)
      Annotation <$> (textField fs "surface" >>= nonempty) <*> (textField fs "lemma" >>= nonempty) <*> pure base

parseLessons :: [J.Value] -> Either String [Lesson]
parseLessons = mapM lesson
  where
    lesson v = do
      fs <- objectFields ["id","book","chapter","verse","reference","title","novelty","intro","translation","reading","words","scene_html","notes_html","reviews"] ["primary_review"] v
      primary <- case lookup "primary_review" fs of Nothing -> Right Nothing; Just x -> Just <$> asText x
      Lesson <$> textField fs "id" <*> textField fs "book" <*> intField fs "chapter" <*> intField fs "verse"
             <*> textField fs "reference" <*> textField fs "title" <*> textField fs "novelty" <*> textField fs "intro"
             <*> textField fs "translation" <*> textField fs "reading" <*> textField fs "scene_html"
             <*> (required fs "words" >>= asArray >>= mapM support)
             <*> (required fs "notes_html" >>= asArray >>= mapM asText)
             <*> (required fs "reviews" >>= asArray >>= mapM review) <*> pure primary
    support x = do
      fs <- objectFields ["surface","gloss","hint"] [] x
      WordSupport <$> textField fs "surface" <*> textField fs "gloss" <*> textField fs "hint"
    review x = do
      fs <- objectFields ["id","question_html","answer_html"] [] x
      Review <$> (textField fs "id" >>= nonempty) <*> textField fs "question_html" <*> textField fs "answer_html"

validateLessons :: Corpus -> [Reading] -> [Lesson] -> Either String [(Lesson,Verse)]
validateLessons corpus readings lessons = do
  let lessonIds = map lessonId lessons
      reviewIds = [reviewId r | l <- lessons, r <- lessonReviews l]
      readingId r = T.intercalate ":" [readingBook r, tshow (readingChapter r), tshow (readingVerse r)]
  unless (length (nub lessonIds) == length lessonIds) (Left "Duplicate lesson id")
  unless (length (nub reviewIds) == length reviewIds) (Left "Duplicate review id")
  unless (sort lessonIds == sort (map readingId readings)) (Left "Lessons and editorial annotations differ")
  let texts = M.fromList [((bookId b,verseChapter v,verseNumber v),v) | b <- corpusBooks corpus, v <- bookVerses b]
      annotations = M.fromList [(readingId r,r) | r <- readings]
  forM lessons $ \l -> do
    let key = (lessonBook l,lessonChapter l,lessonVerse l)
        expectedId = T.intercalate ":" [lessonBook l,tshow (lessonChapter l),tshow (lessonVerse l)]
    unless (lessonId l == expectedId) (Left "Lesson identifier/address mismatch")
    v <- maybe (Left "Lesson verse absent from textual source") Right (M.lookup key texts)
    r <- maybe (Left "Lesson has no annotation") Right (M.lookup (lessonId l) annotations)
    unless ((readingBook r,readingChapter r,readingVerse r,readingReference r) == (lessonBook l,lessonChapter l,lessonVerse l,lessonReference l)) (Left "Lesson/annotation metadata mismatch")
    let originalSurfaces = map tokenSurface (verseTokens v)
    unless (map supportSurface (lessonWords l) == originalSurfaces
            && map annotationSurface (readingTokens r) == originalSurfaces) (Left "Editorial surfaces differ from original corpus")
    case lessonPrimaryReview l of
      Just p -> unless (p `elem` map reviewId (lessonReviews l)) (Left "Unknown primary review")
      Nothing -> Right ()
    pure (l,v)
  where tshow = T.pack . show
