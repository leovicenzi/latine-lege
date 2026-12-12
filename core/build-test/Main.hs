{-# LANGUAGE OverloadedStrings #-}
module Main (main) where

import Control.Monad (unless)
import qualified Data.ByteString as B
import qualified Data.Text as T
import CorpusTest
import JSONTest
import UnicodeTest
import IndicesTest
import FrequencyTest
import LatineLege.Build.Hash
import LatineLege.Build.Render (escapeHTML)

main :: IO ()
main = do
  runJSONTests
  runCorpusTests
  runUnicodeTests
  runIndicesTests
  runFrequencyTests
  let check label condition = unless condition (ioError (userError label))
  check "SHA-256 empty" (sha256 B.empty == "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855")
  check "SHA-256 abc" (sha256 "abc" == "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
  check "SHA-256 two blocks" (sha256 "abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq" == "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1")
  check "SHA-256 million a" (sha256 (B.replicate 1000000 97) == "cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0")
  check "HTML escaping preserves Unicode" (escapeHTML "<&\"'cælum" == "&lt;&amp;&quot;&#x27;cælum")
  check "HTML no silent normalization" (escapeHTML (T.pack ['e','\x0301']) /= escapeHTML "é")
  putStrLn "Hash/HTML tests passed. These checks do not certify philology or cryptographic hardening."
