{-# LANGUAGE OverloadedStrings #-}
module Arvores (trees) where

import Control.Monad (forM, unless)
import Data.Text (Text)
import qualified Data.Text as T
import LatineLege.Build.Corpus (Verse, tokenSurface, verseTokens)
import LatineLege.Build.Editorial (asArray, asText, intField, objectFields, required, textField)
import LatineLege.Build.JSON (Value(..))
import LatineLege.Build.Render (escapeHTML)

trees :: Verse -> Value -> Value -> Either String (Text,Text)
trees verse etym examples = do
  verses <- field "verses" etym
  positions <- field "genesis-1-1" verses >>= field "words" >>= asArray
  cards <- asArray examples
  let surfaces = map tokenSurface (verseTokens verse)
  unless (length surfaces == 7 && length cards == 7 && length positions == 7)
    (Left "Árvores: exige as sete ocorrências de Gn 1,1")
  rendered <- forM (zip3 [1..] surfaces (zip cards positions)) $ \(i,surface,(card,position)) -> do
    fs <- objectFields ["word","surface","entry","trunk","branches","roots","note"] [] card
    entry <- textField fs "entry"
    unless (intField fs "word" == Right i && textField fs "surface" == Right surface &&
      field "word" position == Right (Number (tshow i)) && field "surface" position == Right (String surface) &&
      field "entry" position == Right (String entry)) (Left "Árvore diverge da posição editorial ou do corpus")
    trunk <- textField fs "trunk"
    note <- textField fs "note"
    branches <- required fs "branches" >>= asArray >>= mapM branch
    roots <- required fs "roots" >>= asArray >>= mapM root
    unless (length branches >= 2 && length branches <= 4) (Left "Árvore: esperados de dois a quatro galhos")
    let n = length branches
        heading = "<figcaption>Árvore etimológica · <i lang=\"la\">" <> escapeHTML surface <> "</i></figcaption>"
        canopy = "<div class=\"etym-canopy\"><h4>Galhos · formas românicas</h4><ul class=\"branches-" <> tshow n <> "\">" <> T.concat branches <> "</ul></div>"
        stem = "<div class=\"etym-trunk\"><h4>Tronco · latim</h4><p lang=\"la\">" <> escapeHTML trunk <> "</p></div>"
        below = if null roots then "<div class=\"etym-roots\"><p class=\"etym-unknown\">Origem remota em aberto</p></div>"
          else "<div class=\"etym-roots\"><h4>Raízes · origem e formação</h4><ol>" <> T.concat roots <> "</ol></div>"
        figure = "<figure class=\"etym-figure\">" <> heading <> canopy <> linesFor n <> stem <> below
          <> "<p class=\"etym-note\">" <> escapeHTML note <> "</p></figure>"
    pure (surface,figure)
  pure (T.concat (map snd rendered),T.concat ["<details><summary>Árvore de <i lang=\"la\">" <> escapeHTML s <> "</i></summary>" <> html <> "</details>" | (s,html) <- rendered])
  where
    field key (Object fs) = required fs key
    field _ _ = Left "Árvore: objeto esperado"
    branch value = do
      parts <- asArray value >>= mapM asText
      case parts of
        [code,term,kind] -> do
          name <- maybe (Left "Língua não prevista") Right $ lookup code [("pt","português"),("es","espanhol"),("fr","francês"),("it","italiano")]
          pure $ "<li><strong lang=\"" <> code <> "\">" <> escapeHTML term <> "</strong><span>" <> name <> " · " <> escapeHTML kind <> "</span></li>"
        _ -> Left "Galho inválido"
    root value = do
      parts <- asArray value >>= mapM asText
      case parts of
        [term,label,kind] | kind `elem` ["reconstructed","reported","formation"]
          && T.isPrefixOf "*" term == (kind == "reconstructed") ->
            Right $ "<li class=\"root-" <> kind <> "\"><strong>" <> escapeHTML term <> "</strong><span>" <> escapeHTML label <> "</span></li>"
        _ -> Left "Raiz inválida"
    linesFor n = "<svg class=\"etym-branches\" viewBox=\"0 0 300 50\" preserveAspectRatio=\"none\" aria-hidden=\"true\" focusable=\"false\">"
      <> T.concat ["<path d=\"M150 50 C150 20 " <> x <> " 30 " <> x <> " 0\"/>" | i <- [0..n-1], let x = tshow ((300*(2*i+1)) `div` (2*n))] <> "</svg>"
    tshow :: Show a => a -> Text
    tshow = T.pack . show
