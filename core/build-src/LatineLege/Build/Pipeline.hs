{-# LANGUAGE OverloadedStrings #-}
module LatineLege.Build.Pipeline (Plan(..), prepare, materialize, verifyLegacy, safeOutputDirectory) where

import Control.Monad (forM, forM_, unless, when)
import qualified Data.ByteString as B
import Data.List (sort)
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
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Render

data Plan = Plan { planFiles :: [(FilePath,B.ByteString)], planCorpus :: Corpus } deriving Show

checked :: Either String a -> IO a
checked = either (ioError . userError) pure

load :: FilePath -> FilePath -> IO (FilePath,B.ByteString)
load root rel = do
  actual <- canonicalizePath (root </> rel)
  unless (inside root actual) (ioError (userError "Input resolves outside project"))
  bytes <- B.readFile actual
  pure (rel,bytes)

decode :: (FilePath,B.ByteString) -> IO Text
decode (path,bytes) = either (\e -> ioError (userError (path ++ ": invalid UTF-8: " ++ show e))) pure (E.decodeUtf8' bytes)
json :: (FilePath,B.ByteString) -> IO J.Value
json bytes = decode bytes >>= checked . J.parseJSON
inside :: FilePath -> FilePath -> Bool
inside root path = let relative = makeRelative root path in not (isAbsolute relative) && relative /= ".." && not (".." `elem` splitDirectories relative)

prepare :: FilePath -> IO Plan
prepare rootPath = do
  root <- canonicalizePath rootPath
  configInput <- load root "editorial/projeto.json"
  project <- json configInput >>= checked . parseProject
  unless ("corpus/" `prefix` sourceDirectory project && all ("editorial/" `prefix`) [catalogPath project,readingsPath project,lessonsDirectory project])
    (ioError (userError "Source/editorial layer paths must remain in corpus/ and editorial/"))
  catalogInput <- load root (catalogPath project)
  meta <- decode catalogInput >>= checked . parseCatalog
  actual <- listDirectory (root </> sourceDirectory project)
  let names = sort [name | name <- actual, takeExtension name == ".txt"]
  unless (names == sort [T.unpack key <.> "txt" | (key,_) <- meta]) (ioError (userError "Catalogue and textual source files differ"))
  textualInputs <- forM meta $ \(key,_) -> load root (sourceDirectory project </> T.unpack key <.> "txt")
  textual <- mapM decode textualInputs
  corpus <- checked (parseCorpus meta (zip (map fst meta) textual))
  readingInput <- load root (readingsPath project)
  readings <- json readingInput >>= checked . parseReadings
  namesLessons <- sort . filter ((==".json") . takeExtension) <$> listDirectory (root </> lessonsDirectory project)
  lessonInputs <- mapM (load root . (lessonsDirectory project </>)) namesLessons
  lessons <- mapM json lessonInputs >>= checked . parseLessons
  prepared <- checked (validateLessons corpus readings lessons)
  style <- load root "assets/style.css"
  let page = E.encodeUtf8 (lessonPage (T.pack (sha256 (snd style))) prepared)
      jsonBytes value = E.encodeUtf8 (J.renderJSON value <> "\n")
      books = [("assets/books/" ++ pad n ++ ".js", E.encodeUtf8 ("window.LatineLegeBooks = window.LatineLegeBooks || {}; window.LatineLegeBooks[" <> J.jsJSON (J.String (bookId book)) <> "] = " <> J.jsJSON (bookPayload book) <> ";\n")) | (n,book) <- zip [1::Int ..] (corpusBooks corpus)]
      outputs = [("licoes.html",page),("assets/style.css",snd style),("data/catalogo.json",jsonBytes (catalogue corpus)),("calculados/frequencias-exatas.json",jsonBytes (exactReport corpus))] ++ books
      inputs = [("configuration",configInput),("editorial",catalogInput),("editorial",readingInput),("presentation",style)]
               ++ map ((,) "textual_source") textualInputs ++ map ((,) "editorial") lessonInputs
      entry role (path,bytes) = J.Object [("role",J.String role),("path",J.String (T.pack path)),("sha256",J.String (T.pack (sha256 bytes)))]
      manifest = J.Object
        [("schema_version",J.Number "1"),("producer",J.String "latine-lege-build; GHC boot libraries only")
        ,("compiler",J.String (T.pack (compilerName ++ "-" ++ showVersion compilerVersion)))
        ,("source",J.Object [("id",J.String (sourceId project)),("kind",J.String "digital_transcription"),("limitations",J.String (sourceLimitations project))])
        ,("inputs",J.Array [entry role file | (role,file) <- inputs])
        ,("outputs",J.Array [entry (if "calculados/" `prefix` path then "calculated" else "distribution") file | file@(path,_) <- outputs])
        ,("manifest_self_hash_included",J.Boolean False)
        ,("status",J.String "Partial migration artefacts, not a complete deployable site. No atlas, network or inferred grammar.")]
  pure (Plan (outputs ++ [("manifest.json",jsonBytes manifest)]) corpus)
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
    unless (inside target parent && not link && not temporaryExists && not temporaryLink)
      (ioError (userError "Unsafe output route/symlink or preexisting temporary file"))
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

verifyLegacy :: FilePath -> Plan -> IO ()
verifyLegacy root plan = do
  forM_ ["licoes.html"] $ \path -> do
    original <- B.readFile (root </> path)
    generated <- maybe (ioError (userError "Missing planned lesson output")) pure (lookup path (planFiles plan))
    unless (original == generated) (ioError (userError ("Legacy byte parity failed: " ++ path)))
  forM_ (planFiles plan) $ \(path,generated) ->
    when (path == "data/catalogo.json" || takeDirectory path == "assets/books") $ do
      (_,original) <- load root path
      a <- extract path original
      b <- extract path generated
      unless (J.renderJSON a == J.renderJSON b) (ioError (userError ("Legacy data parity failed: " ++ path)))
  where
    extract path bytes
      | takeExtension path == ".json" = json (path,bytes)
      | otherwise = do
        text <- decode (path,bytes)
        let (_,suffix) = T.breakOn "] = " text
        unless (not (T.null suffix)) (ioError (userError "Unknown legacy book wrapper"))
        let payload = T.strip (T.drop 4 suffix)
        unless (T.isSuffixOf ";" payload) (ioError (userError "Unknown legacy book suffix"))
        checked (J.parseJSON (T.dropEnd 1 payload))
