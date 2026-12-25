{-# LANGUAGE OverloadedStrings #-}
-- A private variant of the built reader, never an input to the main site.
import Control.Monad (forM_, unless, when)
import qualified Data.ByteString as B
import qualified Data.Text as T
import qualified Data.Text.IO as T
import LatineLege.Build.Hash (sha256)
import System.Directory
import System.Environment (getArgs)
import System.FilePath ((</>), takeDirectory)
import System.IO (hSetEncoding, stdout, utf8)
import GHC.IO.Encoding (setLocaleEncoding)

-- The synchronization is specific to these exact PCM presentations, not just
-- to the passage, duration, provider or voice. Never substitute another take.
recordings :: [(FilePath, String)]
recordings =
  [("genesis.wav", "8c503a3d8ff731d09491dc40a52a3a321869dc3b87df9ea2f0fa666b5068008e")
  ,("original.wav", "643db46ec04597afcc7536958075c590800c163c817322b86ea3f1a90edb3533")
  ,("k.wav", "3d4ce3749dcac39f26377c61feada6c5af13742f1e93d2396f8d8e08cd75ad4c")
  ,("ch.wav", "6e841a434a1ca15dc3c50d0e370386b987f510063e00a6bad6b785b7c537f01b")]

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
  files <- mapM (\(name,digest) -> do
      b <- B.readFile (private </> name)
      unless (sha256 b == digest) (fail ("Tomada diferente: " ++ name))
      pure (name,b)) recordings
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
      script = "<script src=\"escuta/escuta.js\" defer></script>\n</body>"
      fallback = "<main>\n<noscript><p>Ouvir Gn 1,1–3 em latim · sem realce sincronizado</p><audio controls preload=\"none\" style=\"max-width:100%\" src=\"escuta/genesis.wav\"></audio></noscript>"
  T.writeFile (out </> "index.html") $ T.replace "<main>" fallback $
    T.replace "</body>" script (T.replace "</head>" style page)
  putStrLn (out </> "index.html")
