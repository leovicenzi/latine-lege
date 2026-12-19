{-# LANGUAGE OverloadedStrings #-}
module Arvores (trees) where

import Control.Monad (forM, unless)
import Data.List (nub, sort)
import Data.Text (Text)
import qualified Data.Text as T
import LatineLege.Build.Corpus (Verse, tokenSurface, verseTokens, verseChapter, verseNumber)
import LatineLege.Build.Editorial (asArray, asText, intField, objectFields, required, textField)
import LatineLege.Build.JSON (Value(..))
import LatineLege.Build.Render (escapeHTML)

trees :: [Verse] -> Value -> Value -> Value -> Either String (Text,Text)
trees selected base extension examples = do
  unless (map verseNumber selected == [1,2,3] && all ((==1) . verseChapter) selected)
    (Left "Árvores: esperado Gn 1,1–3 em ordem")
  cards <- fields examples
  groups <- forM selected $ \verse -> do
    let n = verseNumber verse
        source = if n == 3 then extension else base
        surfaces = map tokenSurface (verseTokens verse)
    positions <- field "verses" source >>= field ("genesis-1-" <> tshow n) >>= field "words" >>= asArray
    unless (length positions == length surfaces) (Left "Árvores: cobertura diferente do corpus")
    rendered <- forM (zip3 [1..] surfaces positions) $ \(i,surface,position) -> do
      ps <- fields position
      unless (intField ps "word" == Right i && textField ps "surface" == Right surface)
        (Left "Árvore diverge da posição editorial ou do corpus")
      entry <- textField ps "entry"
      contextual <- textField ps "return_to"
      figure <- required cards entry >>= renderTree surface contextual
      pure (entry,surface,figure)
    pure (n,rendered)
  let entries = [e | (_,xs) <- groups, (e,_,_) <- xs]
  unless (sort (map fst cards) == sort (nub entries)) (Left "Árvores: entradas repetidas ou fora de Gn 1,1–3")
  let templates = ["<div data-verse=\"" <> tshow n <> "\">" <> T.concat [html | (_,_,html) <- xs] <> "</div>" | (n,xs) <- groups]
      static = ["<section><h3>Árvores · Gn 1," <> tshow n <> "</h3>" <> T.concat
        ["<details><summary>Árvore de <i lang=\"la\">" <> escapeHTML s <> "</i></summary>" <> html <> "</details>" | (_,s,html) <- xs]
        <> "</section>" | (n,xs) <- groups]
  pure (T.concat templates,T.concat static)

renderTree :: Text -> Text -> Value -> Either String Text
renderTree surface contextual card = do
  fs <- objectFields ["trunk","branches","roots","note"] ["gap","side","sources"] card
  trunk <- textField fs "trunk"
  note <- textField fs "note"
  branches <- required fs "branches" >>= asArray >>= mapM branch
  roots <- required fs "roots" >>= asArray >>= mapM root
  gap <- maybe (Right "Origem remota em aberto nesta árvore") asText (lookup "gap" fs)
  lateral <- maybe (Right "") side (lookup "side" fs)
  refs <- maybe (Right []) (\v -> asArray v >>= mapM sourceLink) (lookup "sources" fs)
  let n = length branches
  unless (n <= 4 && (T.null lateral || length roots == 1)) (Left "Árvore: no máximo quatro galhos e ramo lateral com uma raiz explícita")
  let heading = "<figcaption>Árvore etimológica · <i lang=\"la\">" <> escapeHTML surface <> "</i></figcaption>"
      canopy = "<div class=\"etym-canopy\">" <> (if null branches
        then "<p class=\"etym-unknown\">Sem descendente românico selecionado</p>"
        else "<h4>Galhos · formas românicas</h4><ul class=\"branches-" <> tshow n <> "\">" <> T.concat branches <> "</ul>") <> "</div>"
      stem = "<div class=\"etym-trunk\"><h4>Tronco · latim</h4><p lang=\"la\">" <> escapeHTML trunk <> "</p></div>"
      below = if null roots then "<div class=\"etym-roots\"><p class=\"etym-unknown\">" <> escapeHTML gap <> "</p></div>"
        else "<div class=\"etym-roots" <> (if T.null lateral then "" else " lateral") <> "\"><h4>Raízes · origem e formação</h4><ol>"
          <> T.concat roots <> "</ol>" <> lateral <> "</div>"
      links = if null refs then "" else "<ul class=\"etym-sources\">" <> T.concat refs <> "</ul>"
  pure $ "<figure class=\"etym-figure\">" <> heading <> canopy <> linesFor n <> stem <> below
    <> "<p class=\"etym-note\"><span class=\"etym-role\">" <> escapeHTML contextual <> "</span> " <> escapeHTML note <> "</p>" <> links <> "</figure>"
  where
    branch value = do
      parts <- asArray value >>= mapM asText
      case parts of
        [code,term,kind] -> do
          name <- maybe (Left "Língua não prevista") Right $ lookup code [("pt","português"),("es","espanhol"),("fr","francês"),("it","italiano")]
          pure $ "<li><strong lang=\"" <> code <> "\">" <> escapeHTML term <> "</strong><span>" <> name <> " · " <> escapeHTML kind <> "</span></li>"
        _ -> Left "Galho inválido"
    side value = do
      parts <- asArray value >>= mapM asText
      case parts of
        ["en",term,label] -> Right $ "<p class=\"etym-side\"><strong lang=\"en\">" <> escapeHTML term
          <> "</strong><span>inglês · " <> escapeHTML label <> "</span></p>"
        _ -> Left "Ramo lateral inválido"
    sourceLink value = do
      parts <- asArray value >>= mapM asText
      case parts of
        [label,url] | "https://" `T.isPrefixOf` url -> Right $ "<li><a href=\"" <> escapeHTML url
          <> "\" target=\"_blank\" rel=\"noopener\">" <> escapeHTML label <> "</a></li>"
        _ -> Left "Remissão etimológica inválida"
    root value = do
      parts <- asArray value >>= mapM asText
      case parts of
        [term,label,kind] | kind `elem` ["reconstructed","hypothesis","reported","formation","borrowed"]
          && T.isPrefixOf "*" term == (kind `elem` ["reconstructed","hypothesis"]) ->
            let language = if kind == "borrowed" then " lang=\"grc\"" else ""
            in Right $ "<li class=\"root-" <> kind <> "\"><strong" <> language <> ">" <> escapeHTML term <> "</strong><span>" <> escapeHTML label <> "</span></li>"
        _ -> Left "Raiz inválida"
    linesFor n = "<svg class=\"etym-branches\" viewBox=\"0 0 300 50\" preserveAspectRatio=\"none\" aria-hidden=\"true\" focusable=\"false\">"
      <> T.concat ["<path d=\"M150 50 C150 20 " <> x <> " 30 " <> x <> " 0\"/>" | i <- [0..n-1], let x = tshow ((300*(2*i+1)) `div` (2*n))] <> "</svg>"

fields :: Value -> Either String [(Text,Value)]
fields (Object fs) = Right fs
fields _ = Left "Árvore: objeto esperado"

field :: Text -> Value -> Either String Value
field key val = fields val >>= (`required` key)

tshow :: Show a => a -> Text
tshow = T.pack . show
