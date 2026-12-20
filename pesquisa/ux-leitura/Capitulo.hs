{-# LANGUAGE OverloadedStrings #-}
module Capitulo (chapter, chapterConstructions, verseAddresses) where

import Control.Monad (forM, unless)
import Data.List (find)
import qualified Data.Map.Strict as M
import Data.Text (Text)
import qualified Data.Text as T
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial
import LatineLege.Build.JSON (Value(..))

fields :: Value -> Either String [(Text,Value)]
fields (Object fs) = Right fs
fields _ = Left "Capítulo: objeto esperado"

-- Só ocorrências decididas e conferidas, nunca uma consulta por sufixo/grafia.
verseAddresses :: [Verse] -> [Reading] -> Value -> Either String [[Maybe (Text,Text)]]
verseAddresses selected annotations inventory = do
  fs <- fields inventory
  ns <- required fs "nouns" >>= asArray >>= mapM fields
  vs <- required fs "units" >>= asArray >>= mapM fields
  ns' <- forM ns $ \n -> do
    pos <- intField n "word"
    located n pos 1
  vs' <- forM vs $ \v -> do
    spanValue <- required v "span" >>= asArray >>= mapM asInteger
    case spanValue of
      [a,b] | b >= a -> located v a (b-a+1)
      _ -> Left "Capítulo: intervalo inválido"
  let evidence = [e | Just e <- ns'++vs']
      evidenceMap = M.fromList evidence
  unless (length evidence == M.size evidenceMap) (Left "Capítulo: duas análises por posição")
  forM selected $ \verse -> do
    let n = verseNumber verse
        older = find ((==n) . readingVerse) annotations
    case older of
      Just r -> do
        unless (map annotationSurface (readingTokens r) == map tokenSurface (verseTokens verse))
          (Left "Capítulo: leitura anotada diverge do versículo")
        pure (map (\a -> Just (annotationLemma a,"Lema anotado na lição.")) (readingTokens r))
      Nothing -> pure [ M.lookup (n,tokenWord t) evidenceMap | t <- verseTokens verse ]
  where
    located row position size = do
      ref <- textField row "ref"
      surface <- textField row "surface"
      lemma <- textField row "lemma"
      verse <- maybe (Left "Capítulo: referência gramatical ausente") Right $ find ((==ref) . ident . verseNumber) selected
      let visible = take size $ drop (position-1) $ map tokenSurface (verseTokens verse)
      unless (length visible == size && T.unwords visible == surface) (Left "Capítulo: superfície gramatical diverge do corpus")
      -- Uma unidade composta não transfere o lema verbal a cada token.
      pure $ if size /= 1 then Nothing else Just ((verseNumber verse,position),(lemma,"Ocorrência identificada no inventário gramatical contextual de Gn 1."))

chapterConstructions :: Value -> Either String ([Text],[Value])
chapterConstructions source = do
  rows <- asArray source
  result <- forM (zip [8..31 :: Int] rows) $ \(i,row) -> do
    xs <- asArray row
    case xs of
      [number,String reading,sections] | asInteger number == Right i && not (T.null (T.strip reading)) -> Right (reading,sections)
      _ -> Left "Capítulo: tradução ausente ou fora de ordem"
  unless (length result == 24 && length rows == 24) (Left "Capítulo: requer Gn 1,8–31")
  pure (unzip result)

chapter :: [Verse] -> [[Maybe (Text,Text)]] -> [Text] -> Value -> Either String Value
chapter verses associations readings (Object prepared) = do
  unless (map verseNumber verses == [1..31] && length associations == 31 && length readings == 24)
    (Left "Capítulo: cobertura diferente de Gn 1,1–31")
  rest <- forM (zip3 (drop 7 verses) (drop 7 associations) readings) $ \(verse,links,reading) -> do
    let n = verseNumber verse
        word t analysis = Object [("surface",String (tokenSurface t)),("lemma",maybe Null (String . fst) analysis),
          ("hint",maybe (String "Esta ocorrência ainda não tem identificação contextual no protótipo.") (String . snd) analysis),
          ("gloss",Null)]
    unless (length links == length (verseTokens verse)) (Left "Capítulo: cobertura por palavra incompleta")
    pure (ident n,Object [("verse",Number (num n)),("reference",String ("Gn 1," <> num n)),("reading",String reading),
      ("words",Array (zipWith word (verseTokens verse) links)),("reviews",Array []),("notes_html",Array [])])
  pure (Object (prepared++rest))
chapter _ _ _ _ = Left "Capítulo: lições não são objeto"

num :: Int -> Text
num = T.pack . show
ident :: Int -> Text
ident n = "Genesis:1:" <> num n
