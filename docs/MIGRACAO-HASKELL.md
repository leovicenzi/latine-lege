# Migração Haskell — primeira etapa executável

## Objetivo e estado

Separar fonte textual/documental, anotações editoriais, cálculos e distribuição. Haskell passa a importar e organizar as entradas, validar as relações, calcular e gerar o material do usuário. A migração é incremental e não altera a grafia do corpus, não amplia lições sem revisão e não republica o atlas.

Esta etapa não é apenas um desenho: há um construtor independente, testes de paridade e integração de publicação. Entretanto, **Python ainda é necessário para construir as partes não migradas**.

## Fluxo implementado

```text
corpus/vulgate/*.txt           editorial/projeto.json
    transcrição               editorial/livros.tsv
                              editorial/leituras.json
                              editorial/licoes/*.json
           \                    /
            \                  /
           importação/validação Haskell
                       |
             corpus e editoriais tipados
                       |
           contagem exata / geração estática
                       |
                  dist/haskell/
         calculados + dados JS/JSON + lições
                       |
           prova de paridade e whitelist
                       |
            integração no site do Pages
```

JS/CSS e templates são fontes de apresentação, não evidência linguística. O construtor atual copia o CSS existente; o JS de interação permanece JavaScript. O usuário do site não precisa de Haskell, Python, pacotes ou rede adicional.

As lições/anotações foram **movidas**, não duplicadas, de `data/licoes/` e `data/leituras.json` para `editorial/`. O catálogo TSV foi extraído do catálogo existente. O texto dos 73 livros não foi movido nem alterado. A classificação textual é `digital_transcription`, não “autógrafo”. Veja [camadas e itens ainda legados](../editorial/README.md).

## Código

A biblioteca interna `static-build`, em `core/build-src/LatineLege/Build/`, contém:

| Módulo | Função |
|---|---|
| `Corpus` | TSV, segmentação gráfica, posições 1-based, colchetes, frequências e primeiras ocorrências |
| `Editorial` | Records para projeto, lições, glosas, perguntas e anotações; validação cruzada com o texto |
| `JSON` | Parser/encoder local estrito, Unicode sem normalização, chaves duplicadas rejeitadas, números sem conversão para ponto flutuante |
| `Hash` | SHA-256 local sobre bytes, para manifestos reproduzíveis |
| `Render` | Catálogo, payloads de livros, relatório exato e lições HTML |
| `Pipeline` | Bordas de IO, camadas, validação, manifesto, verificação e escrita |

`core/build-app/Main.hs` fornece `latine-lege-build`. Importação, validação e cálculos são puros onde possível; leitura/escrita de arquivos fica na borda. Datas e relações da pesquisa etimológica anterior continuam em `core/src/`, separadas deste módulo de construção.

## Dependências: decisão explícita

O novo construtor utiliza **somente pacotes fornecidos com GHC**: `base`, `text`, `containers`, `bytestring`, `directory`, `filepath`. Não são “zero bibliotecas”: são as bibliotecas de base da instalação do compilador. Não usa Aeson, parsers externos, bibliotecas Unicode adicionais, shell de hash, Python, backend, Cabal ou rede na execução.

O script de compilação usa `-hide-all-packages`, desabilita o package DB do usuário e expõe apenas esses pacotes. É possível compilar sem índice Hackage ou pacotes baixados. Instalar o próprio GHC no ambiente de desenvolvimento/CI pode exigir rede.

JSON e SHA-256 foram integrados ao código com testes. O parser JSON aceita até 128 níveis de containers, verifica a entrada completa, escapes/surrogates e duplicatas de chaves decodificadas; o encoder pressupõe valores internos válidos e não é uma implementação certificada de RFC 8785. SHA-256 é usado para identificar bytes, não como autenticação ou prova de verdade; não se reivindica auditoria criptográfica de segurança. O número de bytes de entrada não tem quota fixa adicional.

**O núcleo documental anterior ainda usa Aeson.** Esta dependência não foi removida precipitadamente: ela permanece isolada do novo construtor, até migrarmos seu contrato e validações com a mesma cobertura. Não foi incorporado código-fonte de terceiros nem escolhida uma licença em nome do responsável.

## Executar sem Cabal/Python

Da raiz, com GHC 9.14.1:

```sh
sh scripts/construir_haskell.sh test
sh scripts/construir_haskell.sh build
sh scripts/construir_haskell.sh check
sh scripts/construir_haskell.sh verify-legacy
```

O script pode ser chamado de outra pasta: por padrão identifica a raiz do projeto pelo seu próprio caminho. Argumentos opcionais são `COMANDO ROOT OUTPUT`. Artefatos compilados ficam em `core/dist-build/`; saídas de conteúdo em `dist/haskell/`; ambos ignorados pelo Git. A biblioteca/executável também foram registrados no Cabal existente por conveniência, mas Cabal não é necessário para este caminho.

Para executar o binário já compilado, sem sequer recompilar:

```sh
core/dist-build/latine-lege-build build . dist/haskell
core/dist-build/latine-lege-build check . dist/haskell
core/dist-build/latine-lege-build verify-legacy .
```

`check` no binário não cria diretórios nem altera saídas ou mtimes. O script pode compilar/atualizar os artefatos do compilador antes de executar a verificação. A escrita só é permitida dentro de subdiretórios de `dist/`, com preflight de rotas/symlinks; arquivos são substituídos individualmente por rename. Não há transação atômica do diretório inteiro nem sandbox contra alterações concorrentes maliciosas no filesystem. Não se apagam arquivos desconhecidos do diretório de saída; a publicação usa somente a whitelist/manifesto da execução atual.

## O que foi conferido

- **73 livros, 1.334 capítulos, 35.809 versículos, 612.431 tokens**.
- **51.272 formas gráficas exatas, 24.942 hapax, 479 tokens entre colchetes**.
- Frequência exata de et: **44.453**.
- Preservação de cada posição, superfície, ligatura, caixa, marca combinante e leitura entre colchetes.
- Todas as frequências e primeiras posições gráficas comparadas com implementação Python independente nos testes de integração.
- As sete lições HTML são **idênticas em bytes** às anteriores, inclusive as citações breves e a revelação nativa das respostas.
- Catálogo e todos os 73 payloads de livros são **equivalentes em conteúdo JSON**; ordenação de chaves e formatação podem diferir.
- Hashes dos arquivos de entrada/saída conferidos independentemente por `hashlib` nos testes.
- Unicode/escapes/números/duplicatas/profundidade JSON; SHA-256 com vetores conhecidos, incluindo um milhão de letras a.
- Rejeição de TSV inconsistente, endereços repetidos, colchetes que atravessam versículos, anotações divergentes, UTF-8 inválido e saídas que poderiam sobrescrever entradas.
- Determinismo, `check` sem escrita e proteção contra aliases por symlink testados.

Esses testes verificam integridade e equivalência técnica, não interpretação filológica ou eficácia de aprendizagem. O corpus inclui notas/títulos/prólogo entre colchetes; fora deles não significa edição criticamente depurada.

### Paridade em desenvolvimento/CI

```sh
LATINE_LEGE_BUILD="$PWD/core/dist-build/latine-lege-build" \
  python3 -m unittest discover -s tests -p test_haskell_build.py -v
```

Python aparece **como oráculo de teste e construtor legado**, não como subprocesso ou dependência do novo programa. O workflow Haskell tem um job separado sem atualização de pacotes. No workflow Pages:

1. confere-se o legado e constroem-se as saídas novas;
2. verifica-se a paridade e os hashes;
3. navegação/gramática/diagramação são testadas com payloads Haskell;
4. `licoes.html`, catálogo, 73 livros e CSS são empacotados a partir da saída Haskell;
5. o relatório exato e o manifesto entram em `calculados/`;
6. o resto do site continua vindo dos geradores anteriores.

`editorial/`, `core/`, artefatos de compilação e o atlas não entram no pacote. URLs existentes do leitor, das lições e dos livros são preservadas.

## O que ainda falta migrar

- NFD/remoção de marcas, comparação minúscula e índices normalizados/provisórios. **Não** se substituiu silenciosamente `str.lower` por `toLower`: as políticas Unicode precisam equivalência explícita.
- Rankings/progressão do percurso anotado, contagens flexionais e painéis gramaticais.
- Bibliotecas históricas, etimologias renderizadas e página principal.
- Parte editorial ainda em `data/` e records/documentos ainda representados por JSON validado no núcleo anterior.
- Remoção dos geradores Python depois de seus consumidores também migrarem.

Próxima sequência: fixar a política de normalização com dados Unicode versionados e testes; portar frequências do percurso/índices e inventários; depois renderizadores de gramática/bibliotecas e composição integral do site. Não importar tabelas enormes ou dependências sem avaliar o que o corpus e os contratos realmente exigem. Casos fora do domínio implementado devem ser explicitamente rejeitados ou tratados, nunca normalizados por aproximação.
