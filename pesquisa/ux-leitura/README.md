# Reformulação do Latine Lege — plano de trabalho

Objetivo: conseguir ler um trecho da Vulgata com progressivamente menos ajuda. **Não é necessário visitar uma biblioteca, fazer um exercício nem interpretar uma estatística para passar ao versículo seguinte.** A auditoria toma como base `782c297`. Esta pasta é de pesquisa; não está na lista de publicação do Pages.

## Experimentar localmente

Na raiz do repositório com GHC e a árvore completa (não copiar só o HTML para testar os vínculos):

```sh
runghc -Wall -Werror -ipesquisa/ux-leitura -icore/build-src -icore/json-src pesquisa/ux-leitura/Prototipo.hs
open dist/ux-leitura/index.html  # macOS; ou abrir o arquivo no navegador
```

Os 31 versículos de Gênesis 1 aparecem em sequência. O número com seta abre **tradução e gramática** num toque: leitura própria, construções comentadas, flexões em contexto e, em detalhes separados, a lição e a citação atribuída a Matos Soares. `editorial/apoio-gn-1/construcoes-gn-1-7.json` e `editorial/apoio-gn-1/capitulo-gn-1.json` guardam os apoios; o gerador confere os trechos contra os versículos. A citação de Matos Soares continua limitada às sete lições. Ao tocar numa palavra ilustrada, abre-se a árvore; **Sentido e fontes** traz glosa, revisão e aprofundamento. **Esc** ou **Voltar ao texto** devolve o foco ao ponto selecionado. Explorar indica a última passagem selecionada, não uma suposição baseada na rolagem.

Para abrir diretamente `Dei`, acrescente `#Genesis/1/2/15` à URL. O prefixo antigo `#continuo/` ainda é aceito e redirecionado para esse formato, sem outra interface.

A [comparação dos dois arranjos](COMPARACAO.md) é um registro histórico. O protótipo atual tem só a sequência. A geração não requer Playwright. Com `playwright` e Chromium, use `node pesquisa/ux-leitura/testar.cjs` (sequência, número, tradução/flexões e retorno) ou `node pesquisa/ux-leitura/auditar.cjs` (produção). Em checkout novo, prepare os recursos vinculados com `sh scripts/construir_haskell.sh resources`.

**Se uma ficha de flexões, etimologia ou traduções não abrir:** para acesso offline, abra `dist/ux-leitura/index.html` **dentro da árvore do repositório** (ou sirva a raiz e visite `/dist/ux-leitura/`). O HTML do protótipo contém o texto e as glosas; as fichas detalhadas ficam na biblioteca, fora de `dist/ux-leitura/`. Uma prévia HTTP que serve só a pasta do protótipo usa o site público para esses destinos e avisa que precisam de internet. Em **Aprofundar esta palavra → A ficha local não abriu?**, há vínculos para a mesma posição no site público. `node pesquisa/ux-leitura/flexao-browser.cjs` testa a abertura da flexão de `creávit` e da etimologia de `In`, assim como a conservação da marca com endereços atuais e antigos, tanto em arquivo local quanto em uma prévia isolada com o destino público simulado.

O protótipo oferece a primeira pergunta editorial por versículo na marca de construção e cartões por ocorrência. Só consulta a preferência de tema existente. Não contém seletor de tema, alinhamento completo, capítulo inteiro, todas as perguntas, busca global, histórico persistente ou painel estatístico. O leitor completo permanece acessível em outra aba, **sem transferência de marcas**.

## Experimento: transferir uma pista de terminação

Abra **Praticar: o que a terminação diz na frase?** depois do texto. O percurso mostra uma de sete fases de cada vez, sem expandir a cobertura das lições. A barra mede só as fases resolvidas. **Conferir respostas** indica se é preciso rever o papel ou a pista, sem revelar a solução. Só o acerto das duas escolhas revela a explicação e libera **Próxima fase**. Não há pontos, tempo, limite de tentativas ou progresso persistente. Fechar a prática conserva a fase na página; recarregar ou escolher **Recomeçar a prática** reinicia o percurso. Sem JS, as perguntas ficam disponíveis em lista com explicações recolhidas, sem bloqueio ou feedback automático. Para rodar a regressão específica: `node pesquisa/ux-leitura/terminacoes-browser.cjs`.

As sete perguntas estão em `terminacoes.json`; `Terminacoes.hs` confere número do versículo, posição, grafia e caso contra a transcrição e `editorial/gramatica-contextual.json`. Não há busca por sufixos para inferir análise. O dado editorial de caso valida a seleção, não garante automaticamente a explicação nem a qualidade dos distratores.

| Gn | Forma | Contraste |
|---|---|---|
| 1,4 | primeira `lucem` | Também objeto direto, apesar de `-em` no lugar de `-am` |
| 1,11 | `herbam` | Outra palavra em `-am`; reconhecer o objeto e o sujeito `terra` |
| 1,11 | `terram.` | Mesmo acusativo de Gn 1,1; complemento de `super`, não objeto direto |
| 1,14 | `cæli,` | Genitivo ligado a `firmaménto`, assim como `Dei` se liga a `Spíritus` |
| 1,16 | `diéi:` | Também acaba em `-i`, mas aqui é dativo ligado a `præésset` |
| 1,11 | primeiro `semen,` | Acusativo: objeto de `faciéntem` |
| 1,11 | segundo `semen` | Mesmo substantivo e mesma forma nominal: nominativo, sujeito de `sit` |

Em um teste com leitores, peça primeiro uma paráfrase e que apontem a palavra que sustenta a interpretação. Só depois mostre escolhas. Registre separadamente: papel correto, justificativa correta e generalização precipitada (por exemplo, “todo `-i` é genitivo”). Para testar transferência, faça uma nova pergunta sem opções, com outra passagem que a pessoa ainda não praticou. Este piloto não mede retenção nem permite inferir domínio a partir de acertos.

## Experimento: árvores em Gênesis 1

[Primeira rodada de aprofundamento](APROFUNDAMENTO-GN-1-A.md): *vidit* e *divísit*, os dois usos de *bona*, a alternância entre *véspere* e *mane*, as construções com *firmaméntum* e os objetos de *creávit*. Inclui o [registro das consultas](APROFUNDAMENTO-GN-1-A-CONSULTAS.tsv).

[Segunda rodada de aprofundamento](APROFUNDAMENTO-GN-1-B.md): 12 famílias, 30 posições, mais 38 tópicos. Compare *ténebras* com *Noctem* em Gn 1,5 e siga os ramos de *mar* e *erva* em 1,10–11. [Consultas e releituras](APROFUNDAMENTO-GN-1-B-CONSULTAS.tsv). As 127 fichas oferecem **Explore a família**.

[Reexame das cinco fichas sem galho](APROFUNDAMENTO-GN-1-C.md): do latim *Tu autem…* ao francês e ao catalão, e duas formas do logudorês antigo na família de *unumquódque*. [Consultas, imagens e pistas descartadas](APROFUNDAMENTO-GN-1-C-CONSULTAS.tsv).

[Revisão das nove famílias que tinham um único termo](APROFUNDAMENTO-GN-1-D.md): *ac* nos numerais italianos, composição romena *că + ce → căci*, *pōmifer* em cinco línguas e a leitura de *Factúmque est ita*. [Consultas e reaproveitamento da triagem](APROFUNDAMENTO-GN-1-D-CONSULTAS.tsv).

[As 95 ocorrências de *et* e *in*](APROFUNDAMENTO-GN-1-E.md): como marcar conexões que se sobrepõem, ler os sete *et* de Gn 1,28 e distinguir *in terra* de *in terram*. [Consultas gramaticais e etimológicas](APROFUNDAMENTO-GN-1-E-CONSULTAS.tsv).

[As 51 posições de *sum* e *faciō*](APROFUNDAMENTO-GN-1-F.md): *eram* nem sempre é plural, os seis fechos do dia e a diferença entre *faciéntem* e *fáciens*. Da família de *esse* à gasolina em francês; de *facienda* a *fazenda*. [Consultas](APROFUNDAMENTO-GN-1-F-CONSULTAS.tsv).

[Relativos, possessivos e preposições de classificação](APROFUNDAMENTO-GN-1-G.md): *quæ* sujeito e objeto, *géneris sui* e *sui generis*, o dinheiro de Thénardier em *Os Miseráveis*. [Consultas e conferência da página de Hugo](APROFUNDAMENTO-GN-1-G-CONSULTAS.tsv).

[*Super*, *ut* e *ait*](APROFUNDAMENTO-GN-1-H.md): *superar* e *sobrar*, *do ut des* no Digesto, o que se guarda num *adagiário* e a divergência sobre *adagium*. [Consultas](APROFUNDAMENTO-GN-1-H-CONSULTAS.tsv).

[Juntar as águas, dar nome aos mares](APROFUNDAMENTO-GN-1-K.md): em Gn 1,9–10, compare os dois verbos da ordem e os dois nomes dados. De *gregis* a *Congregéntur*, de *locum* a *lieutenant*, de *appáreat* a *desaparecer*. [Consultas](APROFUNDAMENTO-GN-1-K-CONSULTAS.tsv).

[Um lugar vago, a face da terra e o fundo do abismo](APROFUNDAMENTO-GN-1-J.md): em Gn 1,2, por que *vago* e *vácuo* ficam na mesma árvore, por que *face* aparece em duas línguas e de onde vêm *abismar* e *abissal*. [Consultas](APROFUNDAMENTO-GN-1-J-CONSULTAS.tsv).

[As 538 leituras por posição](APROFUNDAMENTO-GN-1-I.md): *aquárum*, *aquas*, *aquis* e as duas ocorrências de *lucem*. Na raiz, `node pesquisa/ux-leitura/conferir-leituras.cjs` verifica as árvores, os painéis e os destinos das comparações em Chromium offline.

Toque em qualquer palavra: [as 538 ocorrências de Gn 1 têm ficha](GN-1-26-31.md). Quatro delas explicam a formação ou a incerteza sem galho selecionado. A árvore é uma sobreposição ancorada na ocorrência: o tronco translúcido passa por trás da própria palavra, a copa fica acima do versículo e as raízes se abrem abaixo. Nenhuma linha é empurrada para abrir a árvore. Os títulos das partes ficam fora da representação visual; as etiquetas mostram os termos, as línguas e as relações. O desenho cresce a partir da palavra, sem animar quando o sistema pede movimento reduzido. Toque na mesma palavra, no botão **Recolher árvore** ou pressione Esc para fechar. Os ramos são organizados por genealogias lexicalmente sustentadas, não por um mapa. Para *inanição* e *inanition* aparece o caminho comum por *inānīre* e *inānītiō*; para *terra*, há um nó galego-português que se reparte em galego e português. **Sentido e fontes** abre a ficha com a leitura da ocorrência e o aprofundamento. No modo sem JS, as mesmas figuras são consultáveis em detalhes recolhidos. O protótipo não está no Pages.

`editorial/apoio-gn-1/arvores-gn-1.json` reúne 127 famílias editoriais com referências próprias. Veja os [contrastes e a matriz por posição](CONTRASTES-GN-1.md) e a [rodada de Gn 1,8–13](GN-1-8-13.md). `core/build-src/LatineLege/Build/WordTrees.hs` liga o corpus às posições nos dossiês de Gn 1,1–3 e, nos demais versículos, usa as identidades por ocorrência das lições, do inventário contextual e das [posições adicionais revisadas](REPETICOES-GN-1.md). Veja [a cobertura e a integração no leitor principal](CAPITULO-E-MIGRACAO.md). Formas ou repetições do mesmo lema reutilizam a árvore, mas recebem o comentário próprio da posição: por exemplo, o primeiro `lux.` é o sujeito da ordem e o segundo da realização narrada. Os galhos não são todos da mesma categoria: rótulos distinguem herança, origem latina sem via decidida e empréstimo. Raiz com asterisco e contorno pontilhado é reconstrução, não forma documentada; `deivos` é forma antiga relatada, não uma inscrição examinada. `principium` mostra formação dentro do latim; a raiz de `creō` segue uma reconstrução identificada, e a de `caelum` é hipótese controversa. `autem` exibe a comparação com `aut` sem inventar uma raiz. `ferō` mostra *preferir* e *offrir* via compostos, distinguindo visualmente o cognato inglês *bear*, ligado à raiz comum. `fīō` mostra o empréstimo francês *fiat*. Além dos continuadores diretos, folhas como *inanição*, *celeste*, *terrestre* e *criação* indicam derivados intermediários, não equivalentes da tradução. Ausência de um ramo selecionado — em `autem`, por exemplo — não significa inexistência de descendente; equivalentes de tradução não ocupam seu lugar. `abyssus` distingue o empréstimo do grego dos caminhos românicos posteriores. SVG é só o conector visual; os nomes e distinções também estão em texto HTML.

A seleção reaproveita os dossiês de [In, principium e creo](../etimologia-gn-1-1/IN-PRINCIPIUM-CREO.md) e de [deus, caelum, et e terra](../etimologia-gn-1-1/DEUS-CAELUM-ET-TERRA.md), e as [fichas contextualizadas de Gn 1,2](../../docs/ETIMOLOGIA-GN-1-1-2.md) e [Gn 1,3](../../docs/BIBLIOTECA-GN-1-3.md). As ligações de `tierra`, `cielo` (espanhol) e `criar/crear` no espanhol usam as fontes secundárias registradas ali; os verbetes bloqueados da RAE não são tratados como examinados. A ficha completa continua em **Aprofundar esta palavra**. A camada **Sentido e fontes** traz as remissões pontuais usadas para enriquecer o desenho. Veja [as decisões e consultas desta ampliação](ARVORES-FONTES.md). Nenhuma fonte, data documental ou lição de produção foi alterada.

`node pesquisa/ux-leitura/arvore-browser.cjs` testa as 33 seleções iniciais, amostras posteriores, coordenadas da palavra antes e depois do clique, posição das etiquetas da copa fora da linha latina, troca direta, retorno por teclado, endereço, larguras desktop/mobile, modo escuro e alternativa offline sem JS.

## Sequência, entregas e critérios de passagem

### 1. Inventariar antes de mover — realizado para a experiência ativa

1. Abrir o leitor em `file://`, sem rede. Listar entradas, controles, destinos, estados vazios, saídas secundárias e alternativas sem JS. Não tratar protótipos arquivados como funcionalidades.
2. Rastrear cada família de conteúdo até a fonte editorial, o gerador e a superfície. Separar texto, glosa, tradução, observação gramatical e interpretação. Identificar as diferenças de cobertura entre livros, lições e bibliotecas.
3. Conferir o DOM gerado, inclusive conteúdo recolhido. Entrega: [inventário](INVENTARIO-CONTEUDO.md). Critério: cada superfície tem tarefa, procedência, limites e responsável pela informação.

### 2. Classificar sobreposições — primeira passagem realizada

1. Comparar passagens correspondentes, não só títulos. Procurar coincidências literais e comparar a finalidade das explicações e perguntas. Anotar casos em que uma diferença é intencional.
2. Distinguir fonte duplicada, acesso duplicado, repetição pedagógica, alternativa acessível e material complementar. Não deduplicar por semelhança algorítmica.
3. Definir a apresentação principal e o acesso secundário. Entrega: [matriz de redundâncias](AUDITORIA-REDUNDANCIAS.md). A colação de cada ficha histórica e de seus direitos permanece uma tarefa editorial anterior a qualquer exclusão, não uma conclusão deste diagnóstico.

### 3. Percorrer tarefas — linha de base técnica realizada

1. Testar início, consulta de palavra, frase, tradução, avanço, retorno, revisão e passagem sem apoio. Repetir no computador e em telas estreitas; inspecionar foco e rolagem.
2. Distinguir ação necessária, distância visual e mudança de página. Registrar onde a referência, o leitor ou uma seleção podem se perder.
3. Entrega: [15 trajetos e medições](JORNADAS-UX.md). São observações técnicas, não entrevistas nem prova de que alguém aprendeu.

### 4. Projetar a arquitetura — hipótese para comparação

1. Usar a passagem como endereço central. O caminho principal é **ler → pedir uma pista se necessário → reler → avançar**. Da palavra, voltar à mesma palavra. Da revisão, voltar à leitura sem perder a seleção. Da biblioteca, fechar a nova aba e reencontrar a passagem intacta.
2. Testar três intenções: **Ler** (início), **Revisar** (seleção da sessão) e **Explorar** (aprofundamento contextual). A biblioteca é um destino de Explorar, não uma etapa. Não decidir ainda se merece também uma quarta entrada global. Comparar com as quatro abas atuais.
3. Definir profundidade: 0 texto; 1 glosa e pista; 2 tradução, construção, contraste e recuperação; 3 flexão, concordância e etimologia; 4 edições, comentários e fontes. Profundidade não significa número obrigatório de cliques.
4. Preservar duas estratégias: o iniciante recebe uma instrução curta de uso; o leitor autônomo pode seguir sem ajuda. Sem escolha de perfil, pontuação, cadastro ou percurso compulsório.
5. Definir contrato de navegação: referência visível, URL copiável, ações compatíveis com a cobertura real, nomes explícitos para saídas e volta por teclado. Versículo sem apoio: continuar a ler, sem substituir o conteúdo por outro versículo. Dados da sessão não passam entre páginas.

### 5. Prototipar Gn 1,1–3 — primeira implementação separada

1. Validar a mesma transcrição, anotações e lições com os módulos Haskell existentes. Gerar em `dist/ux-leitura/`, sem `sync`, sem mudar o leitor público, sem trazer pesquisas ou o atlas para a página.
2. Mostrar primeiro o latim. Expor tradução própria e construção separadamente; manter Matos Soares identificado. Concentrar significado, pista, encontro anterior e marca de revisão numa única consulta de palavra. Não carregar índices globais por mero foco.
3. Usar os lemas anotados e a ordem real do texto para apontar encontros anteriores no recorte. Não confundir “apareceu antes” com “você leu” ou “aprendeu”. Não preencher glosas automaticamente.
4. Oferecer saídas ancoradas à palavra ou à seção da biblioteca, revisão com respostas recolhidas e continuação explícita para Gn 1,4 no leitor completo. Preservar o original para comparação e saída de emergência.
5. Exercitar o protótipo em arquivo local, teclado, celular, tema, impressão, bloqueio de armazenamento e sem JS. Registrar o que **não** foi incorporado, em vez de chamar o piloto de substituto do leitor.

### 6. Comparar e observar com leitores — comparação técnica inicial feita; avaliação humana pendente

1. Comparar a versão de referência e o protótipo nas mesmas larguras e tarefas; incluir também texto ampliado, navegador alternativo e leitor de tela. Não tratar menos cliques como sinônimo de compreensão.
2. Fazer sessões consentidas, sem coleta automática. Alternar a ordem das versões entre participantes. Pedir a principiantes e leitores experientes que encontrem a primeira frase, expliquem `Dei` com ajuda, retornem do comentário, revejam uma palavra e prossigam. Perguntar o que parecia obrigatório e o que esperavam de cada controle. Não ensinar o caminho antes da tarefa.
3. Anotar, com consentimento, conclusão sem ajuda, hesitações, erros de destino e retorno ao ponto correto. Para aprendizagem, observar separadamente se conseguem reler e reconhecer uma forma em outro contexto. Não inferir domínio de cliques ou de uma sessão.
4. Decidir entre uma passagem focal e capítulo contínuo, entre três e quatro entradas globais e entre painel e diálogo móvel. Critério mínimo: sem regressão no retorno, texto íntegro, funções essenciais alcançáveis por teclado e sem exigir estudo da biblioteca. Divergências devem gerar nova iteração.

### 7. Migrar gradualmente — primeira fatia integrada em Gn 1

1. Só depois da comparação, decidir o que incorporar. Começar pelo vínculo correto de biblioteca e retorno por referência. Preservar URLs e fragmentos históricos, incluindo `licoes.html`.
2. Consolidar consulta de palavra e acesso à tradução. Revalidar seleção de livro/capítulo, todos os 73 livros, estados sem apoio e transição Gn 1,3 → 1,4 → 1,8. Não remover modos de leitura por não aparecerem no piloto.
3. Integrar revisão e Explorar sem perder as marcas em memória. Se houver mudança de arquitetura, manter acesso explícito a estatísticas, índices avançados, gramática independente e documentação.
4. Só consolidar textos com equivalência e procedência confirmadas. Regenerar pelo Haskell, conferir diffs, paridade de dados e rotas, executar testes e validar o pacote do Pages. Verificar a versão publicada. Cada fatia precisa de commit reversível, sem misturar revisão de conteúdo ou mudança de corpus.

## Limites da decisão

O piloto não autoriza apagar páginas, tornar o percurso linear obrigatório, expandir lições, alterar índices ou publicar uma nova arquitetura automaticamente. O resultado desejável é uma ajuda mais fácil de encontrar e de dispensar, sem empobrecer o estudo aprofundado.
