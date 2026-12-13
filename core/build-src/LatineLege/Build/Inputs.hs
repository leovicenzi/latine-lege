{-# LANGUAGE OverloadedStrings #-}
-- Strict project-local IO boundary shared by the build and diagnostic commands.
module LatineLege.Build.Inputs
  ( Input, checked, load, loadAnalysis, loadPresentation, sourcePath, decode, json, inside, loadProject, importProjectCorpus ) where

import Control.Monad (forM, unless)
import qualified Data.ByteString as B
import Data.List (sort)
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.Encoding as E
import System.Directory (canonicalizePath, listDirectory)
import System.FilePath
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial
import qualified LatineLege.Build.JSON as J

type Input = (FilePath,B.ByteString)

checked :: Either String a -> IO a
checked = either (ioError . userError) pure

inside :: FilePath -> FilePath -> Bool
inside root path = let relative = makeRelative root path in not (isAbsolute relative) && relative /= ".." && not (".." `elem` splitDirectories relative)

load :: FilePath -> FilePath -> IO Input
load root rel = do
  _ <- checked (relativePath (T.pack rel))
  actual <- canonicalizePath (root </> rel)
  unless (inside root actual) (ioError (userError "Input resolves outside project"))
  bytes <- B.readFile actual
  pure (rel,bytes)

loadAnalysis :: FilePath -> FilePath -> IO Input
loadAnalysis root path = do
  _ <- checked (analysisInputPath (T.pack path))
  canonicalRoot <- canonicalizePath root
  actual <- canonicalizePath (canonicalRoot </> path)
  unless (inside canonicalRoot actual) (ioError (userError "Analysis input resolves outside project"))
  _ <- checked (analysisInputPath (T.pack (makeRelative canonicalRoot actual)))
  load canonicalRoot path

-- Files and directories must remain in their declared source namespace, even
-- through aliases. Shared by editorial, corpus and presentation boundaries.
sourcePath :: FilePath -> FilePath -> FilePath -> IO FilePath
sourcePath root namespace path = do
  _ <- checked (relativePath (T.pack path))
  canonicalRoot <- canonicalizePath root
  let prefix = namespace ++ "/"
  actual <- canonicalizePath (canonicalRoot </> path)
  unless (prefix `isPrefix` path && prefix `isPrefix` makeRelative canonicalRoot actual && inside canonicalRoot actual)
    (ioError (userError "Source path resolves outside its source layer"))
  pure actual
  where isPrefix start value = take (length start) value == start

loadPresentation :: FilePath -> FilePath -> FilePath -> IO Input
loadPresentation root namespace path = do
  _ <- sourcePath root namespace path
  load root path

decode :: Input -> IO Text
decode (path,bytes) = either (\e -> ioError (userError (path ++ ": invalid UTF-8: " ++ show e))) pure (E.decodeUtf8' bytes)

json :: Input -> IO J.Value
json bytes = decode bytes >>= checked . J.parseJSON

loadProject :: FilePath -> IO (FilePath,Project,Input)
loadProject rootPath = do
  root <- canonicalizePath rootPath
  input <- loadPresentation root "editorial" "editorial/projeto.json"
  project <- json input >>= checked . parseProject
  unless ("corpus/" `prefix` sourceDirectory project && all ("editorial/" `prefix`) [catalogPath project,readingsPath project,lessonsDirectory project])
    (ioError (userError "Source/editorial layer paths must remain in corpus/ and editorial/"))
  pure (root,project,input)
  where prefix start value = take (length start) value == start

importProjectCorpus :: FilePath -> Project -> IO (Corpus,[Input],Input)
importProjectCorpus root project = do
  catalogInput <- loadPresentation root "editorial" (catalogPath project)
  meta <- decode catalogInput >>= checked . parseCatalog
  directory <- sourcePath root "corpus" (sourceDirectory project)
  actual <- listDirectory directory
  let names = sort [name | name <- actual, takeExtension name == ".txt"]
  unless (names == sort [T.unpack key <.> "txt" | (key,_) <- meta]) (ioError (userError "Catalogue and textual source files differ"))
  textualInputs <- forM meta $ \(key,_) -> loadPresentation root "corpus" (sourceDirectory project </> T.unpack key <.> "txt")
  textual <- mapM decode textualInputs
  corpus <- checked (parseCorpus meta (zip (map fst meta) textual))
  pure (corpus,textualInputs,catalogInput)
