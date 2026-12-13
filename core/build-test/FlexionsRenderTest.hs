{-# LANGUAGE OverloadedStrings #-}
module FlexionsRenderTest (runFlexionsRenderTests) where

import Control.Monad (unless)
import Data.Either (isLeft)
import qualified Data.Text as T
import qualified Data.Text.IO as TIO
import LatineLege.Build.FlexionsRender
import qualified LatineLege.Build.JSON as J
import qualified LatineLege.Build.RenderSupport as R

assert :: String -> Bool -> IO ()
assert label ok = unless ok (ioError (userError ("FlexionsRenderTest: " ++ label)))

expect :: Either String a -> IO a
expect = either (ioError . userError) pure

runFlexionsRenderTests :: IO ()
runFlexionsRenderTests = do
  report <- TIO.readFile "data/adendos/genesis-1-1-flexoes-contagens.json" >>= expect . J.parseJSON
  page <- TIO.readFile "adendos/genesis-1-1/index.html"
  actual <- expect (flexionHTML report)
  let (_,rest) = T.breakOn "<section id=\"flexoes\">" page
      (body,end) = T.breakOn "</section>" rest
  assert "section exists" (not (T.null rest) && not (T.null end))
  assert "complete addendum section byte parity" (actual == body <> "</section>")
  -- The other two libraries must not acquire an unrelated Gn 1,1 section.
  mapM_ (\path -> do
    other <- TIO.readFile path
    assert (path ++ " has no flexions section") (not ("<section id=\"flexoes\">" `T.isInfixOf` other)))
    ["adendos/genesis-1-2/index.html","adendos/genesis-1-3/index.html"]
  markdown <- expect (flexionMarkdown report)
  canonical <- expect (J.parseJSON (J.renderJSON report))
  mapM_ (\reordered -> do
    reorderedHTML <- expect (flexionHTML reordered)
    reorderedMarkdown <- expect (flexionMarkdown reordered)
    assert "HTML independent of object field order" (reorderedHTML == actual)
    assert "Markdown independent of object field order" (reorderedMarkdown == markdown))
    [canonical, reverseObjects report]
  previous <- TIO.readFile "docs/FLEXOES-GN-1-1.md"
  let updated = T.replace "Edite `data/adendos/genesis-1-1-flexoes.json`."
        "Edite `editorial/adendos/genesis-1-1-flexoes.json`."
        (T.replace "scripts/flexoes_genesis.py` conta"
          "core/build-src/LatineLege/Build/FlexionsRender.hs` apresenta as contagens do construtor Haskell, que conta" previous)
  assert "complete markdown parity except generator provenance and authoring path" (markdown == updated)
  mapM_ (\bad -> do
    assert "invalid HTML report returns Left" (isLeft (flexionHTML bad))
    assert "invalid markdown report returns Left" (isLeft (flexionMarkdown bad)))
    ([J.Null,J.Array [],J.Object [],J.Object [("corpus",J.Null)]]
      ++ [replace key value report | (key,value) <-
        [("entries",J.Array [J.Null]),("method",J.Array [J.Null])]])
  assert "grouped integer formatting" (R.number 1234567 == "1.234.567" && R.number (-1000) == "-1.000")
  assert "rational half-even" (R.fixed 2 125 1000 == Right "0.12" && R.fixed 2 135 1000 == Right "0.14")
  assert "zero denominator explicit" (isLeft (R.fixed 2 1 0))
  assert "UTF-8 uppercase percent escapes" (R.urlEncode False "á/ '" == "%C3%A1%2F%20%27")
  where
    reverseObjects (J.Object pairs) = J.Object (reverse [(k,reverseObjects v) | (k,v) <- pairs])
    reverseObjects (J.Array values) = J.Array (map reverseObjects values)
    reverseObjects scalar = scalar
    replace key value (J.Object pairs) = J.Object (map (\(k,v) -> (k,if k==key then value else v)) pairs)
    replace _ _ other = other
