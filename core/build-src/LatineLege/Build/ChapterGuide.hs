{-# LANGUAGE OverloadedStrings #-}
module LatineLege.Build.ChapterGuide (chapter, chapterConstructions, constructionHTML, verseAddresses, assembleGuide) where

import Control.Monad (forM, unless)
import Data.List (find)
import qualified Data.Map.Strict as M
import Data.Text (Text)
import qualified Data.Text as T
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial
import LatineLege.Build.JSON (Value(..))
import LatineLege.Build.Render (escapeHTML)
import LatineLege.Build.Reader (Guide(..))
import LatineLege.Build.WordTrees (trees)

fields :: Value -> Either String [(Text,Value)]
fields (Object fs) = Right fs
fields _ = Left "Capítulo: objeto esperado"

-- Só ocorrências decididas e conferidas, nunca uma consulta por sufixo/grafia.
verseAddresses :: [Verse] -> [Reading] -> Value -> Value -> Either String [[Maybe (Text,Text)]]
verseAddresses selected annotations inventory visual = do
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
  cards <- fields visual
  additions <- forM cards $ \(lemma,card) -> do
    props <- fields card
    groups <- maybe (Right []) asArray (lookup "occurrences" props)
    fmap concat $ forM groups $ \group -> do
      parts <- asArray group
      case parts of
        [String surface,String hint,Array addresses] | not (T.null (T.strip hint) || null addresses) ->
          forM addresses $ \address -> do
            pair <- asArray address >>= mapM asInteger
            case pair of
              [n,i] | n >= 8 && n <= 31 && i > 0 -> do
                v <- maybe (Left "Versículo ausente") Right (find ((==n) . verseNumber) selected)
                unless (map tokenSurface (take 1 (drop (i-1) (verseTokens v))) == [surface])
                  (Left "Árvore: ocorrência adicional diverge do corpus")
                pure ((n,i),(lemma,hint))
              _ -> Left "Árvore: endereço adicional inválido"
        _ -> Left "Árvore: grupo de ocorrências inválido"
  let evidence = [e | Just e <- ns'++vs'] ++ concat additions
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

constructionHTML :: [Text] -> Value -> Either String [Text]
constructionHTML passages source = do
  groups <- asArray source
  unless (length groups == length passages) (Left "Construções: cobertura diferente da leitura")
  forM (zip passages groups) $ \(passage,group) -> do
    rows <- asArray group
    unless (not (null rows)) (Left "Construções: versículo sem explicação")
    items <- forM rows $ \row -> do
      parts <- asArray row >>= mapM asText
      case parts of
        [quote,note] | not (T.null quote) && quote `T.isInfixOf` passage && not (T.null (T.strip note)) ->
          Right ("<dt lang=\"la\">" <> escapeHTML quote <> "</dt><dd>" <> escapeHTML note <> "</dd>")
        _ -> Left "Construção inválida ou não localizada na citação"
    pure ("<dl class=\"sentence-guide\">" <> T.concat items <> "</dl>")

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

assembleGuide :: Corpus -> [Reading] -> [(Lesson,Verse)] -> Value -> Value -> Value -> Value -> Value -> Value -> Either String Guide
assembleGuide corpus readings prepared grammar base extension visual early later = do
  earlyRows <- asArray early
  (laterReadings,laterRows) <- chapterConstructions later
  let verses = [v | b <- corpusBooks corpus, bookId b == "Genesis", v <- bookVerses b, verseChapter v == 1]
      earlyLessons = [l | (l,v) <- prepared, lessonBook l == "Genesis", verseChapter v == 1, verseNumber v <= 7]
      annotations = [r | r <- readings, readingBook r == "Genesis", readingChapter r == 1, readingVerse r <= 7]
      allReadings = map lessonReading earlyLessons ++ laterReadings
  unless (map lessonVerse earlyLessons == [1..7] && length earlyRows == 7)
    (Left "Genesis guide requires seven initial lessons and construction inventories")
  positions <- verseAddresses verses annotations grammar visual
  (templates,_) <- trees verses positions base extension visual
  constructions <- constructionHTML (map verseText verses) (Array (earlyRows++laterRows))
  let rows = zip3 [1..31 :: Int] allReadings constructions
      payload = Array [Object [("verse",Number (num n)),("reading",String reading),("grammar",String html)] | (n,reading,html) <- rows]
      static = "<section class=\"chapter-guide-static\"><h2>Gênesis 1 · tradução e gramática</h2>" <> T.concat
        ["<details><summary>Gn 1," <> num n <> "</summary><p>" <> escapeHTML reading <> "</p>" <> html <> "</details>" | (n,reading,html) <- rows] <> "</section>"
  pure (Guide payload templates static)

num :: Int -> Text
num = T.pack . show
ident :: Int -> Text
ident n = "Genesis:1:" <> num n
