{-# LANGUAGE OverloadedStrings #-}
-- Protótipo local, independente do plano de publicação. Gerar a partir da raiz.
import LatineLege.Build.WordTrees (trees)
import LatineLege.Build.ChapterGuide (chapter, chapterConstructions, constructionHTML, verseAddresses)
import Control.Monad (unless, when)
import qualified Data.ByteString as B
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Text.Encoding as TE
import LatineLege.Build.Corpus (parseCorpus, corpusBooks, bookVerses, verseChapter, verseNumber, verseText)
import LatineLege.Build.Editorial
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Reader (preparedLessons)
import LatineLege.Build.Render (escapeHTML)
import System.Directory (createDirectoryIfMissing, pathIsSymbolicLink, renameFile)
import System.IO (hClose, openBinaryTempFile)
import System.IO.Error (catchIOError, isDoesNotExistError)
import Terminacoes (exerciseHTML)
import Matriz (matriz)
import System.Environment (getArgs)
import System.Exit (die, exitSuccess)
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

main :: IO ()
main = do
  let source = "pesquisa/ux-leitura"
      output = "dist/ux-leitura"
      support = "editorial/apoio-gn-1"
      address n = "editorial/licoes/Genesis-1-" ++ show n ++ ".json"
  genesis <- readText "corpus/vulgate/Genesis.txt"
  catalog <- readText "editorial/livros.tsv" >>= checked . parseCatalog
  corpus <- checked (parseCorpus (filter ((=="Genesis") . fst) catalog) [("Genesis",genesis)])
  readings <- readJSON "editorial/leituras.json" >>= checked . parseReadings
  lessons <- mapM (readJSON . address) [1..7 :: Int] >>= checked . parseLessons
  let selected = [r | r <- readings, readingBook r == "Genesis", readingChapter r == 1, readingVerse r `elem` [1..7]]
      verses = [v | book <- corpusBooks corpus, v <- bookVerses book, verseChapter v == 1]
  unless (map lessonVerse lessons == [1..7]) (die "Recorte inesperado")
  _ <- checked (validateLessons corpus selected lessons)
  prepared <- checked (preparedLessons selected lessons)
  inventory <- readJSON "editorial/gramatica-contextual.json"
  examples <- readJSON (support </> "arvores-gn-1.json")
  associations <- checked (verseAddresses verses selected inventory examples)
  (chapterReadings,chapterNotes) <- readJSON (support </> "capitulo-gn-1.json") >>= checked . chapterConstructions
  payload <- checked (chapter verses associations chapterReadings prepared)
  template <- readText (source </> "leitor.template.html")
  css <- (<>) <$> readText (source </> "leitor.css") <*> readText "assets/etym-tree.css"
  js <- (<>) <$> readText "assets/etym-tree.js" <*> readText (source </> "leitor.js")
  exercises <- readJSON (source </> "terminacoes.json")
  transfer <- checked (exerciseHTML corpus inventory exercises)
  etym <- readJSON "editorial/adendos/genesis-etimologias.json"
  extension <- readJSON "editorial/adendos/genesis-1-3-etimologias.json"
  (wordTrees,staticTrees) <- checked (trees verses associations etym extension examples)
  early <- readJSON (support </> "construcoes-gn-1-7.json") >>= checked . asArray
  constructions <- checked (constructionHTML (map verseText verses) (J.Array (early++chapterNotes)))
  args <- getArgs
  case args of
    ["--matriz"] -> do
      report <- checked (matriz verses payload inventory examples wordTrees)
      B.putStr (TE.encodeUtf8 report)
      exitSuccess
    [] -> pure ()
    _ -> die "Uso: Prototipo.hs [--matriz]"
  let static = T.concat ["<h2>Gn 1," <> T.pack (show (verseNumber v)) <> "</h2><p class=\"latin\" lang=\"la\">"
                 <> escapeHTML (verseText v) <> "</p><details class=\"static-construction\"><summary>Tradução e gramática</summary><p class=\"label\">Leitura própria</p><p>"
                 <> escapeHTML reading <> "</p>" <> construction <> "</details>"
               | (v,reading,construction) <- zip3 verses (map lessonReading lessons ++ chapterReadings) constructions]
  page <- checked (compose [("LATIM",static),("APOIOS",J.jsJSON payload),("CSS",css),("JS",js),
    ("TRANSFERENCIA",transfer),("ARVORES",wordTrees),("ARVORES_ESTATICAS",staticTrees),("CONSTRUCOES",T.concat constructions)] template)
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
