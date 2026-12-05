# Dois índices de primeira aparição e concordância integral

## O que está pronto e o que permanece em construção

O **índice 1 está completo para os 73 livros** do corpus: cada grafia exata tem um número, todas as posições e a possibilidade de encontrar a próxima ocorrência.

O **índice 2 cobre todas as posições, mas sua análise lexical é parcial**. Ele numera uma partição provisória: famílias de flexões explicitamente propostas e, no restante, grupos de variantes gráficas normalizadas. Não é um léxico lematizado completo, uma contagem certificada de raízes ou uma análise contextual de todos os homógrafos. A interface distingue essas situações; não há stemming automático.

Nesta revisão:

| Medida | Resultado |
|---|---:|
| Livros | 73 |
| Capítulos presentes no corpus | 1.334 |
| Linhas de versículo | 35.809 |
| Ocorrências de palavras | 612.431 |
| Grafias exatas distintas — índice 1 | 51.272 |
| Formas normalizadas distintas — comparação com Explorar | 46.316 |
| Grupos provisórios — índice 2 | 46.259 |
| Famílias editoriais propostas | 13 |
| Grafias exatas nessas famílias | 107 |
| Ocorrências nessas famílias | 14.113 (aproximadamente 2,3%) |
| Grupos apenas gráficos, pendentes de análise lexical | 46.246 |
| Grafias exatas que ocorrem uma vez | 24.942 |
| Grupos provisórios que ocorrem uma vez | 21.556 |

Os totais do índice 2 **não devem ser apresentados como “46.259 lemas” ou “46.259 raízes”**. A redução de 51.272 a 46.259 combina normalização gráfica com poucos agrupamentos flexionais propostos. A maior parte do trabalho lexical permanece pendente. Os números não medem conhecimento do leitor.

## Ordem e numeração

1. Ordem dos livros: `ORDER` em `scripts/construir.py`, o mesmo catálogo usado pelo leitor; Gênesis primeiro, Apocalipse por último.
2. Dentro de cada livro, ordem das linhas do arquivo original, depois ordem das palavras de cada versículo. Capítulo e versículo numéricos não entram como palavras.
3. Um contador global de ocorrências começa em 1. Cada índice tem, separadamente, seu contador de **tipos**: uma nova grafia/grupo recebe o próximo ID disponível; uma repetição reutiliza o ID original.
4. Números dos índices não são posições no ranking de frequência nem números globais de ocorrência. Alterar a ordenação da tabela não renumera entradas.

O começo do índice 1 é:

| Número | Grafia exata do corpus | Grupo no índice 2 |
|---:|---|---:|
| 1 | In | 1 |
| 2 | princípio | 2 |
| 3 | creávit | 3 |
| 4 | Deus | 4 |
| 5 | cælum | 5 |
| 6 | et | 6 |
| 7 | terram | 7 |
| 8 | Terra | 7 |

`Deus:` em Gn 1,3 reutiliza o número 4; os dois pontos não fazem parte da palavra. A edição escreve `Terra` com inicial maiúscula, por isso essa grafia é conservada, embora a busca da tabela aceite digitação sem acentos ou distinção de caixa.

## Índice 1: igualdade estrita da palavra

`exact_word` retira delimitadores e exige uma única sequência de letras e marcas combinantes em cada token separado por espaço. A construção verifica essa condição em todo o corpus e falha se um novo tipo de segmentação exigir decisão editorial.

Dentro da palavra, preservamos **todos os caracteres**: caixa, acentos, ligaturas, i/j, u/v e sequência Unicode. Não aplicamos nem mesmo NFC para comparar grafias. Assim:

- `Deus` e `Deus:` recebem o mesmo ID;
- `In` e `in` recebem IDs distintos;
- `principio` e `princípio`, `cælum` e `caelum` recebem IDs distintos;
- uma vogal acentuada pré-composta e a sequência vogal + marca combinante recebem IDs distintos, caso ambas estejam no corpus.

Nenhuma dessas regras modifica o texto exibido. O total de ocorrências coincide com a tokenização normalizada existente, mas o número de grafias distintas é maior.

## Índice 2: famílias propostas, não raízes deduzidas

A lista `data/familias.json` declara explicitamente formas normalizadas que podem entrar numa família. A primeira versão contempla terra, principium, creo, deus, caelum, aqua, lux, tenebrae, firmamentum, dies, nox, abyssus e spiritus. Os paradigmas ampliados são **propostas editoriais, não análise externamente certificada**; a referência local é o apoio de Gn 1,1–6. Homógrafos e formas ausentes ainda podem exigir correções.

O exemplo principal é `terra, terram, terrae, terrarum, terras, terris`. Grafias como `Terra` e variantes acentuadas entram na mesma regra depois da normalização. Não inferimos por isso que qualquer palavra começada por `terr-` pertença ao grupo. Derivados não são acrescentados automaticamente. Lema, flexão, família derivacional e raiz histórica não são equivalentes.

Quando nenhuma regra cobre a forma, reunimos **apenas variantes gráficas**, usando a normalização já documentada em `FREQUENCIA.md`: minúsculas, remoção das marcas combinantes e expansão de æ/œ. Flexões diferentes continuam em grupos separados, explicitamente marcados como pendentes. Nem mesmo `est` recebe globalmente `sum` por suposição; homógrafos não devem ser resolvidos fora de contexto.

Toda entrada tem um estado:

- `proposed`: família flexional editorial proposta; revisão contextual pendente;
- `orthographic`: agrupamento apenas gráfico; flexões não analisadas.

Não alteramos os lemas e as bases didáticas das seis lições. Esses dados continuam sendo anotações por ocorrência, com escopo e grau de revisão próprios. Os grupos do novo índice não são glosas ou traduções e não substituem essa camada.

## Posição no ranking de frequência

A caixa e o painel mostram também **posição / total de posições** para cada índice. Esse ranking é **denso**: frequências iguais recebem a mesma posição e a próxima frequência ocupa a posição seguinte, sem saltos. Exemplo: contagens 10, 8, 8, 1 produzem posições 1/3, 2/3, 2/3, 3/3.

O denominador é a quantidade de frequências distintas, não a quantidade de grafias ou grupos. Nesta revisão há **461 posições** no ranking exato e, coincidentemente, **461 no ranking dos grupos provisórios**. Os dois são calculados independentemente sobre a Bíblia inteira, não sobre resultados filtrados.

- `et` ocupa **1/461** nos dois rankings: 44.453 ocorrências da grafia exata e 51.038 no grupo gráfico normalizado.
- Todas as 24.942 grafias que aparecem uma vez ficam empatadas em **461/461** no ranking exato.
- O ID de primeira aparição não muda: `et` continua sendo #6 no índice 1; esse ID não é sua posição por frequência.

Esse critério vale para os rankings exibidos na caixa e no gráfico da aba **Estatísticas**. O ranking anterior de **Explorar** conserva seu critério de competição (1, 2, 2, 4), descrito em `FREQUENCIA.md`.

### Média de ocorrências por grafia em Estatísticas

A seção **Quantas ocorrências tem uma palavra, em média?** mostra a divisão global **612.431 ÷ 51.272 ≈ 11,94475**, cerca de 12 ocorrências por grafia exata distinta. É a média aritmética das frequências do índice 1, não a frequência de cada palavra, de um lema ou de um conceito. Se as ocorrências fossem distribuídas igualmente entre as grafias, cada uma receberia essa quantidade; na distribuição real, grafias muito frequentes puxam a média para cima.

- **5.217 grafias (10,18%)** estão acima da média: **12 ou mais ocorrências**.
- **46.055 grafias (89,82%)** estão abaixo: **11 ou menos ocorrências**.
- Nenhuma tem frequência exatamente igual à média, que não é inteira.

As comparações usam contagens inteiras por multiplicação, sem arredondar a média: `frequência × total de grafias > total de ocorrências` (ou `<`). Buscas, filtros e seleção de índice em outros painéis não alteram esses totais globais.

Como 5.217 entradas não formam uma lista curta, um painel expansível oferece a lista completa acima da média, ordenada por frequência decrescente e ID de primeira aparição nos empates. A lista tem busca, páginas de 40 entradas e links para a primeira ocorrência. O texto latino preserva a grafia original; a busca aceita normalização de caixa, acentos e ligaturas, sem fundir entradas ou mudar o limiar.

### Visualização dos empates em Estatísticas

A seção **Quantas palavras dividem cada posição?** mostra uma barra para cada posição do ranking denso, com seleção independente para grafias exatas e grupos provisórios. A altura é a quantidade de entradas empatadas, **não** sua frequência no texto. Cada posição informa também quantas ocorrências cada entrada tem. Os totais são sempre globais: buscas e filtros da tabela de palavras não recalculam o ranking.

A escala padrão é logarítmica, `log(1 + quantidade)`, para que empates pequenos sejam visíveis junto das milhares de palavras de ocorrência única. A transformação e os valores reais dos eixos são explícitos; nesta escala as alturas não são proporcionais às quantidades. A opção linear permite ver as proporções diretas.

Clique numa barra, use o controle deslizante (teclas Home/End e setas), digite a posição ou use os atalhos para a primeira e a última posição. A seleção exibe número de entradas empatadas, frequência individual, ocorrências somadas e duas barras proporcionais que comparam **parcela dos tipos** com **parcela do texto**. Por exemplo, as 24.942 grafias de ocorrência única são **48,65% das grafias distintas**, mas apenas **4,07% das ocorrências do texto**.

Os painéis expansíveis mostram a lista paginada de entradas empatadas, com links para sua primeira aparição, e uma tabela acessível com todas as posições (20 por página). A tabela e os controles nativos são alternativas completas à interação com o SVG. No celular, o gráfico tem rolagem horizontal e acompanha a posição selecionada, sem causar rolagem horizontal na página inteira.

A implementação em `assets/ranking.js` usa somente SVG e APIs nativas, sem bibliotecas, rede externa ou persistência. Ela consulta os dados integrais já carregados pelos índices. Os testes de navegador confrontam todas as barras com as contagens independentes de grafias e grupos; verificam que a soma dos tipos corresponde a cada índice e a soma das ocorrências corresponde às 612.431 palavras do corpus.

## Próxima ocorrência

Cada grafia e cada grupo guardam uma lista crescente das posições globais. A próxima ocorrência é a primeira posição **estritamente maior** que a posição consultada, encontrada por busca binária:

- pode estar no mesmo versículo;
- pode ser outra grafia do grupo, no índice 2;
- não volta circularmente ao começo ao chegar ao fim;
- quando não existe, a caixa informa isso, em vez de apontar a primeira aparição.

Cada posição é convertida em livro, capítulo, versículo e **número da palavra no versículo**, também a partir de 1. Links como `#Genesis/1/2/7` levam precisamente à palavra 7, não apenas ao versículo. O quarto componente do endereço é opcional.

Por exemplo, a próxima grafia `Deus`, depois de Gn 1,1, está em Gn 1,3; já o grupo proposto de deus reaparece antes, como `Dei` em Gn 1,2.

## Interface, acessibilidade e privacidade

- Passe o ponteiro sobre uma palavra latina no leitor para abrir a caixa. O foco por teclado também a abre; **F2** entra na caixa e permite seguir seus links; **Esc** fecha e mantém/devolve o foco à palavra.
- A caixa permanece aberta enquanto o ponteiro ou o foco estão nela. Ela é um diálogo não modal, não uma tooltip com links inacessíveis.
- Em telas de toque, tocar na palavra abre os mesmos dados no painel de apoio, inclusive onde ainda não há glosa preparada.
- A aba **Estatísticas** mostra os totais, palavras que ocorrem uma vez, tipos/ocorrências, concentração nas dez grafias mais frequentes, médias e comparação por livro. Busca, filtros de situação, ordenação e paginação consultam os dois índices.
- Tipos distintos por livro não são somáveis: o mesmo tipo pode aparecer em vários livros.
- `assets/indices-data.js` é carregado sob demanda, na primeira consulta ou ao abrir Estatísticas. O arquivo local tem aproximadamente 14 MB e contém a concordância integral; não depende de internet, modelos, conta ou servidor. Um projeto baixado deve incluir todos os assets.
- Não há gravação de consultas, estado pessoal ou revisão. Continua sendo persistido somente o tema. Sem JavaScript, o leitor inicial e as lições estáticas permanecem disponíveis; a consulta interativa dos índices precisa de JavaScript.

## Fontes e construção

- `corpus/vulgate/`: texto original imutável, com manifest de integridade.
- `data/familias.json`: regras editoriais e estado de evidência; **editar aqui** para melhorar os agrupamentos.
- `scripts/indices.py`: tokenização exata, numeração, concordância, estatísticas e validação das regras.
- `scripts/construir.py`: integra os índices à construção do leitor.
- `assets/indices-data.js`: dados integrais gerados; não editar à mão. IDs são os índices dos arrays + 1. `forms` guarda `[grafia, ID do grupo, posições]`; `groups` guarda situação, membros e posições. `locations` guarda `[posição inicial, índice do livro, capítulo, versículo, quantidade de palavras]`.
- `data/estatisticas-indices.json`: resumo gerado, incluindo SHA-256 da revisão das regras.
- `assets/books/*.js`: cada versículo recebe `word_start`, a posição global da primeira palavra.
- `assets/indices.js`: consulta e apresentação no navegador.

```sh
python3 scripts/construir.py
python3 scripts/construir.py --check
python3 scripts/frequencia.py --check
python3 -m unittest discover -s tests -v
# Opcional, com Playwright disponível:
PLAYWRIGHT_CHANNEL=chrome node tests/indices-browser.cjs
PLAYWRIGHT_CHANNEL=chrome node tests/ranking-browser.cjs
```

Ao revisar uma família, registre a evidência, verifique ambiguidades no corpus e acrescente apenas formas sustentadas. Uma forma não pode aparecer em duas regras globais; a construção rejeita conflitos em vez de escolher silenciosamente. Para homógrafos reais, o passo futuro é uma camada de decisões **por ocorrência**, não a inclusão indiscriminada em duas famílias.

O índice 1 permanece estável enquanto texto e ordem do corpus não mudarem. Uma fusão de grupos pode renumerar grupos posteriores do índice 2. Por isso, a revisão das regras acompanha os dados e não se deve usar somente esse número como identidade lexical permanente.

Os testes reconstruem todas as 612.431 posições a partir dos índices, conferem as partições e os totais, verificam a reutilização dos IDs e testam navegação para ocorrências no mesmo versículo e para o fim da Bíblia. Isso demonstra integridade de software, não certificação filológica do segundo índice.
