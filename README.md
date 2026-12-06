# Latine Lege

Aprender a ler latim em contexto, combinando leitura contínua, apoio por palavra e recuperação ativa.

**Leitor dos 73 livros da Vulgata, com apoio contextual preparado para Gênesis 1,1–7.** Sem instalação, backend, fontes remotas, dependências de execução ou chamadas a modelos.

## Acessar pela internet

Sem instalação ou conta no GitHub, inclusive pelo celular:

- **Leitor e Estatísticas:** https://leovicenzi.github.io/latine-lege/
- **Lições estáticas:** https://leovicenzi.github.io/latine-lege/licoes.html
- **Biblioteca de Gn 1,1 — traduções e santos:** https://leovicenzi.github.io/latine-lege/adendos/genesis-1-1/
- **Pesquisa sobre índices semânticos:** https://leovicenzi.github.io/latine-lege/pesquisa/indice-2-semantico/

A hospedagem é o GitHub Pages, com HTTPS. A publicação automática confere o leitor da `main` e inclui o relatório HTML da branch `pesquisa/indice-2-semantico`, sem incorporar a pesquisa à interface de leitura. Veja [como funciona a publicação](docs/HOSPEDAGEM.md).

## Abrir offline

Abra `index.html` diretamente no navegador. Ou, na raiz do projeto:

```sh
python3 -m http.server 8080
```

Visite `http://localhost:8080`. Os arquivos necessários estão no repositório: tanto a abertura direta quanto o servidor local funcionam sem internet. Em hospedagem web, não há service worker ou garantia de cache offline; para uso offline, baixe o projeto completo. Links externos são opcionais.

## Quatro áreas

- **Ler:** começa em **Jornada · palavra por palavra**. Cada versículo é uma fase: interprete a construção com selos de função, compare mudanças em exemplos futuros e reconstrua o sentido do versículo. A opção **Leitura contínua** conserva o capítulo latino, a ajuda lateral/no painel móvel e a consulta dos índices por palavra. A navegação continua cobrindo os 73 livros.
- **Revisar:** uma pergunta por vez, com resposta inicialmente oculta. Marque palavras ou uma construção durante a leitura, ou consulte todas as **23 perguntas editoriais**. Perguntas de vocabulário são montadas apenas para palavras com glosa revisada. “Ainda difícil” e “Reconheci em contexto” valem para aquela pergunta, não para o domínio de um lema. Sem agendador, cota ou cronômetro.
- **Explorar:** busca e rankings separados por **conteúdo preparado**, **marcado como lido nesta sessão** e **Vulgata inteira**. A contagem global cobre somente formas, sem lematização automática. Lemas e bases exigem anotação editorial e mostram sua cobertura.

- **Estatísticas:** três índices numerados pela primeira aparição, concordância integral, busca por palavra ou número, filtros de frequência e comparação dos 73 livros. O índice 1 distingue grafias exatas; o índice 2 reúne **somente diferenças de caixa**, sem retirar acentos ou expandir ligaturas; o índice 3 conserva os agrupamentos provisórios e seus IDs anteriores, distinguindo famílias propostas de grupos apenas gráficos.

Em **Estatísticas**, a seção **Quantas entradas dividem cada posição?** apresenta o ranking denso em um gráfico de barras interativo: **461 níveis** de grafias exatas, **465** sem distinção de caixa e **461** de grupos provisórios. A altura indica quantas grafias ou grupos estão empatados. Alterne entre escala logarítmica e linear, selecione uma posição e consulte a lista de palavras ou a tabela acessível. A comparação entre parcela do vocabulário e parcela do texto destaca, por exemplo, que as 24.942 grafias de ocorrência única representam 48,65% das grafias, mas apenas 4,07% das ocorrências.

Em **Estatísticas**, a média **612.431 ÷ 51.272 ≈ 11,94475** significa cerca de 12 ocorrências por grafia exata distinta, não que toda palavra apareça 12 vezes. **5.217 grafias** estão acima da média (12 ou mais ocorrências) e **46.055** abaixo (11 ou menos). Como a lista acima da média é extensa, um painel expansível permite consultá-la integralmente, com busca, páginas de 40 e links para a primeira aparição. Os totais permanecem globais, independentemente dos filtros.

O novo painel **Faixas de frequência e cobertura do texto** compara uma hierarquia exploratória por médias sucessivas com núcleos cumulativos de cobertura, em qualquer índice. Mostra tipos, ocorrências e percentuais, explica os cortes e mantém empates inteiros. Os botões consultam as entradas da faixa ou do núcleo na lista abaixo. Não atribuímos rótulos universais de “raro/comum”, níveis de aprendizado ou categorias semânticas. Uma curva ordinal log–log permite explorar Zipf sem alegar ajuste estatístico. Veja [critérios e fontes](docs/FREQUENCIA.md).

A consulta também permite filtrar hapax ou entradas acima/abaixo da média do índice escolhido e ver **em quantos livros cada entrada ocorre**. Presença em livros não é dispersão ajustada: livros têm tamanhos diferentes. Filtros não alteram rankings ou totais globais.

No modo **Leitura contínua**, passe o ponteiro sobre uma palavra para ver seu número nos três índices, suas contagens e a próxima ocorrência de cada tipo. O foco por teclado também abre a caixa; F2 permite entrar nela e Esc fecha. No celular, toque na palavra para consultar os mesmos dados no painel. Os links levam à palavra exata, inclusive dentro do mesmo versículo.

**Índices integrais:** 612.431 ocorrências, **51.272 grafias exatas**, **46.570 grafias sem distinção de caixa** e **46.259 grupos provisórios**. Exemplo real do índice 2: `cælum` (172) + `Cælum` (8) = 180, sem confundir æ com ae. O último total **não é um número certificado de lemas ou raízes**: há 13 famílias editoriais propostas, cobrindo 14.113 ocorrências; o restante agrupa apenas variantes gráficas e precisa de análise lexical. Veja [o método e os limites](docs/INDICES.md).

A navegação não marca leitura automaticamente. Marcações e respostas ficam **somente na memória da página**, desaparecendo ao recarregar; não há histórico pessoal persistido. Só o tema é salvo. A referência atual fica no endereço, por exemplo `index.html#Genesis/1/6`, e pode ser guardada como favorito.

O texto latino completo pode ser lido independentemente das lições. Onde o apoio ainda não foi preparado, isso é indicado explicitamente: uma glosa de outro contexto não é transplantada automaticamente. Não há tradução portuguesa integral.

## Jornada de leitura · protótipo de jogo

O objetivo é compreender a Vulgata, não apenas acumular traduções. A Jornada acompanha uma palavra por vez, sempre com o versículo e um trecho de contexto. Os símbolos representam relações **naquela construção**: ◷ quando, ◆ quem age, ◇ o que recebe a ação, ◎ o que é descrito, ↔ de quem/de quê, entre outras. Eles não são substitutos mecânicos dos casos latinos; os termos técnicos ficam em aprofundamentos opcionais.

A amostra contém **13 unidades lexicais, 42 ocorrências contextualizadas e sete desafios de compreensão do versículo inteiro**. Todas as sete palavras de Gn 1,1 têm desafio de função. Há comparações como `terram → Terra` já em Gn 1,2, `Deus → Dei`, `princípio → princípium` e `cælum / cælo / cæli`. A mesma escrita pode ter funções diferentes. As prévias priorizam a próxima mudança entre **os exemplos revisados**, não uma lematização automática e exaustiva do corpus. Abrir uma prévia oferece retorno ao ponto original.

Os pontos são temporários: 10 por desafio resolvido sem abrir sua explicação, 5 se já houve erro, zero ao conferir a explicação. Um desafio não pontua duas vezes. Fases são percorridas ao conferir as palavras e o sentido do versículo; ajuda e treino aberto também permitem continuar, sem fingir correção automática ou domínio. Nas palavras ainda sem desafio fechado, o leitor escreve sua interpretação e compara com a pista editorial, sem pontos automáticos.

A leitura permanece livre: é possível explorar outras fases ou mudar para Leitura contínua. Não há vidas, punição por tempo, agendamento, conta, placar remoto ou persistência de pontos. Recarregar limpa o jogo; reiniciá-lo preserva o tema e as marcações do leitor. As 23 perguntas de Revisar continuam separadas dos novos desafios da Jornada.

Fontes editáveis: `data/estudo-guiado.json`, validadas por `scripts/estudo_guiado.py` e apresentadas em `assets/guided.js`. Veja [o método](docs/METODO.md).

## Adendo ao jogo: Gn 1,1 através das línguas e dos séculos

Na fase de Gn 1,1, **Biblioteca desta fase** abre uma aba na palavra atual, sem apagar pontos ou mover a leitura original. O adendo também está acessível pela Leitura contínua e por `licoes.html`. Para preservar a sessão, volte à aba original; o link do adendo para o leitor abre outra página, não recupera pontos.

A amostra reúne **20 testemunhos de tradução**, em latim, português, espanhol, francês, italiano e inglês; **12 comentários**, priorizando **seis santos** (Basílio, Ambrósio, Jerônimo, Agostinho, João Crisóstomo e Tomás de Aquino); **57 fontes utilizadas** e **114 tentativas de obtenção registradas**, incluindo falhas e descartes. Hebraico e grego entram como controles, não como traduções da Vulgata. Há cronologia, fichas de edições, comparação das sete palavras e sete desafios opcionais, sem pontos.

A pesquisa separa data da tradição e data do exemplar. Figueiredo foi conferido visualmente num impresso de **1885** (`Deos`, `Ceo`); a KJV do portal corresponde à impressão de **1987**, não à tipografia de 1611; Wycliffe é citada em edição modernizada de **2001**. Não apresentamos revisões recentes como testemunhos literais das primeiras traduções. A divergência `crió / creó` entre páginas associadas à tradição Reina-Valera fica registrada, sem harmonização silenciosa.

Os comentários distinguem tradução literal, interpretação teológica, sentido espiritual e discussão do hebraico. As sínteses em português são próprias e os loci estão identificados; não são citações portuguesas atribuídas aos santos. Isso é uma **amostra ampliável**, não levantamento exaustivo de todos os comentários ou todas as traduções.

Edite `data/adendos/genesis-1-1.json`, `templates/adendo-genesis.html` e os assets `adendo.*`; o registro de acessos está em `data/adendos/genesis-1-1-consultas.json`. `scripts/adendo_genesis.py`, integrado ao gerador principal, produz a página estática. O conteúdo funciona por `file://` e sem JavaScript; somente os links externos exigem rede. As fontes integrais obtidas durante a pesquisa não foram copiadas para a publicação.

## Camadas de apoio

- Citação latina exata, com acentos, ligaturas e pontuação do corpus.
- Glosa contextual curta por palavra e pista de função.
- Leitura corrida própria e modo opcional de latim com glosas.
- Explicação da cena, gramática e etimologia opcionais.
- Breves citações de Matos Soares separadas das explicações próprias.
- Encontros do mesmo lema nas lições, sem equiparar repetição a aprendizado.

Gn 1,7 acrescenta a execução da ordem: `fecit`, `divisítque`, `quæ erant`, `sub firmaménto / super firmaméntum`, `ab his` e `Et factum est ita`. São quatro perguntas novas, preservando as 19 anteriores. As glosas e a leitura própria permanecem separadas da breve citação conferida de Matos Soares.

**Sem JavaScript:** `index.html` mostra Gênesis 1; `licoes.html` oferece todas as sete lições, com aprofundamentos e respostas em controles nativos. A navegação pelos demais livros e as quatro áreas interativas usam JavaScript. Não exigem servidor nem rede externa.

## Estrutura

```text
index.html                  leitor gerado; não editar diretamente
licoes.html                 sete lições completas, geradas, utilizáveis sem JS
templates/index.html        estrutura do leitor
assets/style.css            estilos responsivos, temas e impressão
assets/app.js               leitor offline, navegação e estado transitório
assets/guided.js            jornada por palavra, selos, prévias e pontos temporários
data/estudo-guiado.json     exemplos e desafios editoriais do jogo
scripts/estudo_guiado.py    valida referências, palavras, contexto e desafios
assets/books/*.js           73 livros locais gerados, carregados sob demanda
assets/corpus-frequency.js  contagem global de formas normalizadas, gerada
assets/indices.js           caixas por palavra, filtros e aba Estatísticas
assets/vocabulary.js        modelo compartilhado dos três índices e diagnósticos
assets/ranking.js           gráfico de empates e consulta das posições do ranking
assets/distribution.js      faixas por médias, cobertura e curva ordinal log–log
assets/indices-data.js      três índices e concordância gerados; carga sob demanda
data/familias.json          regras editoriais propostas, editáveis
data/estatisticas-indices.json resumo gerado dos três índices
scripts/indices.py          construção dos índices, sem stemming automático
docs/INDICES.md             numeração, identidade, concordância e limites
data/licoes/*.json          apoio editorial, glosas e perguntas por versículo
data/leituras.json          referências ordenadas e anotações por ocorrência
data/repeticoes.json        log e rankings do conteúdo preparado, gerados
data/catalogo.json          catálogo de livros/capítulos, gerado
scripts/construir.py        construção reproduzível de todo o leitor
scripts/frequencia.py       contagem do percurso editorial
docs/FREQUENCIA.md          critérios dos três recortes
docs/LOG-LEITURAS.md         log editorial gerado por ocorrência
corpus/vulgate/             originais: capítulo TAB versículo TAB texto
docs/METODO.md              princípios pedagógicos
docs/PROVENIENCIA.md        origens, limitações e direitos
docs/corpus-manifest.json   integridade dos originais copiados
docs/contexto/              referências históricas, não dependências
.pi/skills/                 instruções para preparar conteúdo
tests/                      testes de geração, conteúdo e navegador
```

## Tema

Sem preferência salva, a página segue `prefers-color-scheme`, inclusive se o sistema mudar enquanto ela está aberta. O seletor Sistema / Claro / Escuro salva **somente o tema** em `localStorage`. Sistema apaga essa preferência. Sem armazenamento, a seleção vale só enquanto a página estiver aberta; sem JavaScript, o CSS segue o sistema. A impressão usa fundo branco.

## Preparar conteúdo, gerar e testar

As lições são editadas em `data/licoes/`; as anotações, em `data/leituras.json`. O gerador confere as palavras contra o corpus, mantendo texto e análise separados. Não edite manualmente `index.html`, `licoes.html`, livros derivados ou rankings.

```sh
python3 scripts/construir.py          # leitor, livros, versão estática e contagens
python3 scripts/construir.py --check  # confere tudo, sem escrever
python3 scripts/frequencia.py --check # confere JSON e log editorial
python3 -m unittest discover -s tests -v
node tests/vocabulary-model.cjs       # teste do modelo, só Node, sem pacotes
```

O recorte preparado tem **7 versículos, 91 ocorrências, 59 formas, 40 lemas e 32 bases didáticas**, cobrindo 62 ocorrências com base anotada. Cada versículo entra uma vez, independentemente de visitas, marcações ou revisão. A Vulgata inteira tem **612.431 ocorrências e 46.316 formas normalizadas** nesta tokenização. Veja `docs/FREQUENCIA.md` para critérios e limites.

Testes de navegador opcionais, com Playwright já disponível no ambiente de desenvolvimento:

```sh
node tests/theme-browser.cjs
node tests/reader-browser.cjs
node tests/indices-browser.cjs
node tests/ranking-browser.cjs
node tests/distribution-browser.cjs
node tests/guided-browser.cjs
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
- `/skill:licao-contextual` — lições e recuperação ativa.

Se houver uma skill global com o mesmo nome, confira qual foi carregada. Não há pipeline automático de tradução ou integração com modelos na aplicação.

## Publicação

Os 73 livros latinos foram copiados sem alterações. O corpus completo de Matos Soares permanece fora dos arquivos e do histórico público. Há somente breves citações atribuídas de Gn 1,1–7, para estudo. Não acrescente a tradução integral sem verificar autorização ou domínio público aplicável.

Nenhuma licença geral foi escolhida para código e notas novas. Repositório público não significa licença irrestrita; consulte `docs/PROVENIENCIA.md`. O apoio é um rascunho editorial, ainda sujeito a revisão linguística externa.
