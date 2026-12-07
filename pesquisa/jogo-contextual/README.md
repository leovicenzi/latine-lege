# Jogo contextual: pesquisa, escolha e experimento

**Branch:** `experimento/jogo-contextual`. **Estado:** protótipo funcional para avaliação, não produto validado com alunos. O leitor restaurado e a biblioteca permanecem independentes. Esta pesquisa é uma revisão direcionada de **9 trabalhos/artigos**, não uma revisão sistemática, ranking de aplicativos ou levantamento exaustivo.

## Versão atual · comparações bíblicas em Gn1,1–3

O jogo foi reformulado após o pedido de privilegiar **ocorrências reais**, formas frequentes e encontros próximos. O exemplo artificial de céu/terra criando Deus foi retirado da proposta e não integra o conteúdo. A interface atual está em `jogo/index.html`: **14 desafios**, com um objetivo por tela, escolha de trecho ou leitura, conferência explícita, feedback específico e continuação. Não há mais peças a encaixar. Depois de conferir corretamente, permanece apenas a alternativa escolhida e sua explicação, reduzindo os elementos sem função na tela.

| Fase | Desafios | Distinções |
|---|---:|---|
| Gn1,1 | 4 | Quem cria; o que é criado; principium/princeps; creo/credo |
| Gn1,2 | 5 | Deus/Dei; terram/Terra; erat/erant; fáciem abýssi; super aquas |
| Gn1,3 | 5 | Dixítque e -que; ordem/realização; facta est; lux/lucem; Fiat/Fiant |

Os três versículos aparecem completos no início de sua fase e voltam completos ao final, com leitura própria. Visitas a Gn21,22, Is65,17, Jo9,38, Gn1,4 e Gn1,14 são identificadas como recortes/comparações, não como novas fases ou apoio integral para esses versículos. As citações vêm do corpus, sem latim hipotético. A hipótese sobre eficácia permanece em aberto: acertar escolhas com esse apoio não demonstra transferência ou retenção.

### Política de escolha — critérios, não automatismo

1. **Texto real e revisão contextual são pré-requisitos.** Uma forma frequente não recebe função sintática por sua grafia.
2. **Frequência e proximidade favorecem uma comparação**, quando a distinção for clara e útil. Não são regras absolutas ou pesos de um modelo.
3. **Deus/Dei**: 2.098/1.473 ocorrências das formas livres; Dei já aparece em Gn1,2. Deum tem 651 e sua primeira ocorrência é Gn4,1. Optou-se por Dei, não por fabricar um objeto de criação.
4. **Terram/Terra**: a mudança de objeto para sujeito de uma descrição está já em Gn1,1–2. Sujeito não é agente por definição.
5. **Principium/princeps**: são lemas diferentes, da mesma família. O primeiro princeps posterior está em Gn21,22: Ficol é chefe do exército. A flexão princípium de Gn10,10 é mais próxima, mas não substituiria esse contraste lexical.
6. **Creo/credo**: creo é raro (três ocorrências) e distante, mas a confusão portuguesa é relevante. Usa-se Is65,17. O primeiro credo gráfico está em Tb5,27; escolheu-se Jo9,38 pela fala curta dirigida ao Senhor. A exceção à proximidade fica explícita.
7. **Lux/lucem**: o contraste de função aparece já em Gn1,4. **Fiat/Fiant**: o próximo Fiat está em1,6; escolhemos Fiant de1,14 porque muda número, em vez de apenas repetir a mesma forma.

`data/jogo-contrastes-contagens.json` é **gerado diretamente dos 73 livros**, sem alterar corpus/índices ou lematizar automaticamente. Registra inventários explícitos de formas livres normalizadas, contagens, parcela entre colchetes, primeira ocorrência, primeira gráfica posterior à âncora e hashes dos livros. **Não é um censo por caso, lema, referente ou sentido.** Não se remove -que: terra (1.238) não inclui três terraque; creavit (37) não inclui creavitque. O corpus integral contém 479 tokens entre colchetes; o restante não é edição crítica depurada. O diagnóstico sustenta a escolha editorial, não escolhe sozinho os exemplos.

### Pesquisa linguística reaproveitada e nova

As bibliotecas de Gn1,1–3, as etimologias e os inventários flexionais da main foram incorporados **à branch do experimento**, não o contrário. O leitor continua independente, sem carregar o jogo. A nova biblioteca de Gn1,3 fornece tradução, morfologia, etimologia e recepção histórica; as sínteses portuguesas são próprias. Pontos disputados sobre Espírito/vento ou natureza da primeira luz não são alternativas doutrinais pontuadas.

`contrastes-fontes.json` identifica essas camadas reaproveitadas e registra **três fontes lexicográficas adicionais**, efetivamente obtidas: Lewis & Short credo via Alatius, a seção latina credo do Wiktionary e crer/conjugação no Wikcionário. Sustentam credo/credere e crer/creio. Não são três novos estudos de aprendizagem, nem releituras contadas como novas requisições. Os nove trabalhos de desenho e suas 26 tentativas anteriores permanecem intactos. Nenhum livro apenas citado por verbetes foi declarado diretamente lido.

### Funcionamento e estado da sessão

- Escolher → conferir → ler a consequência → continuar. A alternativa errada tem feedback próprio; tentar de novo não custa vidas.
- Pista é ação explícita; uma segunda ação mostra a leitura com ajuda. O resumo distingue primeira conferência sem pista, novas tentativas, pista e leitura mostrada; não atribui domínio.
- Só o tema persiste, na chave anterior. Respostas ficam na memória. Referências e bibliotecas abrem outra aba sem apagar a sessão original.
- Sem sidebar, mapa selecionável, modo, pontuação, cronômetro, conta, modelo, backend, rastreamento ou requisição externa obrigatória. O desenho da luz é abstrato, sem disco solar.
- `jogo/comparacoes.html` contém as mesmas perguntas e respostas em controles nativos, utilizáveis **sem JavaScript** e offline.
- `cenas.md` e o JSON de contagens são gerados: edite dados/assets/templates e regenere, não edite os resultados à mão.

```sh
python3 scripts/construir_jogo.py
python3 scripts/construir_jogo.py --check
python3 -m unittest discover -s tests -q
node tests/jogo-model.cjs
PLAYWRIGHT_CHANNEL=chrome node tests/jogo-browser.cjs
```

O gerador escreve **somente** `jogo/index.html`, `jogo/comparacoes.html`, o caderno `cenas.md` e `data/jogo-contrastes-contagens.json`. Não escreve leitor, bibliotecas, lições, índices ou corpus. Validam-se referências, trechos, destaques, alternativas latinas derivadas, cobertura dos três versículos, sequência, fontes, âncoras da biblioteca e contagens; não há inferência linguística automática.

**Validação técnica desta versão:** 86 testes Python; modelos Node do leitor e do jogo; 11 suítes de navegador (bibliotecas de Gn1,1/1,2/1,3, etimologias, flexões, leitor, índices, ranking, distribuição, tema e jogo). Conferidos offline/file, trechos exatos, teclado/foco, telas de 320/375 px, fontes em nova aba, tentativa/pista/revelação, reinício, armazenamento bloqueado, alternativa sem JS e impressão branca sob tema escuro explícito e do sistema. Também conferida a nova biblioteca publicada por HTTPS. Isso não substitui revisão filológica externa, testes humanos, leitor de tela real ou validação em Safari/Firefox.

**Para testar localmente:** sirva esta branch e abra `http://127.0.0.1:8081/jogo/index.html`, ou abra `jogo/index.html` diretamente. O Pages continua publicando apenas main; o jogo não foi integrado nem publicado lá.

## Resposta curta da pesquisa inicial

Não encontramos base para declarar um aplicativo ou gênero como universalmente “o mais eficaz”. Há resultados positivos para jogos e gamificação, mas **usar o jogo, gostar dele, concluí-lo e aprender a ler são resultados diferentes**.

A proposta inicialmente escolhida foi um **quebra-cabeça curto de reconstrução de cenas** (hoje substituído pelas comparações acima): o jogador relaciona trechos latinos às partes de uma cena, confere o sentido e passa ao trecho seguinte. O conteúdo linguístico é a tarefa do jogo; não uma barreira para ganhar um prêmio sem relação com o texto. A decisão é uma **hipótese de desenho para este público**, não uma eficácia já demonstrada.

## O que foi pesquisado e o que conta como sucesso

Procuramos resultados de aprendizagem de L2, sínteses mais amplas sobre jogos/gamificação, descrições verificáveis de produtos e orientações de usabilidade. Preferimos leitura/compreensão e transferência ao número de usuários ou à duração da sessão.

| Fonte | Evidência observada | O que permite e o que não permite concluir |
| --- | --- | --- |
| **S01 · [Sailer & Homner, 2020](https://link.springer.com/article/10.1007/s10648-019-09498-w)** | Meta-análise de gamificação: efeito cognitivo `g=0,49` (IC95% 0,30–0,69), motivacional `0,36`, comportamental `0,25`. Estes dois últimos foram menos estáveis na subamostra de maior rigor. | Gamificação pode ajudar; não prova que mais pontos, painéis ou competição ajudem nosso leitor. Educação em geral, não latim. |
| **S02 · [Dixon, Dixon & Jordan, 2022](https://www.lltjournal.org/item/10125-73464/)** | Meta-análise de jogos em L2. O resumo informa `d ponderado=0,50` entre grupos e `0,95` intragrupos. Jogos de entretenimento tiveram estimativa maior, mas com sobreposição dos intervalos de 95% com os educacionais. | Há evidência de aprendizagem, não só satisfação. As duas estimativas não são comparáveis como se fossem o mesmo desenho. Não demonstra que um gênero vence outro por causa de sua mecânica. **Consulta de resumo/metadados, não do integral.** |
| **S03 · [Clark, Tanner-Smith & Killingsworth, 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4748544/)** | Meta-análise: jogos versus não jogos `g=0,33`; desenhos aumentados versus versões padrão `g=0,34`. | O desenho importa além do rótulo “jogo”. Boa razão para comparar versões, não apenas acrescentar uma camada lúdica. Múltiplas disciplinas, estudantes K–16. |
| **S04 · [Jiang et al., 2021](https://doi.org/10.1111/flan.12600)** | Resumo: 225 concluintes de cursos iniciais de espanhol/francês no Duolingo, avaliados em leitura e compreensão oral; leitura Intermediate Low. | Resultados do curso completo não isolam pontos, caminho ou exercícios. A amostra descrita é de concluintes; não demonstra superioridade causal da interface. Quatro dos cinco autores têm afiliação Duolingo nos metadados. **Integral não obtido.** |
| **S05/S09 · [Duolingo Adventures](https://blog.duolingo.com/adventures/) e [learning path](https://blog.duolingo.com/new-duolingo-home-screen-design/)** | Artigos oficiais descrevem tarefas situadas, pistas contextuais, feedback que redireciona e um caminho explícito para orientar o próximo passo. | Referências concretas de desenho, não ensaios independentes. O estudo S04 não é um teste de Adventures nem do redesenho posterior. Artigos de 2024/2022 não certificam a interface atual de todos os cursos. |
| **S06 · [Johnson & Valente, 2009](https://ojs.aaai.org/aimagazine/index.php/aimagazine/article/view/2240)** | TLCTS/Tactical Language combina exercícios e missões de comunicação em cenários; relata avaliações com exposições e grupos distintos. | Mostra uma abordagem situada de uso da língua. Os autores são da desenvolvedora, o foco é oral/cultural e os estudos citados não foram reanalisados. Não transferimos sua IA, infraestrutura, vigilância ou contexto militar ao projeto. |
| **S07 · [Habgood & Ainsworth, 2011](https://shura.shu.ac.uk/3556/)** | Resumo de estudos de matemática infantil compara integração intrínseca e extrínseca; relata vantagem da primeira. | Sustenta investigar uma mecânica vinculada ao conteúdo, mas não valida nossa aplicação a latim. **Ficha/resumo consultados; integral não obtido.** |
| **S08 · [Nielsen, 2006](https://www.nngroup.com/articles/progressive-disclosure/)** | Orientação de usabilidade: poucas ações importantes de início, avanço evidente, recursos especializados em outro nível. | Não é ensaio de aprendizagem. Aqui fundamenta uma hipótese de clareza: muitos acordeões na mesma tela continuam exigindo que o usuário descubra o percurso. |

`g` e `d` são tamanhos de efeito padronizados: **0,49 não significa “49% de aprendizagem”**. Populações, instrumentos, controles e épocas diferem; não ordenamos produtos por esses números.

### Limites de consulta e auditoria

Os [registros de fontes](fontes.json) informam autores, datas, material efetivamente examinado, afirmações e limites. O [registro de consultas](consultas.json) separa **26 tentativas**: 12 usadas como suporte às nove fichas, duas obtidas sem uso, duas respostas inadequadas e dez falhas. Só foram lidas as seções indicadas; não afirmamos ter examinado integralmente todos os estudos primários incluídos nas meta-análises.

O link de PDF da meta-análise de L2 devolveu uma página HTML, inclusive pela rota pública alternativa; não foi contado como leitura do integral. O estudo Duolingo foi examinado por resumo e afiliações depositados no Crossref, não por um PDF inexistente ou pela página Wiley bloqueada. O PDF institucional de Habgood não chegou dentro do prazo. O artigo Tactical foi obtido pelo link correto de seu próprio periódico; não inferimos o texto a partir de uma URL de download que falhou. Metadados e resumos são evidência de alcance limitado, assim assinalada. HTTP 200 sozinho não comprova acesso ao trabalho.

Não houve curso autenticado percorrido, entrevista com usuários de aplicativos, medição de retenção comercial, compra de assinatura, coleta de dados de pessoas ou experimento com alunos. Não copiamos jogos, ilustrações comerciais ou textos integrais para a publicação. As citações latinas vêm do corpus local; as explicações portuguesas do protótipo são próprias e apoiadas nas lições revisadas.

## Abordagens comparadas

| Abordagem | Vantagem para experimentar | Custo/risco neste projeto | Decisão |
| --- | --- | --- | --- |
| **Microlições em sequência**, referência no caminho Duolingo | Próximo passo evidente; começo e fim de cada tarefa | Virar uma fila de reconhecimento superficial ou otimizar continuidade em vez de leitura | Aproveitar a sequência curta, sem copiar o mapa extenso, vidas, ligas ou streaks |
| **Missões situadas**, referências Adventures e Tactical | O sentido da língua tem consequência na tarefa | Uma aventura 3D/NPC exigiria conteúdo, imagens e tecnologia desproporcionais; conversação moderna não é nosso objetivo | Aproveitar a ligação entre interpretar e agir, não a infraestrutura |
| **Quiz/flashcards com pontos** | Implementação simples, recuperação de itens | O usuário já rejeitou o painel anterior; pode desviar de relações para equivalências isoladas | Não usar como núcleo. Isso é uma decisão de alinhamento e usabilidade, não prova de ineficácia de flashcards |
| **Reconstrução de cena por encaixes** | Manipula grupos em contexto; a própria ação exige identificar relações; funciona sem imagens externas e sem arrastar | Ainda pode ser resolvida por familiaridade ou eliminação; perguntas dos encaixes dão andaimes | **Escolhida como adaptação experimental**, com avaliação posterior de compreensão sem os mesmos encaixes |

Não usamos “input estruturado” como se tivéssemos reproduzido ou validado um protocolo experimental específico de aquisição de L2. É um quebra-cabeça editorial de compreensão, inspirado em tarefas com significado e integração entre tarefa e mecânica.

## Primeiro protótipo de encaixes · registro histórico

**Antes:** leitura, ajuda, desafios, fases, selos, prévias e biblioteca competiam na mesma tela; vários controles colapsáveis ainda deixavam ao usuário decidir a ordem.

**Na versão inicial de encaixes (não é a interface atual):**

1. Uma abertura com um único botão principal: **Começar**.
2. Um trecho e um objetivo por vez. Escolher uma peça → escolher seu lugar na cena → **Conferir cena**.
3. Feedback explica a relação, não apenas “certo/errado”. É possível mover peças e tentar novamente.
4. Ao resolver, a cena muda visualmente, aparece uma leitura corrida própria e o mesmo botão se torna **Próxima cena**.
5. A pista ocupa o lugar da instrução. Uma segunda ação explícita permite montar com ajuda, registrada como tal.
6. Ao final, há uma síntese e um caminho de volta aos versículos completos. A biblioteca fica num link auxiliar, abrindo outra aba sem descartar a partida.

**Sem acordeões, sidebar, mapa de fases selecionável, escolha de modos, ranking, contagem regressiva, vidas, conta ou cobrança.** Não há pontuação arbitrária: o avanço é a cena reconstruída. O resumo distingue solução na primeira conferência sem pista, após tentativas, com pista e montada com ajuda. Nenhum desses rótulos equivale a domínio. Só o tema persiste; todas as tentativas e encaixes ficam na memória e somem ao recarregar.

Os encaixes têm símbolo **e texto**; sua função depende desta construção, não da terminação. O Espírito que se move não recebe automaticamente o rótulo “agente” por ser sujeito. Grupos como `In princípio` e `cælum, et terram.` são peças inteiras para não converter leitura em sete traduções desconexas.

### Amostra inicial histórica

| Cena | Texto | Relação trabalhada |
| --- | --- | --- |
| 1 | Gn 1,1 completo | Quando, quem cria, ação e aquilo que é criado; verbo antes de Deus |
| 2 | Gn 1,2, palavras 1–6, preservando a vírgula do recorte | `Terra` como tema de descrição, não agente. `autem` é uma ligação fixa, explicitamente fora das peças |
| 3 | Gn 1,2, palavras 14–18, sem o `et` introdutório | `Dei` relaciona o Espírito a Deus; movimento e posição. Há apoio para `ferebátur / super aquas`, sem glosa inicial para `Dei` |

Na versão inicial, eram **11 peças em três cenas**, não uma conversão de todos os sete versículos preparados. A terceira usa um trecho ainda não praticado neste percurso, mas tem andaimes e vocabulário de apoio: é uma **comparação guiada**, não uma medição independente de transferência. O corpus, os índices, as anotações anteriores e a biblioteca não foram alterados.

O desenho abstrato de céu/terra/águas é um sinal visual de progresso, não uma representação de Deus ou uma reconstrução da cosmologia bíblica. Não há resposta pontuada a disputas teológicas. O latim mantém sua grafia, pontuação, acentos e ligaturas; recortes são identificados como recortes, não como versículos completos ou frases com pontuação reconstituída.

## Como decidir se vale continuar — testes ainda não realizados com pessoas

### Primeiro: clareza e facilidade (piloto qualitativo)

Convidar, com consentimento, cerca de cinco leitores de português sem prática de latim. Sem instrução adicional, observar manualmente:

- Entendem que devem apertar Começar? Conseguem selecionar um trecho ou leitura e descobrir como conferir?
- Sabem o próximo passo depois do feedback? Percebem quando pediram ajuda?
- Conseguem corrigir uma interpretação e usar teclado/toque sem arrastar?
- Onde esperam outro comportamento? O jogo parece tarefa de leitura ou adivinhação de posições?

O tamanho proposto serve para achar problemas de interface, não estimar eficácia. Não há analytics ou armazenamento implementados. As avaliações automáticas verificam comportamento do software, não substituem esse piloto.

### Depois: compreensão, não preferência

Preparar novos trechos revisados com as mesmas relações e diferentes palavras/ordens, sem encaixes idênticos. Pedir explicação livre de quem faz o quê, de quem se fala e que relação a forma estabelece; registrar ajuda e razões, não só alternativa marcada. Uma comparação futura entre leitor e jogo deve controlar tempo/conteúdo, colher conhecimento prévio e, se houver tamanho/amostragem adequados, sortear as condições. Avaliar imediatamente e em outro dia, fora do jogo, separando familiaridade, transferência e retenção.

Não reutilizar simplesmente os mesmos onze encaixes como prova de eficácia, não interpretar satisfação ou velocidade como domínio, e não prometer significância estatística num piloto pequeno. Até esses testes, esta branch demonstra uma interface e uma hipótese didática — **não que ela já ensina melhor**.

## Abrir e desenvolver

```sh
# A main continua sendo o leitor; este comando cria outra pasta de trabalho.
git fetch origin
git worktree add ../latine-lege-jogo origin/experimento/jogo-contextual
cd ../latine-lege-jogo
python3 scripts/construir_jogo.py --check
# Abra jogo/index.html diretamente; ou:
python3 -m http.server 8081
# http://localhost:8081/jogo/index.html
```

Também há [caderno estático das cenas](cenas.md) para inspecionar o conteúdo sem executar o jogo. Sem JavaScript, a abertura do jogo mostra o primeiro versículo e um link às lições estáticas, em vez de um botão inoperante. Abrir o jogo no navegador não carrega os índices de 16,9 MB, não faz requisições externas e não exige instalação de bibliotecas. Os links externos da pesquisa são opcionais.

Fontes editáveis: `data/jogo-contextual.json`, `templates/jogo-contextual.html`, `assets/jogo-model.js`, `assets/jogo.js`, `assets/jogo.css`. `scripts/construir_jogo.py` gera os quatro arquivos experimentais descritos na seção atual; valida citações, destaques, sequência, alternativas, fontes e diagnóstico gráfico contra o corpus, sem inferência linguística. Não altera `scripts/construir.py` nem a biblioteca. Os assets têm hashes de conteúdo.

Validação técnica inicial: **45 testes Python**, dois testes de modelo em Node e **sete suítes de navegador** (jogo, biblioteca, leitor, índices, ranking, distribuição e temas) passaram em Chrome. Foram conferidos abertura direta por `file://`, HTTP local, ausência de recursos externos no jogo, teclado/foco, ajuda, reinício, armazenamento bloqueado, alternativa sem JS, impressão branca e viewports de 375/320 px. O leitor restaurado e o link público da biblioteca também foram conferidos no Pages. Isso não substitui avaliação com alunos, leitor de tela humano, Safari/Firefox ou aparelhos físicos.

O workflow da experiência valida a branch, mas **não publica no Pages nem incorpora o jogo à main**. A publicação principal continua com o leitor e a biblioteca restaurados. O histórico anterior permite comparar o painel rejeitado, mas seu JavaScript não foi reintroduzido.
