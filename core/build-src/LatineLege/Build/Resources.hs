{-# LANGUAGE OverloadedStrings #-}
-- Explicit byte copies of the existing public documentary resources. No globs,
-- research-date inference, content rendering, or authorization for new routes.
module LatineLege.Build.Resources
  ( Resource, resourceSource, resourceTarget, resourceTargets, parseResources
  , loadResourceManifest, prepareResources, resolveResourceReference ) where

import Control.Monad (forM, unless)
import Data.List (nub, sort, isSuffixOf, isPrefixOf)
import Data.Text (Text)
import System.Directory (canonicalizePath)
import System.FilePath (makeRelative, (</>))
import LatineLege.Build.Editorial
import LatineLege.Build.Inputs
import qualified LatineLege.Build.JSON as J

-- Positional constructor hidden: exported accessors are ordinary functions,
-- not record selectors that could bypass validation through record update.
data Resource = Resource FilePath FilePath
  deriving (Eq, Show)

resourceSource :: Resource -> FilePath
resourceSource (Resource source _) = source

resourceTarget :: Resource -> FilePath
resourceTarget (Resource _ target) = target

-- Closed public surface, not a second source-of-truth table. The manifest owns
-- mappings; constraints below admit only the corresponding source-layer file.
resourceTargets :: [FilePath]
resourceTargets = map ("data/" ++)
  ["adendos/genesis-1-1-consultas.json", "adendos/genesis-1-1-flexoes.json"
  ,"adendos/genesis-1-1-medieval-consultas.json", "adendos/genesis-1-1-medieval-fontes.json"
  ,"adendos/genesis-1-1-medieval.json", "adendos/genesis-1-1.json"
  ,"adendos/genesis-1-2-consultas.json", "adendos/genesis-1-2.json"
  ,"adendos/genesis-1-3-consultas.json", "adendos/genesis-1-3-etimologias-consultas.json"
  ,"adendos/genesis-1-3-etimologias-fontes.json", "adendos/genesis-1-3-etimologias.json"
  ,"adendos/genesis-1-3.json", "adendos/genesis-etimologias-consultas.json"
  ,"adendos/genesis-etimologias-fontes.json", "adendos/genesis-etimologias.json"
  ,"estudo-guiado.json", "etymology/genesis-1-1-consultas.json", "etymology/genesis-1-1.json"
  ,"familias.json", "gramatica-contextual.json", "gramatica-fontes.json"]

sourceFor :: FilePath -> FilePath
sourceFor target
  | target == "data/estudo-guiado.json" = "arquivo/jornada/estudo-guiado.json"
  | "data/etymology/" `isPrefixOf` target || any (`isSuffixOf` target) ["-fontes.json","-consultas.json"] = "documental/" ++ drop 5 target
  | otherwise = "editorial/" ++ drop 5 target

parseResources :: J.Value -> Either String [Resource]
parseResources value = do
  fields <- objectFields ["schema_version","resources"] [] value
  version <- intField fields "schema_version"
  unless (version == 1) (Left "Unsupported distribution schema")
  rows <- required fields "resources" >>= asArray >>= mapM row
  unless (sort (map resourceTarget rows) == sort resourceTargets)
    (Left "Distribution must declare all 22 existing public resource routes exactly once")
  unless (length (nub (map resourceSource rows)) == length rows)
    (Left "Duplicate resource source")
  pure rows
  where
    row value' = do
      fields <- objectFields ["source","target"] [] value'
      source <- textField fields "source" >>= relativePath
      target <- textField fields "target" >>= relativePath
      unless (target `elem` resourceTargets && source == sourceFor target)
        (Left "Resource mapping is not an existing public route from its designated source layer")
      pure (Resource source target)

-- Validate logical AND canonical names: aliases may not turn data/ or private
-- material into an input, even when they resolve somewhere inside the project.
loadResourceManifest :: FilePath -> Project -> IO ([Resource], Maybe Input)
loadResourceManifest root project = case distributionPath project of
  Nothing -> pure ([],Nothing)
  Just path -> do
    config <- loadPresentation root "editorial" path
    rows <- json config >>= checked . parseResources
    mapM_ (validateSource root) rows
    pure (rows,Just config)

validateSource :: FilePath -> Resource -> IO ()
validateSource root row = do
  actual <- canonicalizePath (root </> resourceSource row)
  unless (inside root actual && makeRelative root actual == resourceSource row)
    (ioError (userError "Resource source traverses an alias or leaves its designated source layer"))

prepareResources :: FilePath -> Project -> IO ([Resource],[Input],[(Text,Input)])
prepareResources root project = do
  (rows,config) <- loadResourceManifest root project
  copies <- forM rows $ \row -> do
    input <- load root (resourceSource row)
    -- Public resources are UTF-8 JSON; validate transport for the text export,
    -- while retaining and writing the untouched original bytes.
    _ <- decode input
    pure ((resourceTarget row,snd input),("resource_source",input))
  pure (rows,map fst copies,maybe [] (\input -> [("distribution_configuration",input)]) config ++ map snd copies)

resolveResourceReference :: [Resource] -> FilePath -> FilePath
resolveResourceReference rows path = maybe path resourceSource (findTarget rows)
  where
    findTarget [] = Nothing
    findTarget (row:rest) | resourceTarget row == path = Just row
                          | otherwise = findTarget rest
