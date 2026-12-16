{-# LANGUAGE OverloadedStrings #-}
-- Compilar com Piloto.hs via conferir-contexto.sh. Sem dependências externas.
module Contexto (main) where

import Control.Monad (forM, forM_, unless, when)
import Data.List (sortOn)
import qualified Data.Map.Strict as M
import qualified Data.Set as S
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.IO as TIO
import qualified Main as P
import System.Exit (die)

type Address = P.Address
newtype Lexeme = Lexeme Text deriving (Eq, Ord, Show)
data Decision = Reviewed Lexeme | Open (S.Set Lexeme) deriving (Eq, Show)
data Annotation = Annotation Text Decision Text
-- O alvo de avaliação não equivale a uma decisão contextual.
data Target = Reference Text | Pending deriving (Eq, Show)
type Index = M.Map Address (Text, Target)
type Exclusions = M.Map Address (S.Set Lexeme)

lexemes :: M.Map Text Text
lexemes = M.fromList
  [("os:osso","os"),("os:boca","os"),("princeps","princeps"),("creator","creator")
  ,("creo","creo"),("principium","principium"),("video","video"),("visus","visus")
  ,("medius","medius"),("medium","medium"),("bonus","bonus"),("bonum","bonum")
  ,("malus","malus"),("malum","malum")]

lexeme :: Text -> IO Lexeme
lexeme key = if M.member key lexemes then pure (Lexeme key) else die ("Lexema fora do piloto: " ++ T.unpack key)

readDecisions :: IO (M.Map Address Annotation)
readDecisions = do
  rows <- T.lines <$> TIO.readFile (P.scope ++ "decisoes.tsv")
  pairs <- case rows of
    "livro\tcapitulo\tversiculo\tpalavra\tsuperficie\testado\tlexema\talternativas\tjustificativa":xs -> mapM parse xs
    _ -> die "Cabeçalho de decisões inválido"
  let result = M.fromList pairs
  unless (M.size result == length pairs) (die "Decisão duplicada no mesmo endereço")
  pure result
  where
    parse line = case T.splitOn "\t" line of
      [b,c,v,w,s,status,k,alts,why] | not (T.null (T.strip why)) -> do
        address <- (,,,) b <$> P.positive c <*> P.positive v <*> P.positive w
        decision <- case (status,k,alts) of
          ("revisto",key,"-") -> Reviewed <$> lexeme key
          ("aberto","-",values) -> do
            xs <- mapM lexeme (T.splitOn "|" values)
            let ids = S.fromList xs
            unless (length xs >= 2 && S.size ids == length xs) (die "Alternativas insuficientes ou duplicadas")
            pure (Open ids)
          _ -> die "Estado incompatível com lexema ou alternativas"
        pure (address, Annotation s decision why)
      _ -> die "Linha de decisão inválida ou sem justificativa"

-- Apenas as exclusões cujos endereços pertencem ao recorte. Nunca propagar
-- para grafias iguais em outros contextos.
readExclusions :: Index -> IO Exclusions
readExclusions index = do
  let path = "editorial/adendos/genesis-1-1-flexoes.json"
  doc <- P.frozen path "4e88f7426505eb12fa5068ae76c1fbd6fda0d171c4f13328a8a56cd4743f82b8" >>= P.parseJSON path
  entries <- P.field "entries" doc >>= P.array
  parts <- forM entries $ \entry -> do
    lemma <- P.field "id" entry >>= P.text
    groups <- P.field "exclusions" entry >>= P.array
    fmap concat $ forM groups $ \group -> do
      key <- P.field "key" group >>= P.text
      refs <- P.field "references" group >>= P.array
      fmap concat $ forM refs $ \ref -> do
        let string f = P.field f ref >>= P.text
            number f = P.field f ref >>= P.number
        address <- (,,,) <$> string "book" <*> number "chapter" <*> number "verse" <*> number "word"
        case M.lookup address index of
          Nothing -> pure []
          Just (surface,_) -> do
            original <- string "surface"
            actual <- P.query surface
            unless (original == surface && key == actual) (die "Exclusão divergente da ocorrência")
            excluded <- lexeme lemma
            pure [(address, S.singleton excluded)]
  pure (M.fromListWith S.union (concat parts))

validate :: Index -> Exclusions -> Address -> Annotation -> Either String Decision
validate index excluded address (Annotation surface decision reason) = do
  (actual,target) <- maybe (Left "Endereço fora da amostra") Right (M.lookup address index)
  unless (actual == surface && not (T.null (T.strip reason))) (Left "Superfície ou motivo inválido")
  let forbidden = M.findWithDefault S.empty address excluded
  case decision of
    Reviewed id'@(Lexeme key) -> do
      when (S.member id' forbidden) (Left "Identificação contradiz exclusão contextual")
      unless (target == Reference key) (Left "Divergência da referência congelada")
    Open ids -> do
      unless (target == Pending) (Left "Abertura incompatível com a referência congelada")
      unless (S.disjoint ids forbidden) (Left "Alternativa excluída neste endereço")
  pure decision

main :: IO ()
main = do
  development <- P.localReference
  contrasts <- P.contrasts
  P.validateReference (development ++ contrasts)
  reserved <- P.reservedRows
  let refs = [(a,(s,Reference l)) | (a,s,l) <- development ++ contrasts]
      held = [(("Genesis",2,v,w),(s,case d of P.Withheld -> Pending; P.Assigned l _ -> Reference l))
             | ((v,w),s,d) <- reserved]
      index = M.fromList (refs ++ held)
      expected = S.fromList ([a | (a,_,_) <- contrasts] ++ [a | (a,(_,Pending)) <- held])
  unless (M.size index == length refs + length held) (die "Endereço repetido entre amostras")
  excluded <- readExclusions index
  annotations <- readDecisions
  unless (M.keysSet annotations == expected) (die "Exigir exatamente os contrastes e as pendências da reserva")
  decisions <- either die pure (M.traverseWithKey (validate index excluded) annotations)
  let reviewed = [(a,k) | (a,Reviewed k) <- M.toList decisions]
      counts = M.fromListWith (+) [(k,1 :: Int) | (_,k) <- reviewed]
      pending = M.size decisions - length reviewed
  putStrLn "[amostra, revisadas com atribuição, abertas, sem decisão nesta camada, exclusões aplicáveis]"
  print [M.size index,length reviewed,pending,M.size index-M.size decisions,sum (map S.size (M.elems excluded))]
  TIO.putStrLn "id\tlema\tocorrências revistas"
  forM_ (sortOn fst (M.toList counts)) $ \(Lexeme k,n) ->
    TIO.putStrLn (T.intercalate "\t" [k,lexemes M.! k,T.pack (show n)])
