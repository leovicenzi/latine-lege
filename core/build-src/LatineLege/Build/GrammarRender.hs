{-# LANGUAGE OverloadedStrings #-}
-- | Pure presentation of the distinct graphical/contextual populations.
module LatineLege.Build.GrammarRender
  ( grammarHTML, grammarPage, heat, countCell, verbCell ) where

import Control.Monad (forM)
import Data.List (find, nub, sort)
import qualified Data.Map.Strict as M
import Data.Maybe (catMaybes)
import Data.Text (Text)
import qualified Data.Text as T
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Corpus (checkedGraphicalWord)
import LatineLege.Build.Render (escapeHTML)
import LatineLege.Build.RenderSupport

heat :: Maybe Integer -> Integer -> Text
heat Nothing _ = "gm-na"
heat (Just 0) _ = "gm-h0"
heat (Just value) maximumValue =
  let power = (1+value)^ (4 :: Int)
      level = foldl max 0 [k | k <- [0..4 :: Int], power >= (1+maximumValue)^k]
  in "gm-h" <> plainInteger (toInteger (1+level))

countCell :: Maybe Integer -> Integer -> Text
countCell value maximumValue = "<td class=\"" <> heat value maximumValue <> "\">" <> maybe "—" number value <> "</td>"

verbCell :: Maybe Integer -> Integer -> [(Text,Bool)] -> Text
verbCell value maximumValue forms =
  "<td class=\"" <> heat value maximumValue <> " gm-verb-cell\"><strong class=\"gm-cell-count\">" <> maybe "—" number value <> "</strong>" <> body <> "</td>"
  where
    labels = T.concat ["<span class=\"gm-cell-form\"><span lang=\"la\">" <> escapeHTML label <> "</span>" <> (if attested then "" else " <span class=\"gm-unattested\">(0)</span>") <> "</span>" | (label,attested) <- forms]
    body | not (T.null labels) = "<div class=\"gm-cell-forms\">" <> labels <> "</div>"
         | otherwise = "<span class=\"gm-cell-empty\">" <> (case value of Nothing -> "Sem formas inventariadas"; Just _ -> "Sem ocorrência na amostra") <> "</span>"

data Noun = Noun { nounCase :: Text, nounDeclension :: Text, nounNumber :: Text, nounExample :: Text, nounNote :: Text }
data Unit = Unit { unitTense :: Text, unitMood :: Text, unitVoice :: Text, unitSurface :: Text, unitLemma :: Text, unitExample :: Text, unitNote :: Text }
data VerbForm = VerbForm { vfForm :: Text, vfSignature :: Text, vfCount :: Integer, vfBracket :: Integer, vfNote :: Text, vfFirst :: Maybe J.Value }
data Verb = Verb { verbLemma :: Text, verbInfinitive :: Text, verbGroup :: Text, verbTotal :: Integer, verbProfile :: [(Text,Maybe Integer)], verbForms :: [VerbForm] }

-- Column order is a presentation contract, never an object traversal order.
tenses :: [(Text,Text)]
tenses = [("present","Presente"),("imperfect","Imperfeito"),("perfect","Perfeito"),("pluperfect","Mais-que-perfeito"),("future","Futuro"),("future_perfect","Futuro perfeito")]
columns :: [(Text,Text,Text)]
columns = [("indicative","active","Ind. ativa"),("indicative","passive","Ind. passiva"),("subjunctive","active","Subj. ativa"),("subjunctive","passive","Subj. passiva"),("imperative","active","Imper. ativa"),("imperative","passive","Imper. passiva"),("imperative","deponent","Imper. deponente")]
exclusionCategories :: [Text]
exclusionCategories = ["adjective","pronoun","nonfinite","boundary"]

-- Preserve established presentation order, but do not silently discard new
-- editorial categories. Object field order itself has no semantic meaning.
orderedKeys :: [Text] -> J.Value -> Checked [Text]
orderedKeys priority (J.Object fields) =
  let keys = map fst fields
  in pure (filter (`elem` keys) priority ++ sort (filter (`notElem` priority) keys))
orderedKeys _ _ = Left "render: expected object"

example :: Text -> J.Value -> Checked Text
example prefix row = do
  ref <- textField row "ref"
  surface <- escapedField row "surface"
  wordValue <- optional row "word"
  word <- case wordValue of
    Just v -> asInteger v
    Nothing -> do
      spanValue <- optional row "span"
      case spanValue of
        Nothing -> pure 1
        Just v -> do
          positions <- asArray v
          case positions of
            first:_ -> asInteger first
            [] -> Left "render: empty span"
  case T.splitOn ":" ref of
    [book,chapter,verse] -> do
      let link = prefix <> "index.html#" <> urlEncode True book <> "/" <> chapter <> "/" <> verse <> "/" <> plainInteger word
          reference = (if book=="Genesis" then "Gn" else book) <> " " <> chapter <> "," <> verse
      pure ("<a href=\"" <> escapeHTML link <> "\" target=\"_blank\" rel=\"noopener\"><span lang=\"la\">" <> surface <> "</span> · " <> escapeHTML reference <> " ↗</a>")
    _ -> Left "render: invalid reference"

decodeNoun :: Text -> J.Value -> Checked Noun
decodeNoun prefix row = Noun <$> textField row "case" <*> textField row "declension" <*> textField row "number" <*> example prefix row <*> noteField row

decodeUnit :: Text -> J.Value -> Checked Unit
decodeUnit prefix row = Unit <$> textField row "tense" <*> textField row "mood" <*> textField row "voice" <*> textField row "surface" <*> textField row "lemma" <*> example prefix row <*> noteField row

decodeVerb :: [Text] -> J.Value -> Checked Verb
decodeVerb signatures row = do
  profile <- field row "profile"
  values <- forM signatures $ \key -> do
    value <- field profile key
    count <- case value of J.Null -> pure Nothing; _ -> Just <$> asInteger value
    pure (key,count)
  forms <- arrayField row "forms" >>= traverse decodeForm
  Verb <$> textField row "lemma" <*> textField row "infinitive" <*> textField row "group" <*> integerField row "total" <*> pure values <*> pure forms
  where
    decodeForm f = do
      first <- field f "first"
      VerbForm <$> textField f "form" <*> textField f "signature" <*> integerField f "count" <*> integerField f "bracket_count" <*> noteField f <*> pure (case first of J.Null -> Nothing; _ -> Just first)

legend :: Text
legend = "<p class=\"gm-legend\"><span>Menor</span>" <> T.concat ["<i class=\"gm-h" <> plainInteger i <> "\" aria-hidden=\"true\"></i>" | i <- [1..5]] <> "<span>Maior · log(1+n) por mapa; números exatos nas células.</span></p>"

totalCell :: Integer -> Text
totalCell count = "<td class=\"gm-total\">" <> plainInteger count <> "</td>"

columnHeading :: Text -> Text
columnHeading label = "<th scope=\"col\">" <> label <> "</th>"

nounHeatmap :: [(Text,Text,Text)] -> [Noun] -> Text
nounHeatmap cases nouns =
  "<div class=\"gm-scroll\"><table class=\"gm-heat\"><caption>Frequência contextual · " <> plainInteger (toInteger (length nouns)) <> " substantivos revistos, não corpus inteiro</caption><thead><tr><th scope=\"col\">Caso</th>" <> T.concat [columnHeading (d <> "ª") | d <- declensions] <> "<th scope=\"col\"><abbr title=\"Total por caso\">Σ</abbr></th></tr></thead><tbody>"
  <> T.concat ["<tr><th scope=\"row\">" <> escapeHTML label <> "</th>" <> T.concat [countCell (Just (count c d)) maximumValue | d <- declensions] <> totalCell (sum [count c d | d <- declensions]) <> "</tr>" | (c,label,_) <- cases]
  <> "</tbody><tfoot><tr><th scope=\"row\">Total</th>" <> T.concat [totalCell (sum [count c d | (c,_,_) <- cases]) | d <- declensions] <> totalCell (toInteger (length nouns)) <> "</tr></tfoot></table></div>" <> legend
  where
    declensions = ["1","2","3","4","5"]
    counts = M.fromListWith (+) [((nounCase n,nounDeclension n),1 :: Integer) | n <- nouns]
    count c d = M.findWithDefault 0 (c,d) counts
    maximumValue = foldl max 1 (M.elems counts)

unitHeatmap :: Integer -> [Unit] -> Text
unitHeatmap tokens units = contextMapStart <> plainInteger (toInteger (length units)) <> " construções em " <> plainInteger tokens <> " tokens verbais · amostra contextual</caption><thead><tr><th scope=\"col\">Tempo</th>" <> T.concat [columnHeading label | (_,_,label) <- columns] <> "<th scope=\"col\"><abbr title=\"Total por tempo\">Σ</abbr></th></tr></thead><tbody>"
  <> T.concat ["<tr><th scope=\"row\">" <> escapeHTML label <> "</th>" <> T.concat [verbCell (Just (count t m v)) maximumValue [(f,True) | f <- nub [unitSurface u | u <- units, (unitTense u,unitMood u,unitVoice u)==(t,m,v)]] | (m,v,_) <- columns] <> totalCell (sum [count t m v | (m,v,_) <- columns]) <> "</tr>" | (t,label) <- tenses]
  <> "</tbody><tfoot><tr><th scope=\"row\">Total</th>" <> T.concat [totalCell (sum [count t m v | (t,_) <- tenses]) | (m,v,_) <- columns] <> totalCell (toInteger (length units)) <> "</tr></tfoot></table></div>" <> legend
  where
    counts = M.fromListWith (+) [((unitTense u,unitMood u,unitVoice u),1 :: Integer) | u <- units]
    count t m v = M.findWithDefault 0 (t,m,v) counts
    maximumValue = foldl max 1 (M.elems counts)

nounOccurrences :: [(Text,Text,Text)] -> [Noun] -> Checked Text
nounOccurrences cases = concatMapM $ \row -> do
  label <- lookupLabel (nounCase row) [(key,name) | (key,name,_) <- cases]
  pure ("<li>" <> nounExample row <> " — " <> escapeHTML label <> ", " <> nounDeclension row <> "ª, " <> nounNumber row <> ". " <> escapeHTML (nounNote row) <> "</li>")

unitOccurrences :: [Unit] -> Checked Text
unitOccurrences = concatMapM $ \row -> do
  tense <- lookupLabel (unitTense row) tenses
  mood <- lookupLabel (unitMood row) [("indicative","indicativo"),("subjunctive","subjuntivo"),("imperative","imperativo")]
  voice <- lookupLabel (unitVoice row) [("active","ativa"),("passive","passiva (forma)"),("deponent","deponente · sentido ativo")]
  pure ("<li>" <> unitExample row <> " — " <> escapeHTML (unitLemma row) <> ", " <> escapeHTML tense <> ", " <> mood <> ", " <> voice <> ". " <> escapeHTML (unitNote row) <> "</li>")

exclusionList :: Text -> J.Value -> Checked Text
exclusionList prefix report = do
  decisions <- arrayField report "lexical_decisions" >>= concatMapM decision
  pendingNouns <- arrayField report "pending_nouns"
  pendingUnits <- arrayField report "pending_units"
  pending <- concatMapM pendingRow (pendingNouns ++ pendingUnits)
  policy <- field report "exclusion_policy"
  categories <- orderedKeys (exclusionCategories ++ ["other"]) policy
  policies <- concatMapM (\key -> do
    note <- escapedField policy key
    pure ("<li>" <> escapeHTML key <> ": " <> note <> "</li>")) categories
  exclusions <- arrayField report "exclusions" >>= concatMapM excludedRow
  pure (decisionsStart <> decisions <> "</ul><h3>Pendências fora dos mapas decididos</h3><ul>" <> pending <> "</ul><h3>Exclusões por posição</h3><ul>" <> policies <> "</ul><ul class=\"gm-occurrences\">" <> exclusions <> "</ul></details>")
  where
    decision row = do
      lemma <- escapedField row "lemma"
      note <- escapedField row "note"
      sources <- escapeHTML . T.intercalate ", " <$> stringsField row "sources"
      pure ("<li><strong lang=\"la\">" <> lemma <> "</strong> — " <> note <> " <small>" <> sources <> "</small></li>")
    pendingRow row = do
      link <- example prefix row
      cases <- optional row "case_options"
      options <- case cases of
        Just value -> asArray value >>= traverse asText
        Nothing -> optional row "tense_options" >>= maybe (pure []) (\v -> asArray v >>= traverse asText)
      note <- escapedField row "note"
      pure ("<li>" <> link <> " — " <> escapeHTML (T.intercalate " / " options) <> ": " <> note <> "</li>")
    excludedRow row = do
      ref <- field row "ref"
      categories <- filter (/= "ref") <$> orderedKeys exclusionCategories row
      concatMapM (categoryRows ref row) categories
    categoryRows ref row category = do
      entries <- optional row category >>= maybe (pure []) asArray
      concatMapM (\item -> case item of
        J.Array [word,surface] -> do
          position <- asInteger word
          link <- example prefix (J.Object [("ref",ref),("word",word),("surface",surface)])
          pure ("<li>" <> link <> " — posição " <> plainInteger position <> ": " <> escapeHTML category <> "</li>")
        _ -> Left "render: expected exclusion position/surface pair") entries

paradigmTables :: Text -> [(Text,Text,Text)] -> [Noun] -> J.Value -> Checked Text
paradigmTables prefix cases nouns report = do
  examples <- arrayField report "examples"
  external <- forM examples $ \row -> (,) <$> textField row "case" <*> pure row
  relations <- concatMapM (relation external) cases
  declensions <- arrayField report "declensions"
  groups <- concatMapM groupRow declensions
  tables <- concatMapM (paradigm declensions) [("singular","Singular"),("plural","Plural")]
  pure (guideStart <> relations <> declensionStart <> groups <> "</tbody></table></div>" <> tables <> paradigmNote)
  where
    relation external (key,label,description) = do
      let local = find ((==key) . nounCase) nouns
          extra = lookup key external
      link <- case local of
        Just row -> pure (nounExample row)
        Nothing -> maybe (pure "Não inventariado") (example prefix) extra
      let outside = case local of Just _ -> ""; Nothing -> case extra of Nothing -> ""; Just _ -> " <small>Fora da amostra do mapa</small>"
      pure ("<tr><th scope=\"row\">" <> escapeHTML label <> "</th><td>" <> escapeHTML description <> "</td><td>" <> link <> outside <> "</td></tr>")
    groupRow row = do
      label <- escapedField row "label"
      genitive <- escapedField row "genitive"
      models <- escapedField row "models"
      pure ("<tr><th scope=\"row\">" <> label <> "</th><td lang=\"la\">" <> genitive <> "</td><td lang=\"la\">" <> models <> "</td></tr>")
    paradigm declensions (key,label) = do
      endings <- traverse (\d -> stringsField d key) declensions
      rows <- forM (zip [0..] (take 6 cases)) $ \(index,(_,name,_)) -> do
        cells <- forM endings $ \forms -> case drop index forms of
          ending:_ -> pure ("<td lang=\"la\">" <> escapeHTML ending <> "</td>")
          [] -> Left "render: incomplete declension paradigm"
        pure ("<tr><th scope=\"row\">" <> escapeHTML name <> "</th>" <> T.concat cells <> "</tr>")
      pure ("<h4>" <> label <> paradigmStart <> T.concat ["<th>" <> plainInteger i <> "ª</th>" | i <- [1..5]] <> "</tr></thead><tbody>" <> T.concat rows <> "</tbody></table></div>")

nounCards :: Text -> J.Value -> Checked Text
nounCards prefix report = do
  cards <- arrayField report "noun_inventory" >>= concatMapM card
  pure (nounCardsStart <> cards <> "</div></details>")
  where
    card row = do
      lemma <- escapedField row "lemma"
      total <- field row "total"
      count <- case total of J.Object _ -> integerField total "count"; _ -> asInteger total
      word <- plainInteger <$> integerField row "word"
      pure ("<article><h4 lang=\"la\">" <> lemma <> "</h4><strong>" <> number count <> "</strong><a target=\"_blank\" rel=\"noopener\" href=\"" <> prefix <> "adendos/genesis-1-1/index.html#flexoes-" <> word <> "\">Inventário e formas ↗</a></article>")

verbProfiles :: Text -> J.Value -> Checked Text
verbProfiles prefix report = do
  signatures <- arrayField report "signatures" >>= traverse pair
  verbs <- arrayField report "verbs" >>= traverse (decodeVerb (map fst signatures))
  headings <- concatMapM heading signatures
  let maximumValue = foldl max 0 (catMaybes [value | verb <- verbs, (_,value) <- verbProfile verb])
  rows <- concatMapM (profileRow maximumValue signatures) verbs
  audit <- concatMapM (auditVerb signatures) verbs
  pure (verbProfilesStart <> headings <> "</tr></thead><tbody>" <> rows <> "</tbody></table></div>" <> legend <> verbAuditStart <> audit <> conjugationGuide)
  where
    heading (key,label) = do
      short <- lookupLabel key [("present","Pres. ind."),("imperfect","Imperf. ind."),("perfect","Perf. ind."),("future","Fut. ind."),("subj_present","Pres. subj."),("subj_imperfect","Imperf. subj."),("ambiguous","Ambígua")]
      pure ("<th scope=\"col\"><abbr title=\"" <> escapeHTML label <> "\">" <> escapeHTML short <> "</abbr></th>")
    profileRow maximumValue signatures verb = do
      cells <- concatMapM (profileCell maximumValue verb) signatures
      let group | "1" `T.isPrefixOf` verbGroup verb = "1"
                | "3" `T.isPrefixOf` verbGroup verb = "3"
                | otherwise = verbGroup verb
      pure ("<tr data-gm-group=\"" <> group <> "\"><th scope=\"row\"><span lang=\"la\">" <> escapeHTML (verbLemma verb) <> "</span><small>" <> escapeHTML (verbInfinitive verb) <> " · " <> number (verbTotal verb) <> "</small></th>" <> cells <> "</tr>")
    profileCell maximumValue verb (signature,_) = do
      value <- maybe (Left "render: missing verb profile") Right (lookup signature (verbProfile verb))
      forms <- forM [f | f <- verbForms verb, vfSignature f==signature] $ \f -> do
        surface <- if vfCount f==0 then pure (vfForm f) else case vfFirst f of
          Nothing -> Left "render: attested form without first occurrence"
          Just first -> textField first "surface" >>= checkedGraphicalWord
        pure (surface,vfCount f/=0)
      pure (verbCell value maximumValue forms)
    auditVerb signatures verb = concatMapM (\f -> do
      label <- lookupLabel (vfSignature f) signatures
      first <- maybe (pure "Não encontrada") (example prefix) (vfFirst f)
      pure ("<tr><th scope=\"row\">" <> escapeHTML (verbLemma verb) <> " / <span lang=\"la\">" <> escapeHTML (vfForm f) <> "</span></th><td>" <> escapeHTML label <> " " <> escapeHTML (vfNote f) <> "</td><td>" <> number (vfCount f) <> "</td><td>" <> plainInteger (vfBracket f) <> "</td><td>" <> first <> "</td></tr>")) (verbForms verb)

suffixBars :: Integer -> J.Value -> Checked Text
suffixBars tokens report = do
  suffixes <- field report "suffixes"
  sections <- concatMapM (suffixSection suffixes) [1,2,3]
  pure (suffixesStart <> sections)
  where
    suffixSection suffixes size = do
      rows <- arrayField suffixes (plainInteger size)
      decoded <- forM rows $ \row -> (,,) <$> textField row "ending" <*> integerField row "count" <*> integerField row "bracket_count"
      let (top,rest) = splitAt 12 decoded
      maximumValue <- case top of (_,count,_):_ -> pure count; [] -> Left "render: empty suffix partition"
      bars <- concatMapM (bar maximumValue size) top
      table <- concatMapM tableRow top
      let plural = if size>1 then "s" else ""
      pure ("<details class=\"gm-endings\"" <> (if size==2 then " open" else "") <> "><summary>Última" <> plural <> " " <> plainInteger size <> " letra" <> plural <> " · " <> plainInteger (toInteger (length rows)) <> suffixBarsStart <> bars <> "</div><p class=\"gm-note\">Escala linear: maior barra = " <> number maximumValue <> ". Outros " <> plainInteger (toInteger (length rest)) <> " finais/categorias: " <> number (sum [count | (_,count,_) <- rest]) <> " tokens. Denominador: " <> number tokens <> "; mapa completo no JSON.</p><div class=\"gm-scroll\"><table><caption>Valores dos finais mostrados · " <> plainInteger size <> " letra(s)</caption><thead><tr><th>Final</th><th>Tokens</th><th>Colchetes</th><th>% corpus</th></tr></thead><tbody>" <> table <> "</tbody></table></div></details>")
    bar maximumValue size (ending,count,_) = do
      width <- fixed 4 (100*count) maximumValue
      pct <- percentage count tokens
      let label = if ending=="<curtas>" then "&lt;" <> plainInteger size <> " letras" else "−" <> escapeHTML ending
      pure ("<div class=\"gm-bar-row\"><span lang=\"la\">" <> label <> "</span><div class=\"gm-track\"><i style=\"width:" <> width <> "%\"></i></div><strong>" <> number count <> "</strong><small>" <> pct <> "</small></div>")
    tableRow (ending,count,bracket) = do
      pct <- percentage count tokens
      pure ("<tr><th scope=\"row\">" <> escapeHTML ending <> "</th><td>" <> number count <> "</td><td>" <> plainInteger bracket <> "</td><td>" <> pct <> "</td></tr>")

coverage :: Text -> J.Value -> Checked Text
coverage prefix report = do
  priorities <- arrayField report "priorities" >>= traverse triple
  limits <- stringsField report "limits"
  bracket <- numberField report "bracket_tokens"
  sources <- arrayField report "sources" >>= concatMapM source
  let priority (title,contrast,why) = "<li><h3>" <> escapeHTML title <> "</h3><p>" <> escapeHTML contrast <> "</p><p class=\"gm-note\">" <> escapeHTML why <> "</p></li>"
  pure (prioritiesStart <> T.concat (map priority priorities) <> coverageStart <> T.concat ["<li>" <> escapeHTML t <> "</li>" | t <- limits] <> "</ul><p>" <> bracket <> coverageBracketNote <> prefix <> "data/gramatica-contagens.json\">Contagens e manifestos JSON ↗</a> · <a target=\"_blank\" rel=\"noopener\" href=\"" <> prefix <> "data/gramatica-contextual.json\">Anotações e inventários ↗</a> · <a target=\"_blank\" rel=\"noopener\" href=\"" <> prefix <> "docs/GRAMATICA-ESTATISTICAS.md\">Método completo ↗</a> · <a target=\"_blank\" rel=\"noopener\" href=\"" <> prefix <> coverageSourcesNote <> sources <> "</ul></details></section>")
  where
    source row = do
      url <- escapedField row "url"
      label <- escapedField row "id"
      pure ("<li><a target=\"_blank\" rel=\"noopener\" href=\"" <> url <> "\">" <> label <> "</a></li>")

grammarHTML :: Text -> J.Value -> Checked Text
grammarHTML prefix report = do
  scope <- field report "reviewed_scope" >>= (\row -> escapedField row "label")
  tokens <- integerField report "tokens"
  reviewed <- plainInteger <$> integerField report "reviewed_tokens"
  nouns <- arrayField report "nouns" >>= traverse (decodeNoun prefix)
  units <- arrayField report "units" >>= traverse (decodeUnit prefix)
  pendingNouns <- arrayField report "pending_nouns"
  pendingUnits <- arrayField report "pending_units"
  cases <- arrayField report "cases" >>= traverse triple
  unitTokens <- integerField report "unit_tokens"
  nounList <- nounOccurrences cases nouns
  unitList <- unitOccurrences units
  exclusions <- exclusionList prefix report
  paradigms <- paradigmTables prefix cases nouns report
  cards <- nounCards prefix report
  profiles <- verbProfiles prefix report
  suffixes <- suffixBars tokens report
  end <- coverage prefix report
  let size = plainInteger . toInteger . length
      kpis = "<div class=\"gm-kpis\"><article><span class=\"gm-badge\">Corpus inteiro</span><strong>" <> number tokens <> kpiSampleStart <> reviewed <> " tokens</strong><span>" <> size nouns <> " substantivos · " <> size units <> " construções decididas; +" <> size pendingNouns <> " casos / +" <> size pendingUnits <> kpiWarningStart <> scope <> kpiWarningEnd
      nounPanel = "<div class=\"gm-pair\"><article class=\"gm-panel\"><span class=\"gm-badge gm-sample\">Substantivos revistos · " <> scope <> nounPanelNote <> size pendingNouns <> " casos pendentes ficam fora deste mapa.</p>" <> nounHeatmap cases nouns <> nounOccurrencesStart <> nounList
      unitPanel = "</ul></details></article><article class=\"gm-panel\"><span class=\"gm-badge gm-sample\">Construções revistas · " <> scope <> unitPanelNote <> size pendingUnits <> " construções com tempo pendente ficam fora deste mapa.</p>" <> unitHeatmap unitTokens units <> unitOccurrencesStart <> unitList <> "</ul></details></article></div>"
  pure (dashboardStart <> kpis <> nounPanel <> unitPanel <> exclusions <> paradigms <> cards <> profiles <> suffixes <> end)

grammarPage :: Text -> Text -> Text -> J.Value -> Checked Text
grammarPage styleHash grammarHash scriptHash report = do
  body <- grammarHTML "../../" report
  let css name hash = "<link rel=\"stylesheet\" href=\"../../assets/" <> name <> "?v=" <> hash <> "\">"
  pure (pageStart <> themeScript <> css "style.css" styleHash <> css "grammar.css" grammarHash <> "<script defer src=\"../../assets/grammar.js?v=" <> scriptHash <> "\"></script>" <> pageBodyStart <> body <> "</main></body></html>\n")

themeScript :: Text
themeScript = "<script>try { const t=localStorage.getItem('latine-lege-theme'); if(t==='light'||t==='dark')document.documentElement.dataset.theme=t; } catch (_) {}</script>"

dashboardStart :: Text
dashboardStart = "<section id=\"grammar-dashboard\" class=\"gm\" aria-labelledby=\"grammar-title\"><p class=\"gm-eyebrow\">Laboratório de padrões · decisões para ensinar</p><h2 id=\"grammar-title\">A forma se repete. A relação precisa de contexto.</h2><p class=\"gm-lead\">Nomes e verbos em painéis separados, sem converter automaticamente uma terminação em um caso ou tempo.</p>"

decisionsStart :: Text
decisionsStart = "<details class=\"gm-block\"><summary>Decisões lexicais, exclusões e revisão pendente</summary><p>O recorte não é anotação de todas as classes. As pendências contam uma ocorrência/construção cada, mas não entram em dois casos/tempos no mapa.</p><h3>Decisões lexicais e de construção</h3><ul>"

guideStart :: Text
guideStart = "<details class=\"gm-block\"><summary>Guia contextual · sete casos, cinco declinações e padrões que se confundem</summary><h3>Primeiro a relação, depois o nome do caso</h3><div class=\"gm-scroll\"><table><thead><tr><th>Caso</th><th>Relação possível, não tradução automática</th><th>Exemplo revisto</th></tr></thead><tbody>"

declensionStart :: Text
declensionStart = "</tbody></table></div><p>A declinação é uma família de paradigmas, reconhecida pelo genitivo singular, não só pelo nominativo. Adjetivos podem acompanhar paradigmas de 1ª/2ª ou 3ª; pronomes têm particularidades. Não são todos contados neste mapa.</p><div class=\"gm-scroll\"><table><thead><tr><th>Grupo</th><th>Genitivo</th><th>Modelos / contraste</th></tr></thead><tbody>"

paradigmNote :: Text
paradigmNote = "<p class=\"gm-note\">Resumo de padrões regulares, não todas as variantes gregas/arcaicas. Neutros têm nominativo=acusativo=vocativo; nem todo -a é feminino singular. Dativo e ablativo plurais coincidem. -is e -ibus atravessam grupos. Deus tem vocativo Deus; domus tem flexão mista, com domi locativo. Acentos agudos do corpus não marcam quantidade; os macrons desta tabela marcam. Fontes: Allen &amp; Greenough §§35–39.</p><h4>Mesmo final, relações diferentes</h4><p><span lang=\"la\">Terra</span> pode ser nominativo ou ablativo; <span lang=\"la\">cæli</span>, genitivo singular ou nominativo plural; <span lang=\"la\">spiritus</span> admite vários casos/números. Não repartimos a mesma contagem gráfica pelos casos possíveis.</p></details>"

nounCardsStart :: Text
nounCardsStart = "<details class=\"gm-block\"><summary>Nomes em todo o corpus · quatro inventários já revistos</summary><p>Totais dos inventários de Gn1,1, com variantes e -que declarados, exclusões e colchetes. Não são os quatro nomes mais frequentes da Bíblia nem a distribuição por declinação. Abra o inventário para análises e exemplos.</p><div class=\"gm-noun-cards\">"

verbProfilesStart :: Text
verbProfilesStart = "<details class=\"gm-block\" open><summary>Verbos em todo o corpus · perfis de um inventário parcial</summary><span class=\"gm-badge\">Corpus inteiro · formas declaradas</span><h3>Reconhecer formas não é desambiguar tempos</h3><p>13 verbos selecionados; sobretudo 3ª pessoa singular/plural. As somas ordenam <strong>somente as formas inventariadas</strong>, não todos os verbos da Bíblia. Tamanhos dos inventários variam; não é comparação balanceada de lemas.</p><p><strong>Est</strong> entra na assinatura morfológica do presente, mas pode auxiliar um passado. <strong>Venit</strong> e <strong>videre</strong> permanecem na coluna ambígua. Nenhuma dessas células é contagem de tempos das orações.</p><label class=\"gm-control\" hidden>Filtrar grupo <select id=\"gm-verb-group\"><option value=\"all\">Todos os inventariados</option><option value=\"1\">1ª / dare</option><option value=\"2\">2ª</option><option value=\"3\">3ª, incluindo -io</option><option value=\"4\">4ª</option><option value=\"irregular\">Irregulares / supletivos</option></select></label><p class=\"gm-note\" id=\"gm-profile-scroll-hint\">Cada coluna acomoda suas formas sem sobrepor a vizinha. Se necessário, deslize a tabela para os lados; pelo teclado, foque a região da tabela e use as setas.</p><div class=\"gm-scroll\" tabindex=\"0\" role=\"region\" aria-label=\"Inventários verbais, com rolagem horizontal\" aria-describedby=\"gm-profile-scroll-hint\"><table class=\"gm-heat gm-verb-profile\"><caption>Grafias compatíveis · não frequência global de tempos sintáticos</caption><thead><tr><th scope=\"col\">Inventário / soma</th>"

conjugationGuide :: Text
conjugationGuide = "</tbody></table></div></details><details><summary>Conjugações, modos e tempos: o que os finais ajudam a reconhecer?</summary><div class=\"gm-scroll\"><table><thead><tr><th>Grupo</th><th>Infinitivo / exemplo</th><th>Cuidados</th></tr></thead><tbody><tr><th>1ª</th><td lang=\"la\">creāre → creávit</td><td>-āre; -avit aparece em perfeitos regulares, mas não é regra de todos os perfeitos. Dare é particular.</td></tr><tr><th>2ª</th><td lang=\"la\">habēre, vidēre</td><td>Quantidade longa de ē distingue da 3ª; acento de tonicidade não a recupera.</td></tr><tr><th>3ª</th><td lang=\"la\">dicĕre → dixit; dividĕre → divisit</td><td>O perfeito pode mudar a base; não procurar só o infinitivo.</td></tr><tr><th>3ª em -io</th><td lang=\"la\">facio, facĕre → fecit</td><td>Subgrupo da 3ª, não quinta conjugação.</td></tr><tr><th>4ª</th><td lang=\"la\">audīre, venīre</td><td>Venit sem quantidade não decide presente/perfeito.</td></tr><tr><th>Irregulares e supleção</th><td lang=\"la\">sum/esse/fui; fero/ferre/tuli; fio/fieri</td><td>Não agrupar por terminação mecânica. Deponentes são outra particularidade de voz e sentido, não uma quinta conjugação.</td></tr></tbody></table></div><p>Indicativo: presente, imperfeito, futuro, perfeito, mais-que-perfeito e futuro perfeito. Subjuntivo: presente, imperfeito, perfeito e mais-que-perfeito. Imperativo tem formas presentes e futuras; infinitivos e particípios têm suas próprias distinções. Não se iguala modo a tempo.</p><p>-t / -nt ajudam a reconhecer 3ª singular/plural em muitos verbos; -ba- ajuda no imperfeito; -r / -tur / -ntur em formas passivas; -vit / -verunt em certos perfeitos. São pistas de paradigmas, não classificadores universais: -nt pode estar dentro de outra forma e -is também ocorre em nomes. O sistema do perfeito tem terminações próprias. Futuro e subjuntivo também podem coincidir em certos verbos. Tempo latino e tradução portuguesa não têm correspondência única.</p><p>Particípio perfeito + sum integra o perfeito passivo. Futuro ativo em -urus + sum e gerundivo + sum exprimem outras construções. Somar os componentes como verbos independentes apagaria essas diferenças.</p></details></details>"

suffixesStart :: Text
suffixesStart = "<details class=\"gm-block\"><summary>Terminações gráficas · partições reais dos 612.431 tokens</summary><span class=\"gm-badge\">Corpus inteiro · não morfologia</span><p>Uma partição por comprimento: cada token entra uma vez. Entre comprimentos, as partições se sobrepõem e não devem ser somadas. Removem-se acentos/caixa e expandem-se ligaturas somente no cotejo, sem mudar texto ou índices. Palavras curtas ficam numa categoria própria. Final escrito inclui -que; esse final não é uma flexão.</p>"

prioritiesStart :: Text
prioritiesStart = "</details><details class=\"gm-block\"><summary>Por onde começar no jogo? Prioridades editoriais, não um ranking automático</summary><ol class=\"gm-priorities\">"

coverageStart :: Text
coverageStart = "</ol><p>Frequência e proximidade favorecem exemplos úteis, mas não são regras absolutas. Estes mapas não medem dificuldade nem aprendizagem.</p></details><details class=\"gm-block\"><summary>Cobertura, limites, fontes e reprodução</summary><ul>"

kpiSampleStart :: Text
kpiSampleStart = "</strong><span>tokens cotejados · 73 livros</span></article><article><span class=\"gm-badge gm-sample\">Amostra contextual</span><strong>"

kpiWarningStart :: Text
kpiWarningStart = " tempos pendentes</span></article><article><span class=\"gm-badge gm-pending\">Lacuna explícita</span><strong>Sem censo global</strong><span>de casos e tempos em contexto</span></article></div><p class=\"gm-warning\"><strong>Não são três estimativas da mesma coisa.</strong> Grafias: contagem integral. Casos e tempos das construções: apenas revisão de "

kpiWarningEnd :: Text
kpiWarningEnd = ". Inventário verbal: formas compatíveis em todo o corpus, não lematização completa. Nenhum mapa parcial representa a distribuição gramatical de toda a Bíblia.</p>"

nounPanelNote :: Text
nounPanelNote = "</span><h3>Casos × declinações</h3><p>Uma ocorrência por substantivo com caso decidido. Não inclui adjetivos, pronomes ou usos limítrofes; inclui usos substantivos lexicalizados documentados. "

nounOccurrencesStart :: Text
nounOccurrencesStart = "<p class=\"gm-note\">Zero = não encontrado nos substantivos revistos do recorte declarado. Não significa ausência ou raridade na Bíblia.</p><details><summary>Ver cada substantivo e sua leitura</summary><ul class=\"gm-occurrences\">"

unitPanelNote :: Text
unitPanelNote = "</span><h3>Tempo × modo e voz</h3><p>O conjunto <span lang=\"la\">facta est</span> conta uma vez como perfeito passivo, não como um presente adicional. "

unitOccurrencesStart :: Text
unitOccurrencesStart = "<p class=\"gm-note\">As formas conjugadas aparecem dentro das células, sem repetir grafias idênticas; o número continua contando todas as ocorrências da construção. Fiat/Fiant são subjuntivos jussivos, não imperativos morfológicos. Voz indica forma gramatical, não agente ou sentido: multiplicámini tem forma passiva e sentido reflexivo; dominámini é deponente com sentido ativo. Ait permanece pendente fora do mapa temporal. Não extrapole o capítulo para outros gêneros bíblicos.</p><details><summary>Ver as construções completas e conferir</summary><ul class=\"gm-occurrences\">"

verbAuditStart :: Text
verbAuditStart = "<p class=\"gm-note\">Cada célula mostra as formas conjugadas do inventário; para formas encontradas, a grafia é a do primeiro encontro no corpus (sem pontuação). (0) marca uma forma declarada mas não encontrada. — = nenhuma forma inventariada nessa célula; não significa ausência na Bíblia. Zero = as formas declaradas não foram encontradas. Outros tempos/pessoas/vozes não inventariados não recebem zeros. A coluna ambígua não é somada a um tempo decidido. Inclui somente enclíticos listados explicitamente.</p><details><summary>Auditar as 175 formas: contagem, colchetes, variantes e primeiro encontro</summary><div class=\"gm-scroll\"><table><caption>Inventário gráfico finito e parcial · não análise de cada ocorrência</caption><thead><tr><th>Lema pretendido / forma</th><th>Compatível com</th><th>Total</th><th>Colchetes</th><th>Primeira ocorrência gráfica</th></tr></thead><tbody>"

coverageBracketNote :: Text
coverageBracketNote = " tokens do corpus estão entre colchetes. Hashes identificam bytes, não verdade filológica. A revisão desta amostra é editorial; validação filológica externa e estudos humanos continuam pendentes.</p><p><a target=\"_blank\" rel=\"noopener\" href=\""

coverageSourcesNote :: Text
coverageSourcesNote = "estatisticas/gramatica/index.html\">Painel independente, inclusive sem JavaScript ↗</a></p><p>Allen &amp; Greenough, edição digital Meagan Ayer / Dickinson College Commentaries (2014): definições e paradigmas, não frequências bíblicas. Imagens de tabelas de declinações conferidas visualmente na pesquisa original. Lewis &amp; Short em Alatius sustenta as decisões lexicais: oito releituras locais de bytes previamente obtidos e duas novas obtenções HTTP (aio/volucris), com seções e datas distintas na auditoria. Bibliotecas e inventários locais foram relidos, não recebidos novamente por HTTP.</p><ul>"

pageBodyStart :: Text
pageBodyStart = "</head><body><main class=\"gm-standalone\"><a href=\"../../index.html\" target=\"_blank\" rel=\"noopener\">Abrir leitor em outra aba ↗</a><h1>Padrões gramaticais da Vulgata</h1>"

suffixBarsStart :: Text
suffixBarsStart = " finais/categorias</summary><div class=\"gm-bars\" role=\"img\" aria-label=\"Doze finais gráficos mais frequentes; valores exatos listados\">"

paradigmStart :: Text
paradigmStart = " · terminações de referência, não frequências</h4><div class=\"gm-scroll\"><table class=\"gm-paradigm\"><thead><tr><th>Caso</th>"

pageStart :: Text
pageStart = "<!doctype html><html lang=\"pt-BR\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Padrões gramaticais · Latine Lege</title>"

contextMapStart :: Text
contextMapStart = "<p class=\"gm-note\" id=\"gm-context-scroll-hint\">As formas ficam inteiras dentro de suas colunas. Se o mapa não couber, deslize a tabela para os lados; pelo teclado, foque a região da tabela e use as setas.</p><div class=\"gm-scroll\" tabindex=\"0\" role=\"region\" aria-label=\"Mapa de construções verbais, com rolagem horizontal\" aria-describedby=\"gm-context-scroll-hint\"><table class=\"gm-heat gm-context-verbs\"><caption>"
