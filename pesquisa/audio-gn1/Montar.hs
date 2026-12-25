{-# LANGUAGE OverloadedStrings #-}
-- A private variant of the built reader, never an input to the main site.
import Control.Monad (forM_, unless, when)
import qualified Data.ByteString as B
import qualified Data.Text as T
import qualified Data.Text.IO as T
import LatineLege.Build.Hash (sha256)
import LatineLege.JSON.Value (Value (..), parseJSON, jsJSON)
import System.Directory
import System.Environment (getArgs)
import System.FilePath ((</>), takeDirectory)
import System.IO (hSetEncoding, stdout, utf8)
import GHC.IO.Encoding (setLocaleEncoding)

-- The synchronization is specific to these exact PCM presentations, not just
-- to the passage, duration, provider or voice. Never substitute another take.
-- The Genesis track is declared (name and hash) inside alinhamento.json.
recordings :: [(FilePath, String)]
recordings =
  [("original.wav", "643db46ec04597afcc7536958075c590800c163c817322b86ea3f1a90edb3533")
  ,("k.wav", "3d4ce3749dcac39f26377c61feada6c5af13742f1e93d2396f8d8e08cd75ad4c")]

declaredTrack :: Value -> Either String (FilePath, String)
declaredTrack (Object fields)
  | Just (Object audio) <- lookup "audio" fields
  , Just (String name) <- lookup "arquivo" audio
  , Just (String digest) <- lookup "sha256" audio
  , Just (Array _) <- lookup "oracoes" fields
  , T.all (\c -> c `elem` ("abcdefghijklmnopqrstuvwxyz0123456789-." :: String)) name
  , T.length digest == 64
  = Right (T.unpack name, T.unpack digest)
declaredTrack _ = Left "alinhamento.json sem faixa declarada"

copyPublic :: FilePath -> FilePath -> IO ()
copyPublic out path = do
  link <- pathIsSymbolicLink path
  when link (fail ("Link inesperado: " ++ path))
  folder <- doesDirectoryExist path
  if folder then listDirectory path >>= mapM_ (copyPublic out . (path </>))
    else do
      createDirectoryIfMissing True (out </> takeDirectory path)
      copyFile path (out </> path)

main :: IO ()
main = do
  setLocaleEncoding utf8
  hSetEncoding stdout utf8
  [input] <- getArgs
  root <- canonicalizePath "."
  private <- canonicalizePath input
  let out = private </> "leitor"
      experiment = "pesquisa/audio-gn1"
  when (root == private || (T.pack root <> "/") `T.isPrefixOf` T.pack private)
    (fail "Use uma pasta privada fora do projeto.")
  page <- T.readFile "dist/haskell/index.html"
  unless (all (\s -> T.count s page == 1) ["</body>", "</head>", "<main>", "id=\"chapter-guide\""])
    (fail "Estrutura do leitor incompatível.")
  alignment <- either fail pure . parseJSON =<< T.readFile (experiment </> "alinhamento.json")
  track <- either fail pure (declaredTrack alignment)
  files <- mapM (\(name,digest) -> do
      b <- B.readFile (private </> name)
      unless (sha256 b == digest) (fail ("Tomada diferente: " ++ name))
      pure (name,b)) (track : recordings)
  createDirectory out -- never overwrite a previous assembly
  withCurrentDirectory "dist/haskell" $
    forM_ ["assets", "adendos", "estatisticas", "data", "licoes.html", "docs"] (copyPublic out)
  forM_ ["docs/INDICES.md", "docs/FREQUENCIA.md", "docs/GRAMATICA-ESTATISTICAS.md"
        ,"docs/BIBLIOTECA-GN-1-2.md", "docs/BIBLIOTECA-GN-1-3.md", "docs/BIBLIOTECA-MEDIEVAL.md"
        ,"docs/ETIMOLOGIA-GN-1-1-2.md", "docs/PROVENIENCIA.md", "corpus/vulgate"] (copyPublic out)
  createDirectory (out </> "escuta")
  forM_ files $ \(name,b) -> B.writeFile (out </> "escuta" </> name) b
  forM_ ["escuta.js","escuta.css"] $ \name -> copyFile (experiment </> name) (out </> "escuta" </> name)
  let style = "<link rel=\"stylesheet\" href=\"escuta/escuta.css\">\n</head>"
      script = "<script id=\"escuta-dados\" type=\"application/json\">" <> jsJSON alignment
        <> "</script>\n<script src=\"escuta/escuta.js\" defer></script>\n</body>"
      fallback = "<main>\n<noscript><p>Ouvir Gn 1,1–8 em latim · sem realce sincronizado</p><audio controls preload=\"none\" style=\"max-width:100%\" src=\"escuta/" <> T.pack (fst track) <> "\"></audio></noscript>"
  T.writeFile (out </> "index.html") $ T.replace "<main>" fallback $
    T.replace "</body>" script (T.replace "</head>" style page)
  putStrLn (out </> "index.html")
