{-# LANGUAGE OverloadedStrings #-}
-- Static output consumes the typed text/editorial layers; it never annotates text.
module LatineLege.Build.Render (lessonPage, bookPayload, catalogue, exactReport, escapeHTML) where

import Data.List (sortOn)
import qualified Data.Map.Strict as M
import Data.Ord (Down(..))
import Data.Text (Text)
import qualified Data.Text as T
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial
import qualified LatineLege.Build.JSON as J

escapeHTML :: Text -> Text
escapeHTML = T.concatMap escape
  where escape '&' = "&amp;"; escape '<' = "&lt;"; escape '>' = "&gt;"
        escape '\"' = "&quot;"; escape '\'' = "&#x27;"; escape c = T.singleton c

lessonPage :: Text -> [(Lesson,Verse)] -> Text
lessonPage styleHash prepared =
  "<!doctype html>\n<html lang=\"pt-BR\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>Latine Lege · Lições estáticas</title>"
  <> themeScript <> "<link rel=\"stylesheet\" href=\"assets/style.css?v=" <> styleHash
  <> "\"></head><body><main class=\"fallback\"><a href=\"index.html\">Voltar ao leitor</a><h1>Lições em formato estático</h1><p>Consulta completa, sem JavaScript. O leitor principal mantém o texto em foco e abre ajuda sob demanda.</p>"
  <> T.concat [section l v | (l,v) <- prepared] <> "</main></body></html>\n"
  where
    section l v = "<section id=\"" <> escapeHTML (T.replace ":" "-" (lessonId l)) <> "\"><h2>" <> escapeHTML (lessonReference l)
      <> "</h2><blockquote lang=\"la\">" <> escapeHTML (verseText v) <> "</blockquote>" <> support l
      <> "<h3>Recuperação ativa</h3>" <> T.concat ["<details class=\"review\"><summary>" <> reviewQuestion r
           <> "</summary><p class=\"answer\">" <> reviewAnswer r <> "</p></details>" | r <- lessonReviews l] <> "</section>"
    support l = T.intercalate "\n"
      [ addendum l <> "<p class=\"label\">Apoio preparado · " <> escapeHTML (lessonReference l) <> "</p>"
      , "<h3>" <> escapeHTML (lessonTitle l) <> "</h3><p class=\"novelty\">" <> escapeHTML (lessonNovelty l) <> "</p>"
      , "<p>" <> escapeHTML (lessonIntro l) <> "</p>"
      , "<div class=\"actions\"></div>"
      , "<details><summary>Tradução corrida e alinhamento</summary><p class=\"label\">Leitura própria</p><p class=\"translation\">" <> escapeHTML (lessonReading l) <> "</p><div class=\"tokens\">" <> T.concat (map word (lessonWords l)) <> "</div><p class=\"muted\">As glosas são apoio, não uma tradução automática. Parênteses indicam acréscimos em português.</p></details>"
      , "<details><summary>Matos Soares · " <> escapeHTML (lessonReference l) <> "</summary><p class=\"translation\">" <> escapeHTML (lessonTranslation l) <> "</p><small>Breve citação de referência, preservada como no corpus local. As explicações são próprias.</small></details>"
      , "<details><summary>Quem faz o quê?</summary>" <> lessonScene l <> "</details>"
      , "<details><summary>Aprofundar e rever construções</summary>" <> T.concat (lessonNotes l) <> "</details>" ]
    word w = "<div class=\"token\"><b lang=\"la\">" <> escapeHTML (supportSurface w) <> "</b><span>" <> escapeHTML (supportGloss w) <> "</span><small>" <> escapeHTML (supportHint w) <> "</small></div>"
    addendum l
      | lessonId l `elem` ["Genesis:1:1","Genesis:1:2","Genesis:1:3"] =
        "<p><a href=\"adendos/genesis-1-" <> number (lessonVerse l) <> "/index.html\" target=\"_blank\" rel=\"noopener\">Biblioteca de Gn 1," <> number (lessonVerse l) <> " · traduções e santos (nova aba)</a></p>"
      | otherwise = ""
    themeScript = "<script>try { const t = localStorage.getItem('latine-lege-theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch (_) {}</script>"

number :: Int -> Text
number = T.pack . show
num :: Int -> J.Value
num = J.Number . number

chapters :: Book -> [(Int,[Verse])]
chapters b = M.toAscList (M.fromListWith (flip (++)) [(verseChapter v,[v]) | v <- bookVerses b])

bookPayload :: Book -> J.Value
bookPayload b = J.Object [(number c,J.Array [J.Object [("verse",num (verseNumber v)),("text",J.String (verseText v)),("word_start",num (verseWordStart v))] | v <- vs]) | (c,vs) <- chapters b]

catalogue :: Corpus -> J.Value
catalogue c = J.Array [J.Object
  [("id",J.String (bookId b)),("title",J.String (bookTitle b)),("file",J.String (T.pack (bookFile i)))
  ,("chapters",J.Array [J.String (number ch) | (ch,_) <- chapters b])
  ,("verse_counts",J.Object [(number ch,num (length vs)) | (ch,vs) <- chapters b])]
  | (i,b) <- zip [1::Int ..] (corpusBooks c)]
  where bookFile i = "assets/books/" ++ replicate (3-length (show i)) '0' ++ show i ++ ".js"

exactReport :: Corpus -> J.Value
exactReport corpus = J.Object
  [("schema_version",num 1),("scope",J.String "Corpus textual local integral; contagem gráfica exata, não lemas, casos ou aprendizagem.")
  ,("normalization",J.String "Nenhuma: somente delimitadores são separados da palavra; caixa, marcas Unicode e ligaturas preservadas.")
  ,("books",num (countBooks c)),("chapters",num (countChapters c)),("verses",num (countVerses c))
  ,("tokens",num (countTokens c)),("bracketed_tokens",num (countBracketed c)),("exact_types",num (countExactTypes c))
  ,("exact_hapax",num (length (filter (==1) (M.elems counts))))
  ,("forms",J.Array [J.Object [("form",J.String form),("count",num count),("first",location t)]
       | (form,count) <- sortOn (\(f,n) -> (Down n,f)) (M.toList counts), Just t <- [M.lookup form firsts]])]
  where
    c = corpusCounts corpus
    counts = computeExact corpus
    firsts = firstOccurrences corpus
    location t = J.Object [("book",J.String (tokenBook t)),("chapter",num (tokenChapter t)),("verse",num (tokenVerse t))
      ,("word",num (tokenWord t)),("global",num (tokenGlobal t)),("surface",J.String (tokenSurface t))]
