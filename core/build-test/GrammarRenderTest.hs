{-# LANGUAGE OverloadedStrings #-}
module GrammarRenderTest (runGrammarRenderTests) where

import Control.Monad (unless)
import qualified Data.ByteString as BS
import Data.Either (isLeft)
import qualified Data.Text as T
import qualified Data.Text.IO as TIO
import LatineLege.Build.GrammarRender
import LatineLege.Build.Hash (sha256)
import qualified LatineLege.Build.JSON as J

assert :: String -> Bool -> IO ()
assert label ok = unless ok (ioError (userError ("GrammarRenderTest: " ++ label)))

expect :: Either String a -> IO a
expect = either (ioError . userError) pure

section :: T.Text -> T.Text -> Either String T.Text
section marker source = case T.breakOn marker source of
  (_,rest) | T.null rest -> Left "Missing section marker"
  (_,rest) -> case T.breakOn "</section>" rest of
    (_,end) | T.null end -> Left "Missing section end"
    (body,_) -> Right (body <> "</section>")

runGrammarRenderTests :: IO ()
runGrammarRenderTests = do
  report <- TIO.readFile "data/gramatica-contagens.json" >>= expect . J.parseJSON
  root <- TIO.readFile "index.html"
  page <- TIO.readFile "estatisticas/gramatica/index.html"
  dashboard <- expect (grammarHTML "" report)
  existing <- expect (section "<section id=\"grammar-dashboard\"" root)
  assert "complete root dashboard byte parity" (dashboard == existing)
  independent <- expect (grammarHTML "../../" report)
  canonical <- expect (J.parseJSON (J.renderJSON report))
  mapM_ (\reordered -> do
    reorderedRoot <- expect (grammarHTML "" reordered)
    reorderedIndependent <- expect (grammarHTML "../../" reordered)
    assert "root HTML independent of JSON object field order" (reorderedRoot == dashboard)
    assert "independent HTML independent of JSON object field order" (reorderedIndependent == independent))
    [canonical, reverseObjects report]
  custom <- expect (grammarHTML "" (renameCategory report))
  customReordered <- expect (grammarHTML "" (reverseObjects (renameCategory report)))
  assert "new editorial exclusion categories are not silently lost"
    ("<li>custom:" `T.isInfixOf` custom && "custom</li>" `T.isInfixOf` custom)
  assert "new categories retain object-order independence" (custom == customReordered)
  pageSection <- expect (section "<section id=\"grammar-dashboard\"" page)
  assert "complete independent dashboard byte parity" (independent == pageSection)
  hashes <- traverse (fmap (T.pack . sha256) . BS.readFile)
    ["assets/style.css","assets/grammar.css","assets/grammar.js"]
  case hashes of
    [styleHash,grammarHash,scriptHash] -> do
      actual <- expect (grammarPage styleHash grammarHash scriptHash report)
      assert "complete standalone page byte parity, all asset hashes" (actual == page)
      mapM_ (\reordered -> do
        reorderedPage <- expect (grammarPage styleHash grammarHash scriptHash reordered)
        assert "complete page independent of object field order" (reorderedPage == actual))
        [canonical, reverseObjects report]
    _ -> ioError (userError "Unexpected asset list")
  assert "missing vs zero heat" (heat Nothing 10 == "gm-na" && heat (Just 0) 10 == "gm-h0")
  assert "all heat thresholds use integer powers"
    (and [heat (Just value) maximumValue == expected value maximumValue | maximumValue <- [1..100], value <- [1..maximumValue]])
  assert "unattested vs absent cells" ("Sem formas inventariadas" `T.isInfixOf` verbCell Nothing 4 []
    && "Sem ocorrência na amostra" `T.isInfixOf` verbCell (Just 0) 4 [])
  assert "cell escaping" ("&lt;&amp;&#x27;&quot;" `T.isInfixOf` verbCell (Just 0) 1 [("<&'\"",False)])
  mapM_ (\bad -> assert "invalid report returns Left" (isLeft (grammarHTML "" bad)))
    ([J.Null,J.Array [],J.Object [],J.Object [("reviewed_scope",J.Null)]]
      ++ [replace key value report | (key,value) <-
        [("reviewed_scope",J.Object [("label",J.Null)]),("tokens",J.String "wrong"),
         ("nouns",J.Array [J.Null]),("units",J.Array [J.Null]),("verbs",J.Array [J.Null])]])
  where
    renameCategory (J.Object pairs) = J.Object [(if k=="adjective" then "custom" else k,renameCategory v) | (k,v) <- pairs]
    renameCategory (J.Array values) = J.Array (map renameCategory values)
    renameCategory scalar = scalar
    reverseObjects (J.Object pairs) = J.Object (reverse [(k,reverseObjects v) | (k,v) <- pairs])
    reverseObjects (J.Array values) = J.Array (map reverseObjects values)
    reverseObjects scalar = scalar
    replace key value (J.Object pairs) = J.Object (map (\(k,v) -> (k,if k==key then value else v)) pairs)
    replace _ _ other = other
    expected value maximumValue = "gm-h" <> T.pack (show (1 + foldl max (0 :: Int)
      [k | k <- [0..4], (1+value)^(4 :: Int) >= (1+maximumValue)^k]))
