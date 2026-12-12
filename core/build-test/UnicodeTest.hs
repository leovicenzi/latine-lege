{-# LANGUAGE OverloadedStrings #-}
module UnicodeTest (runUnicodeTests) where

import Control.Monad (forM_, unless)
import Data.Char (chr)
import qualified Data.Text as T
import qualified Data.Text.IO as TIO
import Numeric (readHex)
import System.Environment (lookupEnv)
import LatineLege.Build.Unicode

assert :: String -> Bool -> IO ()
assert label ok = unless ok (ioError (userError ("UnicodeTest: " ++ label)))

runUnicodeTests :: IO ()
runUnicodeTests = do
  assert "version" (unicodeVersion == "15.0.0")
  forM_
    [ ("CÆLUM Œ Í İ", "cælum œ í i\x0307")
    , ("ß ſ ẞ", "ß ſ ß")
    , ("ΟΣ ΟΣΑ Σ", "ος οσα σ")
    , ("AΣ\x0301", "aς\x0301")
    , ("AΣ\x0301\&B", "aσ\x0301\&b")
    , ("A'Σ", "a'ς")
    , ("AΣ'", "aς'")
    , ("Σ\x0345", "σ\x0345")
    , ("\x0345Σ", "\x0345σ")
    , ("A\x0345Σ", "a\x0345ς")
    , ("AΣ\x0345", "aς\x0345")
    , ("AΣ\x0345\&B", "aσ\x0345\&b")
    , ("I\x0307", "i\x0307") -- not Turkish casing
    , ("\x10400", "\x10428") -- supplementary Deseret
    , ("\x1E030", "\x1E030") -- Unicode 15 Cyrillic modifier, no NFKD
    ] $ \(input, expected) -> assert ("lower " ++ show input) (lowerText input == expected)
  forM_
    [ ("Á CÆLUM Œ İ", "a caelum oe i")
    , ("a\x0301\x20dd\x093e", "a\x20dd\x093e") -- remove Mn only
    , ("\x1D16D\x1D165\x0301", "\x1D165\x1D16D") -- Mc ordering
    , ("\xAC01", "\x1100\x1161\x11A8") -- algorithmic Hangul
    , ("\x212B", "a") -- recursive canonical decomposition
    , ("ﬁ ① ²", "ﬁ ① ²") -- no compatibility folding
    , ("\x11F00", "") -- Unicode 15 Kawi Mn (not in Python 3.9)
    , ("\x0378\x10FFFF", "\x0378\x10FFFF") -- unassigned identity
    ] $ \(input, expected) -> assert ("normalize " ++ show input) (normalize input == expected)
  assert "canonical order / stability"
    (canonicalNFD "a\x0315\x0300\x0301\x0327" == "a\x0327\x0300\x0301\x0315")
  assert "leading nonstarters ordered"
    (canonicalNFD "\x0315\x0300\&b" == "\x0300\x0315\&b")
  assert "zero CCC barrier / Me retained"
    (canonicalNFD "a\x0315\x20dd\x0300" == "a\x0315\x20dd\x0300")
  assert "words Python regex Nl/No included, Nd excluded"
    (wordsNormalized "Á_Æ 12Ⅻ²٣¼ ﬁ\x0301,œ" == ["a", "ae", "ⅻ²", "¼", "ﬁ", "oe"])
  assert "Mc/Me are nonwords, not deleted"
    (wordsNormalized "a\x093e\&b a\x20dd\&b" == ["a", "b", "a", "b"])
  assert "Unicode15 assigned and unassigned"
    (wordsNormalized "\x31350 \x11F02 \x0378\x10FFFF" == ["\x31350", "\x11F02"])
  assert "empty" (lowerText "" == "" && normalize "" == "" && wordsNormalized "" == [])
  -- Optional official data is development-only, never required at runtime.
  official <- lookupEnv "LATINE_LEGE_NORMALIZATION_TEST"
  case official of
    Nothing -> pure ()
    Just path -> normalizationVectors path
  putStrLn "UnicodeTest: pinned Unicode regression tests passed"

normalizationVectors :: FilePath -> IO ()
normalizationVectors path = do
  contents <- TIO.readFile path
  assert "official normalization version" ("NormalizationTest-15.0.0.txt" `T.isInfixOf` contents)
  let rows = filter (\s -> not (T.null s) && not ("@" `T.isPrefixOf` s))
           . map (T.strip . T.takeWhile (/= '#')) $ T.lines contents
  assert "official vectors not empty" (length rows > 19000)
  forM_ (zip [1 :: Int ..] rows) $ \(n, line) ->
    case map decode (take 5 (T.splitOn ";" line)) of
      [c1, c2, c3, c4, c5] -> do
        forM_ [c1, c2, c3] $ \c -> assert ("NFD c1-c3 row " ++ show n) (canonicalNFD c == c3)
        forM_ [c4, c5] $ \c -> assert ("NFD c4-c5 row " ++ show n) (canonicalNFD c == c5)
      _ -> ioError (userError ("Malformed official normalization row " ++ show n))
  putStrLn ("UnicodeTest: " ++ show (length rows) ++ " official normalization rows passed (five checks each)")
  where
    decode = T.pack . map hexChar . T.words
    hexChar s = case readHex (T.unpack s) of
      [(n, "")] | n <= 0x10FFFF -> chr n
      _ -> error "Invalid codepoint in official normalization data"
