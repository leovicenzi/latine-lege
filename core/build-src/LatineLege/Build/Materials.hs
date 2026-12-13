{-# LANGUAGE OverloadedStrings #-}
-- Explicit editorial inventories: no morphological inference at the IO boundary.
module LatineLege.Build.Materials
  ( Materials(..), prepareMaterials, materialsBundle, flexionsBundle, grammarBundle, renderMaterial ) where

import Control.Monad (forM, unless)
import qualified Data.ByteString as B
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.Encoding as E
import System.Directory (canonicalizePath, doesFileExist)
import System.FilePath ((</>), makeRelative)
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial
import LatineLege.Build.Flexions
import LatineLege.Build.FlexionsRender
import LatineLege.Build.Grammar
import LatineLege.Build.GrammarRender
import LatineLege.Build.Hash (sha256)
import LatineLege.Build.Inputs
import LatineLege.Build.Resources
import qualified LatineLege.Build.JSON as J

data Materials = Materials
  { materialsFlexions :: J.Value, materialsGrammar :: J.Value
  , materialsFlexionHTML :: Text, materialsFlexionMarkdown :: Text
  , materialsGrammarHTML :: Text, materialsGrammarPage :: Text
  , materialsFiles :: [Input], materialsInputs :: [(Text,Input)]
  , materialsReferences :: J.Value
  } deriving Show

materialsBundle :: Materials -> J.Value
materialsBundle m = J.Object
  [("flexions",materialsFlexions m),("grammar",materialsGrammar m)
  ,("flexion_html",J.String (materialsFlexionHTML m)),("flexion_markdown",J.String (materialsFlexionMarkdown m))
  ,("grammar_html",J.String (materialsGrammarHTML m)),("grammar_page",J.String (materialsGrammarPage m))]

fingerprints :: Corpus -> [Input] -> [(Text,Text,Int)]
fingerprints corpus inputs = [(bookId b,T.pack (sha256 bytes),B.length bytes) | (b,(_,bytes)) <- zip (corpusBooks corpus) inputs]

calculateFlexions :: FilePath -> Corpus -> [(Text,Text,Int)] -> AnalysesPaths -> IO (J.Value,[(Text,Input)])
calculateFlexions root corpus manifest paths = do
  editorial <- loadAnalysis root (flexionsPath paths)
  sources <- loadAnalysis root (etymologySourcesPath paths)
  value <- json editorial
  bibliography <- json sources
  report <- checked (buildFlexions corpus manifest (T.pack (sha256 (snd editorial))) value bibliography)
  pure (report,[("editorial",editorial),("documentary_audit",sources)])

calculateGrammar :: FilePath -> Corpus -> [(Text,Text,Int)] -> AnalysesPaths -> J.Value -> Maybe J.Value -> IO (J.Value,[(Text,Input)],J.Value)
calculateGrammar root corpus manifest paths flexions override = do
  editorial <- loadAnalysis root (grammarPath paths)
  sources <- loadAnalysis root (grammarSourcesPath paths)
  original <- json editorial
  audit <- json sources
  references <- checkReferences root audit
  let chosen = maybe original id override
      digest = maybe (sha256 (snd editorial)) (sha256 . E.encodeUtf8 . J.renderJSON) override
  report <- checked (buildGrammar corpus manifest (T.pack digest) (T.pack (sha256 (snd sources))) chosen audit flexions)
  let withOrigin = case (override,report) of
        (Just _,J.Object fs) -> J.Object (("editorial_hash_scope",J.String "canonical_json_override; not original file bytes"):
          ("editorial_base_file_sha256",J.String (T.pack (sha256 (snd editorial)))):fs)
        _ -> report
  pure (withOrigin,[("editorial",editorial),("documentary_audit",sources)],references)

-- These documentary references are checked for existence, not read or treated
-- as calculation inputs. In particular a generated report is not its own source.
checkReferences :: FilePath -> J.Value -> IO J.Value
checkReferences root audit = do
  (_,project,_) <- loadProject root
  (resources,_) <- loadResourceManifest root project
  fields <- case audit of J.Object fs -> pure fs; _ -> ioError (userError "Expected source audit object")
  references <- checked (required fields "reused" >>= asArray >>= mapM asText)
  J.Array <$> forM references (\reference -> do
    path <- checked (relativePath reference)
    let resolved = resolveResourceReference resources path
    actual <- canonicalizePath (root </> resolved)
    exists <- doesFileExist actual
    unless (inside root actual && makeRelative root actual == resolved && exists)
      (ioError (userError "Documentary reference missing or traverses an alias/outside project"))
    pure (J.Object ([("path",J.String reference),("verification",J.String "existence_only; bytes_not_used_for_calculation")]
                   ++ [("resolved_source",J.String (T.pack resolved)) | resolved /= path])) )

pageAssets :: FilePath -> J.Value -> IO (Text,[Input])
pageAssets root report = do
  style <- loadPresentation root "assets" "assets/style.css"
  css <- loadPresentation root "assets" "assets/grammar.css"
  script <- loadPresentation root "assets" "assets/grammar.js"
  page <- checked (grammarPage (digest style) (digest css) (digest script) report)
  pure (page,[css,script])
  where digest = T.pack . sha256 . snd

prepareMaterials :: FilePath -> Corpus -> [Input] -> AnalysesPaths -> IO Materials
prepareMaterials root corpus inputs paths = do
  let manifest = fingerprints corpus inputs
  (flexions,flexInputs) <- calculateFlexions root corpus manifest paths
  (grammar,grammarInputs,references) <- calculateGrammar root corpus manifest paths flexions Nothing
  flexHTML <- checked (flexionHTML flexions)
  markdown <- checked (flexionMarkdown flexions)
  grammarFragment <- checked (grammarHTML "" grammar)
  (page,assets) <- pageAssets root grammar
  let jsonBytes value = E.encodeUtf8 (J.renderJSON value <> "\n")
      outputs = [("data/adendos/genesis-1-1-flexoes-contagens.json",jsonBytes flexions)
                ,("docs/FLEXOES-GN-1-1.md",E.encodeUtf8 markdown)
                ,("data/gramatica-contagens.json",jsonBytes grammar)
                ,("estatisticas/gramatica/index.html",E.encodeUtf8 page)] ++ assets
  pure (Materials flexions grammar flexHTML markdown grammarFragment page outputs
         (flexInputs ++ grammarInputs ++ map ((,) "presentation") assets) references)

projectCorpus :: FilePath -> IO (FilePath,Corpus,[Input],AnalysesPaths)
projectCorpus path = do
  (root,project,_) <- loadProject path
  paths <- maybe (ioError (userError "Project has no explicit analyses configuration")) pure (analysesPaths project)
  (corpus,inputs,_) <- importProjectCorpus root project
  pure (root,corpus,inputs,paths)

flexionsBundle :: FilePath -> IO J.Value
flexionsBundle path = do
  (root,corpus,inputs,paths) <- projectCorpus path
  (report,_) <- calculateFlexions root corpus (fingerprints corpus inputs) paths
  html <- checked (flexionHTML report)
  markdown <- checked (flexionMarkdown report)
  pure (J.Object [("report",report),("html",J.String html),("markdown",J.String markdown)])

grammarBundle :: FilePath -> J.Value -> IO J.Value
grammarBundle path request = do
  fields <- checked (objectFields ["editorial"] [] request)
  value <- checked (required fields "editorial")
  let override = if value == J.Null then Nothing else Just value
  (root,corpus,inputs,paths) <- projectCorpus path
  let manifest = fingerprints corpus inputs
  (flexions,_) <- calculateFlexions root corpus manifest paths
  (report,_,_) <- calculateGrammar root corpus manifest paths flexions override
  html <- checked (grammarHTML "" report)
  (page,_) <- pageAssets root report
  pure (J.Object [("report",report),("html",J.String html),("page",J.String page)])

-- Development formatting API; reports are display inputs, not accepted census
-- annotations. The normal build uses only freshly calculated reports above.
renderMaterial :: FilePath -> J.Value -> IO J.Value
renderMaterial rootPath request = do
  fields <- checked (objectFields ["kind"] ["report","prefix","value","maximum","forms"] request)
  kind <- checked (textField fields "kind")
  let getReport = checked (required fields "report")
      emitText = fmap J.String . checked
      cellInput = do
        value <- checked (required fields "value" >>= nullableNatural)
        maximumValue <- checked (required fields "maximum" >>= natural)
        pure (value,maximumValue)
  case kind of
    "flexion_html" -> getReport >>= emitText . flexionHTML
    "flexion_markdown" -> getReport >>= emitText . flexionMarkdown
    "grammar_html" -> do
      prefix <- checked (textField fields "prefix")
      unless (prefix `elem` ["","../../"]) (ioError (userError "Unsupported grammar output prefix"))
      getReport >>= emitText . grammarHTML prefix
    "grammar_page" -> do
      root <- canonicalizePath rootPath
      report <- getReport
      (page,_) <- pageAssets root report
      pure (J.String page)
    "heat" -> do (value,maximumValue) <- cellInput; pure (J.String (heat value maximumValue))
    "count_cell" -> do (value,maximumValue) <- cellInput; pure (J.String (countCell value maximumValue))
    "verb_cell" -> do
      (value,maximumValue) <- cellInput
      forms <- checked (required fields "forms" >>= asArray >>= mapM form)
      pure (J.String (verbCell value maximumValue forms))
    _ -> ioError (userError "Unknown material renderer")
  where
    form (J.Array [J.String text,J.Boolean attested]) = Right (text,attested)
    form _ = Left "Expected [form,attested]"
    nullableNatural J.Null = Right Nothing
    nullableNatural value = Just <$> natural value
    natural (J.Number text)
      | not (T.null text) && T.all (\c -> c >= '0' && c <= '9') text =
          Right (T.foldl' (\n c -> n*10 + toInteger (fromEnum c-fromEnum '0')) 0 text)
    natural _ = Left "Expected nonnegative integer count"
