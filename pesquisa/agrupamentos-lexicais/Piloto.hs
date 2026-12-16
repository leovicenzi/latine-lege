{-# LANGUAGE OverloadedStrings #-}
-- Research baseline only; no contextual disambiguation or production output.
module Main where

import Control.Monad (forM_, unless)
import qualified Data.ByteString as B
import qualified Data.Map.Strict as M
import qualified Data.Set as S
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.Encoding as TE
import qualified Data.Text.IO as TIO
import LatineLege.Build.Corpus (checkedGraphicalWord)
import LatineLege.Build.Hash (sha256)
import LatineLege.Build.Unicode (normalize)
import qualified LatineLege.JSON.Value as J
import System.Environment (getArgs)
import System.Exit (die)
import Text.Read (readMaybe)

type Address = (Text, Int, Int, Int)
type Reference = (Address, Text, Text)
type Candidates = M.Map Text (S.Set Text)

scope :: FilePath
scope = "pesquisa/agrupamentos-lexicais/"

expect :: String -> Maybe a -> IO a
expect message = maybe (die message) pure

fields :: J.Value -> IO [(Text, J.Value)]
fields (J.Object xs) = pure xs
fields _ = die "Campo não é objeto"

field :: Text -> J.Value -> IO J.Value
field k obj = fields obj >>= expect ("Campo ausente: " ++ T.unpack k) . lookup k

array :: J.Value -> IO [J.Value]
array (J.Array xs) = pure xs
array _ = die "Campo não é lista"

text :: J.Value -> IO Text
text (J.String x) = pure x
text _ = die "Campo não é texto"

positive :: Text -> IO Int
positive x = expect ("Endereço inválido: " ++ T.unpack x) $ do
  n <- readMaybe (T.unpack x)
  if n > 0 then Just n else Nothing

number :: J.Value -> IO Int
number (J.Number x) = positive x
number _ = die "Campo não é inteiro"

parseJSON :: FilePath -> Text -> IO J.Value
parseJSON path = either (die . ((path ++ ": ") ++)) pure . J.parseJSON

json :: FilePath -> IO J.Value
json path = TIO.readFile path >>= parseJSON path

frozen :: FilePath -> String -> IO Text
frozen path digest = do
  bytes <- B.readFile path
  unless (sha256 bytes == digest) (die ("Referência congelada divergiu: " ++ path))
  either (die . show) pure (TE.decodeUtf8' bytes)

localReference :: IO [Reference]
localReference = do
  let path = "editorial/leituras.json"
  verses <- frozen path "242ec8901ecde84386fee7e93a27f7e006a2c428c7622d661396d97b4f394e38"
    >>= parseJSON path >>= field "verses" >>= array
  result <- fmap concat $ mapM fromVerse verses
  let expected = [("Genesis",1,v) | v <- [1..7]]
      positions = S.fromList [(b,c,v) | ((b,c,v,_),_,_) <- result]
  unless (positions == S.fromList expected && length result == 91) (die "Recorte editorial divergiu do piloto")
  pure result
  where
    fromVerse verse = do
      b <- field "book" verse >>= text
      c <- field "chapter" verse >>= number
      v <- field "verse" verse >>= number
      tokens <- field "tokens" verse >>= array
      mapM (\(i,t) -> (,,) (b,c,v,i) <$> (field "surface" t >>= text) <*> (field "lemma" t >>= text)) (zip [1..] tokens)

contrasts :: IO [Reference]
contrasts = do
  rows <- T.lines <$> frozen (scope ++ "contrastes.tsv")
    "7f27dd6e16442205a730044d712bc63beb06a5d78adddb698d98f20ea66ad12e"
  case rows of
    "book\tchapter\tverse\tword\tsurface\tlexeme\tevidence":xs | length xs == 6 -> mapM parse xs
    _ -> die "Cabeçalho ou tamanho inválido nos contrastes"
  where
    parse line = case T.splitOn "\t" line of
      [b,c,v,w,s,l,e] | all (not . T.null) [s,l,e] -> do
        address <- (,,,) b <$> positive c <*> positive v <*> positive w
        pure (address,s,l)
      _ -> die "Linha de contraste inválida"

validateReference :: [Reference] -> IO ()
validateReference refs = do
  let addresses = S.fromList [a | (a,_,_) <- refs]
  unless (S.size addresses == length refs) (die "Endereço duplicado no piloto")
  books <- mapM load (S.toList (S.fromList [b | ((b,_,_,_),_,_) <- refs]))
  let corpus = M.unions books
  forM_ refs $ \(a,s,l) -> unless (M.lookup a corpus == Just s && not (T.null l)) $
    die ("Divergência de superfície ou lema vazio: " ++ show a)
  where
    booksAllowed = ["Genesis", "Psalmi", "Exodus", "Judith"]
    load b = do
      unless (b `elem` booksAllowed) (die "Livro não previsto no recorte")
      rows <- T.lines <$> TIO.readFile ("corpus/vulgate/" ++ T.unpack b ++ ".txt")
      M.fromList . concat <$> mapM (verse b) rows
    verse b line = case T.splitOn "\t" line of
      [c,v,s] -> do
        chapter <- positive c
        numberInChapter <- positive v
        pure [((b,chapter,numberInChapter,i),w) | (i,w) <- zip [1..] (T.words s)]
      _ -> die "Linha do corpus incompatível"

familyCandidates :: IO Candidates
familyCandidates = do
  fs <- json "editorial/familias.json" >>= field "families" >>= array
  table <$> mapM entry fs
  where
    entry f = (,) <$> (field "key" f >>= text) <*> (field "forms" f >>= array >>= mapM text)

inventoryCandidates :: IO Candidates
inventoryCandidates = do
  fs <- json "editorial/adendos/genesis-1-1-flexoes.json" >>= field "entries" >>= array
  table <$> mapM entry fs
  where
    entry f = do
      key <- field "id" f >>= text
      forms <- field "forms" f >>= array >>= mapM (\x -> field "key" x >>= text)
      clitics <- field "clitics" f >>= fields
      forM_ clitics $ \(_,host) -> do
        form <- text host
        unless (form `elem` forms) (die "Hospedeiro de enclítico não declarado")
      pure (key, forms ++ map fst clitics)

table :: [(Text,[Text])] -> Candidates
table entries = M.fromListWith S.union [(form, S.singleton key) | (key, forms) <- entries, form <- forms]

compareSlice :: String -> [Reference] -> Candidates -> IO ()
compareSlice title refs candidates = do
  rows <- mapM classify refs
  let count predicate = length (filter (\(_,_,l,cs) -> predicate l cs) rows)
  putStrLn $ title ++ ": " ++ show
    [ length rows, count (\l cs -> S.member l cs), count (\_ -> S.null)
    , count (\_ cs -> S.size cs == 1), count (\_ cs -> S.size cs > 1)
    , count (\l cs -> not (S.null cs) && S.notMember l cs) ]
  forM_ rows $ \(a,s,l,cs) -> unless (S.null cs || S.member l cs) $
    putStrLn ("  não recuperado com candidato: " ++ show (a,s,l,S.toList cs))
  where
    classify (a,s,l) = do
      k <- query s
      pure (a,s,l,M.findWithDefault S.empty k candidates)

query :: Text -> IO Text
query surface = normalize <$> either die pure (checkedGraphicalWord surface)

data ReservedDecision = Withheld | Assigned Text (Maybe Text)

type ReservedRow = ((Int,Int), Text, ReservedDecision)

reservedRows :: IO [ReservedRow]
reservedRows = do
  raw <- frozen (scope ++ "reserva-gn2.tsv")
    "cddfeb038e3c28cad85f10ce5c93942766ca51a476bd817465859f6bfab67ceb"
  rs <- case T.lines raw of
    "versiculo\tpalavra\tsuperficie\tdecisao\tlema\thospedeiro":xs -> mapM parse xs
    _ -> die "Cabeçalho da reserva inválido"
  source <- frozen "corpus/vulgate/Genesis.txt"
    "91fa21537870772741d8cae263ffddbcfa1673e0bd8b8be70a9c7cedfb7e6481"
  let verses = [(v,T.words s) | line <- T.lines source
               , ["2",n,s] <- [T.splitOn "\t" line], Just v <- [readMaybe (T.unpack n)], v `elem` [8..12]]
      tokens = [((v,i),s) | (v,ss) <- verses, (i,s) <- zip [1..] ss]
      hosts = [(a,h) | (a,_,Assigned _ (Just h)) <- rs]
  unless (map fst verses == [8..12] && length rs == 78 && [(a,s) | (a,s,_) <- rs] == tokens)
    (die "A reserva não reproduz os versículos completos em ordem")
  unless (hosts == [((9,1),"produxit"),((9,20),"lignum")])
    (die "Segmentações da reserva divergiram das duas declarações")
  pure rs
  where
    parse line = case T.splitOn "\t" line of
      [v,w,s,decision,l,h] -> do
        addr <- (,) <$> positive v <*> positive w
        k <- query s
        d <- case decision of
          "pendente" | l == "-" && h == "-" -> pure Withheld
          "atribuido" | normalKey l && (h == "-" || normalKey h && k == h <> "que") ->
            pure (Assigned l (if h == "-" then Nothing else Just h))
          _ -> die "Decisão da reserva incompatível com lema ou hospedeiro"
        pure (addr,s,d)
      _ -> die "Linha da reserva inválida"
    normalKey x = checkedGraphicalWord x == Right x && normalize x == x

reportReserve :: Bool -> [Reference] -> IO ()
reportReserve export previous = do
  reserved <- reservedRows
  seen <- S.fromList <$> mapM (\(_,s,_) -> query s) previous
  keys <- mapM (\(_,s,_) -> query s) reserved
  let addresses = S.fromList [a | (a,_,_) <- previous]
      reservedAddresses = S.fromList [("Genesis",2,v,w) | ((v,w),_,_) <- reserved]
  unless (S.null (S.intersection addresses reservedAddresses)) (die "A reserva repete endereços do piloto")
  let assigned = length [() | (_,_,Assigned _ _) <- reserved]
      distinct = S.fromList keys
      counts = [length reserved,assigned,length reserved-assigned,S.size distinct
               ,length (filter (`S.notMember` seen) keys),S.size (S.difference distinct seen)]
  if export then do
    TIO.putStrLn "recorte\tlivro\tcapitulo\tversiculo\tpalavra\tconsulta\talvo"
    forM_ (zip reserved keys) $ \(((v,w),_,decision),k) -> do
      let slice = if S.member k seen then "reserva-vista" else "reserva-nova"
          target = case decision of Withheld -> "-"; Assigned l _ -> l
      TIO.putStrLn (T.intercalate "\t" [slice,"Genesis","2",T.pack (show v),T.pack (show w),k,target])
  else do
    putStrLn "[ocorrências, alvos atribuídos, pendentes, chaves distintas, ocorrências de chaves novas, chaves novas distintas]"
    print counts

main :: IO ()
main = do
  development <- localReference
  control <- contrasts
  validateReference (development ++ control)
  args <- getArgs
  case args of
    [] -> do
      family <- familyCandidates
      inventory <- M.unionWith S.union family <$> inventoryCandidates
      putStrLn "[ocorrências, referência recuperada, sem candidato, candidato único, vários candidatos, com candidato mas sem referência]"
      forM_ [("Gn 1,1–7",development),("Contrastes",control)] $ \(name,rows) -> do
        compareSlice (name ++ " / famílias") rows family
        compareSlice (name ++ " / famílias + inventário") rows inventory
    ["--referencia"] -> do
      TIO.putStrLn "recorte\tlivro\tcapitulo\tversiculo\tpalavra\tconsulta\talvo"
      forM_ [("desenvolvimento",development),("contrastes",control)] $ \(slice,rows) ->
        forM_ rows $ \((b,c,v,w),s,l) -> do
          k <- query s
          TIO.putStrLn (T.intercalate "\t" ([slice,b] ++ map (T.pack . show) [c,v,w] ++ [k,l]))
    ["--reserva"] -> reportReserve False (development ++ control)
    ["--reserva-tsv"] -> reportReserve True (development ++ control)
    _ -> die "Uso: Piloto.hs [--referencia | --reserva | --reserva-tsv]"
