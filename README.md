# Latine Lege

Aprender a ler latim em contexto, combinando leitura contínua, apoio por palavra e recuperação ativa.

**Leitor dos 73 livros da Vulgata.** Em Gênesis 1, os números abrem tradução própria e gramática dos 31 versículos; [todas as 538 ocorrências](pesquisa/ux-leitura/GN-1-26-31.md) abrem uma ficha com fontes e uma [explicação daquela palavra na frase](pesquisa/ux-leitura/APROFUNDAMENTO-GN-1-I.md). Em [534 há pelo menos um ramo selecionado](pesquisa/ux-leitura/APROFUNDAMENTO-GN-1-C.md); nas outras quatro a ficha explica a formação ou a dúvida sem inventar descendentes. Em Gn 1,27, abra a primeira ocorrência de *imáginem* e use **Sentido e fontes** para compará-la à segunda. As sete lições completas, com glosas e revisão, continuam em Gn 1,1–7. Sem instalação, backend, fontes remotas, dependências de execução ou chamadas a modelos.

**Para seguir um ramo:** em Gn 1,5, toque em *ténebras* e escolha *trevas* para ver a forma galego-portuguesa *tẽevras*. Em **Sentido e fontes**, compare *ténebras* com *Noctem*: o que recebe o nome está no plural, o nome dado no singular. **Explore a família** oferece [390 tópicos nas 127 famílias](pesquisa/ux-leitura/APROFUNDAMENTO-GN-1-K.md), sem interromper a leitura. Em [Gn 1,2](https://leovicenzi.github.io/latine-lege/#Genesis/1/2/12), toque em *abýssi* e compare os ramos portugueses *abismo → abismar* e *abisso → abissal*. Em Gn 1,20, toque em *super* para localizar as aves entre a terra e o firmamento e descobrir [o que *superar* tem a ver com *sobrar*](pesquisa/ux-leitura/APROFUNDAMENTO-GN-1-H.md#o-pão-que-sobrou-e-o-adversário-que-não-se-conseguiu-vencer). Em Gn 1,30, compare *quæ* e *quibus*: os mesmos seres se movem e têm vida. Em *quibus*, descubra [como o pronome passou a designar dinheiro no francês de Victor Hugo](pesquisa/ux-leitura/APROFUNDAMENTO-GN-1-G.md#de-quibus-a-dinheiro).

**Para reencontrar uma palavra:** em [Gn 1,9](https://leovicenzi.github.io/latine-lege/#Genesis/1/9/4), toque em *Congregéntur* e procure **A mesma palavra junto ao poço**. Em Gn 29,8, o que se reúne já não são as águas, mas os animais que vão beber. Em *appáreat*, compare *aparecer → desaparecer* e veja onde entra o prefixo *des-*.

**Para ler a frase:** em [Gn 1,6](https://leovicenzi.github.io/latine-lege/#Genesis/1/6/8), toque em *aquárum* e abra **Sentido e fontes**. Compare *aquárum*, *aquas* e *aquis*: no meio de quê? Separar o quê? De quê? Em Gn 1,14, toque no primeiro *in* e compare com o segundo. Um indica **onde** estão os luzeiros, o outro **para que** servem. Cada um dos 79 *et* e 16 *in* do capítulo realça as palavras que ajudam a entender sua função. Em Gn 1,11, compare *faciéntem semen* com *fáciens fructum* para descobrir [por que a forma muda quando a leitura passa da erva à árvore](pesquisa/ux-leitura/APROFUNDAMENTO-GN-1-F.md).

## Acessar pela internet

Sem instalação ou conta no GitHub, inclusive pelo celular:

- **Leitor e Estatísticas:** https://leovicenzi.github.io/latine-lege/
- **Lições estáticas:** https://leovicenzi.github.io/latine-lege/licoes.html
- **Biblioteca de Gn 1,1 — traduções e santos:** https://leovicenzi.github.io/latine-lege/adendos/genesis-1-1/
- **Biblioteca de Gn 1,2 — terra, trevas e Espírito:** https://leovicenzi.github.io/latine-lege/adendos/genesis-1-2/
- **Biblioteca de Gn 1,3 — a palavra e a luz:** https://leovicenzi.github.io/latine-lege/adendos/genesis-1-3/
- **Pesquisa sobre índices semânticos:** https://leovicenzi.github.io/latine-lege/pesquisa/indice-2-semantico/

A hospedagem é o GitHub Pages, com HTTPS. A publicação automática confere o leitor da `main` e inclui o relatório HTML da branch `pesquisa/indice-2-semantico`, sem incorporar a pesquisa à interface de leitura. Veja [como funciona a publicação](docs/HOSPEDAGEM.md).

## Abrir offline

Abra `index.html` diretamente no navegador. Ou, na raiz do projeto:

```sh
python3 -m http.server 8080
```

Visite `http://localhost:8080`. Tanto a abertura direta quanto o servidor local funcionam sem internet. Em checkout novo do código-fonte, reconstitua antes as cópias públicas com `sh scripts/construir_haskell.sh resources` (requer GHC); o site já empacotado não exige ferramentas de construção. Em hospedagem web, não há service worker ou garantia de cache offline; para uso offline, baixe o projeto completo. Links externos são opcionais.

## Quatro áreas

- **Ler:** capítulo latino, ajuda lateral/no painel móvel e consulta dos índices por palavra, com os controles de livro, capítulo e versículo à vista. A navegação cobre os 73 livros. Em Gn 1 no modo Latim, abra uma árvore e escolha uma folha para [seguir o ramo e ler a relação](pesquisa/ux-leitura/ARVORE-INTERATIVA.md). Com teclado, use Tab para alcançar as folhas, Enter para selecionar e Esc para voltar à palavra. Em Gn 1,3, toque em *Fiat* ou *facta*, abra **Sentido e fontes** e compare [a ordem com sua realização](pesquisa/ux-leitura/FIAT-FACTA.md). **Explore a família** reúne os outros ramos e suas fontes. Um link visível abre a biblioteca de Gn 1,1 em outra aba.
- **Revisar:** uma pergunta por vez, com resposta inicialmente oculta. Marque palavras ou uma construção durante a leitura, ou consulte todas as **23 perguntas editoriais**. Perguntas de vocabulário são montadas apenas para palavras com glosa revisada. “Ainda difícil” e “Reconheci em contexto” valem para aquela pergunta, não para o domínio de um lema. Sem agendador, cota ou cronômetro.
- **Explorar:** busca e rankings separados por **conteúdo preparado**, **marcado como lido nesta sessão** e **Vulgata inteira**. A contagem global cobre somente formas, sem lematização automática. Lemas e bases exigem anotação editorial e mostram sua cobertura.

- **Estatísticas:** **Formas**, sem distinção de caixa, é a consulta principal; a alternativa são **Agrupamentos lexicais provisórios**, distinguindo famílias propostas de grupos apenas gráficos. Há concordância integral, busca por palavra ou número, filtros de frequência e comparação dos 73 livros. A opção avançada habilita grafias exatas sensíveis à caixa. Os três conjuntos de dados e seus IDs históricos foram preservados, sem renumeração; a interface não os apresenta como três vocabulários equivalentes. Formas conserva acentos e ligaturas, não agrupa flexões nem desambigua homógrafos.

Em **Estatísticas**, o novo laboratório **A forma se repete. A relação precisa de contexto** apresenta mapas de calor separados para substantivos e construções verbais, paradigmas de casos/declinações/conjugações e barras de terminações gráficas. **Escopos separados:** grafias dos 612.431 tokens; 538 tokens revistos em Gn1,1–31, com 170 substantivos e 98 construções decididas, mais três casos e três tempos explicitamente pendentes fora dos mapas; inventário parcial de 175 formas de 13 verbos cotejado no corpus inteiro. Não existe censo morfossintático global: esses mapas não são frequências confirmadas dos casos ou tempos de toda a Bíblia. Ambiguidades e lacunas permanecem visíveis. [Painel independente, também sem JS](estatisticas/gramatica/index.html) · [Método e fontes](docs/GRAMATICA-ESTATISTICAS.md).

Em **Estatísticas**, a seção **Quantas entradas dividem cada posição?** apresenta o ranking denso em um gráfico de barras interativo: **465 níveis** em Formas, **461** nos agrupamentos provisórios e **461** nas grafias exatas avançadas. A altura indica quantas entradas estão empatadas. Alterne entre escala logarítmica e linear, selecione uma posição e consulte a lista de palavras ou a tabela acessível. As 21.741 formas de ocorrência única representam 46,68% das formas, mas apenas 3,55% das ocorrências.

Em **Estatísticas**, a média principal **612.431 ÷ 46.570 ≈ 13,15076** significa cerca de 13 ocorrências por forma sem distinção de caixa, não que toda palavra apareça esse número de vezes. **4.436 formas** estão acima da média (14 ou mais ocorrências) e **42.134** abaixo (13 ou menos), comparando inteiros, sem arredondar o corte. O painel expansível oferece a lista completa acima da média, com busca, páginas de 40 e links para a primeira aparição. Esse resumo continua global e baseado em Formas, independentemente dos filtros ou de consultas avançadas escolhidas em outros painéis.

O novo painel **Faixas de frequência e cobertura do texto** compara uma hierarquia exploratória por médias sucessivas com núcleos cumulativos de cobertura, em qualquer índice. Mostra tipos, ocorrências e percentuais, explica os cortes e mantém empates inteiros. Os botões consultam as entradas da faixa ou do núcleo na lista abaixo. Não atribuímos rótulos universais de “raro/comum”, níveis de aprendizado ou categorias semânticas. Uma curva ordinal log–log permite explorar Zipf sem alegar ajuste estatístico. Veja [critérios e fontes](docs/FREQUENCIA.md).

A consulta também permite filtrar hapax ou entradas acima/abaixo da média do índice escolhido e ver **em quantos livros cada entrada ocorre**. Presença em livros não é dispersão ajustada: livros têm tamanhos diferentes. Filtros não alteram rankings ou totais globais.

Em **Ler**, passe o ponteiro sobre uma palavra para consultar primeiro sua forma sem distinção de caixa e depois seu agrupamento provisório, com contagens e próximas ocorrências. A grafia exata e seu ID permanecem em um detalhe avançado inicialmente fechado. O foco por teclado também abre a caixa; F2 permite entrar nela e Esc fecha. No celular, toque na palavra para consultar os mesmos dados no painel. Os links levam à ocorrência precisa, inclusive dentro do mesmo versículo.

**Índices integrais:** 612.431 ocorrências, **51.272 grafias exatas**, **46.570 grafias sem distinção de caixa** e **46.259 grupos provisórios**. Exemplo real de Formas: `cælum` (172) + `Cælum` (8) = 180, sem confundir æ com ae. O último total **não é um número certificado de lemas ou raízes**: há 13 famílias editoriais propostas, cobrindo 14.113 ocorrências; o restante agrupa apenas variantes gráficas e precisa de análise lexical. Veja [o método e os limites](docs/INDICES.md).

A navegação não marca leitura automaticamente. Marcações e respostas ficam **somente na memória da página**, desaparecendo ao recarregar; não há histórico pessoal persistido. Só o tema é salvo. A referência atual fica no endereço, por exemplo `index.html#Genesis/1/6`, e pode ser guardada como favorito.

O texto latino completo pode ser lido independentemente das lições. Onde o apoio ainda não foi preparado, isso é indicado explicitamente: uma glosa de outro contexto não é transplantada automaticamente. Não há tradução portuguesa integral.

## Atlas das palavras

**Retirado da publicação a pedido do usuário.** O protótipo confundia datas de comparação, atestações, janelas editoriais e eventos históricos num único dial. O acervo permanece no Git para auditoria, mas não é carregado pelo leitor, gerado pela construção principal ou empacotado no site. Não republicar sem revisão do modelo de dados e aprovação. A documentação antiga descreve um experimento rejeitado, não uma funcionalidade recomendada. A análise registro a registro e a proposta de tipos estão em `pesquisa/atlas-revisao/` no acervo Git; não há nova interface implementada.

## Leitor principal e experimentação separada

A Jornada anterior foi retirada da interface principal após avaliação de usabilidade: misturava leitura, perguntas, fases e aprofundamentos numa mesma tela. O leitor anterior foi restaurado; o próximo jogo será pesquisado e experimentado em branch separada, sem substituir o leitor publicado.

O material editorial da primeira tentativa permanece em `arquivo/jornada/estudo-guiado.json`, validado por `scripts/estudo_guiado.py` (a cópia pública bruta anterior `data/estudo-guiado.json` é reconstruível): **13 unidades e 42 ocorrências conferidas**, reutilizáveis sem obrigar uma interface específica. Esses dados não são carregados pelo leitor. As 23 perguntas de Revisar continuam disponíveis.

## Biblioteca: Gn 1,1 através das línguas e dos séculos

O link **Biblioteca de Gn 1,1** aparece na tela principal e abre outra aba, preservando as marcações da sessão no leitor. A biblioteca também pode ser aberta pelo apoio de Gn 1,1 e por `licoes.html`. Para preservar a sessão, volte à aba original; o link da biblioteca para o leitor abre outra página, não recupera marcações de outra aba.

A amostra reúne **25 testemunhos de tradução**, em latim, português, espanhol, francês, italiano, inglês, catalão, galego e romeno; **18 comentários**, incluindo oito santos e uma ponte medieval por Isidoro, Beda, Alcuíno, Glossa ordinaria, Pedro Comestor e Nicolau de Lira; **seis fichas de recepção e transmissão**, **93 fontes utilizadas** e **264 tentativas de obtenção registradas**, incluindo falhas e descartes. Hebraico e grego entram como controles, não como traduções da Vulgata. Há cronologia, fichas de edições, comparação das sete palavras e sete desafios opcionais, sem pontos.

A pesquisa separa data da tradição e data do exemplar. Figueiredo foi conferido visualmente num impresso de **1885** (`Deos`, `Ceo`); a KJV do portal corresponde à impressão de **1987**, não à tipografia de 1611; Wycliffe é citada em edição modernizada de **2001**. Não apresentamos revisões recentes como testemunhos literais das primeiras traduções. A divergência `crió / creó` entre páginas associadas à tradição Reina-Valera fica registrada, sem harmonização silenciosa.

Os comentários distinguem tradução literal, interpretação teológica, sentido espiritual e discussão do hebraico. As sínteses em português são próprias e os loci estão identificados; não são citações portuguesas atribuídas aos santos. Isso é uma **amostra ampliável**, não levantamento exaustivo de todos os comentários ou todas as traduções.

Edite `editorial/adendos/genesis-1-1.json`, a camada adicional `editorial/adendos/genesis-1-1-medieval.json`, `templates/adendo-genesis.html` e os assets `adendo.*`; os registros de acesso são `documental/adendos/genesis-1-1-consultas.json` e `documental/adendos/genesis-1-1-medieval-consultas.json`, com novas fontes anotadas em `documental/adendos/genesis-1-1-medieval-fontes.json`. As URLs anteriores `data/adendos/...` são cópias públicas geradas, nunca origens de edição. A composição preserva as citações anteriores e distingue traduções, alusões das Cantigas 172/307 e notícias de tradições ainda sem a abertura conferida. Veja [relatório medieval e próximos cotejos](docs/BIBLIOTECA-MEDIEVAL.md). Os módulos Haskell `Library`/`Etymology`, integrados por `Site`, produzem a página estática a partir das entradas declaradas em `editorial/projeto.json`. O conteúdo funciona por `file://` e sem JavaScript; somente os links externos exigem rede. As fontes integrais obtidas durante a pesquisa não foram copiadas para a publicação.

## Biblioteca: Gn 1,2 — terra, trevas e Espírito

No mesmo formato de Gn 1,1, a [biblioteca de Gn 1,2](adendos/genesis-1-2/index.html) reúne **22 testemunhos em nove línguas**, **18 fichas de palavras**, **13 comentários**, **três fichas de transmissão/comparação**, **dez exercícios com respostas ocultas**, **37 fontes utilizadas** e **42 tentativas de obtenção auditadas**. Inclui Beda em imagem da PL91 cols.15–16 e Figueiredo1885 em imagem, sem confundir Espírito/vento/sopro, `ferebátur/superferebatur`, presença/ausência de `erant`, tradução atribuída e comentário próprio.

Selecionar Gn 1,2 no leitor muda o destino do link da biblioteca, sem acrescentar um painel nem perder marcações; a abertura continua em nova aba. As duas bibliotecas se interligam e também estão acessíveis em `licoes.html`. Edite `editorial/adendos/genesis-1-2.json`, sua auditoria `documental/adendos/genesis-1-2-consultas.json` e `templates/adendo-genesis-1-2.html`; gere com `sh scripts/construir_haskell.sh sync`. Veja [fontes, controles e pendências](docs/BIBLIOTECA-GN-1-2.md). A biblioteca funciona offline, por `file://` e sem JavaScript; o jogo experimental permanece separado.

## Biblioteca: Gn 1,3 — a palavra e a luz

A [biblioteca de Gn 1,3](adendos/genesis-1-3/index.html) acrescenta **22 traduções em nove línguas, oito posições, 13 comentários, três fichas de transmissão e dez exercícios**. Separa `Fiat lux` da realização `facta est lux`, sujeito de agente, a conjunção `-que` de flexão e a tradução de aplicações espirituais. Figueiredo1885 e BedaPL91 cols.16–17 foram examinados em imagem. A ficha judaica é de Ramban; o endpoint vazio de Rashi não foi preenchido com uma atribuição inventada.

São **36 fontes textuais/bibliográficas**, com **14 novas obtenções e 22 releituras de cache**, não 36 novas requisições. A extensão etimológica cobre as oito posições com sete lemas, reutiliza `deus/et/sum` e acrescenta quatro análises e **17 fontes lexicográficas** auditadas separadamente. O leitor aponta para a biblioteca correspondente ao selecionar Gn1,1–3, sempre em nova aba. Veja [consulta efetiva, arquivos e limites](docs/BIBLIOTECA-GN-1-3.md). O corpus, índices e lições permanecem intactos; o jogo continua em branch separada.

## Etimologia inicial de Gn 1,1–2

A seção **Etimologia palavra por palavra** cobre as **25 posições de Gn 1,1–2**, com **18 análises de lemas**, formação, flexão, história dos sentidos e comparações classificadas entre português, espanhol, francês, italiano e inglês quando documentadas. Distingue herança, empréstimo, família, cognato distante e mera equivalência; a origem remota incerta de `inánis` e `cælum` permanece incerta.

`Principium` é explicado pela família de `princeps`, primeiro/que ocupa a primeira posição. A leitura **no Filho** é apresentada com o argumento e o limite expresso de Jerônimo: interpretação cristológica, não etimologia, nem tradução literal do hebraico. A pesquisa tem **91 fontes utilizadas e 126 tentativas auditadas**, contadas separadamente das fontes anteriores. Veja [método, fontes e limites](docs/ETIMOLOGIA-GN-1-1-2.md). Edite `editorial/adendos/genesis-etimologias.json`, suas fontes/consultas em `documental/adendos/genesis-etimologias*.json` e o módulo Haskell `core/build-src/LatineLege/Build/Etymology.hs`; regenere as páginas com o gerador principal. Funciona offline e sem JavaScript.

## Núcleo Haskell e pesquisa documental de Gn 1,1

O novo núcleo em `core/` valida e consulta dossiês de evidências, sem substituir o leitor ou republicar o atlas. A pesquisa das sete palavras reúne **100 evidências, 66 recursos/URLs deduplicados, 27 ocorrências selecionadas e nove notícias secundárias**, com fontes, loci, incertezas e auditoria. Inclui leitura de Terêncio, Lucrécio e Cícero em transcrições identificadas como tais, além de Gn 1,1 conferido em imagem de um impresso catalogado como de 1598 — data bibliográfica reportada, não primeira ocorrência dos lexemas.

O núcleo separa contagem gráfica, identificação lexical, relações etimológicas e papéis das datas. Não decide identidade de palavras por busca fuzzy, não fabrica ano de origem e mantém resultados temporalmente incomparáveis. **Essas 27 ocorrências são uma seleção documental, não os totais globais da seção de flexões abaixo.** Consulte o [relatório, pesquisa e limites](docs/ETIMOLOGIA-CORE-GN-1-1.md); entrada curada, com alegações editoriais, em `documental/etymology/genesis-1-1.json` (não fonte primária por causa do diretório), contrato e comandos em `core/SCHEMA.md` e `core/README.md`.

```sh
cd core
cabal build all
cabal test all --test-show-details=direct
cabal run latine-lege-core -- dossier ../documental/etymology/genesis-1-1.json la-principium
```

GHC/Cabal são ferramentas de desenvolvimento, sem nova dependência de execução no site, backend ou estado pessoal persistido. Instalar o GHC pode usar rede; compilar com suas bibliotecas boot e consultar os dados não exige downloads. O schema documental v1 agora tem records/ADTs explícitos para todos os registros; o `Dataset` opaco só aceita dados após validação de campos, referências e evidências. Pesquisa filológica externa e identificação de testemunhos continuam pendentes.

## Flexões e contagens das sete palavras de Gn 1,1

A [nova seção da biblioteca](adendos/genesis-1-1/index.html#flexoes) reúne **sete fichas e 40 formas de referência atestadas**, com análise gramatical, grafias exatas, exemplos comentados e ocorrências no corpus completo. Os totais por lema/palavra são: **in: 22.662; principium: 70; creo: 89; deus: 5.177; caelum: 836; et: 51.038; terra: 3.153**. `in` e `et` são invariáveis, não paradigmas flexionais.

Formas livres e formas com a conjunção enclítica `-que` ficam separadas. Grafias sincréticas não recebem uma contagem duplicada para cada caso. Há revisão contextual dos 15 `creáta` (cinco femininos singulares/dez neutros plurais) e exclusões dos homógrafos de outros lemas. As contagens integrais incluem notas e outros trechos entre colchetes do corpus; cada ficha mostra essa parcela e a restante. Por exemplo, `princípium` tem 24 ocorrências integrais, mas 23 fora dos colchetes. O recorte fora de colchetes não é apresentado como edição crítica depurada.

Edite `editorial/adendos/genesis-1-1-flexoes.json`. Os módulos Haskell `Flexions`/`FlexionsRender`, integrados diretamente à composição Haskell, produzem o JSON de contagens e o [relatório completo](docs/FLEXOES-GN-1-1.md). Não edite esses resultados à mão. A análise não modifica o corpus, os índices, as lições ou o jogo experimental; fontes morfológicas são releituras dos verbetes já auditados, não novas obtenções HTTP.

## Camadas de apoio

- Citação latina exata, com acentos, ligaturas e pontuação do corpus.
- Glosa contextual curta por palavra e pista de função.
- Leitura corrida própria e modo opcional de latim com glosas.
- Explicação da cena, gramática e etimologia opcionais.
- Breves citações de Matos Soares separadas das explicações próprias.
- Encontros do mesmo lema nas lições, sem equiparar repetição a aprendizado.

Gn 1,7 acrescenta a execução da ordem: `fecit`, `divisítque`, `quæ erant`, `sub firmaménto / super firmaméntum`, `ab his` e `Et factum est ita`. São quatro perguntas novas, preservando as 19 anteriores. As glosas e a leitura própria permanecem separadas da breve citação conferida de Matos Soares.

**Sem JavaScript:** `index.html` mostra Gênesis 1 e a tradução própria com construções comentadas; `licoes.html` oferece as sete lições completas, com aprofundamentos e respostas em controles nativos. As árvores ancoradas e os índices de palavra são interativos. A navegação pelos demais livros e as quatro áreas interativas usam JavaScript. Não exigem servidor nem rede externa.

## Estrutura

```text
index.html                  leitor gerado; não editar diretamente
licoes.html                 sete lições completas, geradas, utilizáveis sem JS
templates/index.html        estrutura do leitor
assets/style.css            estilos responsivos, temas e impressão
assets/app.js               leitor offline, navegação e estado transitório
arquivo/jornada/estudo-guiado.json acervo da primeira tentativa, fora da interface
scripts/estudo_guiado.py    valida referências, palavras, contexto e desafios
assets/books/*.js           73 livros locais gerados, carregados sob demanda
assets/corpus-frequency.js  contagem global de formas normalizadas, gerada
assets/indices.js           caixas por palavra, filtros e aba Estatísticas
assets/vocabulary.js        modelo compartilhado dos três índices e diagnósticos
assets/ranking.js           gráfico de empates e consulta das posições do ranking
assets/distribution.js      faixas por médias, cobertura e curva ordinal log–log
assets/indices-data.js      três índices e concordância gerados; carga sob demanda
editorial/familias.json     regras editoriais propostas, editáveis
data/estatisticas-indices.json resumo gerado dos três índices
core/build-src/LatineLege/Build/Indices.hs índices e frequência global, sem stemming
docs/INDICES.md             numeração, identidade, concordância e limites
editorial/licoes/*.json     apoio editorial, glosas e perguntas por versículo
editorial/leituras.json     referências ordenadas e anotações por ocorrência
editorial/livros.tsv        ordem/títulos do catálogo para o construtor Haskell
editorial/projeto.json      declaração das camadas consumidas pelo novo construtor
editorial/distribuicao.json mapa autoritativo das 22 cópias públicas exatas
editorial/adendos/*.json    conteúdo e inventários das bibliotecas, editáveis
documental/                fontes, auditorias e dossiês curados; não fontes primárias por definição
arquivo/atlas/             JSON/cartografia do protótipo retirado; não publicado
data/                      somente distribuição calculada ou copiada; nunca editar
core/build-src/             importação, Unicode, índices, frequências e geração Haskell
scripts/construir_haskell.sh construtor usando só bibliotecas fornecidas com GHC
dist/haskell/               artefatos reconstruíveis (ignorados pelo Git)
data/repeticoes.json        log e rankings do conteúdo preparado, gerados
data/catalogo.json          catálogo de livros/capítulos, gerado
scripts/construir.py        exec opcional de compatibilidade para sync/sync-check
core/build-src/LatineLege/Build/Frequency.hs contagens e progressão editoriais
tests/build_adapter.py     acesso exclusivo dos testes ao núcleo Haskell
tests/material_adapter.py  diagnósticos gramaticais/flexionais dos testes
tests/site_adapter.py      diagnósticos das bibliotecas, sem renderizador Python
tests/text_oracle.py        comparação textual independente, só para testes
docs/FREQUENCIA.md          critérios dos três recortes
docs/LOG-LEITURAS.md         log editorial gerado por ocorrência
corpus/vulgate/             transcrição recebida: capítulo TAB versículo TAB texto
docs/METODO.md              princípios pedagógicos
docs/PROVENIENCIA.md        origens, limitações e direitos
docs/corpus-manifest.json   integridade dos originais copiados
docs/contexto/              referências históricas, não dependências
.pi/skills/                 instruções para preparar conteúdo
tests/                      testes de geração, conteúdo e navegador
```

## Migração: fontes, editorial e saídas Haskell

Haskell já importa os 73 livros, valida as anotações, calcula os três índices/concordâncias, as frequências exatas/normalizadas e a progressão anotada, e gera lições estáticas, catálogo e payloads dos livros. Os antigos geradores Python foram retirados; composição principal, bibliotecas e etimologias agora também usam funções Haskell, sem pontes de produção. Unicode 15.0.0 fixa lowercase completo, NFD e remoção somente de Mn, sem aproximações nem alterações nas citações. Pages publica essas saídas após verificar a equivalência; IDs, posições e contagens anteriores são preservados. Flexões e gramática também são calculadas/renderizadas em Haskell: inventários, exclusões, pendências, colchetes, mapas e painel independente. `scripts/flexoes_genesis.py` e `scripts/gramatica.py` foram retirados, assim como a normalização Python da construção. `Reader` compõe o leitor; `Library`/`Etymology` compõem as três bibliotecas. Nas migrações, a paridade preservou esses HTMLs, exceto a ordem das chaves do JSON embutido no leitor (conteúdo e arrays iguais). A simplificação posterior altera a apresentação do leitor e seus padrões de consulta, não os dados dos índices. Python permanece nos testes/verificadores e em uma chamada antiga opcional de compatibilidade, não na geração de conteúdo. Os cálculos recebem as entradas editoriais declaradas em `editorial/projeto.json`, nunca os relatórios gerados antigos.

```sh
sh scripts/construir_haskell.sh test
sh scripts/construir_haskell.sh build
sh scripts/construir_haskell.sh check
sh scripts/construir_haskell.sh verify-legacy
```

O construtor novo não usa Cabal, Python, Aeson, executáveis de hash ou rede: apenas GHC e bibliotecas que o acompanham. JSON e SHA-256 foram integrados ao código, com testes. O núcleo documental também deixou de usar Aeson e compartilha o parser JSON local, sem depender da orquestração do site. `sh scripts/nucleo_haskell.sh compile|test` o compila somente com bibliotecas do GHC; os registros do schema documental v1 estão tipados e as consultas não releem campos JSON. Resultados e manifestos ficam em `dist/haskell/`; não é ainda uma distribuição completa do site. Leia [a migração e seus limites](docs/MIGRACAO-HASKELL.md) e [a distinção das camadas](editorial/README.md). Contagens exatas não são lemas, e uma transcrição local não é um autógrafo.

### Separação física das entradas

Os 26 arquivos de origem restantes foram movidos sem mudar bytes: nove para `editorial/`, 12 para `documental/` e cinco para `arquivo/`. As URLs públicas anteriores `data/...` são preservadas por 22 cópias exatas declaradas em `editorial/distribuicao.json` (campo opcional `distribution` do projeto), incluídas no plano/manifesto Haskell com SHA-256. São cópias ignoradas pelo Git, não espelhos editáveis; os cinco JSON calculados já rastreados continuam como resultados. Os namespaces de origem nunca são publicados. Atlas/cartografia permanecem ausentes; a cópia bruta anterior da Jornada não restaura a interface retirada.

As entradas analíticas/de publicação são somente leitura e limitadas por papel a `editorial/` e `documental/`; recusam `data/`, `arquivo/` e aliases simbólicos. O build não depende dos espelhos antigos. Referências históricas embutidas continuam intactas: sua resolução pelo mapa verifica existência, não consulta corpos ou inventa releituras. Hashes, `readState`, `readAt`, citações e datas permanecem iguais. O plano de cópias não conclui o empacotador integral de documentos/pesquisa. Veja a [tabela de origens e URLs](docs/MIGRACAO-HASKELL.md#separação-física-das-entradas-e-cópias-públicas).

## Tema

Sem preferência salva, a página segue `prefers-color-scheme`, inclusive se o sistema mudar enquanto ela está aberta. O seletor Sistema / Claro / Escuro salva **somente o tema** em `localStorage`. Sistema apaga essa preferência. Sem armazenamento, a seleção vale só enquanto a página estiver aberta; sem JavaScript, o CSS segue o sistema. A impressão usa fundo branco.

## Preparar conteúdo, gerar e testar

As lições são editadas em `editorial/licoes/`; as anotações, em `editorial/leituras.json`. O gerador confere as palavras contra o corpus, mantendo texto e análise separados. Não edite manualmente `index.html`, `licoes.html`, livros derivados ou rankings. A construção de conteúdo requer apenas GHC e suas bibliotecas boot; o site pronto não exige GHC nem Python. O bloco `publication` declara os templates e os dados/auditorias das bibliotecas. A publicação monta recursos documentais e de pesquisa adicionais por whitelist. Execute `sh scripts/construir_haskell.sh build` antes de `check` se ainda não tiver as saídas em `dist/haskell/`.

```sh
sh scripts/construir_haskell.sh resources  # checkout limpo: 22 cópias antes de sync-check/navegador
sh scripts/construir_haskell.sh sync       # atualiza resultados e cópias públicas na raiz
sh scripts/construir_haskell.sh sync-check # confere a raiz, sem escrever
sh scripts/construir_haskell.sh check # confere saídas Haskell, JSON/log inclusos
LATINE_LEGE_BUILD="$PWD/core/dist-build/latine-lege-build" python3 -m unittest discover -s tests -v
node tests/vocabulary-model.cjs       # teste do modelo, só Node, sem pacotes
```

O recorte preparado tem **7 versículos, 91 ocorrências, 59 formas, 40 lemas e 32 bases didáticas**, cobrindo 62 ocorrências com base anotada. Cada versículo entra uma vez, independentemente de visitas, marcações ou revisão. A Vulgata inteira tem **612.431 ocorrências e 46.316 formas normalizadas** nesta tokenização. Veja `docs/FREQUENCIA.md` para critérios e limites.

Testes de navegador opcionais, com Playwright já disponível no ambiente de desenvolvimento:

```sh
node tests/theme-browser.cjs
node tests/reader-browser.cjs
node tests/indices-browser.cjs
node tests/grammar-browser.cjs
node tests/ranking-browser.cjs
node tests/distribution-browser.cjs
node tests/addendum-browser.cjs
# Ou, para cada teste, use o Google Chrome instalado:
PLAYWRIGHT_CHANNEL=chrome node tests/reader-browser.cjs
```

Eles verificam temas, contraste, impressão, armazenamento bloqueado, alternativa sem JavaScript, navegação entre livros, painel móvel, consulta contextual, revisão, rankings separados, três índices, próximas ocorrências, médias sucessivas, cobertura sem dividir empates, presença em livros, estatísticas e ausência de persistência de estudo. Playwright não é dependência da aplicação.

Integridade automatizada não certifica a análise linguística nem substitui revisão de acessibilidade com leitor de tela.

## Skills no Pi

Inicie o Pi na raiz do repositório. As skills de projeto são:

- `/skill:traducao-isotopica` — alinhamento e tradução contextual;
- `/skill:etimologia-latim-contextual` — pesquisa histórica e evidências;
- `/skill:familias-etimologicas-versiculo Gn 1,2` — pesquisa completa por posição, com busca em várias etapas, verificação inversa e lacunas justificadas. [Exemplo: a descoberta de inanição](.pi/skills/familias-etimologicas-versiculo/references/inanis.md);
- `/skill:licao-contextual` — lições e recuperação ativa.

Se houver uma skill global com o mesmo nome, confira qual foi carregada. Não há pipeline automático de tradução ou integração com modelos na aplicação.

## Publicação

Os 73 livros latinos foram copiados sem alterações. O corpus completo de Matos Soares permanece fora dos arquivos e do histórico público. Há somente breves citações atribuídas de Gn 1,1–7, para estudo. Não acrescente a tradução integral sem verificar autorização ou domínio público aplicável.

Nenhuma licença geral foi escolhida para código e notas novas. Repositório público não significa licença irrestrita; consulte `docs/PROVENIENCIA.md`. O apoio é um rascunho editorial, ainda sujeito a revisão linguística externa.
