{-# LANGUAGE OverloadedStrings #-}
-- | Pure editorial etymology boundary. Historical claims remain supplied prose;
-- validation checks references and coverage, never infers lexical relationships.
module LatineLege.Build.Etymology
  ( Etymology, prepareEtymology, etymologyData, etymologyEntries
  , etymologySources, etymologyAudit, renderEtymology ) where

import Prelude hiding (Word)
import Control.Monad (unless)
import qualified Data.Map.Strict as M
import qualified Data.Set as S
import Data.Text (Text)
import qualified Data.Text as T
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Render (escapeHTML)
import LatineLege.Build.RenderSupport
  ( Checked, field, textField, integerField, arrayField
  , stringsField, paragraphs, plainInteger )

type SourceId = Text

data Source = Source
  { sourceTitle :: Text, sourceKind :: Text, sourceSupports :: Text
  , sourceURL :: Text, sourceAccess :: Text }
data Relative = Relative
  { relativeLanguage :: Text, relativeTerm :: Text, relativeRelation :: Text
  , relativeVia :: Text, relativeCertainty :: Text, relativeSources :: [SourceId] }
data Entry = Entry
  { entryId :: Text, entryLemma :: Text, entryFormation :: [Text]
  , entryHistory :: [Text], entryWarnings :: [Text], entrySources :: [SourceId]
  , entryRelatives :: [Relative] }
data Word = Word
  { wordPosition :: Integer, wordSurface :: Text, wordEntry :: Text
  , wordForm :: Text, wordReturn :: Text }

-- Constructor deliberately private: renderers only see checked domain values.
data Etymology = Etymology
  { etymologyData :: J.Value, etymologyEntries :: J.Value
  , etymologySources :: J.Value, etymologyAudit :: J.Value
  , pageSlug :: Text, pageMethod :: [Text], pageWords :: [Word]
  , entriesById :: M.Map Text Entry, sourcesById :: M.Map SourceId Source
  , attemptCount :: Int }

ensure :: Bool -> String -> Checked ()
ensure ok message = unless ok (Left ("etymology: " ++ message))

object :: J.Value -> Checked [(Text,J.Value)]
object (J.Object pairs) = Right pairs
object _ = Left "etymology: expected object"

nonempty :: J.Value -> Text -> Checked Text
nonempty row key = do
  value <- textField row key
  ensure (not (T.null value)) ("empty " ++ T.unpack key)
  pure value

schema :: J.Value -> Checked ()
schema value = integerField value "schema_version" >>= \n -> ensure (n == 1) "incompatible schema"

setField :: Text -> J.Value -> J.Value -> Checked J.Value
setField key value row = do
  pairs <- object row
  pure (J.Object ((key,value) : filter ((/= key) . fst) pairs))

appendField :: Text -> J.Value -> J.Value -> Checked J.Value
appendField key base extra = do
  a <- arrayField base key
  b <- arrayField extra key
  setField key (J.Array (a ++ b)) base

mergeExtension :: (J.Value,J.Value,J.Value) -> (J.Value,J.Value,J.Value)
               -> Checked (J.Value,J.Value,J.Value)
mergeExtension (base,sources,audit) (extra,extraSources,extraAudit) = do
  mapM_ schema [extra,extraSources,extraAudit]
  a <- field base "verses" >>= object
  b <- field extra "verses" >>= object
  ensure (S.null (S.intersection (S.fromList (map fst a)) (S.fromList (map fst b)))) "duplicate extension verse"
  merged <- appendField "entries" base extra >>= setField "verses" (J.Object (a ++ b))
  mergedSources <- appendField "sources" sources extraSources
  mergedAudit <- appendField "attempts" audit extraAudit
  pure (merged,mergedSources,mergedAudit)

uniqueRows :: [J.Value] -> Checked (M.Map Text J.Value)
uniqueRows rows = do
  pairs <- traverse (\row -> do
    ident <- nonempty row "id"
    ensure (T.all (`T.elem` "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-") ident) "unsafe ID"
    pure (ident,row)) rows
  let result = M.fromList pairs
  ensure (M.size result == length pairs) "duplicate ID"
  pure result

references :: M.Map SourceId J.Value -> J.Value -> Checked [SourceId]
references sources row = do
  refs <- stringsField row "sources"
  ensure (not (null refs) && all (`M.member` sources) refs) "missing source reference"
  pure refs

prose :: J.Value -> Text -> Checked [Text]
prose row key = do
  values <- stringsField row key
  ensure (not (null values) && all (not . T.null) values) "incomplete analysis"
  pure values

parseEntry :: M.Map SourceId J.Value -> J.Value -> Checked Entry
parseEntry sources row = do
  ident <- textField row "id"
  lemma <- nonempty row "lemma"
  formation <- prose row "formation"
  history <- prose row "history"
  warnings <- prose row "warnings"
  refs <- references sources row
  relatives <- arrayField row "relatives" >>= traverse (parseRelative sources refs)
  ensure (not (null relatives)) "missing comparison"
  pure (Entry ident lemma formation history warnings refs relatives)

parseRelative :: M.Map SourceId J.Value -> [SourceId] -> J.Value -> Checked Relative
parseRelative sources parent row = do
  language <- textField row "language"
  relation <- textField row "relation"
  ensure (M.member language languages && relation `S.member` relations) "unclassified comparison"
  term <- nonempty row "term"
  via <- nonempty row "via"
  certainty <- nonempty row "certainty"
  refs <- references sources row
  ensure (all (`elem` parent) refs) "comparison source absent from entry"
  pure (Relative language term relation via certainty refs)

parseSource :: M.Map Text J.Value -> Text -> J.Value -> Checked Source
parseSource attempts ident row = do
  title <- nonempty row "title"
  kind <- nonempty row "kind"
  supports <- nonempty row "supports"
  accessed <- nonempty row "accessed_at"
  url <- textField row "url"
  hash <- textField row "sha256"
  -- Like urlparse(...).scheme: case-insensitive scheme, not a claim that the
  -- remote resource is available. The legacy contract checks hash length only.
  ensure (T.toLower (T.takeWhile (/= ':') (T.filter (`notElem` ['\t','\r','\n']) (T.dropWhile (<= ' ') url))) == "https"
    && ":" `T.isInfixOf` url && T.length hash == 64) "incomplete source URL/hash"
  attempt <- maybe (Left "etymology: missing audit") Right (M.lookup ident attempts)
  status <- integerField attempt "status"
  assessment <- textField attempt "assessment"
  auditURL <- textField attempt "url"
  auditHash <- textField attempt "sha256"
  ensure (status == 200 && assessment == "consultada e utilizada" && auditURL == url && auditHash == hash) "source audit mismatch"
  pure (Source title kind supports url accessed)

parseVerse :: M.Map Text Entry -> J.Value -> Checked [Word]
parseVerse entries row = do
  verse <- textField row "verse"
  wordsInVerse <- arrayField row "words" >>= traverse parseWord
  let tokens = filter (not . T.null) (T.split pythonWhitespace verse)
  ensure (map wordPosition wordsInVerse == [1 .. fromIntegral (length tokens)]
    && map wordSurface wordsInVerse == tokens) "coverage does not preserve exact positions/surfaces"
  pure wordsInVerse
  where
    parseWord value = do
      position <- integerField value "word"
      surface <- textField value "surface"
      entry <- textField value "entry"
      ensure (M.member entry entries) "unknown occurrence lemma"
      form <- nonempty value "form"
      back <- nonempty value "return_to"
      pure (Word position surface entry form back)

-- Python str.split whitespace is stable for the project's Unicode policy,
-- including the four information separators that Data.Char.isSpace omits.
pythonWhitespace :: Char -> Bool
pythonWhitespace c = c `elem` ['\x0009'..'\x000d'] || c `elem` ['\x001c'..'\x0020']
  || c `elem` ['\x0085','\x00a0','\x1680','\x2028','\x2029','\x202f','\x205f','\x3000']
  || c `elem` ['\x2000'..'\x200a']

prepareEtymology :: Text -> Text -> J.Value -> J.Value -> J.Value
                 -> Maybe (J.Value,J.Value,J.Value) -> Either String Etymology
prepareEtymology slug exactVerse base sourceData auditData extension = do
  (dat,src,audit) <- maybe (Right (base,sourceData,auditData)) (mergeExtension (base,sourceData,auditData)) extension
  mapM_ schema [dat,src,audit]
  rawEntries <- arrayField dat "entries" >>= uniqueRows
  rawSources <- arrayField src "sources" >>= uniqueRows
  attempts <- arrayField audit "attempts"
  auditMap <- uniqueRows attempts
  entries <- traverse (parseEntry rawSources) rawEntries
  sources <- M.traverseWithKey (parseSource auditMap) rawSources
  let used = S.fromList (concatMap entrySources (M.elems entries))
  ensure (used == M.keysSet sources) "unused source"
  verseRows <- field dat "verses" >>= object
  verses <- traverse (\(key,row) -> do ws <- parseVerse entries row; pure (key,ws)) verseRows
  ensure (S.fromList (map wordEntry (concatMap snd verses)) == M.keysSet entries) "lemma without occurrence"
  selectedVerse <- field dat "verses" >>= (`field` slug)
  suppliedVerse <- textField selectedVerse "verse"
  ensure (suppliedVerse == exactVerse) "verse differs from corpus"
  wordsInPage <- maybe (Left "etymology: missing verse") Right (lookup slug verses)
  method <- stringsField dat "method"
  pure (Etymology dat (J.Object (M.toList rawEntries)) (J.Object (M.toList rawSources)) audit
    slug method wordsInPage entries sources (length attempts))

languages :: M.Map Text Text
languages = M.fromList [("la","Latim"),("pt","Português"),("es","Espanhol"),("it","Italiano"),("fr","Francês"),("en","Inglês"),("grc","Grego antigo")]

relations :: S.Set Text
relations = S.fromList
  [ "herança", "empréstimo", "empréstimo erudito", "empréstimo por intermediário"
  , "família próxima", "cognato distante", "contraste", "continuação latina"
  , "latinismo de feição culta", "herança de derivado latino", "família histórica por intermediário"
  , "herança e fusão de paradigmas", "continuação latina por vias distintas"
  , "família por intermediário latino", "transmissão latina com intermediário discutido"
  , "fonte de empréstimo", "transmissão latina", "empréstimo em tradição textual", "supleção" ]

lookupChecked :: Ord k => String -> k -> M.Map k a -> Checked a
lookupChecked label key values = maybe (Left ("etymology: missing " ++ label)) Right (M.lookup key values)

renderReferences :: Etymology -> [SourceId] -> Checked Text
renderReferences model refs = do
  links <- traverse link refs
  pure ("<p class=\"ad-refs\">Fontes etimológicas: " <> T.intercalate " · " links <> "</p>")
  where
    link ident = do
      source <- lookupChecked "source" ident (sourcesById model)
      pure ("<a href=\"#et-fonte-" <> escapeHTML ident <> "\">" <> escapeHTML (sourceTitle source) <> "</a>")

renderRelative :: Etymology -> Relative -> Checked Text
renderRelative model relative = do
  label <- lookupChecked "language" (relativeLanguage relative) languages
  refs <- renderReferences model (relativeSources relative)
  pure ("<li><strong lang=\"" <> relativeLanguage relative <> "\">" <> escapeHTML (relativeTerm relative)
    <> "</strong> · " <> label <> "<p class=\"ad-tag\">" <> escapeHTML (relativeRelation relative)
    <> "</p><p>" <> escapeHTML (relativeVia relative) <> "</p><p class=\"muted\">"
    <> escapeHTML (relativeCertainty relative) <> "</p>" <> refs <> "</li>")

renderWord :: Etymology -> Word -> Checked Text
renderWord model word = do
  entry <- lookupChecked "entry" (wordEntry word) (entriesById model)
  relatives <- T.concat <$> traverse (renderRelative model) (entryRelatives entry)
  refs <- renderReferences model (entrySources entry)
  let position = plainInteger (wordPosition word)
      theological = if entryId entry == "principium" then "<p><a href=\"#comentario-jeronimo\">Conferir o argumento de Jerônimo e seus limites</a></p>" else ""
      warnings = T.concat ["<p class=\"ad-caution\">" <> escapeHTML warning <> "</p>" | warning <- entryWarnings entry]
  pure ("<details class=\"ad-etymology\" id=\"etimologia-" <> position <> "\"><summary>" <> position
    <> " · <span lang=\"la\">" <> escapeHTML (wordSurface word) <> "</span> — " <> escapeHTML (entryLemma entry)
    <> "</summary><p class=\"ad-tag\">Forma e contexto · Gn 1," <> escapeHTML (T.takeEnd 1 (pageSlug model))
    <> ", palavra " <> position <> "</p><p>" <> escapeHTML (wordForm word)
    <> "</p><h3>Formação: o que pertence à base e à flexão?</h3>" <> paragraphs (entryFormation entry)
    <> "<h3>História da palavra e dos sentidos</h3>" <> paragraphs (entryHistory entry) <> theological
    <> "<h3>Parentes, transmissão e contrastes</h3><ul class=\"ad-etym-relatives\">" <> relatives
    <> "</ul><h3>Limites e falsas pistas</h3>" <> warnings <> "<p><strong>Volta ao versículo:</strong> "
    <> escapeHTML (wordReturn word) <> "</p><p><a href=\"#palavra-" <> position
    <> "\">Voltar à palavra na leitura contextual</a></p>" <> refs <> "</details>")

renderBibliography :: Etymology -> SourceId -> Checked Text
renderBibliography model ident = do
  source <- lookupChecked "bibliography source" ident (sourcesById model)
  pure ("<li id=\"et-fonte-" <> escapeHTML ident <> "\"><h3>" <> escapeHTML (sourceTitle source)
    <> "</h3><p>" <> escapeHTML (sourceKind source) <> "</p><p>" <> escapeHTML (sourceSupports source)
    <> "</p><p><a href=\"" <> escapeHTML (sourceURL source) <> "\">Abrir o verbete consultado</a> · "
    <> escapeHTML (T.take 10 (sourceAccess source)) <> "</p></li>")

renderEtymology :: Etymology -> Either String Text
renderEtymology model = do
  selectedEntries <- traverse (\w -> lookupChecked "entry" (wordEntry w) (entriesById model)) (pageWords model)
  let selected = S.fromList (concatMap entrySources selectedEntries)
      count = S.size (S.fromList (map wordEntry (pageWords model)))
      decimal = plainInteger . fromIntegral
  cards <- T.concat <$> traverse (renderWord model) (pageWords model)
  bibliography <- T.concat <$> traverse (renderBibliography model) (S.toAscList selected)
  pure ("<section id=\"etimologia\"><h2>Etimologia palavra por palavra</h2><p>Uma história lexical não é uma tradução automática nem uma prova teológica. Cada ficha separa <strong>forma, formação, mudança de sentido, transmissão e incerteza</strong>, e termina voltando à frase.</p>"
    <> "<p class=\"muted\">" <> decimal (length (pageWords model)) <> " posições · " <> decimal count <> " lemas · "
    <> decimal (S.size selected) <> " fontes etimológicas utilizadas nesta página. Auditoria deste conjunto etimológico: "
    <> decimal (attemptCount model) <> " tentativas, distinta da contagem de traduções e comentários.</p><details><summary>Como ler as relações e as notações etimológicas</summary>"
    <> paragraphs (pageMethod model) <> "</details>" <> cards
    <> "<details class=\"ad-etym-sources\"><summary>Bibliografia etimológica desta página</summary><ol class=\"ad-sources\">"
    <> bibliography <> "</ol></details>" <> footer <> "</section>")

footer :: Text
footer = "<p><a href=\"../../data/adendos/genesis-etimologias.json\">Análises e ocorrências</a> · <a href=\"../../data/adendos/genesis-etimologias-fontes.json\">Fontes anotadas</a> · <a href=\"../../data/adendos/genesis-etimologias-consultas.json\">Consultas, descartes e falhas</a> · <a href=\"../../docs/ETIMOLOGIA-GN-1-1-2.md\">Método e pesquisa inicial</a> · <a href=\"../../docs/BIBLIOTECA-GN-1-3.md\">Extensão, dados e limites de Gn 1,3</a>. Todo o texto das fichas funciona offline; links externos são opcionais.</p>"
