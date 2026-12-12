{-# LANGUAGE OverloadedStrings #-}
module Main (main) where

import Control.Exception (IOException, catch, displayException)
import System.Environment (getArgs)
import System.Exit (exitFailure)
import System.IO (hPutStrLn, stderr)
import qualified Data.ByteString as B
import qualified Data.Text.Encoding as E
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Unicode (lowerText, normalize, wordsNormalized)
import LatineLege.Build.Corpus
import LatineLege.Build.Pipeline
import LatineLege.Build.Materials

main :: IO ()
main = run `catch` failure
  where
    failure :: IOException -> IO ()
    failure e = hPutStrLn stderr ("Falha na construção Haskell: " ++ displayException e) >> exitFailure
    run = do
      args <- getArgs
      case args of
        ["export",root] -> prepare root >>= emit . exportBundle
        ["report",root] -> readingBundle root >>= emit
        ["flexions",root] -> flexionsBundle root >>= emit
        ["grammar",root] -> input >>= grammarBundle root >>= emit
        ["render",root] -> input >>= renderMaterial root >>= emit
        ["analyze"] -> input >>= checked . analyzeBundle >>= emit
        ["unicode"] -> do
          value <- input
          case value of
            J.Array xs -> do
              texts <- mapM (\x -> case x of J.String t -> pure t; _ -> ioError (userError "Expected strings")) xs
              emit (J.Array [J.Object [("lower",J.String (lowerText t)),("normalized",J.String (normalize t)),("words",J.Array (map J.String (wordsNormalized t)))] | t <- texts])
            _ -> ioError (userError "Expected string array")
        ["verify-legacy",root] -> do
          plan <- prepare root
          verifyLegacy root plan
          putStrLn "Paridade: HTML conferido em bytes; livros, índices, frequências e inventários comparados por conteúdo JSON."
        [command,root,output] | command `elem` ["build","check"] -> do
          target <- safeOutputDirectory root output
          plan <- prepare root
          materialize (command == "check") target plan
          let counts = corpusCounts (planCorpus plan)
          putStrLn ("Construção Haskell " ++ (if command == "check" then "conferida" else "gerada") ++ ": " ++ show counts)
          putStrLn "Artefatos parciais em dist/: não uma distribuição completa do site."
        _ -> hPutStrLn stderr "Uso: latine-lege-build (build|check) ROOT OUTPUT | (verify-legacy|export|report|flexions) ROOT | (grammar|render) ROOT < JSON | analyze | unicode" >> exitFailure
    emit = B.putStr . E.encodeUtf8 . (<> "\n") . J.renderJSON
    checked = either (ioError . userError) pure
    input = do
      bytes <- B.getContents
      text <- either (ioError . userError . show) pure (E.decodeUtf8' bytes)
      checked (J.parseJSON text)
