{-# LANGUAGE OverloadedStrings #-}

-- Standalone: runghc -icore/build-src -icore/build-test /tmp/JSONMain.hs
-- where JSONMain.hs imports JSONTest and defines main = runJSONTests.
module JSONTest (runJSONTests) where

import Control.Monad (forM_, unless)
import Data.Char (chr)
import Data.Either (isLeft)
import Data.List (sortOn)
import Data.Text (Text)
import qualified Data.Text as T
import qualified LatineLege.Build.JSON as J

runJSONTests :: IO ()
runJSONTests = do
  forM_ valid $ \(source, expected) ->
    check ("parse " ++ show source) (J.parseJSON source == Right expected)
  forM_ invalid $ \source ->
    check ("reject " ++ show source) (isLeft (J.parseJSON source))
  forM_ numbers $ \number -> do
    check ("number lexeme " ++ show number) (J.parseJSON number == Right (J.Number number))
    check "number encoding preserves precision/spelling" (J.renderJSON (J.Number number) == number)
  forM_ values $ \value -> do
    let encoded = J.renderJSON value
    check ("roundtrip " ++ show value) (J.parseJSON encoded == Right (sorted value))
    check "JS roundtrip" (J.parseJSON (J.jsJSON value) == Right (sorted value))
    check "render stability" (fmap J.renderJSON (J.parseJSON encoded) == Right encoded)
  check "sorted keys recursively, array order unchanged"
    (J.renderJSON (J.Object [("z", J.Array [J.Number "2", J.Number "1"]),
      ("a", J.Object [("y", J.Null), ("b", J.Boolean True)])])
      == "{\"a\":{\"b\":true,\"y\":null},\"z\":[2,1]}")
  let dangerous = J.Object [("</script>", J.String "</ScRiPt><!--&>\x2028\x2029")]
      safe = J.jsJSON dangerous
  check "JS contains no HTML opener or line separators"
    (not (T.any (`elem` ['<', '\x2028', '\x2029']) safe))
  check "JS escapes keys and values" (safe == "{\"\\u003c/script>\":\"\\u003c/ScRiPt>\\u003c!--&>\\u2028\\u2029\"}")
  check "ordinary renderer preserves Unicode separators" (T.any (== '\x2028') (J.renderJSON dangerous))
  check "128 nested containers accepted" (not (isLeft (J.parseJSON (nested 128))))
  check "129 nested containers rejected explicitly"
    (case J.parseJSON (nested 129) of Left e -> "nesting limit" `T.isInfixOf` T.pack e; Right _ -> False)
  check "mixed nesting limited" (isLeft (J.parseJSON (T.replicate 65 "{\"a\":[" <> "null" <> T.replicate 65 "]}")))
  check "wide array accepted" (J.parseJSON ("[" <> T.intercalate "," (replicate 10000 "0") <> "]")
    == Right (J.Array (replicate 10000 (J.Number "0"))))
  let longString = T.replicate 10000 "cælum𝄞"
  check "long Unicode string" (J.parseJSON (J.renderJSON (J.String longString)) == Right (J.String longString))
  putStrLn "JSON tests passed"
  where
    check label ok = unless ok (ioError (userError ("JSON test failed: " ++ label)))
    nested n = T.replicate n "[" <> "null" <> T.replicate n "]"

valid :: [(Text, J.Value)]
valid =
  [ (" \t\r\nnull\n\t ", J.Null)
  , ("true", J.Boolean True), ("false", J.Boolean False)
  , ("{}", J.Object []), ("[]", J.Array [])
  , ("\"\"", J.String "")
  , ("\"123\\t45\"", J.String "123\t45")
  , ("\"cælum princípio é é 中文 𝄞 😀\"", J.String "cælum princípio é é 中文 𝄞 😀")
  , ("\"\\\"\\\\\\/\\b\\f\\n\\r\\t\"", J.String "\"\\/\b\f\n\r\t")
  , ("\"\\u0000\\u001f\\u007F\\u00e6\"", J.String "\x0000\x001f\x007f\x00e6")
  , ("\"\\uD834\\uDd1E\"", J.String "𝄞")
  , ("\"\\ud800\\udc00\\udbff\\udfff\"", J.String (T.pack [chr 0x10000, chr 0x10ffff]))
  , ("{\"b\":1,\"a\": [true, null, {\"x\":\"y\"}]}",
      J.Object [("b", J.Number "1"), ("a", J.Array [J.Boolean True, J.Null, J.Object [("x", J.String "y")]])])
  , ("{\"é\":0,\"e\\u0301\":1}", J.Object [("é", J.Number "0"), ("é", J.Number "1")])
  , ("{\"a\":0,\"A\":1}", J.Object [("a", J.Number "0"), ("A", J.Number "1")])
  , ("[{\"a\":0},{\"a\":1}]", J.Array [J.Object [("a", J.Number "0")], J.Object [("a", J.Number "1")]])
  ]

numbers :: [Text]
numbers = ["0", "-0", "1", "-12", "0.0", "-0.000", "1.2300", "1e0", "1E+09", "-123.45e-6789",
  "900719925474099312345678901234567890", "1e9999999999999999999999999999999"]

invalid :: [Text]
invalid =
  [ "", " ", "nul", "True", "NULL", "undefined", "NaN", "Infinity", "-Infinity"
  , "null true", "truex", "[]x", "{}{}", "\xfeffnull", "\vnull", "null\f", "null\xa0"
  , "[1,]", "[,1]", "[1 2]", "[", "{", "{a:1}", "{\"a\" 1}", "{\"a\":}", "{\"a\":1,}"
  , "{\"a\":1 \"b\":2}", "{\"a\":1,\"a\":2}", "{\"a\":1,\"\\u0061\":2}"
  , "[{\"a\":{\"x\":1,\"\\u0078\":2}}]"
  , "{\"𝄞\":0,\"\\ud834\\udd1e\":1}", "{\"/\":0,\"\\/\":1}"
  , "+1", "01", "-01", "00", "-", ".1", "1.", "1e", "1e+", "1E-", "--1", "1e+-1"
  , "1.e2", "1.2.3", "1e2e3", "1 2", "[01]", "[1e]", "١", "１"
  , "\"", "\"abc", "\"\\", "\"\\x20\"", "\"\\a\"", "\"\\v\"", "\"\\'\""
  , "\"a\nb\"", "\"a\tb\"", "\"a\r\"", "\"\x0000\"", "\"\x001f\""
  , "\"\\u123\"", "\"\\uGGGG\"", "\"\\u１２３４\""
  , "\"\\ud800\"", "\"\\udfff\"", "\"\\ud800x\"", "\"\\ud800\\n\""
  , "\"\\ud800\\u0000\"", "\"\\ud800\\ud800\"", "\"\\udc00\\ud800\""
  ]

values :: [J.Value]
values = map snd valid ++ map J.Number numbers ++
  [ J.String (T.pack (map chr [0..31]))
  , J.String "</script>\x2028\x2029"
  , J.Object [("z", J.Null), ("a", J.Array [J.String "æ", J.Object [("n", J.Number "-0.10E+3")]])]
  ]

-- Equality of public Object values is order-sensitive; normalize order only
-- for comparisons with the deterministic encoder's parsed output.
sorted :: J.Value -> J.Value
sorted (J.Object fields) = J.Object (sortOn fst [(key, sorted value) | (key, value) <- fields])
sorted (J.Array xs) = J.Array (map sorted xs)
sorted value = value
