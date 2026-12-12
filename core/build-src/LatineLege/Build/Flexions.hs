{-# LANGUAGE BangPatterns #-}
{-# LANGUAGE OverloadedStrings #-}
-- | Explicit editorial inventories, not inferred morphology. Pure calculation;
-- byte fingerprints are supplied by the IO boundary, never recomputed from Text.
module LatineLege.Build.Flexions (buildFlexions) where

import Control.Monad (unless, forM, foldM)
import Data.List (sortOn)
import qualified Data.Map.Strict as M
import qualified Data.Set as S
import Data.Text (Text)
import qualified Data.Text as T
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Unicode (normalize)

data Address = Address !Text !Int !Int !Int deriving (Eq,Ord,Show)
data Clitic = Free | WithQue deriving (Eq,Show)
data Member = Member !Text !Text !Clitic deriving (Eq,Show)
data Reference = Reference !Address !Text [(Text,J.Value)] deriving Show
data Form = Form !Text [(Text,J.Value)] deriving Show
data Entry = Entry !Text !Int !Text [Form] [(Text,Member)] [(Address,(Member,Text))] [Reference] [(Text,J.Value)] deriving Show
data Tally = Tally !Int !Int !Int !Int !(M.Map Text (Int,Clitic,Token))
type Context = (Member,Token,Text)

problem :: String -> Either String a
problem = Left . ("Flexões: " ++)
check :: Bool -> String -> Either String ()
check ok msg = unless ok (problem msg)
shape :: [Text] -> [Text] -> J.Value -> Either String [(Text,J.Value)]
shape req opt value = do
  fs <- objectFields req opt value
  check (length fs == S.size (S.fromList (map fst fs))) "campo duplicado"
  pure fs
nonempty :: Text -> Either String Text
nonempty t = check (not (T.null (T.strip t))) "texto vazio" >> pure t
text :: [(Text,J.Value)] -> Text -> Either String Text
text fs key = textField fs key >>= nonempty
array :: [(Text,J.Value)] -> Text -> Either String [J.Value]
array fs key = required fs key >>= asArray
texts :: [(Text,J.Value)] -> Text -> Either String [Text]
texts fs key = array fs key >>= mapM (asText >=> nonempty)
  where (>=>) f g x = f x >>= g
unique :: Ord a => [a] -> Bool
unique xs = length xs == S.size (S.fromList xs)
reference :: [Text] -> J.Value -> Either String Reference
reference extra value = do
  fs <- shape (["book","chapter","verse","word","surface"] ++ extra) [] value
  a <- Address <$> text fs "book" <*> intField fs "chapter" <*> intField fs "verse" <*> intField fs "word"
  s <- text fs "surface"
  mapM_ (text fs) extra
  pure (Reference a s fs)
refAddress :: Reference -> Address
refAddress (Reference a _ _) = a
addr :: Token -> Address
addr t = Address (tokenBook t) (tokenChapter t) (tokenVerse t) (tokenWord t)

parseEntry :: S.Set Text -> J.Value -> Either String Entry
parseEntry sourceIds value = do
  fs <- shape ["id","word","surface","title","paragraphs","forms","clitics","exclusions","examples","sources"] [] value
  eid <- text fs "id"
  word <- intField fs "word"
  surface <- text fs "surface"
  _ <- text fs "title"
  ps <- texts fs "paragraphs"
  ss <- texts fs "sources"
  check (not (null ps) && not (null ss) && all (`S.member` sourceIds) ss && unique ss) "análise sem contexto ou fonte válida"
  forms <- array fs "forms" >>= mapM parseForm
  let keys = [k | Form k _ <- forms]
  check (not (null forms) && unique keys) "forma repetida ou inventário vazio"
  cs <- required fs "clitics" >>= \v -> case v of
    J.Object rows -> do
      check (unique (map fst rows)) "enclítica repetida"
      forM rows $ \(clitic,b) -> do
        base <- asText b
        check (base `elem` keys && clitic == base <> "que") "enclítica não declarada ou sobreposta"
        pure (clitic,Member eid base WithQue)
    _ -> problem "objeto de enclíticas inválido"
  ex <- array fs "exclusions" >>= mapM (exclusion eid keys)
  examples <- array fs "examples" >>= mapM (reference ["explanation"])
  check (not (null examples)) "exemplos ausentes"
  pure (Entry eid word surface forms ([(k,Member eid k Free) | k <- keys] ++ cs) (concat ex) examples fs)
  where
    parseForm v = do
      fs <- shape ["key","label","analysis"] [] v
      key <- text fs "key"
      exact <- checkedGraphicalWord key
      check (normalize key == key && exact == key) "chave de forma inválida"
      _ <- text fs "label"
      _ <- text fs "analysis"
      pure (Form key fs)
    exclusion eid keys v = do
      fs <- shape ["key","reason","references"] [] v
      key <- text fs "key"
      _ <- text fs "reason"
      rs <- array fs "references" >>= mapM (reference [])
      check (key `elem` keys && not (null rs)) "exclusão sem evidência"
      pure [(a,(Member eid key Free,s)) | Reference a s _ <- rs]

num :: Int -> J.Value
num = J.Number . T.pack . show
obj :: [(Text,J.Value)] -> J.Value
obj = J.Object
replace :: [(Text,J.Value)] -> [(Text,J.Value)] -> J.Value
replace fs updates = obj (filter ((`notElem` map fst updates) . fst) fs ++ updates)
zero :: Tally
zero = Tally 0 0 0 0 M.empty
increment :: Token -> Clitic -> Tally -> Tally
increment t cl (Tally n q b x spellings) = Tally (n+1) (q + fromEnum (cl==WithQue)) (b + fromEnum (tokenBracketed t)) x
  (M.insertWith (\(count,_,_) (old,c,first) -> (count+old,c,first)) (tokenExact t) (1,cl,t) spellings)
exclude :: Tally -> Tally
exclude (Tally n q b x ss) = Tally n q b (x+1) ss
fields :: Tally -> [(Text,J.Value)]
fields (Tally n q b x _) = [("count",num n),("free_count",num (n-q)),("enclitic_count",num q),("bracket_count",num b),("outside_brackets",num (n-b)),("excluded_count",num x)]
firstJSON :: Token -> J.Value
firstJSON t = obj [("book",J.String (tokenBook t)),("chapter",num (tokenChapter t)),("verse",num (tokenVerse t)),("word",num (tokenWord t)),("surface",J.String (tokenSurface t)),("position",num (tokenGlobal t))]

buildFlexions :: Corpus -> [(Text,Text,Int)] -> Text -> J.Value -> J.Value -> Either String J.Value
buildFlexions corpus manifest editorialHash editorial sources = do
  fs <- shape ["schema_version","id","verse","method","entries","context_reviews"] [] editorial
  version <- intField fs "schema_version"
  ident <- text fs "id"
  check (version == 1 && ident == "genesis-1-1-flexoes") "esquema incompatível"
  verse <- text fs "verse"
  method <- texts fs "method"
  check (not (null method)) "método ausente"
  sourceRows <- case sources of J.Object ss -> array ss "sources"; _ -> problem "fontes inválidas"
  sourceIds <- forM sourceRows $ \r -> case r of J.Object ss -> text ss "id"; _ -> problem "fonte inválida"
  check (unique sourceIds) "fonte repetida"
  entries <- array fs "entries" >>= mapM (parseEntry (S.fromList sourceIds))
  check ([(eid,w) | Entry eid w _ _ _ _ _ _ <- entries] == zip ["in","principium","creo","deus","caelum","et","terra"] [1..7]) "inventário não cobre sete palavras na ordem"
  reviewsObject <- required fs "context_reviews" >>= shape ["creata"] []
  reviewValues <- array reviewsObject "creata"
  reviews <- mapM (reference ["analysis"]) reviewValues
  check (unique (map refAddress reviews)) "revisão contextual duplicada"
  analyses <- forM reviews $ \(Reference _ _ rs) -> text rs "analysis"
  check (all (`elem` ["feminino singular","neutro plural"]) analyses) "leitura de creata desconhecida"
  let books = corpusBooks corpus
      bids = map bookId books
      members = concat [ms | Entry _ _ _ _ ms _ _ _ <- entries]
      exclusions = concat [xs | Entry _ _ _ _ _ xs _ _ <- entries]
      lookupMember = M.fromList members
      exclusionMap = M.fromList exclusions
      checks = [(eid,r,False) | Entry eid _ _ _ _ _ rs _ <- entries, r <- rs] ++ [("creo",r,True) | r <- reviews]
      wanted = S.fromList [refAddress r | (_,r,_) <- checks]
  check (unique bids && not (null bids) && map (\(b,_,_) -> b) manifest == bids) "manifesto não corresponde ao corpus ordenado"
  check (all (\(_,h,n) -> n > 0 && validHash h) manifest && validHash editorialHash) "impressão digital inválida"
  check (unique (map fst members)) "sobreposição de inventários ou enclíticas"
  check (unique (map fst exclusions)) "exclusão repetida"
  original <- case [verseText v | b <- books, bookId b == "Genesis", v <- take 1 (bookVerses b), verseChapter v == 1, verseNumber v == 1] of
    [v] -> Right v
    _ -> problem "Gn 1,1 ausente"
  check (verse == original) "versículo difere do corpus"
  let surfaces = T.words original
  mapM_ (\(Entry _ w s _ _ _ _ _) ->
    check (take 1 (drop (w-1) surfaces) == [s]) "palavra de Gn 1,1 alterada") entries
  let initialTallies = M.fromList [((eid,k),zero) | Entry eid _ _ forms _ _ _ _ <- entries, Form k _ <- forms]
  (tallies,contexts,seen,creata) <- foldM (scanVerse lookupMember exclusionMap wanted) (initialTallies,M.empty,S.empty,S.empty)
    [(v,t) | b <- books, v <- bookVerses b, t <- verseTokens v]
  check (seen == M.keysSet exclusionMap) "exclusão fora do corpus"
  check (S.fromList (map refAddress reviews) == creata) "revisão de creata deve cobrir todas as ocorrências"
  mapM_ (validateContext contexts) checks
  results <- mapM (entryJSON tallies contexts) entries
  let tokens = flattenTokens corpus
      corpusJSON = obj [("books",num (length books)),("chapters",num (sum [S.size (S.fromList (map verseChapter (bookVerses b))) | b <- books])),("verses",num (sum (map (length . bookVerses) books))),("tokens",num (length tokens)),("bracket_tokens",num (length (filter tokenBracketed tokens))),("manifest",J.Array [obj [("book",J.String b),("sha256",J.String h),("bytes",num n)] | (b,h,n) <- manifest])]
      total = sum [n | Tally n _ _ _ _ <- M.elems tallies]
  pure (obj [("schema_version",num 1),("id",J.String ident),("verse",J.String original),("method",J.Array (map J.String method)),("editorial_sha256",J.String editorialHash),("corpus",corpusJSON),("entries",J.Array results),("context_reviews",obj [("creata",J.Array reviewValues),("creata_counts",obj [(a,num n) | (a,n) <- M.toList (M.fromListWith (+) [(a,1) | a <- analyses])])]),("total",num total)])
  where
    validHash h = T.length h == 64 && T.all (`elem` ("0123456789abcdef" :: String)) h

scanVerse :: M.Map Text Member -> M.Map Address (Member,Text) -> S.Set Address
          -> (M.Map (Text,Text) Tally,M.Map Address Context,S.Set Address,S.Set Address)
          -> (Verse,Token) -> Either String (M.Map (Text,Text) Tally,M.Map Address Context,S.Set Address,S.Set Address)
scanVerse members exclusions wanted (!counts,!contexts,!seen,!creata) (v,t) = do
  let a = addr t
      member = M.lookup (normalize (tokenExact t)) members
  case M.lookup a exclusions of
    Just (expected@(Member eid key _),surface) -> do
      check (member == Just expected && tokenSurface t == surface) "exclusão não corresponde à ocorrência do corpus"
      pure (M.adjust exclude (eid,key) counts,contexts,S.insert a seen,creata)
    Nothing -> case member of
      Nothing -> pure (counts,contexts,seen,creata)
      Just m@(Member eid key cl) ->
        let isCreata = eid == "creo" && key == "creata"
            contexts' = if S.member a wanted then M.insert a (m,t,verseText v) contexts else contexts
        in pure (M.adjust (increment t cl) (eid,key) counts,contexts',seen,if isCreata then S.insert a creata else creata)

validateContext :: M.Map Address Context -> (Text,Reference,Bool) -> Either String ()
validateContext contexts (eid,Reference a surface _,review) = case M.lookup a contexts of
  Just (Member actual key _,t,_) -> check (eid == actual && tokenSurface t == surface && (not review || key == "creata")) "exemplo ou revisão diverge do corpus"
  Nothing -> problem "exemplo ou revisão fora do inventário"

entryJSON :: M.Map (Text,Text) Tally -> M.Map Address Context -> Entry -> Either String J.Value
entryJSON counts contexts (Entry eid _ _ forms _ _ examples metadata) = do
  rows <- forM forms $ \(Form key payload) -> do
    tally@(Tally _ _ _ _ spellings) <- maybe (problem "forma sem contador") Right (M.lookup (eid,key) counts)
    let ss = [obj [("spelling",J.String spelling),("count",num n),("enclitic",J.Boolean (cl==WithQue)),("first",firstJSON t)] | (spelling,(n,cl,t)) <- sortOn (tokenGlobal . third . snd) (M.toList spellings)]
    pure (replace payload (fields tally ++ [("spellings",J.Array ss)]),tally)
  ex <- forM examples $ \(Reference a _ payload) -> case M.lookup a contexts of
    Just (_,t,txt) -> pure (replace payload [("text",J.String txt),("position",num (tokenGlobal t)),("bracket",J.Boolean (tokenBracketed t))])
    Nothing -> problem "exemplo não conferido"
  let (n,q,b,x) = foldl' (\(!nn,!qq,!bb,!xx) (_,Tally nn' qq' bb' xx' _) -> (nn+nn',qq+qq',bb+bb',xx+xx')) (0,0,0,0) rows
  check (n > 0) "lema de Gn 1,1 sem ocorrências"
  pure (replace metadata (fields (Tally n q b x M.empty) ++ [("forms",J.Array (map fst rows)),("examples",J.Array ex),("attested_forms",num (length [() | (_,Tally count _ _ _ _) <- rows, count > 0]))]))
  where third (_,_,t) = t
