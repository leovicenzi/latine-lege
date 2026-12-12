-- Development-only differential probe. Not part of the builder executable.
module Main where

import Control.Monad (forM_)
import Data.Char (chr, ord)
import qualified Data.Text as T
import LatineLege.Build.Unicode
import System.Environment (getArgs)

report :: [Int] -> IO ()
report ns = do
  let s = T.pack (map chr ns)
      points = map ord . T.unpack
  print (ns, points (lowerText s), points (canonicalNFD s),
         points (normalize s), map points (wordsNormalized s))

main :: IO ()
main = do
  args <- getArgs
  case args of
    ["--sweep"] -> forM_ [0..0x10FFFF] $ \n ->
      if n >= 0xD800 && n <= 0xDFFF then pure () else report [n]
    [] -> getContents >>= mapM_ (report . read) . lines
    _ -> ioError (userError "UnicodeProbe [--sweep]; stdin: one [codepoint,...] list per line")
