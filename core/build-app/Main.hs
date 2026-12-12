module Main (main) where

import Control.Exception (IOException, catch, displayException)
import System.Environment (getArgs)
import System.Exit (exitFailure)
import System.IO (hPutStrLn, stderr)
import LatineLege.Build.Corpus
import LatineLege.Build.Pipeline

main :: IO ()
main = run `catch` failure
  where
    failure :: IOException -> IO ()
    failure e = hPutStrLn stderr ("Falha na construção Haskell: " ++ displayException e) >> exitFailure
    run = do
      args <- getArgs
      case args of
        ["verify-legacy",root] -> do
          plan <- prepare root
          verifyLegacy root plan
          putStrLn "Paridade: lições idênticas em bytes; catálogo e 73 payloads comparados por conteúdo JSON."
        [command,root,output] | command `elem` ["build","check"] -> do
          target <- safeOutputDirectory root output
          plan <- prepare root
          materialize (command == "check") target plan
          let counts = corpusCounts (planCorpus plan)
          putStrLn ("Construção Haskell " ++ (if command == "check" then "conferida" else "gerada") ++ ": " ++ show counts)
          putStrLn "Artefatos parciais em dist/: não uma distribuição completa do site."
        _ -> hPutStrLn stderr "Uso: latine-lege-build (build|check) ROOT OUTPUT | verify-legacy ROOT" >> exitFailure
