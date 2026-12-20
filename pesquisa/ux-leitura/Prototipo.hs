{-# LANGUAGE OverloadedStrings #-}
-- Protótipo local, independente do plano de publicação. Gerar a partir da raiz.
import Arvores (trees)
import Control.Monad (forM, unless, when)
import qualified Data.ByteString as B
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.Encoding as TE
import LatineLege.Build.Corpus (parseCorpus, verseText)
import LatineLege.Build.Editorial
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Reader (preparedLessons)
import LatineLege.Build.Render (escapeHTML)
import System.Directory (createDirectoryIfMissing, pathIsSymbolicLink, renameFile)
import System.IO (hClose, openBinaryTempFile)
import System.IO.Error (catchIOError, isDoesNotExistError)
import Terminacoes (exerciseHTML)
import System.Exit (die)
import System.FilePath ((</>))

readText :: FilePath -> IO Text
readText path = B.readFile path >>= either (die . show) pure . TE.decodeUtf8'

checked :: Either String a -> IO a
checked = either die pure

readJSON :: FilePath -> IO J.Value
readJSON path = readText path >>= checked . J.parseJSON

-- Substituição única: nem as citações nem o HTML editorial são reprocessados.
compose :: [(Text,Text)] -> Text -> Either String Text
compose fields template = case T.breakOn "{{" template of
  (prefix,rest) | T.null rest -> if null fields then Right prefix else Left "Marcadores ausentes"
  (prefix,rest) -> do
    let (name,end) = T.breakOn "}}" (T.drop 2 rest)
    unless (not (T.null end)) (Left "Marcador incompleto")
    content <- maybe (Left ("Marcador repetido ou desconhecido: " ++ T.unpack name)) Right (lookup name fields)
    suffix <- compose (filter ((/=name) . fst) fields) (T.drop 2 end)
    pure (prefix <> content <> suffix)

constructionHTML :: [Text] -> J.Value -> Either String Text
constructionHTML passages source = do
  groups <- asArray source
  unless (length groups == length passages) (Left "Construções: cobertura diferente da leitura")
  blocks <- forM (zip passages groups) $ \(passage,group) -> do
    rows <- asArray group
    unless (not (null rows)) (Left "Construções: versículo sem explicação")
    items <- forM rows $ \row -> do
      parts <- asArray row >>= mapM asText
      case parts of
        [quote,note] | not (T.null quote) && quote `T.isInfixOf` passage && not (T.null (T.strip note)) ->
          Right ("<dt lang=\"la\">" <> escapeHTML quote <> "</dt><dd>" <> escapeHTML note <> "</dd>")
        _ -> Left "Construção inválida ou não localizada na citação"
    pure ("<dl class=\"sentence-guide\">" <> T.concat items <> "</dl>")
  pure (T.concat blocks)

main :: IO ()
main = do
  let source = "pesquisa/ux-leitura"
      output = "dist/ux-leitura"
      address n = "editorial/licoes/Genesis-1-" ++ show n ++ ".json"
  genesis <- readText "corpus/vulgate/Genesis.txt"
  catalog <- readText "editorial/livros.tsv" >>= checked . parseCatalog
  corpus <- checked (parseCorpus (filter ((=="Genesis") . fst) catalog) [("Genesis",genesis)])
  readings <- readJSON "editorial/leituras.json" >>= checked . parseReadings
  lessons <- mapM (readJSON . address) [1..3 :: Int] >>= checked . parseLessons
  let selected = [r | r <- readings, readingBook r == "Genesis", readingChapter r == 1, readingVerse r `elem` [1..3]]
  unless (map lessonVerse lessons == [1,2,3]) (die "Recorte inesperado")
  validated <- checked (validateLessons corpus selected lessons)
  payload <- checked (preparedLessons selected lessons)
  let static = T.concat ["<h2>" <> escapeHTML (lessonReference l) <> "</h2><p class=\"latin\" lang=\"la\">"
                 <> escapeHTML (verseText v) <> "</p>" | (l,v) <- validated]
  template <- readText (source </> "leitor.template.html")
  css <- readText (source </> "leitor.css")
  js <- readText (source </> "leitor.js")
  inventory <- readJSON "editorial/gramatica-contextual.json"
  exercises <- readJSON (source </> "terminacoes.json")
  transfer <- checked (exerciseHTML corpus inventory exercises)
  etym <- readJSON "editorial/adendos/genesis-etimologias.json"
  extension <- readJSON "editorial/adendos/genesis-1-3-etimologias.json"
  examples <- readJSON (source </> "arvores-gn-1-3.json")
  (wordTrees,staticTrees) <- checked (trees (map snd validated) etym extension examples)
  constructions <- readJSON (source </> "construcoes-gn-1-3.json") >>= checked . constructionHTML (map (verseText . snd) validated)
  page <- checked (compose [("LATIM",static),("APOIOS",J.jsJSON payload),("CSS",css),("JS",js),
    ("TRANSFERENCIA",transfer),("ARVORES",wordTrees),("ARVORES_ESTATICAS",staticTrees),("CONSTRUCOES",constructions)] template)
  let target = output </> "index.html"
  mapM_ rejectAlias ["dist",output,target]
  createDirectoryIfMissing True output
  (tmp,file) <- openBinaryTempFile output "leitor.html"
  B.hPut file (TE.encodeUtf8 page)
  hClose file
  renameFile tmp target
  putStrLn target
  where
    rejectAlias path = do
      alias <- pathIsSymbolicLink path `catchIOError` \err ->
        if isDoesNotExistError err then pure False else ioError err
      when alias (die ("Rota de saída é um link: " ++ path))
