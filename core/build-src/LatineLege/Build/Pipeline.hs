{-# LANGUAGE OverloadedStrings #-}
module LatineLege.Build.Pipeline (Plan(..), prepare, exportBundle, readingBundle, analyzeBundle, materialize, synchronize, synchronizeResources, synchronizationFiles, artifactBundle, verifyLegacy, safeOutputDirectory) where

import Control.Monad (foldM, forM, forM_, unless, when)
import qualified Data.ByteString as B
import Data.List (sort)
import qualified Data.Map.Strict as M
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.Encoding as E
import System.Directory
import System.FilePath
import System.IO.Error (catchIOError, isDoesNotExistError)
import System.Info (compilerName, compilerVersion)
import Data.Version (showVersion)
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial
import LatineLege.Build.Hash
import LatineLege.Build.Inputs
import LatineLege.Build.Materials
import LatineLege.Build.Resources
import LatineLege.Build.Site
import LatineLege.Build.Frequency
import LatineLege.Build.Indices
import LatineLege.Build.Unicode (unicodeVersion)
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Render

data Plan = Plan
  { planFiles :: [(FilePath,B.ByteString)], planCorpus :: Corpus
  , planIndexes :: J.Value, planFrequency :: J.Value, planReport :: J.Value, planLog :: Text
  , planLessonPage :: Text, planMaterials :: Maybe Materials, planPublication :: Maybe Publication
  , planResources :: [Resource]
  } deriving Show

exportBundle :: Plan -> J.Value
exportBundle plan = J.Object
  [("books",J.Object [(bookId b,bookPayload b) | b <- corpusBooks (planCorpus plan)])
  ,("catalog",catalogue (planCorpus plan)),("frequency",planFrequency plan)
  ,("indexes",planIndexes plan),("report",planReport plan),("log",J.String (planLog plan))
  ,("lesson_page",J.String (planLessonPage plan))
  ,("materials",maybe J.Null materialsBundle (planMaterials plan))
  ,("publication",maybe J.Null publicationBundle (planPublication plan))
  ,("resources",J.Object [(T.pack (resourceTarget r),J.String (E.decodeUtf8 bytes))
                         | r <- planResources plan, Just bytes <- [lookup (resourceTarget r) (planFiles plan)]])]

-- A small pure JSON interface also permits synthetic fixtures without a filesystem
-- project, and lets the remaining Python renderers consume Haskell calculations.
analyzeBundle :: J.Value -> Either String J.Value
analyzeBundle value = do
  fs <- objectFields ["catalog", "sources", "families", "family_revision"] [] value
  meta <- required fs "catalog" >>= asArray >>= mapM pair
  sources <- required fs "sources" >>= asArray >>= mapM pair
  c <- parseCorpus meta sources
  family <- required fs "families"
  revision <- textField fs "family_revision"
  indexes <- buildIndexes c revision family
  pure (J.Object [("indexes",indexes),("books",J.Object [(bookId b,bookPayload b) | b <- corpusBooks c])])
  where
    pair (J.Array [a,b]) = (,) <$> asText a <*> asText b
    pair _ = Left "Expected [id,text] pair"

readingBundle :: FilePath -> IO J.Value
readingBundle rootPath = do
  root <- canonicalizePath rootPath
  input <- loadPresentation root "editorial" "editorial/leituras.json"
  value <- json input
  readings <- checked (parseReadings value)
  let keys = M.keys (M.fromList [(readingBook r,()) | r <- readings])
  sources <- forM keys $ \key -> do
    -- Catalogue parsing enforces the same filename policy as the full build.
    _ <- checked (parseCatalog (key <> "\t" <> key <> "\n"))
    source <- loadPresentation root "corpus" ("corpus/vulgate" </> T.unpack key <.> "txt") >>= decode
    pure (key,source)
  c <- checked (parseCorpus [(key,key) | key <- keys] sources)
  scope <- checked (scopeOf value)
  report <- checked (buildReport c scope readings)
  logText <- checked (renderLog report)
  pure (J.Object [("report",report),("log",J.String logText)])

scopeOf :: J.Value -> Either String Text
scopeOf value = objectFields ["schema_version","scope","verses"] [] value >>= (`textField` "scope")

prepare :: FilePath -> IO Plan
prepare rootPath = do
  (root,project,configInput) <- loadProject rootPath
  (resources,resourceFiles,resourceInputs) <- prepareResources root project
  (corpus,textualInputs,catalogInput) <- importProjectCorpus root project
  readingInput <- loadPresentation root "editorial" (readingsPath project)
  readingValue <- json readingInput
  readings <- checked (parseReadings readingValue)
  scope <- checked (scopeOf readingValue)
  report <- checked (buildReport corpus scope readings)
  logText <- checked (renderLog report)
  familyInput <- loadAnalysis root "editorial/familias.json"
  family <- json familyInput
  indexes <- checked (buildIndexes corpus (T.pack (sha256 (snd familyInput))) family)
  lessonDirectory <- sourcePath root "editorial" (lessonsDirectory project)
  namesLessons <- sort . filter ((==".json") . takeExtension) <$> listDirectory lessonDirectory
  lessonInputs <- mapM (loadPresentation root "editorial" . (lessonsDirectory project </>)) namesLessons
  lessons <- mapM json lessonInputs >>= checked . parseLessons
  prepared <- checked (validateLessons corpus readings lessons)
  style <- loadPresentation root "assets" "assets/style.css"
  materials <- traverse (prepareMaterials root corpus textualInputs) (analysesPaths project)
  let frequency = globalFrequency corpus
      expectedTokens = J.Number (T.pack (show (countTokens (corpusCounts corpus))))
  case frequency of
    J.Object fields -> unless (lookup "tokens" fields == Just expectedTokens)
      (ioError (userError "Exact and normalized tokenization disagree; requires editorial review"))
    _ -> ioError (userError "Invalid internal frequency report")
  let pageText = lessonPage (T.pack (sha256 (snd style))) prepared
      page = E.encodeUtf8 pageText
      jsonBytes value = E.encodeUtf8 (J.renderJSON value <> "\n")
      books = [("assets/books/" ++ pad n ++ ".js", E.encodeUtf8 ("window.LatineLegeBooks = window.LatineLegeBooks || {}; window.LatineLegeBooks[" <> J.jsJSON (J.String (bookId book)) <> "] = " <> J.jsJSON (bookPayload book) <> ";\n")) | (n,book) <- zip [1::Int ..] (corpusBooks corpus)]
      indexSummary = case indexes of J.Object fields -> J.Object [(key,v) | (key,v) <- fields, key `elem` ["schema_version","family_revision","summary","books"]]; _ -> J.Null
      baseOutputs = [("licoes.html",page),("assets/style.css",snd style),("data/catalogo.json",jsonBytes (catalogue corpus)),("calculados/frequencias-exatas.json",jsonBytes (exactReport corpus))
        ,("assets/indices-data.js",E.encodeUtf8 ("window.LatineLegeIndexes = " <> J.jsJSON indexes <> ";\n"))
        ,("assets/corpus-frequency.js",E.encodeUtf8 ("window.LatineLegeCorpusFrequency = " <> J.jsJSON frequency <> ";\n"))
        ,("data/estatisticas-indices.json",jsonBytes indexSummary),("data/repeticoes.json",jsonBytes report)
        ,("docs/LOG-LEITURAS.md",E.encodeUtf8 logText)] ++ books ++ maybe [] materialsFiles materials
      baseInputs = [("configuration",configInput),("editorial",catalogInput),("editorial",readingInput),("editorial",familyInput),("presentation",style)]
               ++ map ((,) "textual_source") textualInputs ++ map ((,) "editorial") lessonInputs
               ++ maybe [] materialsInputs materials
  publication <- case (publicationPaths project,materials) of
    (Nothing,_) -> pure Nothing
    (Just paths,Just m) -> Just <$> preparePublication root paths corpus readings prepared indexes frequency report m baseOutputs
    _ -> ioError (userError "Publication requires freshly calculated materials")
  let generated = baseOutputs ++ maybe [] publicationFiles publication
      analyticalInputs = baseInputs ++ maybe [] publicationInputs publication
  unless (all (\(path,_) -> path `notElem` map fst generated) resourceFiles)
    (ioError (userError "Resource output overlaps a generated/presentation output"))
  outputs <- checked (uniqueFiles (generated ++ resourceFiles))
  -- Repeated copies retain the analytical role, but must agree in bytes.
  -- This detects inconsistent reads; it is not a concurrent-filesystem sandbox.
  inputs <- checked (coalesceResourceInputs analyticalInputs resourceInputs)
  let entry role (path,bytes) = J.Object [("role",J.String role),("path",J.String (T.pack path)),("sha256",J.String (T.pack (sha256 bytes)))]
      manifest = J.Object
        [("schema_version",J.Number "1"),("producer",J.String "latine-lege-build; GHC boot libraries only")
        ,("unicode",J.String unicodeVersion)
        ,("normalization_policy",J.String "default-full-lower+NFD-minus-Mn+ae-oe; v1")
        ,("compiler",J.String (T.pack (compilerName ++ "-" ++ showVersion compilerVersion)))
        ,("source",J.Object [("id",J.String (sourceId project)),("kind",J.String "digital_transcription"),("limitations",J.String (sourceLimitations project))])
        ,("inputs",J.Array [entry role file | (role,file) <- inputs])
        ,("resource_copies",J.Array [J.Object [("source",J.String (T.pack (resourceSource r))),("target",J.String (T.pack (resourceTarget r))),("sha256",J.String (T.pack (sha256 bytes))),("verification",J.String "exact_bytes; not_a_new_consultation")] | r <- resources, Just bytes <- [lookup (resourceTarget r) resourceFiles]])
        ,("outputs",J.Array [entry (if path `elem` map resourceTarget resources then "copied_resource" else if "calculados/" `prefix` path || "docs/" `prefix` path || ("data/" `prefix` path && path /= "data/catalogo.json") then "calculated" else "distribution") file | file@(path,_) <- outputs])
        ,("reference_checks",maybe (J.Array []) materialsReferences materials)
        ,("manifest_self_hash_included",J.Boolean False)
        ,("status",J.String "Reader/library pages and calculations only; audit/research distribution still assembled by whitelist. No atlas, network or inferred grammar.")]
  pure (Plan (outputs ++ [("manifest.json",jsonBytes manifest)]) corpus indexes frequency report logText pageText materials publication resources)
  where
    prefix start value = take (length start) value == start
    pad n = replicate (3-length (show n)) '0' ++ show n

safeOutputDirectory :: FilePath -> FilePath -> IO FilePath
safeOutputDirectory rootPath output = do
  root <- canonicalizePath rootPath
  let requested = if isAbsolute output then output else root </> output
  target <- canonicalizePath requested
  distribution <- canonicalizePath (root </> "dist")
  unless (distribution == normalise (root </> "dist") && inside distribution target && target /= distribution) (ioError (userError "Output must be a subdirectory of project dist/, never a source/editorial directory"))
  pure target

-- Check mode is byte-sensitive and has no writes, including mkdir/mtime changes.
-- Validation completes before writing. Files are replaced individually via rename.
materialize :: Bool -> FilePath -> Plan -> IO ()
materialize check target plan = do
  -- Reject unsafe filesystem routes for the entire plan before any writes.
  forM_ (planFiles plan) $ \(relative,_) -> do
    let path = target </> relative
    parent <- canonicalizePath (takeDirectory path)
    link <- isLink path
    temporaryExists <- doesPathExist (path <.> "latine-lege-tmp")
    temporaryLink <- isLink (path <.> "latine-lege-tmp")
    occupied <- doesPathExist path
    file <- doesFileExist path
    unless (inside target parent && parent == normalise (takeDirectory path)
            && not link && not temporaryExists && not temporaryLink && (not occupied || file))
      (ioError (userError "Unsafe output route/symlink or preexisting temporary file"))
    -- A directory at a file route, or a file at any parent route, is a
    -- deterministic collision: reject it before writing any other artifact.
    forM_ (scanl (</>) target (splitDirectories (takeDirectory relative))) $ \directory -> do
      present <- doesPathExist directory
      isDirectory <- doesDirectoryExist directory
      unless (not present || isDirectory)
        (ioError (userError "Output parent route is not a directory"))
  forM_ (planFiles plan) (writeOne check target)

isLink :: FilePath -> IO Bool
isLink path = catchIOError (pathIsSymbolicLink path) (\e -> if isDoesNotExistError e then pure False else ioError e)

writeOne :: Bool -> FilePath -> (FilePath,B.ByteString) -> IO ()
writeOne check target (relative,bytes) = do
  let path = target </> relative
  parent <- canonicalizePath (takeDirectory path)
  unless (inside target parent) (ioError (userError "Output parent escapes distribution directory"))
  exists <- doesFileExist path
  same <- if exists then (==bytes) <$> B.readFile path else pure False
  unless same $ if check then ioError (userError ("Stale/missing output: " ++ relative)) else do
    createDirectoryIfMissing True (takeDirectory path)
    symlink <- isLink path
    when symlink (ioError (userError "Refusing output symlink"))
    let temporary = path <.> "latine-lege-tmp"
    tempExists <- doesPathExist temporary
    when tempExists (ioError (userError "Temporary output path already exists"))
    B.writeFile temporary bytes
    renameFile temporary path

uniqueFiles :: [Input] -> Either String [Input]
uniqueFiles files = fmap (reverse . snd) (foldM step (M.empty,[]) files)
  where
    step (seen,rows) file@(path,bytes) = case M.lookup path seen of
      Nothing -> Right (M.insert path bytes seen,file:rows)
      Just prior | prior == bytes -> Right (seen,rows)
      _ -> Left ("Conflicting output bytes: " ++ path)

uniqueInputs :: [(Text,Input)] -> Either String [(Text,Input)]
uniqueInputs files = fmap (reverse . snd) (foldM step (M.empty,[]) files)
  where
    step (seen,rows) file@(role,(path,bytes)) = case M.lookup path seen of
      Nothing -> Right (M.insert path (role,bytes) seen,file:rows)
      Just prior | prior == (role,bytes) -> Right (seen,rows)
      _ -> Left ("Conflicting input layer/bytes: " ++ path)

coalesceResourceInputs :: [(Text,Input)] -> [(Text,Input)] -> Either String [(Text,Input)]
coalesceResourceInputs analytical resources = do
  adjusted <- mapM attachRole resources
  uniqueInputs (analytical ++ adjusted)
  where
    known = M.fromList [(path,(role,bytes)) | (role,(path,bytes)) <- analytical]
    attachRole entry@(_,input@(path,bytes)) = case M.lookup path known of
      Nothing -> Right entry
      Just (role,prior)
        | prior == bytes -> Right (role,input)
        | otherwise -> Left ("Conflicting input layer/bytes: " ++ path)

-- Root synchronization is explicit and only for existing generated routes.
-- Authored assets, textual/editorial inputs and the build manifest are excluded.
synchronizationFiles :: Plan -> [Input]
synchronizationFiles plan = filter (allowed . fst) (planFiles plan)
  where
    allowed path = path `elem` map resourceTarget (planResources plan) || path `elem`
      ["index.html","licoes.html","data/catalogo.json","data/repeticoes.json","data/estatisticas-indices.json"
      ,"data/gramatica-contagens.json","data/adendos/genesis-1-1-flexoes-contagens.json"
      ,"docs/LOG-LEITURAS.md","docs/FLEXOES-GN-1-1.md","estatisticas/gramatica/index.html"
      ,"assets/indices-data.js","assets/corpus-frequency.js"]
      || path `elem` ["adendos/genesis-1-" ++ show n ++ "/index.html" | n <- [1::Int ..3]]
      || path `elem` ["assets/books/" ++ replicate (3-length (show n)) '0' ++ show n ++ ".js" | n <- [1..length (corpusBooks (planCorpus plan))]]

artifactBundle :: Plan -> IO J.Value
artifactBundle plan = J.Object <$> mapM (\file@(path,_) -> do text <- decode file; pure (T.pack path,J.String text)) (synchronizationFiles plan)

synchronize :: Bool -> FilePath -> Plan -> IO ()
synchronize check rootPath plan = do
  root <- canonicalizePath rootPath
  unless (case planPublication plan of Just _ -> True; Nothing -> False)
    (ioError (userError "Root synchronization requires the complete reader/library configuration"))
  unless (length (planResources plan) == length resourceTargets)
    (ioError (userError "Root synchronization requires the complete distribution configuration"))
  synchronizeFiles check root (synchronizationFiles plan) plan

-- Bootstrap only public byte copies, never masking stale calculated HTML/JSON.
-- prepare has already loaded and validated all copy sources before preflight.
synchronizeResources :: FilePath -> Plan -> IO ()
synchronizeResources rootPath plan = do
  root <- canonicalizePath rootPath
  unless (length (planResources plan) == length resourceTargets && case planPublication plan of Just _ -> True; Nothing -> False)
    (ioError (userError "Resource synchronization requires the complete distribution/publication configuration"))
  let files = filter ((`elem` map resourceTarget (planResources plan)) . fst) (planFiles plan)
  synchronizeFiles False root files plan

synchronizeFiles :: Bool -> FilePath -> [Input] -> Plan -> IO ()
synchronizeFiles check root files plan = do
  forM_ files $ \(relative,_) -> do
    parent <- canonicalizePath (root </> takeDirectory relative)
    unless (dropTrailingPathSeparator parent == dropTrailingPathSeparator (normalise (root </> takeDirectory relative)))
      (ioError (userError ("Generated root route traverses an aliased directory: " ++ relative)))
  -- The same whole-plan preflight and per-file rename as dist/, but with a
  -- closed route set: this operation cannot write corpus/editorial/source assets.
  materialize check root (plan {planFiles=files})

verifyLegacy :: FilePath -> Plan -> IO ()
verifyLegacy rootPath plan = do
  root <- canonicalizePath rootPath
  forM_ (["licoes.html"] ++ ["estatisticas/gramatica/index.html" | Just _ <- [planMaterials plan]]
           ++ ["adendos/genesis-1-" ++ show n ++ "/index.html" | Just _ <- [planPublication plan], n <- [1::Int ..3]]) $ \path -> do
    original <- B.readFile (root </> path)
    generated <- maybe (ioError (userError "Missing planned lesson output")) pure (lookup path (planFiles plan))
    unless (original == generated) (ioError (userError ("Legacy byte parity failed: " ++ path)))
  forM_ (planPublication plan) $ \_ -> do
    original <- load root "index.html" >>= decode
    generated <- maybe (ioError (userError "Missing reader output")) (decode . (,) "index.html") (lookup "index.html" (planFiles plan))
    same <- checked (equivalentReader original generated)
    unless same (ioError (userError "Reader HTML/bootstrap parity failed"))
  forM_ (planFiles plan) $ \(path,generated) ->
    when (path `elem` ["data/catalogo.json","data/repeticoes.json","data/estatisticas-indices.json","assets/indices-data.js","assets/corpus-frequency.js","data/gramatica-contagens.json","data/adendos/genesis-1-1-flexoes-contagens.json"] || takeDirectory path == "assets/books") $ do
      (_,original) <- load root path
      a <- extract path original
      b <- extract path generated
      unless (J.renderJSON a == J.renderJSON b) (ioError (userError ("Legacy data parity failed: " ++ path)))
  where
    extract path bytes
      | takeExtension path == ".json" = json (path,bytes)
      | otherwise = do
        text <- decode (path,bytes)
        let marker = if takeDirectory path == "assets/books" then "] = " else " = "
            (_,suffix) = T.breakOn marker text
        unless (not (T.null suffix)) (ioError (userError "Unknown legacy JavaScript wrapper"))
        let payload = T.strip (T.drop (T.length marker) suffix)
        unless (T.isSuffixOf ";" payload) (ioError (userError "Unknown legacy book suffix"))
        checked (J.parseJSON (T.dropEnd 1 payload))
