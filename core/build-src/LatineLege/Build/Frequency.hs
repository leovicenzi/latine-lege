{-# LANGUAGE OverloadedStrings #-}
-- | Pure counts of the ordered, manually annotated reading scope only.
-- Normalization delegates to the pinned Unicode layer (removes Mn only).
-- The legacy report description is retained verbatim for semantic parity.
module LatineLege.Build.Frequency (buildReport, renderLog) where

import Control.Monad (foldM, unless)
import Data.List (sortOn)
import qualified Data.Map.Strict as M
import qualified Data.Set as S
import Data.Text (Text)
import qualified Data.Text as T
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Unicode (wordsNormalized)

type Counts = M.Map Text Int
type Counters = (Counts, Counts, Counts)
data Occurrence = Occurrence Text Int Annotation Text J.Value

number :: Int -> J.Value
number = J.Number . T.pack . show
strings :: [Text] -> J.Value
strings = J.Array . map J.String
optional :: Maybe Text -> J.Value
optional = maybe J.Null J.String
values :: Occurrence -> (Maybe Text, Maybe Text, Maybe Text)
values (Occurrence _ _ a form _) = (Just form, Just (annotationLemma a), annotationBase a)
fields :: (a,a,a) -> [(Text,a)]
fields (f,l,b) = [("form",f),("lemma",l),("base",b)]
prior :: Counters -> (Maybe Text,Maybe Text,Maybe Text) -> J.Value
prior (f,l,b) (x,y,z) = J.Object
  [(k,maybe J.Null (number . (\key -> M.findWithDefault 0 key c)) v)
  | (k,(c,v)) <- fields ((f,x),(l,y),(b,z))]
increment :: Counters -> (Maybe Text,Maybe Text,Maybe Text) -> Counters
increment (f,l,b) (x,y,z) = (add f x,add l y,add b z)
  where add c = maybe c (\v -> M.insertWith (+) v 1 c)
occurrenceJSON :: Occurrence -> J.Value
occurrenceJSON (Occurrence _ _ _ _ j) = j

buildReport :: Corpus -> Text -> [Reading] -> Either String J.Value
buildReport corpus scope readings = do
  (_,counts,revOccurrences,revProgression) <- foldM verseStep (S.empty,(M.empty,M.empty,M.empty),[],[]) readings
  let occurrences = reverse revOccurrences
      progression = reverse revProgression
      (forms,lemmas,bases) = counts
  pure $ J.Object
    [("schema_version",number 1),("scope",J.String scope)
    ,("normalization",J.String "Minúsculas; NFD sem marcas combinantes; æ→ae e œ→oe; pontuação e números não são palavras; i/j e u/v preservados; enclíticas não separadas.")
    ,("annotation",J.String "Lemas e bases didáticas anotados manualmente por ocorrência; sem inferência por sufixos. null indica base não anotada. Não são raízes históricas nem contagens de conceitos.")
    ,("totals",J.Object [("verses",number (length progression)),("tokens",number (sum (M.elems forms)))
       ,("distinct_forms",number (M.size forms)),("distinct_lemmas",number (M.size lemmas))
       ,("distinct_bases",number (M.size bases)),("tokens_with_base",number (sum (M.elems bases)))])
    ,("progression",J.Array progression),("occurrences",J.Array (map occurrenceJSON occurrences))
    ,("forms",rank forms occurrences (\(f,_,_) -> f))
    ,("lemmas",rank lemmas occurrences (\(_,l,_) -> l))
    ,("bases",rank bases occurrences (\(_,_,b) -> b))]
  where
    -- Keep all matches, rather than silently resolving duplicate corpus addresses.
    verses = M.fromListWith (++)
      [((bookId b,verseChapter v,verseNumber v),[v]) | b <- corpusBooks corpus,v <- bookVerses b]
    verseStep (seen,before,os,ps) reading = do
      let address = (readingBook reading,readingChapter reading,readingVerse reading)
          reference = readingReference reading
          tokens = readingTokens reading
      unless (S.notMember address seen) (Left ("Versículo contado duas vezes: " ++ show address))
      verse <- case M.lookup address verses of
        Just [v] -> Right v
        _ -> Left ("Referência ausente ou duplicada: " ++ T.unpack reference)
      unless (map annotationSurface tokens == map tokenSurface (verseTokens verse))
        (Left ("Anotação não corresponde ao corpus: " ++ T.unpack reference))
      (after,newRev) <- foldM (tokenStep reference before) (before,[]) (zip [1..] tokens)
      let (f,l,b) = after
          new = reverse newRev
          repeated selector counter = strings . S.toAscList . S.fromList $
            [key | o <- new, Just key <- [selector (values o)], M.findWithDefault 0 key counter > 0]
          (bf,bl,bb) = before
          progress = J.Object
            [("reference",J.String reference),("added_tokens",number (length tokens))
            ,("cumulative_tokens",number (sum (M.elems f)))
            ,("distinct_forms",number (M.size f)),("distinct_lemmas",number (M.size l)),("distinct_bases",number (M.size b))
            ,("repeated_forms_from_prior_verses",repeated (\(x,_,_) -> x) bf)
            ,("repeated_lemmas_from_prior_verses",repeated (\(_,x,_) -> x) bl)
            ,("repeated_bases_from_prior_verses",repeated (\(_,_,x) -> x) bb)]
      pure (S.insert address seen,after,newRev ++ os,progress:ps)
    tokenStep reference before (counts,os) (index,a) = do
      form <- case wordsNormalized (annotationSurface a) of
        [w] -> Right w
        _ -> Left ("Token exige revisão de segmentação: " ++ T.unpack (annotationSurface a))
      let lemma = annotationLemma a
          base = annotationBase a
      unless (not (T.null lemma) && wordsNormalized lemma == [lemma])
        (Left ("Lema não normalizado: " ++ T.unpack lemma))
      case base of
        Nothing -> Right ()
        Just b -> unless (T.isSuffixOf "-" b && wordsNormalized b == [T.dropEnd 1 b])
          (Left ("Base inválida: " ++ T.unpack b))
      let vs = (Just form,Just lemma,base)
          j = J.Object [("reference",J.String reference),("token",number index)
              ,("surface",J.String (annotationSurface a)),("form",J.String form)
              ,("lemma",J.String lemma),("base",optional base)
              ,("previous_in_reading",prior counts vs),("previous_in_prior_verses",prior before vs)]
      pure (increment counts vs,Occurrence reference index a form j:os)

-- Competition ranking, lexical tie order; surfaces/references retain first use.
rank :: Counts -> [Occurrence] -> ((Maybe Text,Maybe Text,Maybe Text) -> Maybe Text) -> J.Value
rank counts occurrences select = J.Array (go Nothing 0 (zip [1..] ordered))
  where
    ordered = sortOn (\(key,n) -> (negate n,key)) (M.toList counts)
    go _ _ [] = []
    go previous position ((index,(key,n)):rest) =
      let place = if Just n == previous then position else index
          found = [o | o <- occurrences, select (values o) == Just key]
          forms = S.toAscList (S.fromList [f | Occurrence _ _ _ f _ <- found])
          surfaces = stable [annotationSurface a | Occurrence _ _ a _ _ <- found]
          references = stable [r | Occurrence r _ _ _ _ <- found]
      in J.Object [("rank",number place),("key",J.String key),("count",number n)
           ,("forms",strings forms),("surfaces",strings surfaces),("references",strings references)]
         : go (Just n) place rest
    stable = loop S.empty
    loop _ [] = []
    loop seen (x:xs) | S.member x seen = loop seen xs
                     | otherwise = x : loop (S.insert x seen) xs

-- | Typed extraction makes malformed report values explicit failures, not
-- partial pattern matches. No filesystem access or fabricated fallback counts.
renderLog :: J.Value -> Either String Text
renderLog report = do
  scope <- text "scope" report
  progression <- array "progression" report >>= mapM progress
  occurrences <- array "occurrences" report >>= mapM occurrence
  pure $ T.unlines $ ["# Log acumulado das leituras",""
    ,"> Gerado por `sh scripts/construir_haskell.sh build`. Não editar contagens à mão.","",scope,""]
    ++ concat progression ++ ["## Cada ocorrência e seus encontros anteriores",""
    ,"“Anteriores” inclui o que já apareceu no mesmo versículo; “versículos anteriores” não inclui repetições internas.",""
    ,"| Referência | Token | Grafia | Forma | Lema | Base | Anteriores: forma / lema / base | Versículos anteriores: forma / lema / base |"
    ,"|---|---:|---|---|---|---|---|---|"] ++ occurrences
  where
    field key (J.Object fs) = required fs key
    field _ _ = Left "Expected frequency report object"
    text key v = field key v >>= asText
    array key v = field key v >>= asArray
    numeric (J.Number n) = Right n
    numeric _ = Left "Expected frequency report number"
    num key v = field key v >>= numeric
    repeated key fallback v = do
      xs <- array key v >>= mapM asText
      pure (if null xs then fallback else T.intercalate ", " xs)
    progress v = do
      r <- text "reference" v
      added <- num "added_tokens" v
      cumulative <- num "cumulative_tokens" v
      f <- num "distinct_forms" v
      l <- num "distinct_lemmas" v
      b <- num "distinct_bases" v
      rf <- repeated "repeated_forms_from_prior_verses" "nenhuma" v
      rl <- repeated "repeated_lemmas_from_prior_verses" "nenhum" v
      rb <- repeated "repeated_bases_from_prior_verses" "nenhuma" v
      pure ["## " <> r,"","+" <> added <> " ocorrências; acumulado: " <> cumulative <> "."
        ,"Formas distintas: " <> f <> "; lemas: " <> l <> "; bases anotadas: " <> b <> ".",""
        ,"Reencontros de versículos anteriores:","- Formas: " <> rf <> ".","- Lemas: " <> rl <> ".","- Bases: " <> rb <> ".",""]
    counts key v = do
      obj <- field key v
      xs <- mapM (\k -> field k obj >>= \x -> case x of J.Null -> Right "—"; _ -> numeric x) ["form","lemma","base"]
      pure (T.intercalate " / " xs)
    occurrence v = do
      r <- text "reference" v
      i <- num "token" v
      s <- text "surface" v
      f <- text "form" v
      l <- text "lemma" v
      b <- field "base" v >>= \x -> case x of J.Null -> Right "—"; J.String "" -> Right "—"; _ -> asText x
      previous <- counts "previous_in_reading" v
      before <- counts "previous_in_prior_verses" v
      pure ("| " <> T.intercalate " | " [r,i,s,f,l,b,previous,before] <> " |")
