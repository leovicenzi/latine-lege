# Unicode analítico — versão fixa 15.0.0

Esta camada migra operações reais para Haskell, sem Python, rede ou pacotes
Hackage na execução. Usa apenas `base`, `text` e `containers`, fornecidos pelo
GHC. Não usa `Data.Char.toLower`, classificação Unicode do GHC, `Text.toLower`
ou uma tabela restrita aos caracteres do corpus. O texto editorial/original
não é reescrito: os resultados são chaves analíticas.

## API e contrato

Módulo `LatineLege.Build.Unicode`:

```haskell
lowerText       :: Text -> Text
normalize       :: Text -> Text
wordsNormalized :: Text -> [Text]
unicodeVersion  :: Text           -- "15.0.0"
canonicalNFD    :: Text -> Text   -- adicional para testes UAX #15
```

* `lowerText`: lowercase Unicode completo, padrão e independente de idioma,
  equivalente ao `str.lower()` de Python 3.12 (Unicode 15.0.0). Inclui a
  expansão de U+0130 em `i` + U+0307 e a condição `Final_Sigma`, avaliada no
  texto **original** com as propriedades `Cased` e `Case_Ignorable` completas.
  Uma posição com ambas as propriedades é ignorada na busca de contexto.
  Não aplica regras turcas/lituanas, casefold, NFC/NFD ou expansão de æ/œ.
* `canonicalNFD`: decomposição canônica recursiva; Hangul algorítmico;
  reordenação estável por Canonical_Combining_Class, sem atravessar classes
  zero. A reordenação inclui Mc/Me, não apenas Mn. Sem NFKD.
* `normalize`: `lowerText`, NFD, remoção **somente** de General_Category=Mn,
  expansão de `æ`/`œ` para `ae`/`oe`, nesta ordem. Mc e Me sobrevivem.
* `wordsNormalized`: sequências máximas de caracteres L*, Nl ou No depois
  de `normalize`. Equivale a `re.findall(r'[^\W\d_]+', normalize(text))`:
  Python inclui números não decimais em `\w`; `\d` exclui apenas Nd.
* Caracteres não atribuídos no Unicode 15.0.0 ficam idênticos e não são
  palavras. Uso privado, controles e não-caracteres também não são palavras.
  A API `Text` opera sobre valores escalares Unicode; substitutos isolados
  U+D800–U+DFFF não são um domínio de entrada suportado por `Text` (ao contrário
  de strings Python que podem conter substitutos). Não se promete equivalência
  para essas strings Python inválidas como texto Unicode escalar.

Índice 2 deve chamar **somente `lowerText`**, nunca `normalize`. Índice 3 e
frequências normalizadas podem usar `normalize` conforme seu contrato próprio.
Esta camada não modifica o extrator gráfico/exato em `Corpus`.

## Dados gerados, proveniência e licença

`core/build-src/LatineLege/Build/UnicodeTables.hs` é **dado gerado**, não análise
filológica nem código escrito à mão. Contém mapas completos de minúsculas,
decomposições canônicas, classes combinantes e intervalos de Mn, palavras,
Cased e Case_Ignorable. São 113.015 bytes de fonte Haskell, sem tabelas de
compatibilidade desnecessárias. Os intervalos incluem as expansões First/Last
do UnicodeData (incluindo ideogramas fora do BMP).

Fontes oficiais obtidas em desenvolvimento em 2026-12-12 UTC:

* <https://www.unicode.org/Public/zipped/15.0.0/UCD.zip>
* Documentação da versão: <https://www.unicode.org/versions/Unicode15.0.0/>
* UAX #15: <https://www.unicode.org/reports/tr15/>
* UAX #44: <https://www.unicode.org/reports/tr44/>

O arquivo `UCD-15.0.0-ReadMe.txt` preserva o aviso original de 2022.
`UNICODE-LICENSE-V3.txt` preserva **sem alteração** a licença disponível em
<https://www.unicode.org/license.txt> na consulta (copyright 1991–2026).
Não é apresentada como cópia histórica da licença de 2022. Os avisos e licença
acompanham os dados derivados nesta documentação; não se atribui essa licença
ao projeto inteiro, ao corpus, nem ao código próprio. A escolha de uma licença
geral do projeto continua fora deste trabalho.

SHA-256 dos bytes efetivamente consultados:

| Arquivo | SHA-256 |
|---|---|
| UCD.zip | `5fbde400f3e687d25cc9b0a8d30d7619e76cb2f4c3e85ba9df8ec1312cb6718c` |
| UnicodeData.txt | `806e9aed65037197f1ec85e12be6e8cd870fc5608b4de0fffd990f689f376a73` |
| SpecialCasing.txt | `78b29c64b5840d25c11a9f31b665ee551b8a499eca6c70d770fcad7dd710f494` |
| DerivedCoreProperties.txt | `d367290bc0867e6b484c68370530bdd1a08b6b32404601b8c7accaf83e05628d` |
| NormalizationTest.txt | `fb9ac8cc154a80cad6caac9897af55a4e75176af6f4e2bb6edc2bf8b1d57f326` |
| licença consultada | `e7a93b009565cfce55919a381437ac4db883e9da2126fa28b91d12732bc53d96` |

## Reprodução em desenvolvimento

`GenerateTables.hs` é **somente uma ferramenta de desenvolvimento**, compilada
diretamente como `Main`, sem registro nos módulos de produção. Usa somente os
pacotes boot listados abaixo e reutiliza `LatineLege.Build.Hash.sha256`. Interpreta
os três arquivos oficiais fixados, valida **todos** os SHA-256 e decodifica UTF-8
estritamente antes de emitir qualquer byte. Não depende do perfil Unicode do
GHC, da codificação do locale, de Python, de Cabal ou de rede em execução. Os
hashes fixam a versão 15.0.0; não precisa de um quarto arquivo `ReadMe.txt` para
identificá-la. O construtor Haskell nunca chama o gerador. O ZIP e os vetores
extensos não precisam ser distribuídos, somente as tabelas necessárias.

A única interface é `generate-unicode ROOT_UCD`: a saída é UTF-8 explícito em
stdout, sem logs misturados e sem argumento de destino. O programa não abre
arquivos para escrita; portanto não oferece um destino que possa sobrescrever
uma entrada ou seu alias. **O redirecionamento do shell é responsabilidade de
quem executa**: nunca redirecione para um arquivo UCD nem para um symlink/hardlink
dele (o shell o truncaria antes de iniciar o programa). Gere primeiro em um
arquivo temporário separado, como abaixo, e só depois copie para a tabela.

A saída é determinística, ordenada numericamente e independente do locale.
O gerador foi comparado byte a byte com a tabela de desenvolvimento anterior;
depois atualizou-se apenas o nome do gerador no cabeçalho, regenerando a tabela.
Os dados permanecem idênticos. SHA-256 atual dos 113.015 bytes:
`d2ce7c83cc4b88f9e2e76c7600b9b39b221ef1d208935d1793562f8f7a1aa390`.
O gerador Python de desenvolvimento foi removido após a prova de paridade.
`verify_python.py` permanece intencionalmente um oráculo independente de testes,
não parte da regeneração.

```sh
curl -fL https://www.unicode.org/Public/zipped/15.0.0/UCD.zip -o /tmp/UCD15.zip
mkdir -p /tmp/UCD15
unzip -q /tmp/UCD15.zip -d /tmp/UCD15
ghc -O1 -Wall -Werror -hide-all-packages -no-user-package-db \
  -package base -package text -package containers -package bytestring \
  -package directory -package filepath -icore/build-src \
  -outputdir /tmp/unicode-generator-build docs/unicode/GenerateTables.hs \
  -o /tmp/generate-unicode
# mktemp cria um arquivo novo, separado de qualquer entrada UCD.
table_tmp=$(mktemp /tmp/UnicodeTables.XXXXXX)
/tmp/generate-unicode /tmp/UCD15 > "$table_tmp" && \
  cmp "$table_tmp" core/build-src/LatineLege/Build/UnicodeTables.hs
# Para regenerar explicitamente depois de conferir:
# cp "$table_tmp" core/build-src/LatineLege/Build/UnicodeTables.hs
rm "$table_tmp"

# Probe opcional: compilação só com pacotes boot, sem Cabal/rede/Python.
ghc -O1 -Wall -Werror -hide-all-packages -no-user-package-db \
  -package base -package text -package containers -icore/build-src \
  -outputdir /tmp/unicode-probe-build docs/unicode/UnicodeProbe.hs \
  -o /tmp/unicode-probe
python3 docs/unicode/verify_python.py /tmp/unicode-probe --sweep
python3 docs/unicode/verify_python.py /tmp/unicode-probe
```

`UnicodeTest(runUnicodeTests)` executa regressões sem arquivos externos.
Quando `LATINE_LEGE_NORMALIZATION_TEST=/tmp/UCD15/NormalizationTest.txt` está
presente, também valida a versão do arquivo e todas as cinco igualdades NFD de
cada linha oficial. Não exige arquivos UCD na execução normal do construtor.

## Evidência obtida e limites

Ambiente local inicialmente executado: GHC 9.14.1, Python **3.9.6 / Unicode 13.0.0**. Python 3.12 não estava instalado localmente.

Depois, o [CI 48981238779](https://github.com/leovicenzi/latine-lege/actions/runs/48981238779) executou efetivamente **Python 3.12.16 / Unicode 15.0.0**: 1.112.064 valores escalares e 55.809 strings (35.809 versículos + 20.000 casos contextuais), com **zero diferenças**, sem exceções de versão.

* Compilação de implementação, tabelas, testes e probe com `-Wall -Werror`,
  `-hide-all-packages`, DB do usuário desativado e apenas base/text/containers:
  passou.
* UnicodeTest: regressões de lowercase versus casefold, sigma e propriedades
  sobrepostas, expansão, decomposição, estabilidade de empates, Hangul, Mn/Mc/Me,
  números Nl/No/Nd, caracteres suplementares e novos/não atribuídos: passou.
* Unicode 15 `NormalizationTest.txt`: **19.074 linhas × 5 = 95.370 verificações
  NFD** passaram, incluindo decomposição e ordenação canônica.
* Sweep de **1.112.064 valores escalares** contra Python local: NFD idêntico
  em todos; diferenças lowercase=40, normalize=188, words=4.883. Destas,
  40/187/4.883 respectivamente são caracteres não atribuídos no Unicode 13.
  A diferença restante é **U+1734 HANUNOO SIGN PAMUDPOD**, categoria Mn no
  Unicode 13 e Mc com CCC=9 no Unicode 15: o novo normalizador corretamente
  o preserva. O primeiro sweep sinalizou essa divergência antes de ela ser
  explicitamente registrada; não foi corrigida alterando a política Unicode 15.
* **35.809 textos de versículo, todos os 73 livros**, mais **20.000 strings
  contextuais pseudoaleatórias** com seed fixa: lower, NFD, normalize e palavras
  coincidem integralmente com o Python local. Não há divergências de versão
  no corpus atual.

O sweep com Python 13 separa diferenças de versão; ele sozinho não valida
caracteres que esse oráculo ainda não conhece. Esses caracteres derivam dos
arquivos oficiais 15 fixados, e a normalização também é confrontada com os
vetores oficiais 15. O probe passou também no Python 3.12 em CI, que não admite diferenças de versão; continua registrado no workflow para regressões. Não foi necessário fallback parcial.
Testes técnicos não certificam etimologia, lematização ou revisão filológica.
