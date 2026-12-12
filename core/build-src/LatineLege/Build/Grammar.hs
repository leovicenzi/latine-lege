{-# LANGUAGE BangPatterns #-}
{-# LANGUAGE OverloadedStrings #-}
-- | Pure grammatical diagnostics, not a morphology classifier. Semantic axes,
-- positions and inventories are checked; explanatory/editorial JSON is retained
-- verbatim. Source file existence and symlink confinement belong to the IO edge.
module LatineLege.Build.Grammar (buildGrammar) where

import Control.Monad (forM, unless)
import Data.Char (isSpace, ord)
import Data.List (sortOn)
import qualified Data.Map.Strict as M
import qualified Data.Set as S
import Data.Text (Text)
import qualified Data.Text as T
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial (asArray, asText, asInteger)
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Unicode (normalize)

type Fields = [(Text,J.Value)]
type Position = (Text,Int)
data Occurrence = Occurrence !Text !Int !Int !Fields
-- Originals are deliberate pass-through: notes, translations and explanations
-- are not recomputed from the semantic fields.
data VerbForm = VerbForm !Text !Text !Fields
data Verb = Verb !Text !Text !Text ![VerbForm]
data Case = Nom | Gen | Dat | Acc | Abl | Voc | Loc deriving (Eq, Show, Enum, Bounded)
data Tense = Present | Imperfect | Perfect | Pluperfect | Future | FuturePerfect deriving (Eq, Show, Enum, Bounded)
data Decision a = Decided !a | Pending ![a]
data Declension = First | Second | Third | Fourth | Fifth
data Number = Singular | Plural
data Construction = IndicativeActive | IndicativePassive | SubjunctiveActive | SubjunctivePassive
                  | ImperativeActive | ImperativePassive | ImperativeDeponent
-- Semantic fields are typed independently of explanatory JSON. In particular,
-- a pending case/tense cannot simultaneously carry a decided one.
data Noun = Noun !Occurrence !Declension !Number !(Decision Case)
data Unit = Unit !Occurrence !Text !Construction !(Decision Tense)
data Hit = Hit !Int !Int !(M.Map Text Int) !(Maybe Token)

tenses :: [Text]
tenses = ["present","imperfect","perfect","pluperfect","future","future_perfect"]
cases :: [Text]
cases = ["nom","gen","dat","acc","abl","voc","loc"]
columns :: [(Text,Text)]
columns = [(m,v) | m <- ["indicative","subjunctive","imperative"], v <- ["active","passive"]] ++ [("imperative","deponent")]

obj :: J.Value -> Either String Fields
obj (J.Object fs) = do
  ensure (length fs == S.size (S.fromList (map fst fs))) "Duplicate object key"
  pure fs
obj _ = Left "Expected grammar object"
get :: Text -> Fields -> Either String J.Value
get k fs = maybe (Left ("Missing grammar field: " ++ T.unpack k)) Right (lookup k fs)
text :: Text -> Fields -> Either String Text
text k fs = get k fs >>= asText
array :: Text -> Fields -> Either String [J.Value]
array k fs = get k fs >>= asArray
texts :: Text -> Fields -> Either String [Text]
texts k fs = array k fs >>= mapM asText
ensure :: Bool -> String -> Either String ()
ensure b msg = unless b (Left msg)
unique :: Ord a => [a] -> Bool
unique xs = length xs == S.size (S.fromList xs)
nonempty :: Text -> Fields -> Either String Text
nonempty k fs = do
  t <- text k fs
  ensure (not (T.null t)) "Empty grammar text"
  pure t
number :: Int -> J.Value
number = J.Number . T.pack . show
put :: Text -> J.Value -> Fields -> Fields
put k v fs = filter ((/= k) . fst) fs ++ [(k,v)]
copy :: [Text] -> Fields -> Either String Fields
copy ks fs = mapM (\k -> do v <- get k fs; pure (k,v)) ks
address :: Token -> Text
address t = tokenBook t <> ":" <> T.pack (show (tokenChapter t)) <> ":" <> T.pack (show (tokenVerse t))

-- Same whitespace predicate as Python str.split/re \\S, retaining every byte
-- between the first and last token rather than rebuilding with unwords.
space :: Char -> Bool
space c = isSpace c || (ord c >= 0x1c && ord c <= 0x1f)
surfaceSlice :: Int -> Int -> Text -> Maybe Text
surfaceSlice start end raw = go 1 (T.dropWhile space raw)
  where
    go i rest
      | T.null rest = Nothing
      | i == start = takeThrough (end-start+1) rest
      | otherwise = go (i+1) (T.dropWhile space (T.dropWhile (not . space) rest))
    takeThrough n rest =
      let (w,after) = T.span (not . space) rest
      in if T.null w then Nothing else if n == 1 then Just w else do
        tailSlice <- takeThrough (n-1) (T.dropWhile space after)
        let white = T.takeWhile space after
        pure (w <> white <> tailSlice)

context :: M.Map Text Verse -> Bool -> J.Value -> Either String Occurrence
context verses unit value = do
  fs <- obj value
  ref <- text "ref" fs
  verse <- maybe (Left "Referência gramatical ausente") Right (M.lookup ref verses)
  (start,end) <- if unit then do
    spanValues <- array "span" fs
    case spanValues of
      [a,b] -> (,) <$> asInteger a <*> asInteger b
      _ -> Left "Intervalo gramatical inválido"
    else do w <- get "word" fs >>= asInteger; pure (w,w)
  ensure (start <= end && end <= length (verseTokens verse)) "Intervalo gramatical inválido"
  surface <- text "surface" fs
  ensure (surfaceSlice start end (verseText verse) == Just surface) "Forma gramatical diverge do corpus"
  pure (Occurrence ref start end (put "text" (J.String (verseText verse)) fs))
positions :: Occurrence -> [Position]
positions (Occurrence ref a b _) = [(ref,i) | i <- [a..b]]
occJSON :: Occurrence -> J.Value
occJSON (Occurrence _ _ _ fs) = J.Object fs

parseVerb :: [Text] -> J.Value -> Either String Verb
parseVerb sigs value = do
  fs <- obj value
  lemma <- text "lemma" fs
  group <- text "group" fs
  infinitive <- text "infinitive" fs
  rows <- array "forms" fs
  ensure (not (null rows)) "Inventário verbal vazio"
  forms <- forM rows $ \row -> do
    fields <- obj row
    f <- text "form" fields
    sig <- text "signature" fields
    exact <- checkedGraphicalWord f
    ensure (f == normalize f && exact == f && sig `elem` sigs) "Forma ou assinatura inválida"
    if sig == "ambiguous" then do _ <- nonempty "note" fields; pure () else pure ()
    pure (VerbForm f sig fields)
  pure (Verb lemma group infinitive forms)

parseAxis :: [(Text,a)] -> Text -> Either String a
parseAxis axis key = maybe (Left "Eixo gramatical inválido") Right (lookup key axis)
checkAlternatives :: Text -> Text -> [(Text,a)] -> Bool -> Fields -> Either String (Decision a)
checkAlternatives decided alternatives axis pending fs =
  if pending then do
    opts <- texts alternatives fs
    _ <- nonempty "note" fs
    ensure (length opts >= 2 && unique opts && lookup decided fs == Nothing)
      "Pendência sem alternativas/nota"
    Pending <$> mapM (parseAxis axis) opts
  else do
    selected <- text decided fs >>= parseAxis axis
    ensure (lookup alternatives fs == Nothing) "Eixo decidido inválido"
    pure (Decided selected)

nounOccurrence :: Noun -> Occurrence
nounOccurrence (Noun occurrence _ _ _) = occurrence
unitOccurrence :: Unit -> Occurrence
unitOccurrence (Unit occurrence _ _ _) = occurrence
parseNoun :: S.Set Text -> Bool -> Occurrence -> Either String Noun
parseNoun scope pending occurrence@(Occurrence ref _ _ fields) = do
  ensure (S.member ref scope) "Substantivo fora do recorte"
  decl <- text "declension" fields >>= parseAxis (zip ["1","2","3","4","5"] [First,Second,Third,Fourth,Fifth])
  n <- text "number" fields >>= parseAxis [("sg",Singular),("pl",Plural)]
  decision <- checkAlternatives "case" "case_options" (zip cases [minBound..maxBound]) pending fields
  pure (Noun occurrence decl n decision)
parseUnit :: S.Set Text -> [Text] -> Bool -> Occurrence -> Either String Unit
parseUnit scope lemmas pending occurrence@(Occurrence ref _ _ fields) = do
  lemma <- text "lemma" fields
  mood <- text "mood" fields
  voice <- text "voice" fields
  ensure (S.member ref scope && lemma `elem` lemmas) "Unidade fora do recorte/eixos"
  construction <- maybe (Left "Modo/voz inválido") Right (lookup (mood,voice)
    (zip columns [IndicativeActive,IndicativePassive,SubjunctiveActive,SubjunctivePassive,ImperativeActive,ImperativePassive,ImperativeDeponent]))
  decision <- checkAlternatives "tense" "tense_options" (zip tenses [minBound..maxBound]) pending fields
  pure (Unit occurrence lemma construction decision)

validateSources :: J.Value -> Either String ([J.Value], S.Set Text)
validateSources value = do
  fs <- obj value
  attempts <- array "attempts" fs
  used <- fmap concat $ forM attempts $ \attempt -> do
    fields <- obj attempt
    assessment <- text "assessment" fields
    -- Even failed/unused records must have a well-typed identity/assessment.
    ident <- nonempty "id" fields
    if assessment /= "consultada e utilizada" then pure [] else do
      status <- get "status" fields >>= asInteger
      sha <- text "sha256" fields
      _ <- text "url" fields
      ensure (status == 200 && hexHash sha) "Fonte usada sem evidência de obtenção"
      pure [(ident,attempt)]
  reused <- texts "reused" fs
  mapM_ (\p -> ensure (safeRelative p) "Unsafe source reused path") reused
  pure (map snd used,S.fromList (map fst used))
  where
    safeRelative p = not (T.null p) && not (T.isPrefixOf "/" p)
      && not (T.any (`elem` ['\\',':','\0']) p)
      && all (`notElem` ["",".",".."]) (T.splitOn "/" p)
hexHash :: Text -> Bool
hexHash s = T.length s == 64 && T.all (\c -> (c >= '0' && c <= '9') || (c >= 'a' && c <= 'f')) s

buildGrammar :: Corpus -> [(Text,Text,Int)] -> Text -> Text -> J.Value -> J.Value -> J.Value -> Either String J.Value
buildGrammar corpus manifest editorialSHA sourcesSHA editorial sources flexions = do
  fs <- obj editorial
  version <- get "schema_version" fs >>= asInteger
  ensure (version == 1) "Schema gramatical incompatível"
  caseRows <- array "cases" fs
  caseIds <- mapM firstText caseRows
  declRows <- array "declensions" fs
  declIds <- mapM (\v -> obj v >>= text "id") declRows
  sigRows <- array "signatures" fs
  sigs <- mapM firstText sigRows
  ensure (caseIds == cases && declIds == ["1","2","3","4","5"]) "Eixos gramaticais inválidos"
  ensure (unique sigs) "Assinaturas duplicadas"
  scope <- get "reviewed_scope" fs >>= obj
  refs <- texts "refs" scope
  _ <- nonempty "label" scope
  ensure (not (null refs) && unique refs) "Recorte contextual vazio/duplicado"
  lemmas <- texts "contextual_lemmas" fs
  ensure (unique lemmas) "Lema contextual duplicado"
  verbs <- array "verbs" fs >>= mapM (parseVerb sigs)
  let verbLemmas = [l | Verb l _ _ _ <- verbs]
      formKeys = [f | Verb _ _ _ forms <- verbs, VerbForm f _ _ <- forms]
  ensure (unique verbLemmas && unique formKeys) "Inventário verbal duplicado"
  let books = corpusBooks corpus
      versePairs = [(bookId b <> ":" <> T.pack (show (verseChapter v)) <> ":" <> T.pack (show (verseNumber v)),v)
                   | b <- books, v <- bookVerses b]
      verses = M.fromList versePairs
      scopeSet = S.fromList refs
  ensure (length books == 73 && map bookId books == [b | (b,_,_) <- manifest]
          && unique (map bookId books)) "Corpus gramatical exige catálogo integral"
  ensure (unique (map fst versePairs)) "Referência duplicada"
  ensure (scopeSet `S.isSubsetOf` M.keysSet verses) "Recorte ausente no corpus"
  exclusions <- array "exclusions" fs
  policy <- get "exclusion_policy" fs >>= obj
  excludedLists <- forM exclusions $ \row -> do
    fields <- obj row
    ref <- text "ref" fields
    ensure (S.member ref scopeSet) "Exclusão fora do recorte"
    fmap concat $ forM (filter ((/= "ref") . fst) fields) $ \(category,items) -> do
      ensure (category `elem` map fst policy) "Categoria de exclusão inválida"
      entries <- asArray items
      forM entries $ \entry -> do
        pair <- asArray entry
        case pair of
          [w,s] -> do
            occurrence <- context verses False (J.Object [("ref",J.String ref),("word",w),("surface",s)])
            pure (positions occurrence)
          _ -> Left "Invalid exclusion occurrence"
  let excludedPositions = concat (concat excludedLists)
      excluded = S.fromList excludedPositions
  ensure (unique excludedPositions) "Exclusão duplicada"
  decisions <- array "lexical_decisions" fs
  (usedSources,sourceIds) <- validateSources sources
  mapM_ (\decision -> do
    fields <- obj decision
    _ <- nonempty "note" fields
    ids <- texts "sources" fields
    ensure (not (null ids) && S.fromList ids `S.isSubsetOf` sourceIds) "Decisão lexical sem fonte utilizada") decisions
  decidedNouns <- parseOccurrences fs verses "nouns" False >>= mapM (parseNoun scopeSet False)
  unresolvedNouns <- parseOccurrences fs verses "pending_nouns" False >>= mapM (parseNoun scopeSet True)
  let nouns = map nounOccurrence decidedNouns
      pendingNouns = map nounOccurrence unresolvedNouns
      nounPositions = concatMap positions (nouns ++ pendingNouns)
      seen = S.fromList nounPositions
  ensure (unique nounPositions && S.null (seen `S.intersection` excluded)) "Substantivo contado duas vezes ou excluído"
  decidedUnits <- parseOccurrences fs verses "units" True >>= mapM (parseUnit scopeSet lemmas False)
  unresolvedUnits <- parseOccurrences fs verses "pending_units" True >>= mapM (parseUnit scopeSet lemmas True)
  let units = map unitOccurrence decidedUnits
      pendingUnits = map unitOccurrence unresolvedUnits
      occupiedPositions = concatMap positions (units ++ pendingUnits)
      occupied = S.fromList occupiedPositions
  ensure (unique occupiedPositions && S.null (occupied `S.intersection` (seen `S.union` excluded))) "Unidades sobrepostas/excluídas"
  examples <- parseOccurrences fs verses "examples" False
  let ts = flattenTokens corpus
      (!tokens,!brackets,!suffixes,!hits) = foldl' tally (0,0,M.empty,M.fromList [(f,Hit 0 0 M.empty Nothing) | f <- formKeys]) ts
      verbReports = sortOn (\(total,lemma,_) -> (negate total,lemma)) (map (verbReport sigs hits) verbs)
  flex <- obj flexions
  flexSHA <- get "editorial_sha256" flex
  entries <- array "entries" flex
  inventory <- fmap concat $ forM entries $ \entry -> do
    fields <- obj entry
    ident <- text "id" fields
    if ident `notElem` ["deus","terra","caelum","principium"] then pure [] else do
      word <- get "word" fields
      total <- get "count" fields
      forms <- array "forms" fields >>= mapM (\v -> obj v >>= copy ["key","label","analysis","count","free_count","enclitic_count","bracket_count"])
      pure [J.Object [("lemma",J.String ident),("word",word),("total",total),("forms",J.Array (map J.Object forms))]]
  pass <- copy ["scope","limits","cases","declensions","signatures","priorities","reviewed_scope","contextual_lemmas","lexical_decisions","exclusion_policy","exclusions"] fs
  let suffixJSON = J.Object [(T.pack (show len),J.Array [J.Object [("ending",J.String ending),("count",number c),("bracket_count",number b)]
                      | (ending,(c,b)) <- sortOn (\(e,(c,_)) -> (negate c,e)) (M.toList (M.findWithDefault M.empty len suffixes))]) | len <- [1,2,3]]
      reviewedTokens = sum [length (verseTokens v) | ref <- refs, Just v <- [M.lookup ref verses]]
      unitTokens = sum [b-a+1 | Occurrence _ a b _ <- units]
  ensure (all (\len -> sum [c | (c,_) <- M.elems (M.findWithDefault M.empty len suffixes)] == tokens) [1,2,3]) "Partição de terminações inconsistente"
  pure (J.Object (pass ++ [("schema_version",number 1),("editorial_sha256",J.String editorialSHA),("sources_sha256",J.String sourcesSHA)
    ,("tokens",number tokens),("bracket_tokens",number brackets)
    ,("books",J.Array [J.Object [("book",J.String b),("sha256",J.String sha),("bytes",number size)] | (b,sha,size) <- manifest])
    ,("nouns",J.Array (map occJSON nouns)),("pending_nouns",J.Array (map occJSON pendingNouns))
    ,("units",J.Array (map occJSON units)),("pending_units",J.Array (map occJSON pendingUnits)),("examples",J.Array (map occJSON examples))
    ,("reviewed_tokens",number reviewedTokens),("unit_tokens",number unitTokens),("reviewed_unit_tokens",number (S.size occupied))
    ,("suffixes",suffixJSON),("verbs",J.Array [v | (_,_,v) <- verbReports]),("noun_inventory",J.Array inventory)
    ,("global_case_counts",J.Null),("global_clause_tense_counts",J.Null),("global_verb_lemma_ranking",J.Null)
    ,("reused_flexions_editorial_sha256",flexSHA),("sources",J.Array usedSources)]))
  where
    firstText value = do
      xs <- asArray value
      case xs of
        x:_ -> asText x
        [] -> Left "Empty grammar axis"

parseOccurrences :: Fields -> M.Map Text Verse -> Text -> Bool -> Either String [Occurrence]
parseOccurrences fs verses key unit = array key fs >>= mapM (context verses unit)
tally :: (Int,Int,M.Map Int (M.Map Text (Int,Int)),M.Map Text Hit) -> Token
      -> (Int,Int,M.Map Int (M.Map Text (Int,Int)),M.Map Text Hit)
tally (!n,!b,!suffixes,!hits) t = (n+1,b+inside,suffixes',hits')
  where
    key = normalize (tokenExact t)
    inside = if tokenBracketed t then 1 else 0
    suffixes' = foldl' (\m len -> let ending = if T.length key < len then "<curtas>" else T.takeEnd len key
                                in M.alter (Just . M.insertWith add ending (1,inside) . maybe M.empty id) len m) suffixes [1,2,3]
    add (a,c) (d,e) = (a+d,c+e)
    hits' = M.adjust (\(Hit c bc spellings first) -> Hit (c+1) (bc+inside)
      (M.insertWith (+) (tokenSurface t) 1 spellings) (case first of Nothing -> Just t; _ -> first)) key hits

verbReport :: [Text] -> M.Map Text Hit -> Verb -> (Int,Text,J.Value)
verbReport sigs hits (Verb lemma group infinitive forms) = (total,lemma,J.Object
  [("lemma",J.String lemma),("group",J.String group),("infinitive",J.String infinitive),("forms",J.Array rows)
  ,("profile",J.Object [(s,maybe J.Null number (M.lookup s profile)) | s <- sigs]),("total",number total),("bracket_count",number brackets)])
  where
    results = [(sig,c,b,J.Object (foldl' (\fs (k,v) -> put k v fs) fields
      [("count",number c),("bracket_count",number b),("first",maybe J.Null firstJSON first)
      ,("spellings",J.Object [(s,number n) | (s,n) <- M.toAscList spellings])]))
      | VerbForm f sig fields <- forms, let Hit c b spellings first = M.findWithDefault (Hit 0 0 M.empty Nothing) f hits]
    profile = M.fromListWith (+) [(sig,c) | (sig,c,_,_) <- results]
    rows = [v | (_,_,_,v) <- results]
    total = sum [c | (_,c,_,_) <- results]
    brackets = sum [b | (_,_,b,_) <- results]
    firstJSON t = J.Object [("ref",J.String (address t)),("word",number (tokenWord t)),("surface",J.String (tokenSurface t))]
