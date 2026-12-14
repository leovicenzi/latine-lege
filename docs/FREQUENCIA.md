# Frequência: formas, lemas e bases no percurso

## Escopo

O leitor separa três recortes, sem misturar preparação editorial com aprendizado:

1. **Conteúdo preparado:** Gn 1,1–7, com 91 ocorrências, 59 formas, 40 lemas e 32 bases didáticas (62 ocorrências com base). Cada versículo entra uma vez em `data/repeticoes.json`, independentemente de visitas ou revisões. É um registro editorial verificável, não um histórico pessoal.
2. **Marcado como lido nesta sessão:** somente versículos explicitamente marcados pelo leitor. Navegar ou consultar uma palavra não marca leitura. As formas são contadas a partir do texto; lemas/bases cobrem apenas as passagens que também têm anotação editorial. Desmarcar remove o versículo; marcar novamente não duplica. Tudo fica na memória da página e desaparece ao recarregar.
3. **Vulgata inteira:** contagem reproduzível de **formas**, sem lematização global ou inferência de bases. Os 73 livros atuais têm 35.809 linhas de versículo, 612.431 ocorrências e 46.316 formas. `et` aparece 51.038 vezes com esta normalização.

A aba **Estatísticas** apresenta duas escolhas principais: **Formas · sem distinção de caixa** (padrão, `lowercase`) e **Agrupamentos lexicais provisórios** (`group`). **Grafias exatas · avançado** (`exact`) exige habilitação explícita no aprofundamento nativo; habilitar não troca a seleção e fechar o detalhe não desabilita a opção. Ao desmarcar, seletores em exato voltam a formas, os painéis são atualizados e intervalos incompatíveis/paginação da lista são limpos. Não há persistência. O resumo principal e os gráficos por livro usam 46.570 formas e 21.741 hapax; dados exatos ficam no resumo/colunas avançados. Na palavra, formas vêm primeiro e agrupamentos depois, com a grafia exata num detalhe inicialmente fechado.

A camada técnica mantém três índices de primeira aparição: **51.272 grafias exatas**, **46.570 grafias após somente minúsculas** e **46.259 agrupamentos provisórios**. Esses IDs não são posições nos rankings. O índice 1 preserva caixa/acentos/ligaturas; o 2 aplica apenas lowercase completo Unicode 15.0.0 em Haskell (equivalente a `str.lower()` de Python 3.12), sem a normalização abaixo; o 3 conserva a análise lexical parcial do antigo índice 2, não uma lematização integral. Veja `INDICES.md` para os critérios, a cobertura das famílias propostas e a concordância completa.

Os rankings exibem recorte e cobertura. Ocorrência não significa compreensão, memorização ou domínio. Não há perfil pessoal persistido, rastreamento, agenda de revisão ou mistura das respostas com as contagens.

## Contexto recuperado da análise anterior

Foram localizadas duas conversas anteriores no projeto jgabc, de 18 de outubro de 2026:

- A análise por formas dos 73 livros ignorava números de referência, removia pontuação, normalizava minúsculas e acentos, expandia æ/œ e mantinha separadas as flexões. Informava 612.431 ocorrências, 46.316 formas e 51.038 ocorrências de et.
- Outra análise experimentava lematização com Stanza sobre formas isoladas e bigramas. Seu total era diferente (614.930), e identificou fragmentações artificiais em ligaturas com marcas combinantes. Não há equivalência automática entre esses resultados.

Esses relatos históricos não são fonte de verdade do projeto. A construção atual recalculou independentemente a contagem de formas, reproduzindo os 612.431 tokens, 46.316 formas e 51.038 encontros de et; não reproduziu nem certificou a lematização experimental. Não misturamos nenhum desses recortes ao ranking das lições. Também não herdamos a interpretação “lema = conceito” nem a suposição de que lematização sem contexto seja infalível. Caso e número diferentes podem pertencer ao mesmo lema; ambiguidades lexicais reais exigem contexto. Não copiamos os históricos privados para o repositório.

Da análise de cithara em outra conversa aproveitamos a distinção entre flexões de uma palavra e derivados de sua família: cithara e citharam podem ser agrupados por lema; uma palavra para o tocador de cítara não deve entrar automaticamente como flexão desse substantivo.

## Três unidades diferentes

1. **Forma normalizada:** Terra → terra, terram. → terram, ténebræ → tenebrae. terra e terram continuam distintas.
2. **Lema contextual:** as duas formas anteriores são anotadas como terra. Deus e Dei → deus. erat e erant → sum. Lema é entrada de dicionário, não “conceito”.
3. **Base didática:** terr- é o segmento anotado que ajuda a reconhecer terra/terram. Não é uma reconstrução etimológica nem um stemmer universal. As bases são definidas manualmente por ocorrência; não deduzidas removendo finais.

O agrupamento por lema e por base pode coincidir neste recorte, mas não são a mesma coisa. era- é a base visível em erat/erant e não em todas as flexões de sum; fer- de ferebatur não permite inventar uma evolução para outras bases do verbo. Uma palavra pode ganhar outra base anotada ao longo da leitura sem mudar de lema.

Em Gn 1,3, dixitque é uma forma escrita única: recebe o lema dico e a base dix-, sem acrescentar uma ocorrência de et para a conjunção enclítica -que. fiat recebe o lema fio; facta recebe facio. Mantemos essas duas entradas de dicionário distintas, embora fio funcione como passivo de facio nesta passagem. A relação gramatical é explicada na lição, não transformada silenciosamente em fusão de lemas. est recebe sum e base es-, enquanto erat/erant mantêm era-. lux aparece duas vezes com a base didática visível lux-, sem supor que futuras formas como lucis conservem essa grafia.

Em Gn 1,4, lucem reencontra o lema lux, mas introduz a base didática luc-, distinta de lux-. ténebris reencontra o lema tenebrae e a base tenebr-. esset reencontra sum e es-. quod é anotado como conjunção quod, não como pronome qui, pois introduz aqui o conteúdo da percepção. bona recebe o lema de adjetivo bonus, feminino singular no contexto; vidit recebe video e divisit recebe divido. Não fundimos esses dois verbos por semelhança gráfica.

Em Gn 1,5, Diem e dies recebem o lema dies e a base die-, contando como duas formas e um reencontro de lema dentro do versículo. ténebras reencontra tenebrae/tenebr-. factumque permanece uma forma escrita única, com lema facio e base fact-, como facta; não gera um token que separado. Appellavitque também permanece indiviso na contagem e recebe appello. unus é anotado como unus, não primus, apesar de “primeiro” na tradução de referência. vespere é vinculado ao lema vesper; mane é anotado como mane, sem base didática nesta etapa. Noctem recebe nox/noct-, sem ainda haver uma ocorrência da forma nox no percurso.

Em Gn 1,6, aquárum, aquas e aquis reencontram aqua/aqu-. Dívidat reencontra o lema divido de divísit, mas usa a base divid-, não divis-. Dixit reencontra dico/dix-, sem ser a mesma forma escrita de Dixítque. Quoque é uma palavra independente. Ab e a são formas diferentes do mesmo lema a. Médio recebe medius/medi-, anotado conforme o uso substantivado no contexto; firmaméntum recebe firmamentum/firmament-.

Em Gn 1,7, fecit reencontra facio com base didática fec-, distinta de fact- em factum. Divisítque reencontra divido/divis- e continua um token, sem acrescentar et. Firmaménto e as duas ocorrências de firmaméntum reencontram firmamentum/firmament-. Quæ recebe o lema do pronome relativo qui, diferente da conjunção quod de Gn 1,4. His recebe hic; ambos ficam sem base didática nesta etapa. Erant reencontra sum/era- e est recebe sum/es-, inclusive na construção factum est. Sub e ita recebem lemas próprios e base nula. São 20 ocorrências novas, oito formas normalizadas novas, quatro lemas novos e uma base didática nova.

As bases são escolhas de segmentação pedagógica, não uma análise morfológica completa: spirit- não descreve sozinho todo o tema flexional de spiritus. de- só anota o segmento de Deus/Dei; não agrupa a preposição de nem outras palavras que comecem com essas letras. Partículas como et, in, autem e super recebem base `null` e continuam contadas por forma e lema. O ranking de bases é, portanto, parcial e explicita sua cobertura.

## Normalização de Explorar e fallback do índice 3

**Não é o critério dos índices 1 ou 2.** O primeiro é exato; o segundo converte somente para minúsculas.

1. Usar apenas o campo textual de cada versículo selecionado, sem capítulo/versículo numéricos.
2. Converter para minúsculas.
3. Decompor em Unicode NFD e remover **somente marcas da categoria Mn**, antes de segmentar; Mc/Me são preservadas. A política analítica é Unicode 15.0.0, independente da versão Unicode do GHC.
4. Expandir æ → ae e œ → oe.
5. Extrair sequências L*/Nl/No, preservando o contrato herdado de Python `[^\W\d_]+`: pontuação e algarismos decimais Nd não são palavras; os números não decimais Nl/No pertencem ao contrato. Essa ressalva não altera o corpus atual.
6. Preservar i/j e u/v. Não separar enclíticas como -que; não fazer stemming.

A citação original nunca é normalizada na página. A anotação mantém grafia e pontuação exatas do corpus. Nesta versão, cada token editorial é uma palavra delimitada por espaço; o gerador rejeita tokens que, após normalização, não resultem em exatamente uma palavra. Novos tipos de segmentação exigem decisão explícita e testes.

## Fonte de verdade e geração

Os cálculos agora são Haskell: `LatineLege.Build.Indices` e `LatineLege.Build.Frequency`. Os antigos `scripts/indices.py` e `scripts/frequencia.py` foram removidos. O leitor e as três bibliotecas também são compostos em Haskell; as pontes de produção foram retiradas. Python permanece nos testes/oráculos e no empacotamento de documentos/pesquisa do CI, não na geração de conteúdo. As saídas Haskell entram na publicação após conferência de equivalência; o site pronto continua sem dependências. Veja [contrato Unicode](unicode/README.md) e [migração](MIGRACAO-HASKELL.md).

- `editorial/leituras.json`: referências ordenadas e anotações manuais por ocorrência (grafia, lema, base opcional).
- `editorial/licoes/*.json`: glosas, cenas, traduções e perguntas editoriais; as palavras e os metadados devem corresponder às anotações.
- `corpus/vulgate/`: texto de referência imutável. Os geradores conferem os tokens e rejeitam referências duplicadas.
- `data/repeticoes.json`: log completo e rankings do conteúdo preparado.
- `docs/LOG-LEITURAS.md`: log editorial legível por versículo e ocorrência.
- `assets/corpus-frequency.js`: ranking global de formas, gerado diretamente do corpus com a mesma função de normalização, carregado só ao pedir esse recorte.
- `assets/books/*.js` e `data/catalogo.json`: livros e catálogo gerados para navegação local, inclusive com `file://`; não exigem fetch, rede externa ou servidor.
- `index.html`: gerado de `templates/index.html`; incorpora as lições e o relatório editorial para a interface. `licoes.html` conserva todo o apoio em uma alternativa sem JavaScript.

```sh
sh scripts/construir_haskell.sh test
sh scripts/construir_haskell.sh build # gera conteúdo em dist/haskell
sh scripts/construir_haskell.sh check # confere dist/haskell
sh scripts/construir_haskell.sh sync  # sincroniza derivados publicados na raiz
sh scripts/construir_haskell.sh sync-check
LATINE_LEGE_BUILD="$PWD/core/dist-build/latine-lege-build" python3 -m unittest discover -s tests -v
```

Não existe mais região `FREQUENCY` editável no HTML. Traduções, glosas e explicações permanecem editoriais em JSON. Reexecutar a construção não duplica ocorrências nem depende de relógio, rede ou estado de sessão. O ranking de leitura da sessão é calculado em memória pela interface, nunca escrito nos arquivos gerados.

## Como ler o log

Para cada ocorrência, há dois contadores anteriores:

- `previous_in_reading`: quantas ocorrências da mesma forma/lema/base já apareceram no percurso, inclusive antes no próprio versículo;
- `previous_in_prior_verses`: quantas já tinham aparecido antes de começar o versículo atual.

Assim, Terra em Gn 1,2 é uma **forma nova**, mas tem um encontro anterior de lema terra e base terr-. O segundo super reencontra a forma no mesmo versículo, não no anterior. erant é forma nova que reencontra o lema sum e a base era- já presentes em erat.

Rankings usam contagem decrescente; empates têm a mesma posição e ordem alfabética de exibição (1, 2, 2, 4). Não removemos palavras gramaticais: sua repetição também ajuda a aprender.

## Ao acrescentar um versículo

1. Conferir o corpus e criar `editorial/licoes/Livro-capitulo-versiculo.json`, seguindo as lições existentes. Preservar IDs de perguntas e usar IDs novos únicos.
2. Acrescentar exatamente uma entrada ordenada em `editorial/leituras.json` e anotar cada token em contexto.
3. Revisar ambiguidades de lema e base; não usar apenas semelhança gráfica. Bases desconhecidas ficam `null`. Não transferir glosas automaticamente de outra ocorrência.
4. Executar `sh scripts/construir_haskell.sh sync` e os testes; conferir texto, totais e reencontros no diff. A construção Haskell inclui o cálculo de frequência.
5. Não confundir o número de ocorrências no recorte com frequência no corpus integral ou desempenho do estudante.

## Diagnósticos de frequência em Estatísticas

A pesquisa separada sobre Zipf, Pareto e Mandelbrot motivou dois diagnósticos **exploratórios** para os três índices. Eles não modificam IDs, frequências, rankings ou anotações das lições. Não geram rótulos certificados de raridade, dificuldade ou domínio.

A média principal é calculada sobre as formas sem distinção de caixa: **612.431 ÷ 46.570 ≈ 13,15076**. Acima significa 14 ou mais ocorrências; abaixo, 13 ou menos. A busca e as páginas de 40 desse painel não mudam a população global. As comparações são inteiras (`frequência × 46.570 > 612.431`), nunca contra o valor arredondado. A média exata **11,94475**, com **5.217** tipos acima e **46.055** abaixo, permanece evidência do cálculo avançado, não o padrão da interface.

### Variante operacional inspirada em head/tail breaks

1. Calcular a média das frequências de todas as entradas do índice escolhido.
2. Definir a cabeça por `frequência × número de entradas > soma das frequências`; a cauda é o complemento, incluindo igualdade. Não comparar médias arredondadas.
3. Aceitar a divisão somente se a cabeça for não vazia e tiver **menos de 50%** das entradas do subconjunto atual.
4. Guardar a cauda como uma faixa e repetir apenas na cabeça. Quando a divisão for rejeitada, guardar o restante como última faixa.
5. Nunca repartir um empate. Os limites inteiros são o piso das médias aceitas; intervalos podem incluir frequências não observadas.

Esta política é inspirada em Jiang, mas usa regra de parada explicitamente operacional. **Não é teste estatístico de cauda pesada nem classificação universal.** Na pesquisa, limites de cabeça <30% geraram seis classes exatas, enquanto <40% e <50% geraram sete; esse resultado revela sensibilidade à escolha. Não adotamos nomes arbitrários como “muito raro” ou “essencial”.

Como referência técnica da análise exata avançada (índice 1), as sete faixas são:

| Ocorrências por grafia | Grafias distintas |
|---|---:|
| 1–11 | 46.055 |
| 12–96 | 4.519 |
| 97–536 | 561 |
| 537–1.914 | 110 |
| 1.915–6.078 | 21 |
| 6.079–15.927 | 4 |
| 15.928–44.453 | 2 |

O próximo corte seria 1/2 e é rejeitado. Hapax são uma propriedade explícita e têm filtro próprio, não uma classe separada descoberta pelo algoritmo. Os índices 2 e 3 recalculam seus próprios cortes; não herdam os limites do índice 1.

As antigas faixas expositivas fixas (1, 2, 3–5, 6–10, 11–100, >100) foram retiradas da interface para não sugerir uma justificativa que não tinham. A distribuição exata por frequência permanece no JSON e no ranking denso.

### Cobertura acumulada e Pareto

As metas **50/80/90/95/99%** são cenários editoriais de cobertura, não números deduzidos de uma lei. Percorremos as frequências da maior para a menor e incluímos **todo o empate** que alcança a meta. Os núcleos são cumulativos, não classes disjuntas. Não separam artificialmente entradas igualmente frequentes; podem ultrapassar a meta ou coincidir.

Na análise exata avançada (índice 1), 80% exigem **4.226 grafias**, incluindo todos os empatados em 15 ocorrências: **8,24% dos tipos**, cobrindo **80,15% das ocorrências**. Para 99%, o empate dos hapax obriga incluir todas as 51.272 grafias, atingindo 100%. Um cálculo que divide o empate daria um número menor, mas não é a política das consultas.

As primeiras 10.255 grafias, aproximadamente 20% dos tipos, cobrem **88,52%**, não 80%. Esse ponto descritivo pode atravessar um empate e é identificado como tal. Pareto não implica a regra universal 80/20. Cobrir tokens não implica compreender essa parcela do texto; grafias não são necessariamente lexemas ou sentidos.

### Curva de Zipf e presença em livros

O SVG mostra a curva observada em escalas log–log, com **posição ordinal** 1…N e todos os patamares de empate. É diferente dos 461/465/461 níveis dos rankings densos. Não há ajuste de expoentes, Zipf–Mandelbrot ou teste formal de potência; uma curva visualmente reta ou R² elevado não seria prova suficiente.

A coluna **Livros com ocorrências** é uma primeira informação sobre abrangência: conta presença em livros, sem corrigir seus tamanhos. Não é a dispersão ajustada de Gries, nem substitui análises por gênero, dependência textual ou estabilidade. Esses experimentos continuam pendentes.

### Fontes e limites da transferência

As fontes foram consultadas e registradas no [relatório de pesquisa](https://leovicenzi.github.io/latine-lege/pesquisa/indice-2-semantico/#zipf-pareto), juntamente com o escopo de consulta. O relatório usa um retrato anterior dos dados e a numeração histórica do agrupamento provisório. O texto latino e as contagens exatas usados aqui não mudaram.

- **Jiang (2013; preprint 2012), Head/tail Breaks**: https://arxiv.org/abs/1209.2801 — inspiração metodológica, originalmente geográfica; a transferência ao corpus e a política de parada acima são escolhas locais, não validação publicada destas classes.
- **Newman (2005)**: https://arxiv.org/abs/cond-mat/0412004 — leis de potência, Pareto e Zipf; não fornece limites universais de frequência lexical.
- **Clauset, Shalizi e Newman (2009)**: https://arxiv.org/abs/0706.1062 — estimação, teste e comparação de alternativas; estes procedimentos **não foram executados** no leitor.
- **Piantadosi (2014)**: https://pmc.ncbi.nlm.nih.gov/articles/PMC4176592/ — revisão de Zipf em linguagem e variantes; não confundir ranking ordinal com distribuição de contagens.
- **Gries (2008)**: https://stgries.info/research/2008_STG_Dispersion_IJCL.pdf — importância de dispersão além da frequência; medidas ajustadas permanecem trabalho futuro.

Os cálculos são locais, em `assets/vocabulary.js`, compartilhados pelos painéis e verificáveis com `node tests/vocabulary-model.cjs`, sem dependências externas. A interface em `assets/distribution.js` oferece consultas que aplicam os intervalos à lista de índices, preservando os denominadores e rankings globais.
