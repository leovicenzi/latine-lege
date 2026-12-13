{-# LANGUAGE OverloadedStrings #-}
module Main (main) where

import Control.Exception (IOException, catch, displayException)
import System.Environment (getArgs)
import System.Exit (exitFailure)
import System.IO (hPutStrLn, hSetEncoding, stdout, stderr, utf8)
import GHC.IO.Encoding (setFileSystemEncoding)
import qualified Data.ByteString as B
import qualified Data.Text.Encoding as E
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Unicode (lowerText, normalize, wordsNormalized)
import LatineLege.Build.Corpus
import LatineLege.Build.Pipeline
import LatineLege.Build.Materials
import LatineLege.Build.Site (libraryRequest, etymologyRequest)

main :: IO ()
main = do
  -- Corpus filenames contain literal ligatures too. POSIX's C locale must not
  -- decode them as byte escapes or make Portuguese diagnostics unprintable.
  setFileSystemEncoding utf8
  hSetEncoding stdout utf8
  hSetEncoding stderr utf8
  run `catch` failure
  where
    failure :: IOException -> IO ()
    failure e = hPutStrLn stderr ("Falha na construção Haskell: " ++ displayException e) >> exitFailure
    run = do
      args <- getArgs
      case args of
        ["export",root] -> prepare root >>= emit . exportBundle
        ["report",root] -> readingBundle root >>= emit
        ["artifacts",root] -> prepare root >>= artifactBundle >>= emit
        ["library"] -> input >>= checked . libraryRequest >>= emit
        ["etymology"] -> input >>= checked . etymologyRequest >>= emit
        [command,root] | command `elem` ["sync","sync-check"] -> do
          plan <- prepare root
          synchronize (command == "sync-check") root plan
          putStrLn (if command == "sync-check" then "Leitor conferido (Haskell)." else "Leitor, bibliotecas e cálculos sincronizados (Haskell).")
        ["resources",root] -> do
          plan <- prepare root
          synchronizeResources root plan
          putStrLn "22 recursos públicos copiados sem transformação (Haskell); cálculos não escritos."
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
          putStrLn "Paridade: HTML em bytes (bootstrap por JSON); livros, índices, frequências e inventários por conteúdo JSON."
        [command,root,output] | command `elem` ["build","check"] -> do
          target <- safeOutputDirectory root output
          plan <- prepare root
          materialize (command == "check") target plan
          let counts = corpusCounts (planCorpus plan)
          putStrLn ("Construção Haskell " ++ (if command == "check" then "conferida" else "gerada") ++ ": " ++ show counts)
          putStrLn "Artefatos parciais em dist/: não uma distribuição completa do site."
        _ -> hPutStrLn stderr "Uso: latine-lege-build (build|check) ROOT OUTPUT | (sync|sync-check|resources|verify-legacy|export|artifacts|report|flexions) ROOT | (grammar|render) ROOT < JSON | library | etymology | analyze | unicode" >> exitFailure
    emit = B.putStr . E.encodeUtf8 . (<> "\n") . J.renderJSON
    checked = either (ioError . userError) pure
    input = do
      bytes <- B.getContents
      text <- either (ioError . userError . show) pure (E.decodeUtf8' bytes)
      checked (J.parseJSON text)
