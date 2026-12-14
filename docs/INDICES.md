# Três índices de primeira aparição e concordância integral

## Apresentação principal e análise avançada

A interface começa em **Formas · sem distinção de caixa** (`lowercase`). A outra escolha principal é **Agrupamentos lexicais provisórios** (`group`). **Grafias exatas · avançado** (`exact`) só fica disponível ao marcar a opção de análise exata no controle nativo de aprofundamento. Habilitar a opção não seleciona o índice; fechar o aprofundamento não desmarca a escolha. Desmarcar volta todos os seletores que estavam em `exact` para `lowercase`, atualiza os painéis e limpa intervalos específicos/paginação da lista. Nada disso persiste ao recarregar.

O resumo, a riqueza gráfica por livro, as dez entradas mais frequentes e a média principal usam as **46.570 formas** sem distinção de caixa (**21.741 hapax**). Os **51.272 tipos exatos** e **24.942 hapax exatos** continuam disponíveis no resumo avançado e nas colunas exatas opcionais. A caixa da palavra apresenta primeiro formas e depois agrupamentos; ID, contagem, ranking e próximo encontro exatos ficam em um `<details>` nativo inicialmente fechado, separado das variantes de origem.

A simplificação da apresentação não renumera os três cálculos históricos nem seus IDs técnicos. Não acrescenta análise morfológica.

## Unidades diferentes, contagens diferentes

Os três índices cobrem as mesmas **612.431 ocorrências** dos 73 livros, mas não contam a mesma unidade:

| Índice | Igualdade da entrada | Entradas | Ocorrência única | Níveis do ranking denso |
|---|---|---:|---:|---:|
| 1 · Grafias exatas | Mesmos caracteres, caixa e sequência Unicode | 51.272 | 24.942 | 461 |
| 2 · Grafias sem distinção de caixa | Igualdade após **somente** `str.lower()` | 46.570 | 21.741 | 465 |
| 3 · Agrupamentos lexicais provisórios | Regras editoriais propostas e normalização gráfica de fallback | 46.259 | 21.556 | 461 |

**Implementação atual:** `LatineLege.Build.Indices` calcula os três índices em Haskell; `scripts/indices.py` foi retirado. A igualdade do índice 2 usa lowercase completo padrão Unicode 15.0.0, equivalente a `str.lower()` de Python 3.12, não casefold. IDs, posições, membros e resumos foram comparados integralmente com as saídas anteriores. Veja [contrato Unicode](unicode/README.md) e [migração](MIGRACAO-HASKELL.md).

**Migração de nomenclatura:** o antigo índice 2 passou a ser o **índice 3**, sem mudar seus IDs, membros ou posições. A camada de minúsculas é nova e independente. Documentos de pesquisa na branch separada podem usar a numeração histórica; ela não implica que o novo índice 2 seja semântico.

Os índices 1 e 2 estão completos **para seus critérios gráficos**. O índice 3 tem análise lexical parcial, não é uma lematização completa nem um inventário certificado de raízes, sentidos ou conceitos. Seus 46.259 grupos não devem ser publicados como “46.259 lemas”.

Outros totais preservados: **1.334 capítulos**, **35.809 versículos** e **46.316 formas normalizadas** no recorte global de Explorar. Neste último número a normalização remove acentos e expande ligaturas; não equivale ao índice 2.

O índice 3 conserva **13 famílias editoriais propostas**, com **107 grafias exatas** e **14.113 ocorrências**, aproximadamente 2,3% do corpus. Os **46.246 grupos restantes** são apenas gráficos e estão pendentes de análise lexical. Integridade de software não certifica filologia.

## Ordem, IDs e estabilidade

1. A ordem dos livros está em `editorial/livros.tsv`: Gênesis primeiro, Apocalipse por último. As antigas constantes duplicadas `ORDER`/`TITLES` foram retiradas do Python.
2. Dentro do livro, seguem-se as linhas do original e as palavras de cada versículo. Números de capítulo e versículo não são palavras.
3. O contador global de ocorrências começa em 1. Cada índice tem seu próprio contador de tipos: uma entrada nova recebe o próximo ID; repetições reutilizam o ID original.
4. Ordenar ou filtrar uma tabela não renumera entradas. Um ID de primeira aparição não é frequência, posição no ranking ou posição global no corpus.

| Grafia exata | ID no índice 1 | ID no índice 2 | Grupo no índice 3 |
|---|---:|---:|---:|
| In | 1 | 1 | 1 |
| princípio | 2 | 2 | 2 |
| creávit | 3 | 3 | 3 |
| Deus | 4 | 4 | 4 |
| cælum | 5 | 5 | 5 |
| et | 6 | 6 | 6 |
| terram | 7 | 7 | 7 |
| Terra | 8 | 8 | 7 |

Os IDs gráficos permanecem estáveis enquanto texto, ordem e critério de igualdade não mudarem. Alterar regras de famílias pode renumerar grupos posteriores do índice 3. O hash da revisão acompanha os dados; um número isolado desse índice não é identidade lexical permanente.

## Índice 1: grafia exata

`exact_word` retira delimitadores e exige uma única sequência de letras e marcas combinantes por token separado por espaço. A construção rejeita segmentações ambíguas para decisão editorial, em vez de inventar palavras.

Preservamos caixa, acentos, ligaturas, i/j, u/v e sequência Unicode. Não aplicamos sequer NFC. `Deus:` e `Deus` têm o mesmo ID; `In` e `in` têm IDs distintos. Uma vogal pré-composta e uma sequência vogal + marca combinante seriam distintas se ambas ocorressem.

Não se devem confundir exemplos hipotéticos de igualdade com grafias realmente atestadas: o corpus atual tem `princípio` **45** vezes e `principio` **zero**; `cælum` **172**, `Cælum` **8** e `caelum` **zero**.

## Índice 2: só minúsculas

O gerador Haskell aplica lowercase completo padrão Unicode 15.0.0, equivalente a `grafia_exata.lower()` de Python 3.12 (o oráculo de paridade, não o gerador de produção). **Não** usa `casefold`, NFC, NFD, remoção de acentos, expansão de æ/œ, regras morfológicas ou equivalência semântica.

Assim, o exemplo real `cælum + Cælum` soma **180 ocorrências** em uma entrada. Essa fusão gráfica não afirma que todas as ocorrências tenham o mesmo sentido. Grafias como `terra` e `terram` continuam distintas; homógrafos também não são desambiguados.

Os rótulos minúsculos pertencem à camada analítica: o texto latino exibido e as grafias de origem permanecem intactos. As decisões são geradas em Haskell com as tabelas Unicode fixadas, não recalculadas pelo navegador com uma normalização diferente. Testes sintéticos verificam separadamente acentos, ligaturas, Unicode composto/decomposto e a distinção entre lowercase e casefold (`ß`/`ss`, `ſ`/`s`).

## Índice 3: famílias propostas, não raízes deduzidas

`editorial/familias.json` declara formas normalizadas que podem entrar em cada família. A versão atual contempla terra, principium, creo, deus, caelum, aqua, lux, tenebrae, firmamentum, dies, nox, abyssus e spiritus. São propostas editoriais apoiadas no material de Gn 1,1–6, não paradigmas globalmente certificados.

O exemplo `terra, terram, terrae, terrarum, terras, terris` não autoriza incluir automaticamente derivados começados por `terr-`. Lema, flexão, família derivacional e raiz histórica não são equivalentes.

Sem regra editorial, o fallback reúne **somente variantes gráficas**, usando a normalização de `FREQUENCIA.md`: minúsculas, remoção de marcas combinantes e expansão de æ/œ. Flexões diferentes ficam separadas e pendentes; nem mesmo `est` recebe globalmente `sum` por suposição.

- `proposed`: família flexional proposta, com revisão contextual pendente;
- `orthographic`: agrupamento apenas gráfico, flexões não analisadas.

Regras globais conflitantes são rejeitadas pelo gerador. Homógrafos exigem decisões por ocorrência, não a inclusão indiscriminada da grafia em duas famílias. Os lemas e bases das lições preparadas continuam anotações contextuais independentes; grupos não são traduções nem substituem glosas.

## Camadas futuras: lexema, sentido e conceito

Não implementamos ainda uma atribuição global certificada de lexemas, sentidos ou conceitos. A arquitetura desejada preserva os índices gráficos e acrescenta decisões por ocorrência, com identificador da unidade, evidência, grau de revisão e possibilidade de abstenção.

- Um lexema agrupa flexões, mas separa homógrafos lexicalmente distintos.
- Um sentido é uma leitura contextual de uma unidade lexical.
- Um conceito pode relacionar sentidos pertinentes de lexemas diferentes; não reúne automaticamente todos os sentidos de sinônimos aproximados.
- Tema, referente e raiz histórica são outras relações, não nomes alternativos de conceito.

A grafia `os`, por exemplo, aparece como “osso” em Gn 2,23 e “boca” em Sl 50,17. Igualdade gráfica não basta para decidir uma classe semântica. Embeddings e agrupamentos automáticos podem propor candidatos, mas não certificam a decisão. A pesquisa separada registra evidências e experiências ainda não realizadas.

## Ranking denso, ordinal e média

A caixa da palavra e o painel de empates usam **ranking denso**: contagens 10, 8, 8, 1 dão posições 1/3, 2/3, 2/3, 3/3. O denominador conta frequências distintas, não entradas. Cada índice é calculado independentemente sobre a Bíblia inteira.

`et` é #6 nos três índices, mas ocupa a primeira posição por frequência: **44.453** ocorrências exatas, **51.038** sem distinção de caixa e **51.038** no agrupamento gráfico. Os denominadores são, respectivamente, **461, 465 e 461**. Todos os hapax de cada índice empatam na sua última posição.

O gráfico de Zipf usa outra ordenação: posições **ordinais 1…N**, com posições consecutivas na mesma altura para os empates. Não usa IDs de primeira aparição nem o denominador do ranking denso. O ranking anterior de Explorar continua de competição (1, 2, 2, 4).

A média principal é **612.431 ÷ 46.570 ≈ 13,15076** ocorrências por forma sem distinção de caixa; acima significa 14 ou mais e abaixo 13 ou menos. O limiar usa a fração integral, não seu arredondamento. Como evidência da camada avançada, a média exata permanece **612.431 ÷ 51.272 ≈ 11,94475**: **5.217** grafias acima (12 ou mais), **46.055** abaixo (1–11), nenhuma igual. É média aritmética, não a frequência de cada palavra ou uma medida de aprendizado. Comparações usam inteiros: `frequência × tipos > ocorrências` ou `<`, sem arredondar o limiar.

O painel principal da média usa o índice técnico `lowercase`, com busca, links e páginas de 40; trocar os seletores dos diagnósticos não muda essa população. O painel de diagnósticos pode analisar qualquer um dos três índices (exato mediante opção avançada), cada qual com sua própria média, faixas e cobertura. Veja as regras e fontes em [FREQUENCIA.md](FREQUENCIA.md).

## Faixas, cobertura e presença em livros

A hierarquia exploratória por médias sucessivas substitui os antigos intervalos expositivos fixos. Não recebe rótulos universais de “raro/comum” e não altera as frequências, os IDs ou as posições globais. Os núcleos de cobertura acumulada são uma análise complementar, não faixas disjuntas.

Em cada tabela, **selecionar uma faixa ou meta na primeira coluna** aplica o índice e o intervalo à lista abaixo, limpa a busca anterior, volta à primeira página e move o foco ao título. A consulta preserva empates. A lista permite buscar, ordenar, filtrar hapax ou entradas acima/abaixo da média daquele índice. Trocar manualmente o índice limpa um intervalo específico da camada anterior, evitando transplantar cortes sem recalcular seu significado.

A coluna **Livros com ocorrências** conta em quantos dos 73 livros a entrada está presente. É informação de presença, **não** DP, entropia ou dispersão ajustada: tamanhos e gêneros dos livros são diferentes. Os tipos distintos por livro não são somáveis, pois a mesma entrada pode ocorrer em vários livros.

## Visualização dos empates

Uma barra representa uma posição densa; a altura conta entradas empatadas, não ocorrências por entrada. A escala padrão `log(1 + quantidade)` torna empates pequenos visíveis, mas não mantém proporções diretas entre alturas. A opção linear oferece essa comparação.

Clique numa barra, use o slider (Home/End/setas), digite uma posição ou consulte a tabela nativa. A seleção informa frequência individual, tipos, ocorrências somadas e parcelas de vocabulário/texto. Os **24.942 hapax exatos** são **48,65% dos tipos**, mas apenas **4,07% das ocorrências**.

Listas empatadas têm páginas de 40; a tabela acessível do ranking tem páginas de 20 posições. No celular, a rolagem horizontal fica dentro do gráfico, não na página inteira. Todos os cálculos são globais, independentes dos filtros da lista.

## Concordância e próxima ocorrência

A próxima ocorrência é a primeira posição **estritamente maior** que a consultada, encontrada por busca binária. Pode estar no mesmo versículo; nos índices 2 e 3 pode ser outra grafia de origem. Não há retorno circular ao começo: no fim, a interface informa que não existe ocorrência posterior.

Por exemplo, depois de `Deus` em Gn 1,1, a grafia exata reaparece em Gn 1,3, enquanto a família proposta reaparece antes como `Dei`, em Gn 1,2. As duas consultas não são intercambiáveis.

Links incluem livro, capítulo, versículo e número da palavra (todos os números a partir de 1), como `#Genesis/1/2/7`. O quarto componente é opcional. Espaços no nome do livro são codificados, por exemplo `#Paralipomenon%201/10/4/8`.

## Interface, offline e privacidade

Passe o ponteiro ou dê foco à palavra para abrir a caixa não modal. **F2** entra na caixa; **Esc** fecha e devolve o foco. Ela permanece aberta enquanto contém ponteiro ou foco. No toque, os mesmos dados aparecem no painel de apoio, inclusive sem glosa preparada.

O pacote `assets/indices-data.js`, aproximadamente **16,9 MB**, carrega sob demanda na primeira consulta ou ao abrir Estatísticas. A camada de minúsculas guarda membros, sem duplicar suas posições no arquivo. O projeto baixado precisa incluir todos os assets; não exige rede, servidor, modelos ou conta. Na hospedagem, não há garantia de cache offline integral.

Não persistimos consultas, filtros, respostas ou estado de estudo. Só o tema pode persistir. Sem JavaScript, o leitor inicial e `licoes.html` continuam disponíveis; diagnósticos e concordância interativa exigem JS.

## Fontes de verdade e construção

- `corpus/vulgate/`: originais imutáveis, conferidos pelo manifest.
- `editorial/familias.json`: regras propostas e seus limites; editar aqui, nunca na cópia pública gerada `data/familias.json`.
- `core/build-src/LatineLege/Build/Indices.hs`: extração, numeração, partições e estatísticas; `Unicode.hs` fixa a política analítica.
- `scripts/construir_haskell.sh`: construção e sincronização do leitor; `scripts/construir.py` é apenas um exec opcional de compatibilidade.
- `assets/indices-data.js`, schema **2**: `forms` = `[grafia, ID do grupo provisório, posições]`; `groups` conserva o índice 3 legado. `lowercase_groups` guarda `{label, forms}` do índice 2; `lowercase_ids[fid-1]` aponta para seu ID. IDs são índice do array + 1. `locations` = `[posição inicial, índice do livro, capítulo, versículo, número de palavras]`.
- `data/estatisticas-indices.json`: resumo gerado dos três índices, contagens por livro e SHA-256 das regras.
- `assets/books/*.js`: livros com `word_start`, posição global inicial do versículo.
- `assets/vocabulary.js`: modelo compartilhado, posições reunidas, faixas, cobertura, referência e presença em livros, com cache apenas em memória.
- `assets/indices.js`, `assets/ranking.js`, `assets/distribution.js`: apresentação sem bibliotecas externas.

```sh
sh scripts/construir_haskell.sh test
sh scripts/construir_haskell.sh build
sh scripts/construir_haskell.sh check
sh scripts/construir_haskell.sh resources
sh scripts/construir_haskell.sh sync-check
LATINE_LEGE_BUILD="$PWD/core/dist-build/latine-lege-build" python3 -m unittest discover -s tests -v
node tests/vocabulary-model.cjs # Node nativo; sem pacotes
# Opcionais, com Playwright disponível:
PLAYWRIGHT_CHANNEL=chrome node tests/indices-browser.cjs
PLAYWRIGHT_CHANNEL=chrome node tests/ranking-browser.cjs
PLAYWRIGHT_CHANNEL=chrome node tests/distribution-browser.cjs
```

Os testes reconstroem todas as posições, conferem partições, igualdade gráfica, IDs, faixas, cobertura, empates e presença em livros contra cálculos independentes. Conferem também navegação precisa, teclado, toque, filtros, ausência de rede obrigatória, armazenamento bloqueado e preservação da leitura sem JS. Isso não substitui revisão filológica ou avaliação com leitor de tela e aparelhos físicos.
