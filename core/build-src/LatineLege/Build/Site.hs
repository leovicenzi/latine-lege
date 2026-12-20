{-# LANGUAGE OverloadedStrings #-}
-- IO orchestration for existing reader/library presentation, not new research.
module LatineLege.Build.Site
  ( Publication(..), preparePublication, libraryRequest, etymologyRequest, equivalentReader ) where

import Control.Monad (forM, unless)
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.Encoding as E
import System.Directory (canonicalizePath)
import System.FilePath (makeRelative)
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial
import LatineLege.Build.Hash (sha256)
import LatineLege.Build.Inputs
import LatineLege.Build.Materials
import LatineLege.Build.ChapterGuide (assembleGuide)
import qualified LatineLege.Build.Etymology as Et
import qualified LatineLege.Build.Library as Lib
import qualified LatineLege.Build.Reader as Reader
import qualified LatineLege.Build.JSON as J

-- These pages still link to audit/research resources assembled by the deployment
-- whitelist. This is not a claim of a self-contained entire-site distribution.
data Publication = Publication
  { publicationFiles :: [Input], publicationInputs :: [(Text,Input)], publicationBundle :: J.Value
  } deriving Show

type Documents = (J.Value,J.Value,J.Value)

readDocuments :: FilePath -> DocumentPaths -> IO (Documents,[(Text,Input)])
readDocuments root paths = do
  a <- loadAnalysis root (documentDataPath paths)
  b <- loadAnalysis root (documentSourcesPath paths)
  c <- loadAnalysis root (documentAuditPath paths)
  values <- (,,) <$> json a <*> json b <*> json c
  pure (values,[("editorial",a),("documentary_audit",b),("documentary_audit",c)])

-- Closed set of the current UI's authored assets. Migrating presentation does
-- not authorize loading/publishing the withdrawn atlas or guided journey.
runtimeAssets :: [Text]
runtimeAssets = map ("assets/" <>)
  ["style.css","grammar.css","grammar.js","app.js","vocabulary.js","indices.js"
  ,"ranking.js","distribution.js","adendo.css","adendo.js","theme.js","etym-tree.js","etym-tree.css","chapter-guide.css"]

loadAsset :: FilePath -> Text -> IO Input
loadAsset root path = do
  actual <- canonicalizePath (root ++ "/" ++ T.unpack path)
  unless (path `elem` runtimeAssets && T.pack (makeRelative root actual) `elem` runtimeAssets)
    (ioError (userError "Unsupported presentation asset; atlas and journey remain withdrawn"))
  loadPresentation root "assets" (T.unpack path)

hashInput :: Input -> (Text,Text)
hashInput (path,bytes) = (T.pack path,T.pack (sha256 bytes))

preparePublication :: FilePath -> PublicationPaths -> Corpus -> [Reading] -> [(Lesson,Verse)]
                   -> J.Value -> J.Value -> J.Value -> Materials -> [Input] -> IO Publication
preparePublication root paths corpus readings prepared indexes frequency report materials generated = do
  readerTemplate <- loadPresentation root "templates" (publicationReaderTemplate paths)
  template <- decode readerTemplate
  references <- checked (Reader.assetReferences template)
  -- Generated assets are hashed from the new plan, never previous root outputs.
  (readerAssets,readerInputs) <- unzip <$> forM references (\path -> case lookup (T.unpack path) generated of
    Just bytes -> pure ((T.unpack path,bytes),[])
    Nothing -> do asset <- loadAsset root path; pure (asset,[("presentation",asset)]))
  libraryAssets <- mapM (loadAsset root) ["assets/style.css","assets/adendo.css","assets/adendo.js"]
  (base,baseInputs) <- readDocuments root (publicationEtymology paths)
  libraries <- forM (publicationLibraries paths) $ \lp -> do
    (lesson,verse) <- case [(l,v) | (l,v) <- prepared, lessonId l == T.replace "genesis-1-" "Genesis:1:" (librarySlug lp)] of
      [pair] -> pure pair
      _ -> ioError (userError "Library must correspond to exactly one prepared textual lesson")
    input <- loadAnalysis root (libraryDataPath lp)
    audit <- loadAnalysis root (libraryAuditPath lp)
    expansion <- traverse (readDocuments root) (libraryExpansion lp)
    extension <- traverse (readDocuments root) (libraryEtymologyExtension lp)
    dataValue <- json input
    auditValue <- json audit
    library <- checked (Lib.prepareLibrary (librarySlug lp) (verseText verse) (lessonTranslation lesson)
                          dataValue auditValue (fmap fst expansion))
    let (etData,etSources,etAudit) = base
    etymology <- checked (Et.prepareEtymology (librarySlug lp) (verseText verse) etData etSources etAudit (fmap fst extension))
    etHTML <- checked (Et.renderEtymology etymology)
    sourceTemplate <- loadPresentation root "templates" (libraryTemplatePath lp)
    sourceText <- decode sourceTemplate
    html <- checked (Lib.renderLibrary library etHTML
                       (if librarySlug lp == "genesis-1-1" then materialsFlexionHTML materials else "")
                       sourceText (map hashInput libraryAssets))
    let route = "adendos/" ++ T.unpack (librarySlug lp) ++ "/index.html"
        inputs = [("editorial",input),("documentary_audit",audit),("presentation",sourceTemplate)]
                 ++ maybe [] snd expansion ++ maybe [] snd extension
        value = J.Object [("data",Lib.libraryData library),("audit",Lib.libraryAudit library),("html",J.String html)
                         ,("etymology",etymologyBundle etymology etHTML)]
    pure ((route,E.encodeUtf8 html),inputs,(librarySlug lp,value))
  guide <- traverse (readGuide root paths corpus readings prepared materials base) (publicationGuide paths)
  page <- checked (Reader.readerPageWithGuide (fmap fst guide) template corpus readings prepared indexes frequency report
                    (materialsGrammarHTML materials) (map hashInput readerAssets))
  lessons <- checked (Reader.preparedLessons readings (map fst prepared))
  let files = ("index.html",E.encodeUtf8 page) : [file | (file,_,_) <- libraries]
              ++ readerAssets ++ libraryAssets
      inputs = ("presentation",readerTemplate) : concat readerInputs ++ map ((,) "presentation") libraryAssets
               ++ baseInputs ++ concat [ins | (_,ins,_) <- libraries] ++ maybe [] snd guide
      value = J.Object [("reader",J.String page),("lessons",lessons),("libraries",J.Object [entry | (_,_,entry) <- libraries])]
  pure (Publication files inputs value)

readGuide :: FilePath -> PublicationPaths -> Corpus -> [Reading] -> [(Lesson,Verse)] -> Materials -> Documents
          -> GuidePaths -> IO (Reader.Guide,[(Text,Input)])
readGuide root paths corpus readings prepared materials (base,_,_) config = do
  early <- loadAnalysis root (guideEarlyPath config)
  later <- loadAnalysis root (guideLaterPath config)
  visual <- loadAnalysis root (guideTreesPath config)
  -- Use the same original bytes already validated for the grammar inventory.
  grammar <- case [file | (_,file) <- materialsInputs materials, fst file == guideGrammarPath config] of
    [file] -> json file
    _ -> ioError (userError "Guide grammar must be an analytical input of this build")
  extensionPath <- case [documentDataPath d | lib <- publicationLibraries paths, librarySlug lib == "genesis-1-3", Just d <- [libraryEtymologyExtension lib]] of
    [p] -> pure p
    _ -> ioError (userError "Genesis guide requires the approved third etymology dataset")
  extension <- loadAnalysis root extensionPath
  extensionJSON <- json extension
  visualJSON <- json visual
  earlyJSON <- json early
  laterJSON <- json later
  result <- checked (assembleGuide corpus readings prepared grammar base extensionJSON visualJSON earlyJSON laterJSON)
  pure (result, map ((,) "editorial") [early,later,visual,extension])

etymologyBundle :: Et.Etymology -> Text -> J.Value
etymologyBundle et html = J.Object
  [("data",Et.etymologyData et),("entries",Et.etymologyEntries et),("sources",Et.etymologySources et)
  ,("audit",Et.etymologyAudit et),("html",J.String html)]

-- Pure diagnostic DTOs let independent tests submit edited fixtures without
-- treating them as an accepted corpus, or granting arbitrary filesystem paths.
optionalDocuments :: J.Value -> Either String (Maybe Documents)
optionalDocuments J.Null = Right Nothing
optionalDocuments (J.Array [a,b,c]) = Right (Just (a,b,c))
optionalDocuments _ = Left "Expected null or [data,sources,audit]"

libraryRequest :: J.Value -> Either String J.Value
libraryRequest request = do
  fs <- objectFields ["slug","verse","matos","data","audit","expansion"] [] request
  slug <- textField fs "slug"
  verse <- textField fs "verse"
  matos <- textField fs "matos"
  dat <- required fs "data"
  audit <- required fs "audit"
  expansion <- required fs "expansion" >>= optionalDocuments
  library <- Lib.prepareLibrary slug verse matos dat audit expansion
  pure (J.Object [("data",Lib.libraryData library),("audit",Lib.libraryAudit library)])

etymologyRequest :: J.Value -> Either String J.Value
etymologyRequest request = do
  fs <- objectFields ["slug","verse","data","sources","audit","extension"] [] request
  slug <- textField fs "slug"
  verse <- textField fs "verse"
  dat <- required fs "data"
  sources <- required fs "sources"
  audit <- required fs "audit"
  extension <- required fs "extension" >>= optionalDocuments
  etymology <- Et.prepareEtymology slug verse dat sources audit extension
  html <- Et.renderEtymology etymology
  pure (etymologyBundle etymology html)

-- The only permitted reader parity difference is object-key serialization in
-- the embedded JSON. Arrays, complete payload values, and every other byte of
-- the HTML remain compared. This does not normalize quotations or HTML.
equivalentReader :: Text -> Text -> Either String Bool
equivalentReader a b = do
  (beforeA,valueA,afterA) <- split a
  (beforeB,valueB,afterB) <- split b
  pure (beforeA == beforeB && afterA == afterB && J.renderJSON valueA == J.renderJSON valueB)
  where
    marker = "<script id=\"bootstrap\" type=\"application/json\">"
    split text = do
      let (before,rest) = T.breakOn marker text
      unless (not (T.null rest)) (Left "Reader bootstrap marker absent")
      let (payload,after) = T.breakOn "</script>" (T.drop (T.length marker) rest)
      unless (not (T.null after) && not (marker `T.isInfixOf` after)) (Left "Invalid reader bootstrap boundary")
      value <- J.parseJSON payload
      pure (before,value,after)
