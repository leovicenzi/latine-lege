{-# LANGUAGE OverloadedStrings #-}
-- | Presentation of the explicit, already calculated flexional inventories.
module LatineLege.Build.FlexionsRender (flexionHTML, flexionMarkdown) where

import Control.Monad (forM)
import Data.List (partition)
import Data.Text (Text)
import qualified Data.Text as T
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Render (escapeHTML)
import LatineLege.Build.RenderSupport

-- Counts and spelling evidence are decoded once, shared by HTML and Markdown.
data Spelling = Spelling { spellingText :: Text, spellingCount :: Integer, spellingClitic :: Bool, spellingFirst :: J.Value }
data Form = Form
  { formKey :: Text, formLabel :: Text, formAnalysis :: Text
  , formCount :: Integer, formFree :: Integer, formClitic :: Integer
  , formBracket :: Integer, formOutside :: Integer, formExcluded :: Integer
  , formSpellings :: [Spelling] }
data Entry = Entry
  { entryId :: Text, entryWord :: Integer, entrySurface :: Text, entryTitle :: Text
  , entryCount :: Integer, entryFree :: Integer, entryClitic :: Integer
  , entryBracket :: Integer, entryOutside :: Integer, entryAttested :: Integer
  , entryParagraphs :: [Text], entrySources :: [Text], entryExamples :: [J.Value], entryForms :: [Form] }
data Report = Report { reportBooks :: Integer, reportVerses :: Integer, reportTokens :: Integer, reportTotal :: Integer, reportMethod :: [Text], reportEntries :: [Entry] }

decodeSpelling :: J.Value -> Checked Spelling
decodeSpelling row = Spelling <$> textField row "spelling" <*> integerField row "count" <*> (field row "enclitic" >>= asBool) <*> field row "first"

decodeForm :: J.Value -> Checked Form
decodeForm row = Form <$> textField row "key" <*> textField row "label" <*> textField row "analysis"
  <*> integerField row "count" <*> integerField row "free_count" <*> integerField row "enclitic_count"
  <*> integerField row "bracket_count" <*> integerField row "outside_brackets" <*> integerField row "excluded_count"
  <*> (arrayField row "spellings" >>= traverse decodeSpelling)

decodeEntry :: J.Value -> Checked Entry
decodeEntry row = Entry <$> textField row "id" <*> integerField row "word" <*> textField row "surface" <*> textField row "title"
  <*> integerField row "count" <*> integerField row "free_count" <*> integerField row "enclitic_count"
  <*> integerField row "bracket_count" <*> integerField row "outside_brackets" <*> integerField row "attested_forms"
  <*> stringsField row "paragraphs" <*> stringsField row "sources" <*> arrayField row "examples"
  <*> (arrayField row "forms" >>= traverse decodeForm)

decodeReport :: J.Value -> Checked Report
decodeReport row = do
  corpus <- field row "corpus"
  Report <$> integerField corpus "books" <*> integerField corpus "verses" <*> integerField corpus "tokens"
    <*> integerField row "total" <*> stringsField row "method" <*> (arrayField row "entries" >>= traverse decodeEntry)

readerLink :: J.Value -> Checked Text
readerLink row = do
  book <- textField row "book"
  address <- traverse (integerField row) ["chapter","verse","word"]
  pure ("../../index.html#" <> urlEncode False book <> "/" <> T.intercalate "/" (map plainInteger address))

formsTable :: [Form] -> Checked Text
formsTable rows = do
  body <- concatMapM formRow rows
  pure ("<div class=\"ad-flex-table\" role=\"region\" aria-label=\"Contagens de formas flexionais; tabela rolável horizontalmente\" tabindex=\"0\"><table><thead><tr><th scope=\"col\">Forma de referência / análise possível</th><th scope=\"col\">Livre</th><th scope=\"col\">Com -que</th><th scope=\"col\">Total</th></tr></thead><tbody>" <> body <> "</tbody></table></div>")
  where
    formRow row = do
      links <- forM (formSpellings row) $ \sp -> do
        link <- readerLink (spellingFirst sp)
        pure ("<a target=\"_blank\" rel=\"noopener\" href=\"" <> escapeHTML link <> "\">" <> escapeHTML (spellingText sp) <> ": primeira ocorrência (nova aba)</a>")
      let exact = if null (formSpellings row) then "Nenhuma ocorrência atribuída a esta forma." else T.intercalate " · "
            ["<span lang=\"la\">" <> escapeHTML (spellingText sp) <> "</span> " <> number (spellingCount sp) <> (if spellingClitic sp then " (com -que)" else "") | sp <- formSpellings row]
          note = if formBracket row == 0 then "" else "<p class=\"muted\">" <> number (formBracket row) <> " entre colchetes · " <> number (formOutside row) <> " fora deles.</p>"
          excluded = if formExcluded row == 0 then "" else "<p class=\"ad-caution\">" <> number (formExcluded row) <> " tokens homógrafos excluídos por pertencerem a outro lema; veja a auditoria contextual.</p>"
      pure ("<tr id=\"flexao-" <> escapeHTML (formKey row) <> "\" data-flexion=\"" <> escapeHTML (formKey row) <> "\"><th scope=\"row\"><span lang=\"la\">" <> escapeHTML (formLabel row) <> "</span><p>" <> escapeHTML (formAnalysis row) <> "</p><details><summary>Grafias, contagem e referências</summary><p>" <> exact <> "</p>" <> note <> excluded <> "<p>" <> T.intercalate " · " links <> "</p></details></th><td>" <> number (formFree row) <> "</td><td>" <> number (formClitic row) <> "</td><td><strong>" <> number (formCount row) <> "</strong></td></tr>")

entryCard :: Entry -> Checked Text
entryCard entry = do
  let (observed,zeros) = partition ((/=0) . formCount) (entryForms entry)
      word = plainInteger (entryWord entry)
  observedTable <- formsTable observed
  zeroTable <- formsTable zeros
  examples <- concatMapM example (entryExamples entry)
  let empty = if null zeros then "" else "<details class=\"ad-flex-zero\"><summary>Formas de referência sem ocorrência atribuída neste corpus · " <> plainInteger (toInteger (length zeros)) <> "</summary><p>Zero não é inexistência em latim. As análises indicam possibilidades do paradigma, não usos bíblicos atestados. Perífrases com esse não são contadas como palavras únicas.</p>" <> zeroTable <> "</details>"
      totals = "<p class=\"ad-flex-totals\"><strong>" <> number (entryCount entry) <> " ocorrências</strong> no conjunto das formas de <span lang=\"la\">" <> escapeHTML (entryId entry) <> "</span> · " <> number (entryFree entry) <> " livres + " <> number (entryClitic entry) <> " com -que · " <> plainInteger (entryAttested entry) <> " formas de referência atestadas.</p><p class=\"muted\">No total: " <> number (entryBracket entry) <> " entre colchetes e " <> number (entryOutside entry) <> " fora deles. Caixa e acentos não são flexões adicionais.</p>"
      refs = "<p class=\"ad-refs\">Fontes de formas e usos: " <> T.intercalate " · " ["<a href=\"#et-fonte-" <> escapeHTML source <> "\">" <> escapeHTML source <> "</a>" | source <- entrySources entry] <> "</p>"
  pure ("<details class=\"ad-flexion\" id=\"flexoes-" <> word <> "\"><summary>" <> word <> " · <span lang=\"la\">" <> escapeHTML (entrySurface entry) <> "</span> — " <> escapeHTML (entryTitle entry) <> "</summary>" <> totals <> paragraphs (entryParagraphs entry) <> observedTable <> empty <> "<details><summary>Comparar as construções no corpus · exemplos comentados</summary><ol>" <> examples <> "</ol></details>" <> refs <> "<p><a href=\"#palavra-" <> word <> "\">Voltar à palavra no versículo</a></p></details>")
  where
    example row = do
      link <- readerLink row
      book <- escapedField row "book"
      chapter <- plainInteger <$> integerField row "chapter"
      verse <- plainInteger <$> integerField row "verse"
      word <- plainInteger <$> integerField row "word"
      text <- escapedField row "text"
      explanation <- escapedField row "explanation"
      pure ("<li><a href=\"" <> escapeHTML link <> "\" target=\"_blank\" rel=\"noopener\">" <> book <> " " <> chapter <> "," <> verse <> " · palavra " <> word <> " (nova aba)</a><blockquote lang=\"la\">" <> text <> "</blockquote><p>" <> explanation <> "</p></li>")

flexionHTML :: J.Value -> Checked Text
flexionHTML value = do
  report <- decodeReport value
  cards <- concatMapM entryCard (reportEntries report)
  let overview = "<ul>" <> T.concat ["<li><a href=\"#flexoes-" <> plainInteger (entryWord r) <> "\"><span lang=\"la\">" <> escapeHTML (entrySurface r) <> "</span></a> → <span lang=\"la\">" <> escapeHTML (entryId r) <> "</span>: <strong>" <> number (entryCount r) <> "</strong> ocorrências no conjunto das formas" <> (if entryId r `elem` ["in","et"] then " · invariável" else "") <> "</li>" | r <- reportEntries report] <> "</ul>"
  pure ("<section id=\"flexoes\"><h2>Outras flexões e suas ocorrências na Bíblia</h2><p>O que muda quando a palavra entra em outra construção? Esta análise cobre as sete palavras de Gn 1,1 no <strong>corpus latino local de " <> number (reportBooks report) <> " livros, " <> number (reportVerses report) <> " versículos e " <> number (reportTokens report) <> flexionIntroduction <> overview <> "<details><summary>Método: forma, lema, -que, grafia e limites das contagens</summary>" <> paragraphs (reportMethod report) <> flexionQuantityNote <> cards <> flexionFooter)

flexionMarkdown :: J.Value -> Checked Text
flexionMarkdown value = do
  report <- decodeReport value
  entries <- fmap concat (traverse markdownEntry (reportEntries report))
  let overview r = "| " <> entrySurface r <> " → " <> entryId r <> " | " <> T.intercalate " | " (map number [entryFree r,entryClitic r,entryCount r,entryBracket r,entryOutside r]) <> " |"
      linesBefore = ["# Flexões das sete palavras de Gn 1,1","","Contagem do corpus local: **" <> plainInteger (reportBooks report) <> " livros, " <> number (reportVerses report) <> " versículos, " <> number (reportTokens report) <> " tokens**. Não é frequência universal em todas as Bíblias.",""]
        ++ [plainInteger i <> ". " <> p | (i,p) <- zip [1..] (reportMethod report)]
        ++ ["","## Visão geral","","| Palavra de Gn 1,1 | Livres | Com -que | Total | Entre colchetes | Fora deles |","|---|---:|---:|---:|---:|---:|"] ++ map overview (reportEntries report)
  pure (T.unlines (linesBefore ++ entries ++ markdownReproduction ++ ["Os hashes de cada livro e da camada editorial acompanham o JSON gerado. Reproduzir as somas não certifica os sentidos nem dispensa revisão filológica. Não houve classificação sintática integral das " <> number (reportTotal report) <> " ocorrências selecionadas. A distinção entre contagem gráfica e contagem por caso é essencial, inclusive em Deus, Dei, cæli, terræ e creáta."]))

markdownEntry :: Entry -> Checked [Text]
markdownEntry entry = do
  examples <- forM (entryExamples entry) $ \row -> do
    book <- textField row "book"
    chapter <- plainInteger <$> integerField row "chapter"
    verse <- plainInteger <$> integerField row "verse"
    word <- plainInteger <$> integerField row "word"
    surface <- textField row "surface"
    explanation <- textField row "explanation"
    pure ("- **" <> book <> " " <> chapter <> "," <> verse <> ", palavra " <> word <> "**: `" <> surface <> "` — " <> explanation)
  let (observed,zeros) = partition ((/=0) . formCount) (entryForms entry)
      formLine row = "| " <> formLabel row <> " | " <> formAnalysis row <> " | " <> T.intercalate " | " (map number [formFree row,formClitic row,formCount row]) <> " | " <> T.intercalate "; " [spellingText sp <> " " <> number (spellingCount sp) | sp <- formSpellings row] <> " |"
      zeroLine row = "- `" <> formLabel row <> "`: **0** — " <> formAnalysis row <> (if formExcluded row /= 0 then " (" <> plainInteger (formExcluded row) <> " homógrafos de outro lema excluídos)." else ".")
  pure (["","## " <> plainInteger (entryWord entry) <> ". " <> entrySurface entry <> " — " <> entryTitle entry,""]
    ++ map (<> "\n") (entryParagraphs entry)
    ++ ["","### Formas atestadas","","| Referência | Análise possível | Livres | Com -que | Total | Grafias exatas e subtotais |","|---|---|---:|---:|---:|---|"] ++ map formLine observed
    ++ (if null zeros then [] else ["","### Paradigma de referência: formas sem ocorrência atribuída",""] ++ map zeroLine zeros)
    ++ ["","### Exemplos comentados",""] ++ examples
    ++ ["","Fontes: " <> T.intercalate ", " (entrySources entry) <> " em [bibliografia etimológica auditada](../data/adendos/genesis-etimologias-fontes.json). Releitura das seções de flexão em cache, sem nova obtenção HTTP."])

flexionIntroduction :: Text
flexionIntroduction = " tokens</strong>. Não é uma contagem de todas as edições bíblicas, nem uma distribuição automática por caso ou sentido.</p><p class=\"ad-caution\">A transcrição inclui trechos entre colchetes, como notas editoriais, títulos e o prólogo de Eclesiástico. As contagens integrais os conservam; cada ficha informa também a parcela fora deles. Não confundir o recorte gráfico fora de colchetes com uma edição crítica depurada.</p><p><strong>Resumo por lema:</strong> os totais abaixo somam as formas do lema, não apenas a grafia de Gn 1,1. Assim, o total de creo não é a frequência isolada de creávit; cada flexão tem sua linha na ficha.</p>"

flexionQuantityNote :: Text
flexionQuantityNote = "</details><p>As formas de referência usam macrons para quantidade vocálica; as grafias efetivamente contadas, com acentos e ligaturas do corpus, ficam na expansão de cada linha. <strong>Livre + com -que = total</strong>; uma forma com dois casos possíveis é contada apenas uma vez.</p>"

flexionFooter :: Text
flexionFooter = "<p><a href=\"../../data/adendos/genesis-1-1-flexoes.json\">Análises, inventário e exclusões por ocorrência</a> · <a href=\"../../data/adendos/genesis-1-1-flexoes-contagens.json\">Contagens geradas, grafias e referências</a> · <a href=\"../../docs/FLEXOES-GN-1-1.md\">Relatório completo e reprodução</a>. Todo o conteúdo desta seção funciona offline, inclusive os exemplos; abrir o leitor em nova aba é opcional.</p></section>"

markdownReproduction :: [Text]
markdownReproduction =
  [ ""
  , "## Reprodução e controle"
  , ""
  , "Edite `editorial/adendos/genesis-1-1-flexoes.json`. `core/build-src/LatineLege/Build/FlexionsRender.hs` apresenta as contagens do construtor Haskell, que conta diretamente os arquivos do corpus, valida as exclusões por posição, confere os exemplos e a revisão dos 15 creáta, e gera este relatório e o JSON de contagens. O gerador principal integra a seção somente à biblioteca de Gn 1,1. As famílias provisórias e os IDs dos três índices permanecem inalterados."
  , ""
  , "```sh"
  , "python3 scripts/construir.py"
  , "python3 scripts/construir.py --check"
  , "sh scripts/construir_haskell.sh build"
  , "sh scripts/construir_haskell.sh check"
  , "python3 -m unittest discover -s tests -q"
  , "node tests/flexions-browser.cjs"
  , "```"
  , ""
  ]
