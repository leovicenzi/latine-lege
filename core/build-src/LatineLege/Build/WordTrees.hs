{-# LANGUAGE OverloadedStrings #-}
module LatineLege.Build.WordTrees (trees) where

import Control.Monad (forM, unless)
import Data.Char (isAlpha)
import Data.List (nub)
import Data.Text (Text)
import qualified Data.Text as T
import LatineLege.Build.Corpus (Verse, tokenSurface, verseTokens, verseChapter, verseNumber)
import LatineLege.Build.Editorial (asArray, asInteger, asText, intField, objectFields, required, textField)
import LatineLege.Build.JSON (Value(..))
import LatineLege.Build.Render (escapeHTML)

-- An explicit, directed reading can overlap another (e.g. adjacent conjunctions).
-- Positions are local to the verse and one-based, just like focus addresses.
data Focus = Focus Text Text Text [Int]

trees :: [Verse] -> [[Maybe (Text,Text)]] -> Value -> Value -> Value -> Either String (Text,Text)
trees selected identities base extension examples = do
  unless (map verseNumber selected == [1..31] && length identities == 31 && all ((==1) . verseChapter) selected)
    (Left "Árvores: esperado Gn 1,1–31 em ordem")
  cards <- fields examples
  -- Keep contrasts tied to one reading, even when two tokens have identical spelling.
  focuses <- fmap concat $ forM cards $ \(entry,card) -> do
    props <- fields card
    contrast <- maybe (Right entry) asText (lookup "contrast" props)
    unless (not (T.null (T.strip contrast))) (Left "Árvore: grupo de comparação vazio")
    rows <- maybe (Right []) asArray (lookup "focus" props)
    forM rows $ \row -> do
      parts <- asArray row
      case parts of
        v:w:String surface:String caption:String explanation:rest
          | all (not . T.null . T.strip) [surface,caption,explanation] -> do
            n <- asInteger v
            i <- asInteger w
            peers <- case rest of
              [] -> pure []
              [Array positions] | not (null positions) -> do
                ids <- mapM asInteger positions
                let valid verse = verseNumber verse == n && all (\p -> p > 0 && p <= length (verseTokens verse)) ids
                unless (any valid selected && i `notElem` ids && nub ids == ids)
                  (Left "Árvore: posição inválida na leitura conjunta")
                pure ids
              _ -> Left "Árvore: leitura conjunta inválida"
            pure ((n,i,entry,surface),Focus caption explanation contrast peers)
        _ -> Left "Árvore: destaque contextual inválido"
  groups <- forM (zip selected identities) $ \(verse,known) -> do
    let n = verseNumber verse
        source = if n == 3 then extension else base
        surfaces = map tokenSurface (verseTokens verse)
    positions <- if n > 3 then pure known else do
      ps <- field "verses" source >>= field ("genesis-1-" <> tshow n) >>= field "words" >>= asArray
      unless (length ps == length surfaces) (Left "Árvores: cobertura diferente do corpus")
      forM (zip3 [1..] surfaces ps) $ \(i,surface,position) -> do
        obj <- fields position
        unless (intField obj "word" == Right i && textField obj "surface" == Right surface)
          (Left "Árvore diverge da posição editorial ou do corpus")
        entry <- textField obj "entry"
        _ <- required cards entry
        contextual <- textField obj "return_to"
        pure (Just (entry,contextual))
    unless (length positions == length surfaces) (Left "Árvores: posições ausentes")
    rendered <- forM (zip3 [1..] surfaces positions) $ \(i,surface,position) ->
      case position >>= \(e,c) -> (,,) e c <$> lookup e cards of
        Just (entry,contextual,card) -> (,,) entry surface <$> renderTree surface contextual (lookup (n,i,entry,surface) focuses) card
        Nothing -> pure ("",surface,"<template></template>")
    pure (n,rendered)
  let matched = [(n,i,e,s) | (n,xs) <- groups, (i,(e,s,_)) <- zip [1..] xs, not (T.null e)]
  unless (length (filter (`elem` map fst focuses) matched) == length focuses)
    (Left "Árvore: destaque repetido ou divergente da ocorrência")
  let used = nub [e | (_,xs) <- groups, (e,_,_) <- xs, not (T.null e)]
  unless (length used == length cards && all ((`elem` used) . fst) cards) (Left "Árvores: entradas repetidas ou fora de Gn 1")
  let templates = ["<div data-verse=\"" <> tshow n <> "\">" <> T.concat [html | (_,_,html) <- xs] <> "</div>" | (n,xs) <- groups]
      static = ["<section><h3>Árvores · Gn 1," <> tshow n <> "</h3>" <> T.concat
        ["<details><summary>Árvore de <i lang=\"la\">" <> escapeHTML s <> "</i></summary>" <> html <> "</details>" | (entry,s,html) <- xs, not (T.null entry)]
        <> "</section>" | (n,xs) <- groups]
  pure (T.concat templates,T.concat static)

renderTree :: Text -> Text -> Maybe Focus -> Value -> Either String Text
renderTree surface contextual focus card = do
  fs <- objectFields ["trunk","branches","roots","note"] ["gap","side","sources","occurrences","focus","explore","contrast"] card
  trunk <- textField fs "trunk"
  note <- textField fs "note"
  groups <- required fs "branches" >>= asArray >>= mapM branch
  let branches = map snd groups
  roots <- required fs "roots" >>= asArray >>= mapM root
  gap <- maybe (Right "Origem remota em aberto nesta árvore") asText (lookup "gap" fs)
  lateral <- maybe (Right "") side (lookup "side" fs)
  refs <- maybe (Right []) (\v -> asArray v >>= mapM sourceLink) (lookup "sources" fs)
  extras <- maybe (Right []) asArray (lookup "explore" fs)
  topics <- forM extras $ \topic -> do
    parts <- asArray topic
    case parts of
      [String title,String text,Array indices] | all (not . T.null . T.strip) [title,text] && not (null indices) -> do
        ids <- mapM asInteger indices
        unless (all (\i -> i > 0 && i <= length refs) ids && nub ids == ids)
          (Left "Árvore: referência inválida no aprofundamento")
        pure ("<details class=\"etym-topic\"><summary>" <> escapeHTML title <> "</summary><p>" <> escapeHTML text
          <> "</p><ul>" <> T.concat [refs !! (i-1) | i <- ids] <> "</ul></details>")
      _ -> Left "Árvore: aprofundamento sem título, texto ou referências"
  let n = length branches
  unless (sum (map fst groups) <= (5 :: Int) && (T.null lateral || length roots == 1)) (Left "Árvore: no máximo cinco galhos e ramo lateral com uma raiz explícita")
  let heading = "<figcaption>Árvore etimológica · <i lang=\"la\">" <> escapeHTML surface <> "</i></figcaption>"
      canopy = "<div class=\"etym-canopy\">" <> (if null branches
        then "<p class=\"etym-unknown\">Sem descendente românico selecionado</p>"
        else "<h4>Galhos · formas e empréstimos</h4><ul class=\"branches-" <> tshow n <> "\">" <> T.concat branches <> "</ul>") <> "</div>"
      stem = "<div class=\"etym-trunk\"><h4>Tronco · latim</h4><p lang=\"la\">" <> escapeHTML trunk <> "</p></div>"
      below = if null roots then "<div class=\"etym-roots\"><p class=\"etym-unknown\">" <> escapeHTML gap <> "</p></div>"
        else "<div class=\"etym-roots" <> (if T.null lateral then "" else " lateral") <> "\"><h4>Raízes · origem e formação</h4><ol>"
          <> T.concat roots <> "</ol>" <> lateral <> "</div>"
      reading = case focus of
        Nothing -> ""
        Just (Focus caption explanation contrast peers) ->
          let together = if null peers then "" else " data-read-with=\"" <> T.unwords (map tshow peers) <> "\""
          in "<p class=\"etym-focus\" data-contrast=\"" <> escapeHTML contrast <> "\"" <> together <> "><strong>" <> escapeHTML caption <> "</strong> <span>" <> escapeHTML explanation <> "</span></p>"
      links = if null refs then "" else "<ul class=\"etym-sources\">" <> T.concat refs <> "</ul>"
  pure $ "<figure class=\"etym-figure\">" <> heading <> canopy <> linesFor n <> stem <> below
    <> reading <> "<p class=\"etym-note\"><span class=\"etym-role\">" <> escapeHTML contextual <> "</span> " <> escapeHTML note <> "</p>" <> T.concat topics <> links <> "</figure>"
  where
    -- A named base can itself be selected. Never infer an edge from identical spellings.
    branch value@(Object _) = do
      obj <- objectFields ["base"] ["derived","suffix","prefix","component","loan"] value
      (code,term,steps,baseHTML) <- required obj "base" >>= leaf
      (label,childHTML) <- case (lookup "derived" obj,lookup "loan" obj) of
        (Just result,Nothing) -> do
          formation <- case (lookup "suffix" obj,lookup "prefix" obj,lookup "component" obj) of
            (Just (String suffix),Nothing,Nothing)
              | Just ending <- T.stripPrefix "-" suffix, not (T.null (T.strip ending)) -> Right suffix
            (Nothing,Just (String prefix),Nothing)
              | Just start <- T.stripSuffix "-" prefix, not (T.null start), T.all isAlpha start -> Right prefix
            (Nothing,Nothing,Just (String word))
              | not (T.null word), T.all isAlpha word -> Right ("+ " <> word)
            _ -> Left "Árvore: prefixo, sufixo ou componente inválido"
          (target,word,via,html) <- leaf result
          unless (null via && target == code && word /= term) (Left "Árvore: formação na mesma língua inválida")
          pure (formation,html)
        (Nothing,Just result) | length obj == 2 -> do
          (target,_,via,html) <- leaf result
          unless (null via && target /= code) (Left "Árvore: empréstimo entre línguas inválido")
          pure ("empréstimo",html)
        _ -> Left "Árvore: ligação lexical inválida"
      let prefixAttr = maybe "" (const " data-prefix") (lookup "prefix" obj)
          link = "<div class=\"etym-next\"><b class=\"etym-link\"" <> prefixAttr <> ">" <> escapeHTML label <> "</b>" <> childHTML <> "</div>"
      pure (2,group steps (baseHTML <> link))
    branch value = do
      (_,_,steps,html) <- leaf value
      pure (1,group steps html)
    group steps html = "<li data-path=\"" <> escapeHTML (T.intercalate "|" steps) <> "\">" <> html <> "</li>"
    leaf value = do
      parts <- asArray value
      (code,term,kind,steps) <- case parts of
        [String c,String t,String k] -> pure (c,t,k,[])
        [String c,String t,String k,Array path] -> do
          steps <- mapM asText path
          unless (length steps <= 2 && all (\s -> not (T.null s) && not (T.isInfixOf "|" s)) steps)
            (Left "Árvore: caminho intermediário inválido")
          pure (c,t,k,steps)
        _ -> Left "Galho inválido"
      unless (all (not . T.null . T.strip) [term,kind]) (Left "Árvore: termo ou descrição vazios")
      name <- maybe (Left "Língua não prevista") Right $ lookup code [("la","latim"),("pt","português"),("gl","galego"),
        ("es","espanhol"),("ca","catalão"),("fr","francês"),("it","italiano"),("sc","sardo"),
        ("en","inglês"),("ro","romeno")]
      let relation = if null steps then "" else "<small class=\"etym-via\">via " <> escapeHTML (T.intercalate " → " steps) <> "</small>"
          html = "<strong lang=\"" <> code <> "\">" <> escapeHTML term <> "</strong><span>" <> name <> " · " <> escapeHTML kind <> "</span>" <> relation
      pure (code,term,steps,html)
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
