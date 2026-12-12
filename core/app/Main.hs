{-# LANGUAGE OverloadedStrings #-}
module Main (main) where

import Control.Exception (IOException, try)
import qualified Data.ByteString.Lazy as BL
import qualified Data.ByteString.Lazy.Char8 as BLC
import Data.Aeson (Value, object, (.=))
import qualified Data.Text as T
import System.Environment (getArgs)
import System.Exit (exitFailure)
import System.IO (hPutStrLn, stderr)
import LatineLege.Types
import LatineLege.JSON (canonicalJSON)
import LatineLege.Validation
import LatineLege.Query

usage :: String
usage = "Usage: latine-lege-core validate|summary|export DATA\n       latine-lege-core dossier DATA LEXEME\n       latine-lege-core counts DATA [LEXEME]\n       latine-lege-core earliest DATA LEXEME [--axis witness|work|reported]"
die :: String -> IO a
die msg = hPutStrLn stderr msg >> exitFailure
emit :: Value -> IO ()
emit = BLC.putStrLn . canonicalJSON
query :: Either QueryError Value -> IO ()
query = either (die . show) emit
load :: FilePath -> IO Dataset
load path = do
  result <- try (BL.readFile path >>= \b -> BL.length b `seq` pure b) :: IO (Either IOException BL.ByteString)
  bytes <- either (die . ("Read error: " ++) . show) pure result
  either (die . ("Invalid dataset: " ++)) pure (importDataset bytes)
main :: IO ()
main = do
  args <- getArgs
  case args of
    ["validate",path] -> load path >> emit (object ["valid" .= True])
    ["summary",path] -> load path >>= emit . summary
    ["export",path] -> load path >>= BLC.putStrLn . exportDataset
    ["dossier",path,l] -> load path >>= \d -> query (dossier d (T.pack l))
    ["counts",path] -> load path >>= \d -> query (counts d Nothing)
    ["counts",path,l] -> load path >>= \d -> query (counts d (Just (T.pack l)))
    ["earliest",path,l] -> load path >>= \d -> query (earliest d (T.pack l) WitnessAxis)
    ["earliest",path,l,"--axis",a] -> do
      axis <- case a of "witness" -> pure WitnessAxis; "work" -> pure WorkAxis; "reported" -> pure ReportedAxis; _ -> die usage
      load path >>= \d -> query (earliest d (T.pack l) axis)
    _ -> die usage
