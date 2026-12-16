{-# LANGUAGE OverloadedStrings #-}
-- Avaliação de saídas locais, não componente de produção. Não escolhe lemas.
import Control.Monad (forM_, unless, when)
import qualified Data.ByteString as B
import Data.Char (isAsciiUpper)
import qualified Data.Map.Strict as M
import qualified Data.Set as S
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.Encoding as TE
import qualified Data.Text.IO as TIO
import LatineLege.Build.Hash (sha256)
import LatineLege.Build.Unicode (normalize)
import System.Environment (getArgs)
import System.Exit (die)

data Source = Words | Collatinus deriving Eq
-- Identificador, rótulo visível, categoria ou descrição estrutural.
data Entry = Entry Text Text Text deriving (Eq, Ord)
data Row = Row Text Text Text Text -- recorte, endereço, consulta, alvo

data Sample = Development | Reserved deriving Eq

rows :: Sample -> Text -> Either String [Row]
rows sample input = case T.lines input of
  "recorte\tlivro\tcapitulo\tversiculo\tpalavra\tconsulta\talvo":rest -> do
    rs <- mapM row rest
    let ids = S.fromList [i | Row _ i _ _ <- rs]
        count s = length [() | Row p _ _ _ <- rs, p == s]
        keys = S.fromList [q | Row _ _ q _ <- rs]
        pending = length [() | Row _ _ _ "-" <- rs]
        valid = case sample of
          Development -> count "desenvolvimento" == 91 && count "contrastes" == 6
            && length rs == 97 && pending == 0
          Reserved -> count "reserva-nova" == 61 && count "reserva-vista" == 17
            && length rs == 78 && pending == 4 && S.size keys == 62
            && all (\(Row _ i _ _) -> "Genesis/2/" `T.isPrefixOf` i) rs
    if valid && S.size ids == length rs then Right rs else Left "Recorte ou endereços divergentes"
  _ -> Left "Cabeçalho da referência inválido"
  where
    row line = case T.splitOn "\t" line of
      [s,b,c,v,w,q,l] | all (not . T.null) [s,b,c,v,w,q,l] -> Right (Row s (T.intercalate "/" [b,c,v,w]) q l)
      _ -> Left "Linha da referência inválida"

blocks :: Source -> Text -> Either String (M.Map Text (S.Set Entry))
blocks source input = go M.empty (dropWhile T.null (T.lines input))
  where
    go found [] = Right found
    go found (marker:xs) = do
      q <- maybe (Left "Bloco sem marcador") Right (T.stripPrefix "=== " marker >>= T.stripSuffix " ===")
      unless (not (T.null q) && M.notMember q found) (Left "Consulta vazia ou repetida")
      let (body, rest) = break (T.isPrefixOf "=== ") xs
      entries <- case source of
        Collatinus -> mapM coll (filter (not . T.null) body)
        Words -> do
          let es = concatMap whitaker body
          unless (not (null es) || any (T.isInfixOf "UNKNOWN") body)
            (Left ("Saída Words sem entrada nem indicação de desconhecido: " ++ T.unpack q))
          unless (not (any (T.isInfixOf "MORE - hit RETURN") body)) (Left "Saída paginada de Words")
          pure es
      go (M.insert q (S.fromList entries) found) rest
    coll line = case T.splitOn "\t" line of
      [key,label,pos] | not (T.null key || T.null label) -> Right (Entry key (normalizedLabel label) pos)
      _ -> Left "Linha de Collatinus inválida"
    whitaker line = case result of
      (description, code) | T.length code == 7 && T.head code == '[' && T.last code == ']'
        && T.all isAsciiUpper (T.take 5 (T.drop 1 code)) ->
          let signature = T.strip description
          in [Entry (signature <> " " <> code) (normalizedLabel signature) signature]
      _ -> []
      where
        result = let (desc,tailText) = T.breakOn "[" line in (desc,T.take 7 tailText)

normalizedLabel :: Text -> Text
normalizedLabel = normalize . T.takeWhile (\c -> c /= ',' && c /= ' ') . T.strip

matches :: Source -> Bool -> Text -> Entry -> Bool
matches source reconciled target (Entry ident label pos) = case (source,target) of
  (Collatinus,"os:osso") -> ident == "os"
  (Collatinus,"os:boca") -> ident == "os2"
  (Words,"os:osso") -> "os, ossis  N" `T.isPrefixOf` pos
  (Words,"os:boca") -> "os, oris  N" `T.isPrefixOf` pos
  (Collatinus,"princeps") -> label == target && pos == "n"
  (Words,"princeps") -> label == target && "  N " `T.isInfixOf` pos
  (Collatinus,"creator") -> label == target && pos == "n"
  (Words,"creator") -> label == target && "  N " `T.isInfixOf` pos
  (Collatinus,"a") -> label == target && pos == "r"
  (Words,"a") -> (label == target || (reconciled && label == "ab")) && "PREP  ABL" `T.isInfixOf` pos
  (Collatinus,"quod") -> label == target && T.isInfixOf "c" pos
  (Words,"quod") -> label == target && "  CONJ" `T.isInfixOf` pos
  (Words,"tenebrae") -> label == target || (reconciled && label == "tenebra" && "  N " `T.isInfixOf` pos)
  _ -> label == target

type Output = (Source, String, M.Map Text (S.Set Entry))

load :: S.Set Text -> (Source, String, FilePath) -> IO Output
load keys (source,name,path) = do
  table <- TIO.readFile path >>= either die pure . blocks source
  unless (M.keysSet table == keys) (die (name ++ ": consultas faltantes ou inesperadas"))
  pure (source,name,table)

report :: [Row] -> Output -> IO ()
report reference (source,name,table) =
  forM_ ["desenvolvimento","contrastes"] $ \slice -> do
    let xs = [(i,q,l,table M.! q) | Row s i q l <- reference, s == slice]
        count p = length (filter (\(_,_,l,es) -> p l es) xs)
        hit allow l = any (matches source allow l)
    putStrLn $ name ++ " / " ++ T.unpack slice ++ ": " ++ show
      [length xs, count (\_ -> S.null), count (\_ es -> S.size es == 1)
      , count (\_ es -> S.size es > 1), count (hit False), count (hit True)]
    forM_ xs $ \(i,q,l,es) -> unless (hit True l es) $
      TIO.putStrLn (T.intercalate "\t" [i,q,l,if S.null es then "sem entrada" else "sem alvo mapeado"])

-- Na reserva, o relativo tem de ser identificado como tal. O cabeçalho
-- anônimo de Words não basta; não identificamos um lema pela glosa.
reservedMatch :: Source -> Bool -> Text -> Entry -> Bool
reservedMatch Collatinus _ "qui" (Entry ident _ _) = ident == "qui2"
reservedMatch Words _ "qui" (Entry _ _ description) = "qui, quae, quod  PRON" `T.isPrefixOf` description
reservedMatch source remap target e = matches source remap target e

reservedSlices :: [Row] -> [(Text,[Row])]
reservedSlices rs = ("reserva",rs) : [(k, [r | r@(Row s _ _ _) <- rs, s == k])
                                    | k <- ["reserva-nova","reserva-vista"]]

reportReserved :: [Row] -> Output -> IO ()
reportReserved reference (source,name,table) = do
  forM_ (reservedSlices reference) $ \(slice,rs) -> do
    let xs = [(l,table M.! q) | Row _ _ q l <- rs]
        assigned = [(l,es) | (l,es) <- xs, l /= "-"]
        hit remap = length [(l,es) | (l,es) <- assigned, any (reservedMatch source remap l) es]
    putStrLn $ name ++ " / " ++ T.unpack slice ++ ": " ++ show
      [length xs, length assigned, length xs-length assigned, length (filter (S.null . snd) xs)
      ,length (filter ((== 1) . S.size . snd) xs), length (filter ((> 1) . S.size . snd) xs)
      ,hit False, hit True]
  forM_ reference $ \(Row _ i q l) -> do
    let es = table M.! q
    unless (l == "-" || any (reservedMatch source True l) es) $
      TIO.putStrLn (T.intercalate "\t" [i,q,l,if S.null es then "sem entrada" else "sem alvo mapeado"])

compareFiles :: Sample -> FilePath -> FilePath -> FilePath -> FilePath -> IO ()
compareFiles sample ref ww base ext = do
  rs <- TIO.readFile ref >>= either die pure . rows sample
  let keys = S.fromList [q | Row _ _ q _ <- rs]
  outputs <- mapM (load keys)
    [(Words,"Words",ww),(Collatinus,"Collatinus base",base),(Collatinus,"Collatinus extensão",ext)]
  case sample of
    Development -> do
      putStrLn "[ocorrências, sem entrada, uma entrada, várias entradas, alvo direto, alvo após equivalências]"
      mapM_ (report rs) outputs
      let covered q l (source,_,es) = any (matches source True l) (es M.! q)
      forM_ ["desenvolvimento","contrastes"] $ \slice -> do
        let n = length [() | Row s _ q l <- rs, s == slice, any (covered q l) outputs]
        TIO.putStrLn ("Ao menos um perfil / " <> slice <> ": " <> T.pack (show n))
    Reserved -> do
      putStrLn "[ocorrências, atribuídas, pendentes, sem entrada, uma entrada, várias entradas, alvo direto, alvo após equivalências]"
      mapM_ (reportReserved rs) outputs
      let covered q l (source,_,es) = any (reservedMatch source True l) (es M.! q)
      forM_ (reservedSlices rs) $ \(slice,subset) -> do
        let n = length [() | Row _ _ q l <- subset, l /= "-", any (covered q l) outputs]
        TIO.putStrLn ("Ao menos um perfil / " <> slice <> ": " <> T.pack (show n))

-- Auditoria pós-avaliação. Não participa de matches nem de reservedMatch.
data Profile = Whitaker | Base | Extended deriving (Eq, Show)
data Reason = VerbVariant | NumeralSpelling | ProviderKey deriving Show

data Crosswalk = Crosswalk Profile Text Text Text Reason (Entry -> Bool)

crosswalks :: [Crosswalk]
crosswalks =
  [ Crosswalk Whitaker "Genesis/2/11/7" "circuit" "circumeo" VerbVariant
      (\(Entry _ label pos) -> label == "circueo" && "  V" `T.isInfixOf` pos)
  , Crosswalk Whitaker "Genesis/2/10/14" "quatuor" "quattuor" NumeralSpelling
      (\(Entry _ label pos) -> label == "quatuor" && "  NUM" `T.isInfixOf` pos)
  , Crosswalk Extended "Genesis/2/12/12" "onychinus" "onychinus" ProviderKey
      (\(Entry ident label pos) -> ident == "onychinus" && label == "on\x0443\&chinus" && pos == "a")
  ] ++ [Crosswalk profile "Genesis/2/11/7" "circuit" "circumeo" VerbVariant
          (\(Entry ident label pos) -> ident == "circueo" && label == ident && pos == "v")
       | profile <- [Base,Extended]]

snapshot :: FilePath -> String -> IO Text
snapshot path digest = do
  bytes <- B.readFile path
  unless (sha256 bytes == digest) (die ("Arquivo fora do ensaio congelado: " ++ path))
  either (die . show) pure (TE.decodeUtf8' bytes)

inspectCrosswalks :: FilePath -> FilePath -> FilePath -> FilePath -> IO ()
inspectCrosswalks ref ww base ext = do
  rs <- snapshot ref "761181905984d66666b3f5b3cd7239eefdf6c36f253f540610f92ac7f05bf605"
    >>= either die pure . rows Reserved
  let profiles =
        [(Whitaker,Words,ww,"80307c4c07ec75ddf13e6db09cbfcd40d1cb068fd658db550ca9df7b9f77de14")
        ,(Base,Collatinus,base,"f2c4f2b346d56b729197291fc8cda82fd7af070f2757d33d9181343b2175ef6a")
        ,(Extended,Collatinus,ext,"0c6471791e447bddcf9a22c10ffde64bd8effb0df7595dc3214bd350312e4e73")]
  putStrLn "Hipóteses posteriores ao teste; não são decisões nem novo placar."
  forM_ profiles $ \(profile,source,path,digest) -> do
    table <- snapshot path digest >>= either die pure . blocks source
    forM_ crosswalks $ \(Crosswalk owner address key target reason accepts) ->
      when (profile == owner) $ do
        let anchored = any (\(Row _ a k l) -> (a,k,l) == (address,key,target) && l /= "-") rs
            entries = M.findWithDefault S.empty key table
        unless (anchored && S.size (S.filter accepts entries) == 1
                && not (any (reservedMatch source True target) entries))
          (die ("Remissão incompatível com a reserva: " ++ T.unpack address))
        TIO.putStrLn (T.intercalate "\t" [T.pack (show profile),address,key,target,T.pack (show reason)])

main :: IO ()
main = do
  args <- getArgs
  case args of
    [ref,ww,base,ext] -> compareFiles Development ref ww base ext
    ["--reserva",ref,ww,base,ext] -> compareFiles Reserved ref ww base ext
    ["--remissoes",ref,ww,base,ext] -> inspectCrosswalks ref ww base ext
    _ -> die "Uso: Comparar.hs [--reserva | --remissoes] referencia.tsv words.txt collatinus.txt collatinus-ext.txt"
