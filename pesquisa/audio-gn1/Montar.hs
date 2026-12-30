{-# LANGUAGE OverloadedStrings #-}
-- Private variant of the built reader with an "Ouvir" tab. Never an input to the main
-- site. Text and timings are in the repository; only the recordings are private.
-- Usage: montar PRIVATE_DIR
import Control.Monad (forM, forM_, unless, when, zipWithM_)
import qualified Data.ByteString as B
import Data.Function (on)
import Data.List (groupBy)
import LatineLege.Build.Corpus (Corpus(..), Book(..), Verse(..), tokenSurface)
import LatineLege.Build.Inputs (loadProject, importProjectCorpus)
import qualified Data.Text as T
import qualified Data.Text.IO as T
import LatineLege.Build.Hash (sha256)
import LatineLege.JSON.Value (Value (..), parseJSON, jsJSON)
import System.Directory
import System.Environment (getArgs)
import System.FilePath ((</>), takeDirectory)
import System.IO (hSetEncoding, stdout, utf8)
import GHC.IO.Encoding (setLocaleEncoding)

field :: T.Text -> Value -> Either String Value
field k (Object fs) = maybe (Left ("campo ausente: " ++ T.unpack k)) Right (lookup k fs)
field k _ = Left ("objeto esperado para " ++ T.unpack k)

text :: Value -> Either String T.Text
text (String t) = Right t
text _ = Left "texto esperado"

int :: Value -> Either String Int
int (Number n) | not (T.null n), T.all (`elem` ("0123456789" :: String)) n = Right (read (T.unpack n))
int _ = Left "inteiro esperado"

array :: Value -> Either String [Value]
array (Array xs) = Right xs
array _ = Left "lista esperada"

-- Verse words with [start, end) times, checked against the corpus line and in order.
verses :: [(Int, [T.Text])] -> Value -> Either String ()
verses corpus doc = do
  vs <- array =<< field "versiculos" doc
  duration <- int =<< field "duracao_ms" =<< field "faixa" doc
  rows <- forM vs $ \v -> do
    n <- int =<< field "v" v
    ws <- array =<< field "palavras" v
    triples <- forM ws $ \w -> do
      xs <- array w
      case xs of
        [a, b, c] -> (,,) <$> text a <*> int b <*> int c
        _ -> Left "palavra: [texto, início, fim]"
    expected <- maybe (Left ("versículo ausente no corpus: " ++ show n)) Right (lookup n corpus)
    unless ([w | (w, _, _) <- triples] == expected) (Left ("texto diverge do corpus em Gn 1," ++ show n))
    pure (n, triples, ())
  unless (map (\(n, _, _) -> n) rows == map fst corpus) (Left "capítulo incompleto")
  let times = concat [[(s, e) | (_, s, e) <- t] | (_, t, _) <- rows]
      ordered = and (zipWith (\(_, e1) (s2, _) -> e1 <= s2) times (drop 1 times))
  unless (all (\(s, e) -> 0 <= s && s < e && e <= duration) times && ordered) (Left "tempos fora de ordem ou da faixa")
  pure ()

-- Two tracks per chapter, in order.
pairs :: [a] -> [[a]]
pairs (a : b : rest) = [a, b] : pairs rest
pairs _ = []

-- Words of the isotopic translation, verse by verse, from its segments.
isotopic :: Value -> Either String [(Int, [T.Text])]
isotopic doc = do
  vs <- array =<< field "versiculos" doc
  forM vs $ \v -> do
    n <- int =<< field "v" v
    segments <- array =<< field "segmentos" v
    texts <- forM segments $ \s -> array s >>= \xs -> case xs of
      [_, t] -> text t
      _ -> Left "segmento: [posições, texto]"
    pure (n, T.words (T.unwords texts))

chapter :: Int -> Book -> [(Int, [T.Text])]
chapter n book = [(verseNumber v, map tokenSurface (verseTokens v)) | v <- bookVerses book, verseChapter v == n]

-- One chapter: its files checked against the corpus, its two tracks against their hashes.
data Chapter = Chapter { number :: Int, latinDoc :: Value, ptDoc :: Value, unitsDoc :: Value }

loadChapter :: Book -> FilePath -> Value -> IO Chapter
loadChapter vulgate experiment entry = do
  n <- either fail pure (int =<< field "capitulo" entry)
  dir <- either fail pure (text =<< field "pasta" entry)
  unless (T.all (`elem` ("abcdefghijklmnopqrstuvwxyz0123456789-" :: String)) dir) (fail "pasta inválida")
  let d = experiment </> T.unpack dir
      corpus = chapter n vulgate
  when (null corpus) (fail ("capítulo ausente do corpus: " ++ show n))
  latin <- either fail pure . parseJSON =<< T.readFile (d </> "latim.json")
  iso <- either fail pure . parseJSON =<< T.readFile (d </> "isotopica.json")
  isoWords <- either fail pure (isotopic iso)
  portuguese <- either fail pure . parseJSON =<< T.readFile (d </> "portugues.json")
  either fail pure (verses corpus latin)
  either fail pure (verses isoWords portuguese)
  -- Every Latin word has a non-empty list of Portuguese positions within its verse.
  either fail pure $ do
    la <- array =<< field "versiculos" latin
    pt <- array =<< field "versiculos" portuguese
    unless (length la == length pt) (Left "versículos diferentes")
    zipWithM_ (\l p -> do
        lw <- array =<< field "palavras" l
        pw <- array =<< field "palavras" p
        pares <- array =<< field "pares" p
        unless (length pares == length lw) (Left "pares: uma lista por palavra latina")
        forM_ pares $ \xs -> do
          ys <- array xs
          when (null ys) (Left "palavra latina sem correspondência")
          mapM_ (\x -> int x >>= \i -> unless (1 <= i && i <= length pw) (Left "par fora do versículo")) ys)
      la pt
  -- Breath units: per verse, ascending 1-based Latin positions starting at 1.
  units <- either fail pure . parseJSON =<< T.readFile (d </> "unidades.json")
  either fail pure $ do
    us <- array =<< field "versiculos" units
    unless (length us == length corpus) (Left "unidades: um registro por versículo")
    zipWithM_ (\u (v, ws) -> do
        n' <- int =<< field "v" u
        starts <- mapM int =<< array =<< field "inicios" u
        unless (n' == v && take 1 starts == [1] && and (zipWith (<) starts (drop 1 starts)) && all (<= length ws) starts)
          (Left ("unidades inválidas em " ++ show n ++ "," ++ show v)))
      us corpus
  pure (Chapter n latin portuguese units)

track :: FilePath -> Value -> IO (FilePath, B.ByteString)
track private doc = do
  name <- either fail pure (text =<< field "arquivo" =<< field "faixa" doc)
  digest <- either fail pure (text =<< field "sha256" =<< field "faixa" doc)
  unless (T.all (`elem` ("abcdefghijklmnopqrstuvwxyz0123456789-." :: String)) name) (fail "nome de faixa inválido")
  b <- B.readFile (private </> T.unpack name)
  unless (T.pack (sha256 b) == digest) (fail ("Faixa diferente: " ++ T.unpack name))
  pure (T.unpack name, b)

copyPublic :: FilePath -> FilePath -> IO ()
copyPublic out path = do
  link <- pathIsSymbolicLink path
  when link (fail ("Link inesperado: " ++ path))
  folder <- doesDirectoryExist path
  if folder then listDirectory path >>= mapM_ (copyPublic out . (path </>))
    else createDirectoryIfMissing True (out </> takeDirectory path) >> copyFile path (out </> path)

once :: T.Text -> T.Text -> T.Text -> IO T.Text
once marker replacement page = do
  unless (T.count marker page == 1) (fail ("Estrutura do leitor incompatível: " ++ T.unpack marker))
  pure (T.replace marker replacement page)

-- One roll per actual chapter, in catalogue order. Include headings and
-- bracketed words in the measure, exactly as in the reader's token inventory.
shelves :: Corpus -> Value
shelves (Corpus books) = Array (map shelf books)
  where
    num = Number . T.pack . show
    shelf book = Object [("id", String (bookId book)), ("title", String (bookTitle book)),
      ("rolls", Array [roll v vs | vs@(v:_) <- groupBy ((==) `on` verseChapter) (bookVerses book)])]
    roll v vs = Object [("chapter", num (verseChapter v)), ("first", num (verseNumber v)),
      ("verses", num (length vs)), ("words", num (sum (map (length . verseTokens) vs)))]

main :: IO ()
main = do
  setLocaleEncoding utf8
  hSetEncoding stdout utf8
  [input] <- getArgs
  (root, project, _) <- loadProject "."
  private <- canonicalizePath input
  let out = private </> "leitor"
      experiment = "pesquisa/audio-gn1"
      inside p = p == root || (T.pack root <> "/") `T.isPrefixOf` T.pack p
  when (inside private) (fail "Use uma pasta privada fora do projeto.")
  (corpus, _, _) <- importProjectCorpus root project
  vulgate <- case filter ((== "Genesis") . bookId) (corpusBooks corpus) of
    [book] -> pure book
    _ -> fail "Gênesis ausente no catálogo"
  list <- either fail pure . (array =<<) . parseJSON =<< T.readFile (experiment </> "capitulos.json")
  chapters <- mapM (loadChapter vulgate experiment) list
  page <- T.readFile "dist/haskell/index.html"
  files <- concat <$> mapM (\c -> mapM (track private) [latinDoc c, ptDoc c]) chapters
  createDirectory out -- never overwrite a previous assembly
  withCurrentDirectory "dist/haskell" $
    forM_ ["assets", "adendos", "estatisticas", "data", "licoes.html", "docs"] (copyPublic out)
  forM_ ["docs/INDICES.md", "docs/FREQUENCIA.md", "docs/GRAMATICA-ESTATISTICAS.md"
        ,"docs/BIBLIOTECA-GN-1-2.md", "docs/BIBLIOTECA-GN-1-3.md", "docs/BIBLIOTECA-MEDIEVAL.md"
        ,"docs/ETIMOLOGIA-GN-1-1-2.md", "docs/PROVENIENCIA.md", "corpus/vulgate"] (copyPublic out)
  createDirectory (out </> "escuta")
  forM_ files $ \(name, b) -> B.writeFile (out </> "escuta" </> name) b
  -- Version the images inside the stylesheet before hashing the stylesheet itself.
  forM_ ["escuta.js", "estante.js", "velino.jpg", "nogueira.jpg", "rolos.png"] $ \name -> copyFile (experiment </> name) (out </> "escuta" </> name)
  grainHash <- sha256 <$> B.readFile (out </> "escuta/velino.jpg")
  woodHash <- sha256 <$> B.readFile (out </> "escuta/nogueira.jpg")
  rollsHash <- sha256 <$> B.readFile (out </> "escuta/rolos.png")
  styles <- mapM (T.readFile . (experiment </>)) ["escuta.css", "estante.css"]
  css <- once "velino.jpg" ("velino.jpg?v=" <> T.pack grainHash) (T.unlines styles)
    >>= once "nogueira.jpg" ("nogueira.jpg?v=" <> T.pack woodHash)
    >>= once "rolos.png" ("rolos.png?v=" <> T.pack rollsHash)
  T.writeFile (out </> "escuta/escuta.css") css
  jsHash <- sha256 <$> B.readFile (out </> "escuta/escuta.js")
  shelfHash <- sha256 <$> B.readFile (out </> "escuta/estante.js")
  cssHash <- sha256 <$> B.readFile (out </> "escuta/escuta.css")
  let tab = "data-view=\"reader\">Ler</button>\n  <button id=\"tab-listen\" role=\"tab\" aria-selected=\"false\" aria-controls=\"view-listen\" data-view=\"listen\" tabindex=\"-1\">Ouvir</button>"
      section = "<section id=\"view-listen\" role=\"tabpanel\" aria-labelledby=\"tab-listen\" hidden><div id=\"ouvir\"></div></section>\n  <section id=\"view-review\""
      fallback = "<main>\n<noscript><p>Ouvir Gênesis: " <> T.intercalate " · " [ "capítulo " <> T.pack (show (number c)) <> " <a href=\"escuta/" <> T.pack la <> "\">em latim</a>, <a href=\"escuta/" <> T.pack pt <> "\">em português</a>" | (c, [(la, _), (pt, _)]) <- zip chapters (pairs files) ] <> "</p></noscript>"
      style = "<link rel=\"stylesheet\" href=\"escuta/escuta.css?v=" <> T.pack cssHash <> "\">\n</head>"
      payload = Array [ Object [("capitulo", Number (T.pack (show (number c)))), ("latim", latinDoc c), ("portugues", ptDoc c), ("unidades", unitsDoc c)] | c <- chapters ]
      script = "<script id=\"escuta-capitulos\" type=\"application/json\">" <> jsJSON payload <> "</script>\n"
        <> "<script id=\"estante-livros\" type=\"application/json\">" <> jsJSON (shelves corpus) <> "</script>\n"
        <> "<script src=\"escuta/escuta.js?v=" <> T.pack jsHash <> "\" defer></script>\n"
        <> "<script src=\"escuta/estante.js?v=" <> T.pack shelfHash <> "\" defer></script>\n</body>"
  result <- once "data-view=\"reader\">Ler</button>" tab page
    >>= once "<section id=\"view-review\"" section
    >>= once "<main>" fallback
    >>= once "</head>" style
    >>= once "</body>" script
  T.writeFile (out </> "index.html") result
  putStrLn (out </> "index.html")
