{-# LANGUAGE OverloadedStrings #-}
module ResourceTest (runResourceTests) where

import Control.Exception (IOException, bracket, try)
import Control.Monad (forM_, unless)
import qualified Data.ByteString as B
import Data.Either (isLeft)
import qualified Data.Text as T
import qualified Data.Text.Encoding as E
import System.Directory
import System.Environment (lookupEnv, setEnv, unsetEnv)
import System.FilePath
import System.IO (openTempFile, hClose)
import LatineLege.Build.Editorial
import LatineLege.Build.Pipeline
import LatineLege.Build.Materials (flexionsBundle, grammarBundle)
import LatineLege.Build.Resources
import qualified LatineLege.Build.JSON as J

assert :: String -> Bool -> IO ()
assert label ok = unless ok (ioError (userError label))

rejectIO :: String -> IO a -> IO ()
rejectIO label action = do
  result <- try (action >> pure ()) :: IO (Either IOException ())
  assert label (isLeft result)

expect :: Either String a -> IO a
expect = either (ioError . userError) pure

copyTree :: FilePath -> FilePath -> IO ()
copyTree from to = do
  createDirectoryIfMissing True to
  names <- listDirectory from
  forM_ names $ \name -> do
    directory <- doesDirectoryExist (from </> name)
    if directory then copyTree (from </> name) (to </> name)
      else copyFile (from </> name) (to </> name)

withFixture :: (FilePath -> IO a) -> IO a
withFixture = bracket create removePathForcibly
  where
    create = do
      temporary <- getTemporaryDirectory
      (path,handle) <- openTempFile temporary "latine-lege-resources"
      hClose handle
      removeFile path
      createDirectory path
      canonicalizePath path

runResourceTests :: IO ()
runResourceTests = do
  projectRoot <- canonicalizePath "."
  project <- B.readFile (projectRoot </> "editorial/projeto.json") >>= expect . J.parseJSON . E.decodeUtf8 >>= expect . parseProject
  config <- B.readFile (projectRoot </> "editorial/distribuicao.json") >>= expect . J.parseJSON . E.decodeUtf8
  rows <- expect (parseResources config)
  assert "22 closed resource routes" (length rows == 22)
  firstRow <- case rows of r:_ -> pure r; _ -> ioError (userError "missing first resource")
  lastRow <- case reverse rows of r:_ -> pure r; _ -> ioError (userError "missing last resource")
  let mapping source target = J.Object [("source",J.String source),("target",J.String target)]
      manifest items = J.Object [("schema_version",J.Number "1"),("resources",J.Array items)]
      entries = [mapping (T.pack (resourceSource r)) (T.pack (resourceTarget r)) | r <- rows]
      bad label value = assert label (isLeft (parseResources value))
  forM_ [("schema_version",J.Number "1"),("resources",J.Array entries)] $ \duplicate ->
    bad "constructed duplicate manifest field"
      (J.Object ([("schema_version",J.Number "1"),("resources",J.Array entries)] ++ [duplicate]))
  forM_ ["source","target"] $ \key ->
    forM_ [False,True] $ \conflicting -> do
      let fields = [("source",J.String (T.pack (resourceSource firstRow))),("target",J.String (T.pack (resourceTarget firstRow)))]
          duplicate = if conflicting then J.String "invalid/duplicate.json" else maybe J.Null id (lookup key fields)
      bad "constructed duplicate resource field (identical/conflicting)"
        (manifest (J.Object (fields ++ [(key,duplicate)]):drop 1 entries))
  bad "missing route" (manifest (drop 1 entries))
  bad "duplicate route" (manifest (entries ++ take 1 entries))
  bad "private source" (manifest (mapping "editorial/projeto.json" "data/familias.json":drop 1 entries))
  bad "archive publication" (manifest (mapping "arquivo/atlas/atlas-fontes.json" "data/atlas-fontes.json":drop 1 entries))
  bad "calculated output" (manifest (mapping "editorial/familias.json" "data/gramatica-contagens.json":drop 1 entries))
  bad "traversal" (manifest (mapping "editorial/../documental/secret.json" "data/familias.json":drop 1 entries))
  bad "manifest unknown keys" (J.Object [("schema_version",J.Number "1"),("resources",J.Array entries),("extra",J.Null)])
  assert "decoded duplicate resource keys rejected by shared parser"
    (isLeft (J.parseJSON "{\"source\":1,\"sourc\\u0065\":2}"))
  forM_ ["data/familias.json","data/gramatica-contextual.json","data/gramatica-contagens.json","arquivo/jornada/estudo-guiado.json"] $ \path ->
    assert "analytical mirror/archive rejected" (isLeft (analysisInputPath path))
  assert "public reference resolves without reading mirror"
    (resolveResourceReference rows "data/familias.json" == "editorial/familias.json")
  assert "calculated reference remains existence-only logical route"
    (resolveResourceReference rows "docs/FLEXOES-GN-1-1.md" == "docs/FLEXOES-GN-1-1.md")
  withFixture $ \root -> do
    forM_ ["corpus","editorial","documental","templates"] $ \directory -> copyTree directory (root </> directory)
    forM_ ["assets/style.css","assets/grammar.css","assets/grammar.js","assets/app.js","assets/vocabulary.js"
          ,"assets/etym-tree.css","assets/etym-tree.js","assets/chapter-guide.css"
          ,"assets/indices.js","assets/ranking.js","assets/distribution.js","assets/adendo.css","assets/adendo.js"
          ,"arquivo/jornada/estudo-guiado.json","docs/FLEXOES-GN-1-1.md","docs/BIBLIOTECA-GN-1-2.md","docs/BIBLIOTECA-GN-1-3.md"] $ \path -> do
      createDirectoryIfMissing True (root </> takeDirectory path)
      copyFile path (root </> path)
    assert "fixture has no public data mirrors" . not =<< doesDirectoryExist (root </> "data")
    -- No shell, Python, executable lookup or persisted public calculation input.
    plan <- bracket (lookupEnv "PATH") (maybe (unsetEnv "PATH") (setEnv "PATH")) $ \_ -> do
      setEnv "PATH" ""
      p <- prepare root
      _ <- flexionsBundle root
      _ <- grammarBundle root (J.Object [("editorial",J.Null)])
      pure p
    assert "source-only full plan includes all copies" (length (planResources plan) == 22)
    forM_ rows $ \row -> do
      bytes <- B.readFile (root </> resourceSource row)
      assert "planned copy is byte exact" (lookup (resourceTarget row) (planFiles plan) == Just bytes)
    -- The last unsafe route must stop ALL copies before the first write.
    let lastPath = root </> resourceTarget lastRow
        temporary = lastPath <.> "latine-lege-tmp"
    createDirectoryIfMissing True lastPath
    rejectIO "resource directory collision preflight is whole-plan" (synchronizeResources root plan)
    assert "directory collision wrote no first copy" . not =<< doesFileExist (root </> resourceTarget firstRow)
    removeDirectory lastPath
    let blockedParent = root </> "data/etymology"
    B.writeFile blockedParent "parent file collision"
    rejectIO "resource parent-file collision preflight is whole-plan" (synchronizeResources root plan)
    assert "parent collision wrote no first copy" . not =<< doesFileExist (root </> resourceTarget firstRow)
    removeFile blockedParent
    createDirectoryIfMissing True (takeDirectory temporary)
    B.writeFile temporary "blocked"
    rejectIO "resource temporary preflight is whole-plan" (synchronizeResources root plan)
    assert "preflight wrote no first copy" . not =<< doesFileExist (root </> resourceTarget firstRow)
    removeFile temporary
    B.writeFile (root </> "index.html") "stale calculated sentinel"
    synchronizeResources root plan
    assert "bootstrap does not mask stale HTML" . (== "stale calculated sentinel") =<< B.readFile (root </> "index.html")
    rejectIO "sync-check still detects stale calculations" (synchronize True root plan)
    forM_ rows $ \row -> do
      source <- B.readFile (root </> resourceSource row)
      copied <- B.readFile (root </> resourceTarget row)
      assert "root copy exact bytes" (source == copied)
    synchronize False root plan
    synchronize True root plan
    -- Remove distribution configuration for a partial project; no implied copies.
    originalConfig <- B.readFile (root </> "editorial/projeto.json")
    value <- expect (J.parseJSON (E.decodeUtf8 originalConfig))
    let partial = case value of
          J.Object fs -> J.Object (filter (\(key,_) -> key `notElem` ["distribution","publication","analyses"]) fs)
          _ -> value
    B.writeFile (root </> "editorial/projeto.json") (E.encodeUtf8 (J.renderJSON partial))
    partialPlan <- prepare root
    assert "partial project has no resource copies or materials" (null (planResources partialPlan) && case planMaterials partialPlan of Nothing -> True; _ -> False)
    let withoutDistribution = case value of
          J.Object fs -> J.Object (filter ((/= "distribution") . fst) fs)
          _ -> value
    B.writeFile (root </> "editorial/projeto.json") (E.encodeUtf8 (J.renderJSON withoutDistribution))
    noDistribution <- prepare root
    assert "publication without distribution remains an explicitly partial plan" (null (planResources noDistribution))
    rejectIO "publication alone cannot authorize root sync" (synchronize False root noDistribution)
    rejectIO "publication alone cannot authorize root sync-check" (synchronize True root noDistribution)
    -- A declared source aliased to data/ is forbidden even when bytes agree.
    -- Disable resource copying above to isolate the analytical IO boundary.
    let family = root </> "editorial/familias.json"
    removeFile family
    createFileLink (root </> "data/familias.json") family
    rejectIO "analytical canonical data alias rejected" (prepare root)
    rejectIO "resource canonical data alias rejected" (prepareResources root project)
    removeFile family
    copyFile "editorial/familias.json" family
    createFileLink family (root </> "data/alias.json")
    assert "logical data alias into editorial rejected" (isLeft (analysisInputPath "data/alias.json"))
    B.writeFile (root </> "editorial/projeto.json") originalConfig
    -- Root output directory aliases must be rejected before other copies change.
    removePathForcibly (root </> "data/adendos")
    createDirectoryLink (root </> "editorial/adendos") (root </> "data/adendos")
    B.writeFile (root </> "data/familias.json") "do not overwrite"
    rejectIO "resource root directory alias rejected" (synchronizeResources root plan)
    assert "root preflight did not touch other outputs" . (== "do not overwrite") =<< B.readFile (root </> "data/familias.json")
  putStrLn "Resource plan tests passed (strict routes, exact bytes, source-only build, partial projects, aliases, preflight)."
