# Piloto 2 — Whitaker e Collatinus no mesmo recorte

Execução de pesquisa em 2026-12-16 UTC. Mesma [referência congelada](PILOTO.md): 91 ocorrências de Gn 1,1–7 e seis contrastes dirigidos. Os fornecedores receberam as mesmas **64 chaves** normalizadas (59 no recorte, cinco chaves extras para os seis contrastes), uma vez por perfil. Expandimos as respostas de volta por endereço para contar ocorrências. A preparação usa o tokenizador e a política Unicode do leitor; nenhum fornecedor recebeu o contexto nem tomou decisão editorial. Variantes em `i/j` e `u/v` não são trocadas pelo pré-processador. Não é um teste de leitura em contexto, de cobertura da Vulgata inteira ou de qualidade da morfologia.

## Harmonização sem apagar homógrafos

- O [comparador](Comparar.hs) conserva as chaves de Collatinus e o cabeçalho lexical com código de Whitaker. As quantidades vocálicas são removidas **só para comparar o rótulo**, não para estabelecer identidade. Uma entrada sem rótulo recuperável continua registrada como entrada; não vira automaticamente o lema esperado. Não contamos as linhas de flexões como entradas lexicais.
- O confronto direto verifica rótulos. Nos contrastes, `os` de osso e de boca exigem chaves ou assinaturas diferentes; `princeps` e `creator` exigem a entrada nominal. Na preposição relacional `a` e na entrada `quod` conjuncional do recorte, um rótulo homógrafo de outra classe não basta. Este não é um alinhamento completo de POS/lexemas para todos os rótulos locais.
- A segunda coluna de recuperação aceita **duas remissões restritas a este piloto** em Words: `ab` preposição com ablativo → rótulo editorial `a` (dois tokens); `tenebra` substantivo → `tenebrae` no recorte (três tokens, mesma entrada paradigmática usada para as formas plurais). Não se fundem os identificadores do fornecedor.
- Em Words, as duas ocorrências de `quæ` têm análise pronominal, mas o formato agrupa glosas sem um lema explícito recuperável para a comparação. Ficaram **sem alvo mapeado**, não “sem análise”. Não inferimos identidade a partir das glosas.
- Para `facta` em Gn 1,3, Collatinus oferece `fio`, não `facio`; a extensão acrescenta outras análises, mas não recupera o rótulo editorial. Registramos a divergência (possível diferença de tratamento do sistema `facio`/`fio`) sem declarar erro filológico ou equivalência global. Em `factum`/`factúmque`, o próprio Collatinus inclui ambos os verbos.

## Resultados

| Recorte e perfil | Ocorrências | Nenhuma entrada | Uma entrada | Várias entradas | Alvo direto | Após remissões |
|---|---:|---:|---:|---:|---:|---:|
| Gn 1,1–7 · Whitaker | 91 | 0 | 60 | 31 | 84 | **89** |
| Gn 1,1–7 · Collatinus base | 91 | 1 | 68 | 22 | 89 | **89** |
| Gn 1,1–7 · Collatinus com extensão | 91 | 0 | 63 | 28 | 90 | **90** |
| Contrastes · Whitaker | 6 | 0 | 1 | 5 | 6 | 6 |
| Contrastes · Collatinus base | 6 | 0 | 2 | 4 | 6 | 6 |
| Contrastes · Collatinus com extensão | 6 | 0 | 1 | 5 | 6 | 6 |

A extensão de Collatinus recuperou `abyssus` para `abýssi`, sem resultado na base, mas também aumentou as ocorrências com várias entradas. Whitaker já recuperava `abyssus` e oferece `facio` para `facta`; Collatinus rotula `qui` nas duas ocorrências de `quæ`. **Pelo menos um perfil recupera o alvo nas 91 ocorrências**, sem que isso resolva qual candidato escolher. Esse número é uma união de *acertos de recuperação*, não uma contagem de identidades fundidas nem um novo índice de lemas. A contagem de entradas reportadas é específica do formato e da estrutura de cada fornecedor; não mede o total de leituras possíveis. Uma diferença de uma ocorrência neste recorte não sustenta escolher um vencedor.

## Reprodução local

Use os checkouts fixados na [triagem](RECURSOS.md), fora do repositório do leitor. Ambiente usado: contêiner Debian Bookworm ARM64, base `debian:bookworm-slim@sha256:e67eeead736ff7bbe258ef088bff683635c561b1fcfefad0806c1df4ab49ce0e`. Para Words, o mesmo ambiente do [piloto inicial](PILOTO.md). Para Collatinus, `g++` `4:12.2.0-3`, Make `4.3-4.1` e `qtbase5-dev` `5.15.8+dfsg-11+deb12u3`. Instalação/build de pesquisa separados; consultas executadas sem rede. O adaptador usa QtCore e `LemCore::lemmatiseM(chave, false)` (não início de frase), com e sem a opção de extensão; não executa o tagger. `bin/data/lem_ext.la` veio do checkout e tem SHA-256 `565c731af4d90731b539a3a9aa4beeeed6ef9396a75264f41ee9c8dacbd8c21e`; cabeçalho GPL v2 ou posterior. Esse cabeçalho não é autorização para redistribuir todos os dados do projeto.

Na raiz do leitor, com `DIR` apontando para um diretório de trabalho externo já criado:

```sh
runghc -Wall -Werror -icore/build-src -icore/json-src \
  pesquisa/agrupamentos-lexicais/Piloto.hs --referencia > "$DIR/referencia.tsv"
tail -n +2 "$DIR/referencia.tsv" | cut -f6 | LC_ALL=C sort -u > "$DIR/chaves.txt"
```

No ambiente de Words (diretório atual na raiz do checkout compilado; `DIR` gravável), usar modo arquivo para evitar a paginação interativa:

```sh
while IFS= read -r key; do
  printf '%s\n' "$key" > "$DIR/word.in"
  ./bin/words "$DIR/word.in" "$DIR/word.out" >/dev/null || exit 1
  printf '=== %s ===\n' "$key"
  tr -d '\r' < "$DIR/word.out"
done < "$DIR/chaves.txt" > "$DIR/ww-todos.txt"
```

No ambiente de Collatinus, `COLL` e `PROBE` são caminhos absolutos para o checkout externo e para o diretório deste estudo, respectivamente. Executar em diretório de compilação separado:

```sh
qmake "$PROBE/sonda-collatinus.pro" "COLL_SRC=$COLL/src"
make -j2
./coll-sonda "$COLL/bin/data" < "$DIR/chaves.txt" > "$DIR/coll-todos.txt"
./coll-sonda "$COLL/bin/data" --extensao < "$DIR/chaves.txt" > "$DIR/coll-ext-todos.txt"
```

Na raiz do leitor:

```sh
runghc -Wall -Werror -icore/build-src pesquisa/agrupamentos-lexicais/Comparar.hs \
  "$DIR/referencia.tsv" "$DIR/ww-todos.txt" "$DIR/coll-todos.txt" "$DIR/coll-ext-todos.txt"
```

| Bytes da execução registrada, não redistribuídos como dados importados | SHA-256 |
|---|---|
| `referencia.tsv` | `c1aa0d60ed62ee2f7bacc574ecd12cb85d4c3271f5a8d997275f8857a4e2efb5` |
| `chaves.txt` | `75a29c51d4de3d2c0ebba9c51748c560d2d513a25b4c19ce3d9cb7c414ff26f1` |
| `ww-todos.txt` | `045f28cd8856dd4a685eeba88e813a1edc8e2cec1f9866bbf302e5348d874866` |
| `coll-todos.txt` | `8ff174849eef577d1050f74adcc17c891e2669ac8becf658a4e9df503e977317` |
| `coll-ext-todos.txt` | `eee8bf4f8313fedcb78ea03a3fc23330a4ffed6ab00eb18959c5244082e49291` |

## Decisão

Os analisadores são úteis como **fontes offline de candidatos**; não há motivo para reimplementar seus paradigmas antes de avaliar uma amostra reservada. A [referência reservada de Gn 2,8–12](RESERVA.md) foi congelada posteriormente, sem consultar as respostas dos fornecedores para esse trecho. A [avaliação na reserva](RESULTADO-RESERVA.md) mede recuperação, ausência de entradas e multiplicidade separadamente. Nenhum dos recortes é uma amostra representativa; um conjunto de contrastes mais diverso continua desejável. As decisões contextuais locais e suas exclusões precisam de representação validada antes de formar um índice público. Nenhum adaptador, dado externo ou regra deste ensaio foi integrado à construção do leitor.
