{-# LANGUAGE OverloadedStrings #-}
-- Relatório de pesquisa; recebe os mesmos dados já validados pelo protótipo.
module Matriz (matriz) where

import Control.Monad (forM, unless)
import Data.Text (Text)
import qualified Data.Text as T
import LatineLege.Build.Corpus (Verse, verseNumber, verseTokens, tokenSurface, tokenWord)
import LatineLege.Build.Editorial (asArray, asInteger, asText, intField, required, textField)
import LatineLege.Build.JSON (Value(..))

type Fields = [(Text,Value)]
fields :: Value -> Either String Fields
fields (Object fs) = Right fs
fields _ = Left "Matriz: objeto esperado"

num :: Int -> Text
num = T.pack . show

-- A unidade verbal é um vínculo, não uma atribuição do lema a cada palavra.
grammar :: Fields -> Text -> Either String [((Text,Int),Text)]
grammar inventory key = do
  rows <- required inventory key >>= asArray >>= mapM fields
  fmap concat $ forM rows $ \row -> do
    ref <- textField row "ref"
    surface <- textField row "surface"
    lemma <- textField row "lemma"
    positions <- case lookup "span" row of
      Nothing -> (:[]) <$> intField row "word"
      Just v -> do
        bounds <- asArray v >>= mapM asInteger
        case bounds of
          [a,b] | a <= b -> pure [a..b]
          _ -> Left "Matriz: intervalo inválido"
    let values = [t | k <- ["case","number","tense","mood","voice","note"], Just (String t) <- [lookup k row]]
    pure [((ref,i),T.unwords (surface:lemma:values)) | i <- positions]

matriz :: [Verse] -> Value -> Value -> Value -> Text -> Either String Text
matriz verses chapter inventory examples templates = do
  readings <- fields chapter
  cards <- fields examples >>= mapM (\(k,v) -> (,) k <$> fields v)
  inv <- fields inventory
  links <- concat <$> mapM (grammar inv) ["nouns","units","pending_nouns","pending_units"]
  rows <- fmap concat $ forM verses $ \v -> do
    let n = verseNumber v
        ref = "Genesis:1:" <> num n
    ws <- required readings ref >>= fields >>= (`required` "words") >>= asArray >>= mapM fields
    unless (length ws == length (verseTokens v)) (Left "Matriz: quantidade de palavras divergente")
    forM (zip (verseTokens v) ws) $ \(token,w) -> do
      let i = tokenWord token
          surface = tokenSurface token
      unless (textField w "surface" == Right surface) (Left "Matriz: superfície divergente")
      lemma <- required w "lemma" >>= \value -> if value == Null then pure "" else asText value
      let card = lookup lemma cards
          props = maybe [] id card
          entries k = maybe (Right []) asArray (lookup k props)
      groups <- entries "occurrences" >>= mapM asArray
      focus <- entries "focus" >>= mapM asArray
      refs <- entries "sources" >>= mapM asArray
      leaves <- entries "branches"
      let local = [caption <> ": " <> note | (a:b:_:String caption:String note:_) <- focus,
                      asInteger a == Right n, asInteger b == Right i]
          gloss = [g | Just (String g) <- [lookup "gloss" w]]
          addresses = [u | [_,String u] <- refs]
          status | null local && null gloss && null hint = "rever sentido"
                 | otherwise = "pista local"
          family = maybe "" (const lemma) card
          coverage | T.null lemma = "sem atribuição no guia"
                   | T.null family = "sem ficha"
                   | null leaves = "sem galho selecionado"
                   | otherwise = "com galho"
          hint = [h | Just (String h) <- [lookup "hint" w], n <= 7] ++
                 [h | [_,String h,Array addresses'] <- groups, Array [a,b] <- addresses',
                      asInteger a == Right n, asInteger b == Right i]
      pure [ref,num i,surface,lemma,T.intercalate " · " (gloss++hint++local),
            T.intercalate " | " [s | (address,s) <- links,address == (ref,i)],family,
            coverage,status,T.intercalate " " addresses]
  let header = ["ref","posição","superfície","lema_guia","leitura","gramática_inventário","ficha","árvore","contexto","fontes_da_ficha"]
      tsv = T.intercalate "\t" . map (T.map (\c -> if c `elem` ("\r\n\t" :: String) then ' ' else c))
  unless (length rows == 538 && length [() | (_:_:_:_:_:_:k:_) <- rows, not (T.null k)] == T.count "<figure" templates)
    (Left "Matriz: cobertura divergente do capítulo ou das árvores")
  pure (T.unlines (map tsv (header:rows)))
