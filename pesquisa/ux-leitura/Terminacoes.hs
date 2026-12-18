{-# LANGUAGE OverloadedStrings #-}
module Terminacoes (exerciseHTML) where

import Control.Monad (forM, unless, when)
import Data.List (find, nub)
import Data.Text (Text)
import qualified Data.Text as T
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial (asArray, asInteger, asText, intField, objectFields, required, textField)
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Render (escapeHTML)

exerciseHTML :: Corpus -> J.Value -> J.Value -> Either String Text
exerciseHTML corpus inventory exercises = do
  nouns <- flip required "nouns" =<< fields inventory
  rows <- asArray nouns >>= mapM fields
  let keysExpected = ["id","verse","word","surface","case","family","explanation","role","clue","keys"]
  cards <- asArray exercises >>= mapM (objectFields keysExpected [])
  ids <- mapM (`textField` "id") cards
  unless (not (null ids) && all validId ids && length ids == length (nub ids)) (Left "IDs de exercícios ausentes, inválidos ou repetidos")
  rendered <- forM cards $ \card -> do
    ident <- textField card "id"
    verse <- intField card "verse"
    word <- intField card "word"
    surface <- textField card "surface"
    gramCase <- textField card "case"
    family <- textField card "family"
    explanation <- textField card "explanation"
    roles <- required card "role" >>= asArray >>= mapM asText
    clues <- required card "clue" >>= asArray >>= mapM asText
    keys <- required card "keys" >>= asArray >>= mapM asInteger
    when (verse <= 2 || verse > 31 || word <= 0) (Left "Endereço não é posterior ao par inicial em Gn 1")
    let ref = "Genesis:1:" <> number verse
        atAddress row = textField row "ref" == Right ref && intField row "word" == Right word
    case filter atAddress rows of
      [row] -> unless (textField row "surface" == Right surface && textField row "case" == Right gramCase)
        (Left "Exercício diverge da análise gramatical por ocorrência")
      _ -> Left "Ocorrência sem análise gramatical decidida e única"
    passage <- maybe (Left "Versículo ausente") Right $ find (\v -> verseChapter v == 1 && verseNumber v == verse)
      [v | book <- corpusBooks corpus, bookId book == "Genesis", v <- bookVerses book]
    let tokens = verseTokens passage
    unless (map tokenSurface tokens == T.words (verseText passage) && length tokens >= word && tokenSurface (tokens !! (word-1)) == surface)
      (Left "Exercício diverge da transcrição")
    case keys of
      [r,c] -> do
        role <- choices "Qual é o papel da palavra destacada?" roles r
        clue <- choices "Que pista da frase sustenta a resposta?" clues c
        pure $ "<article class=\"transfer-card\" id=\"transfer-" <> ident <> "\"><h3>" <> escapeHTML family <> " · Gn 1," <> number verse <> "</h3>"
          <> "<p class=\"transfer-latin\" lang=\"la\">" <> quote word tokens <> "</p>"
          <> role <> clue <> "<details class=\"transfer-answer\"><summary>Conferir a explicação</summary>"
          <> "<p class=\"transfer-feedback\" aria-live=\"polite\" hidden></p><p>" <> escapeHTML explanation <> "</p></details></article>"
      _ -> Left "Esperadas duas chaves (papel e pista)"
  pure (T.concat rendered)
  where
    validId t = not (T.null t) && T.all (\c -> c >= 'a' && c <= 'z' || c == '-') t
    fields (J.Object fs) = Right fs
    fields _ = Left "Objeto esperado no inventário"
    number :: Show a => a -> Text
    number = T.pack . show
    quote selected tokens = T.intercalate " "
      [ if tokenWord t == selected then "<mark>" <> escapedToken t <> "</mark>" else escapedToken t | t <- tokens ]
    escapedToken = escapeHTML . tokenSurface
    choices prompt options key = do
      unless (length options == 3 && length (nub options) == 3 && all (not . T.null . T.strip) options && key `elem` [1,2,3])
        (Left "Cada pergunta precisa de três opções distintas e chave válida")
      pure $ "<label>" <> escapeHTML prompt <> "<select data-key=\"" <> number key <> "\"><option value=\"\">Escolha uma opção</option>"
        <> T.concat ["<option value=\"" <> number i <> "\">" <> escapeHTML label <> "</option>" | (i,label) <- zip [1..3 :: Integer] options]
        <> "</select></label>"