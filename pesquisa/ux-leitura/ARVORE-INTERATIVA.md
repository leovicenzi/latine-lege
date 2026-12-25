# Seguir um ramo sem perder o versículo

Revisão de interface, 21 dez. 2026. Base para comparação: `7b48c05`. O objetivo é explorar uma ligação lexical e voltar ao mesmo ponto da leitura, não maximizar o número de folhas ou de toques. As fichas e suas qualificações continuam em `editorial/apoio-gn-1/arvores-gn-1.json`; aqui não se decidiu nenhuma etimologia.

## O que mudou e por quê

| Caso observado no leitor anterior | Resposta da interface |
|---|---|
| Em Gn 1,5, cinco folhas de *Appellavítque* em uma fileira comprimiam os nomes, idiomas e descrições; *appellation* ultrapassava a folha. | Distribuir as pontas em duas alturas quando a largura por folha é pequena. Mostrar termo e código do idioma; ao escolher, expandir o nome da língua e a relação, sem depender de passar o mouse. |
| Em Gn 1,6, *meo · galego-português* e os ramos de *médio* competiam com o texto do versículo anterior. | Reservar fundo de papel para copa e raízes, manter a linha latina entre elas e o tronco translúcido. Medir as etiquetas SVG antes de distribuir níveis; em *terra*, separar o intermediário compartilhado de *terrestris* quando colidiriam. |
| Em Gn 1,2, havia um percurso comum de *inanição* e *inanition*, mas era difícil distingui-lo do de *inane*. | Uma folha pressionada marca o traço por espessura e cor, sublinha os intermediários e dá o percurso em texto. Só prefixos de percurso editorial idênticos dão nós compartilhados. Quando a ficha não lista etapas, a interface não acrescenta uma seta de filiação direta. |
| A altura do versículo inteiro e o painel móvel podiam afastar a copa ou os controles para fora da tela. | Medir a linha da ocorrência no leitor. Se faltar espaço, encaixar o desenho acima ou abaixo dela, repetindo a forma no tronco; permitir rolar a figura sem rolar a explicação e os controles. A palavra original permanece no lugar. |

**Interação:** toque ou Enter na palavra; Tab alcança a primeira folha. Enter ou Espaço marca uma folha; repetir o comando desfaz a seleção. Esc ou **Recolher árvore** devolve o foco à palavra. **Sentido e fontes** abre a ficha existente; F2 continua reservado aos índices. A seleção é descartada ao fechar. A versão de pesquisa mantém a exposição do versículo inteiro, e suas figuras sem JS não são convertidas em botões.

## Uma base, duas etapas selecionáveis

Revisão sobre `3316c8d`. Em Gn 1,11.11, *lignum* é a árvore viva. No ramo português, *lenho* é a madeira. Em vez de imprimir *lenho* como folha e repeti-lo como intermediário, uma única base sustenta *lenhoso*. A seta sobe da base para o resultado e indica **-oso**. Selecionar o resultado destaca também a base, sem pressionar dois botões. O texto explicita *lenho + -oso*; *lenha* e *lignina* continuam em outro caminho, por *ligna*. O mesmo desenho vale para *lignúmque* e *ligna*. No protótipo sem JS lê-se de cima para baixo, na ordem base, vínculo, resultado.

Em `branches`, uma lista continua sendo uma folha independente. Um objeto reúne dois termos: `{base, suffix, derived}` para sufixação, `{base, prefix, derived}` para prefixação, `{base, component, derived}` para composição com outra palavra da mesma língua ou `{base, loan}` para empréstimo entre línguas. Só a base recebe etapas anteriores. Ambos contam no limite de cinco termos. Não se infere o vínculo pelo nome: *genre* francês e inglês são duas etapas, e *animal* latino e português também precisam de distinção. O francês *omnibus* fica uma vez na bifurcação dos percursos de *ônibus* e *bus*, não como terceira ponta. A ficha discrimina o que cada fonte diz sobre a via francesa.

Oito vínculos em sete fichas (18 posições). Reutilização das consultas registradas, sem novas datas de exame:

- [Gn 1,8–13](GN-1-8-13-CONSULTAS.tsv): Priberam, *lenhoso*, *verdura*, *genérico*; TLFi e American Heritage, *genre* e *juxtaposer → juxtapose*.
- [Gn 1,14–19](GN-1-14-19-CONSULTAS.tsv): Priberam, *sineta* (o pequeno sino) e *maioria*. [Contrastes](CONTRASTES-GN-1-CONSULTAS.tsv): Priberam, *sementeiro*.
- [Gn 1,20–25](GN-1-20-25-CONSULTAS.tsv): `omnis:1–5`, com o dativo latino, o francês e a abreviação inglesa separados.

### Rotas longas e painel móvel

O [aprofundamento de sete famílias](APROFUNDAMENTO-GN-1-A.md) acrescentou três pares por empréstimo: EN *video* → PT *vídeo*, EN *bonus* → PT *bônus* e IT *pipistrello* → FR *pipistrelle*. No último, com a nova ficha e o JS de `0ff5b85`, em Chromium a 320 × 680, *véspere* 12 px abaixo do centro, o botão terminava em 594,6 px antes da escolha e em 621,6 px depois, sob o painel que começa em 611 px.

Com painel fixo e espaço acima da linha para a copa, `tallestDetail()` mede a leitura local e os percursos possíveis em elementos temporários invisíveis, fora de `role=status`. A decisão de encaixar ou não a árvore já considera o maior deles. No mesmo teste, o botão termina em 323,7 px antes e depois. Essa medição ocorre na abertura e na mudança de largura, não ao escolher a folha, rolar ou mudar apenas a altura do navegador. O teste verifica a área clicável dos dois botões junto à borda inferior e a estabilidade do modo de exibição.

### Mar e erva

A [segunda rodada](APROFUNDAMENTO-GN-1-B.md) acrescentou os pares *mar + -isco → marisco* e *erva + -açal → ervaçal*, segundo o Priberam. A forma galego-portuguesa de *mar* é uma etapa anterior, identificada por `g.-pt.` para não se confundir com a base portuguesa selecionável. *Marinho* não sobe de *mar*: passa por *marīnus*. *Herbário* segue por *herbārius* e *herbārium*, não pelo português *erva*. Naquela rodada eram 13 vínculos em 12 fichas e 45 posições; *genus* tem dois vínculos.

Na [quarta rodada](APROFUNDAMENTO-GN-1-D.md), o DEX dá *că + ce* para o romeno *căci*. `component: "ce"` identifica a segunda palavra, sem hífen; a seta mostra **+ ce**. Não é o sufixo *-ce* nem um empréstimo. A seleção da base anuncia «Com ce, forma căci»; a do resultado mostra `quod → că → căci` e `că + ce`. A mesma ligação aparece na ordem de leitura sem JavaScript. Vale para as seis conjunções, não para o relativo em Gn 1,26. São 14 vínculos em 13 fichas e 51 posições.

Na [rodada H](APROFUNDAMENTO-GN-1-H.md), *adágio + -ário → adagiário* mostra por que a incerteza precisa ficar no elo certo. A aproximação de *adagium* a *aiō* é discutida: o intermediário comum leva `?`. Já o nome português da coleção de provérbios tem formação explícita no Priberam. A seta entre os dois botões mostra `-ário`, sem interrogação.

Na [rodada J](APROFUNDAMENTO-GN-1-J.md), em Gn 1,2, *fáciem* reúne dois empréstimos: FR *face* → PT *face* e IT *facciata* → PT *fachada*. Escolher o termo português destaca só a sua base. Em *abýssi*, dois pares de sufixação mantêm separados *abismo → abismar* e *abisso → abissal*. O asterisco de *\*abysmus* pertence ao caminho de *abismo*, não ao de *abisso*. Em *vácua*, a análise *vácuo + -olo → vacúolo* é do Priberam.

### O prefixo vem antes; a base continua sendo a primeira escolha

Na [rodada K](APROFUNDAMENTO-GN-1-K.md), *appáreat* mostra **aparecer → desaparecer**. O segundo botão revela **des- + aparecer**, não *aparecer + des-*. A ordem do teclado e do percurso histórico continua base → resultado. O leitor não corta as primeiras letras por conta própria: a ficha declara `prefix:"des-"` e o gerador marca a ligação com `data-prefix`. Sem JavaScript, o prefixo permanece na seta entre os termos.

Um prefixo deve ter letras e um único hífen ao final. A formação usa só um de `prefix`, `suffix` e `component`, com dois termos distintos da mesma língua. Não se pode combiná-los com `loan`. O validador não tenta provar a derivação por concatenação. Compare no capítulo *des- + aparecer*, *árido + -ez*, *lieu + tenant* e *facciata* (IT) → *fachada* (PT).

### Quando a mesma palavra participa de duas ligações

A [revisão de *et* e *in*](APROFUNDAMENTO-GN-1-E.md) preserva o agrupamento por legenda e permite escolher as posições a realçar ao tocar numa palavra. Uma linha de `focus` pode ter um sexto item: `[versículo, posição, superfície, legenda, explicação, [posições a ler junto]]`. Os números começam em 1 e pertencem ao mesmo versículo. Ausência mantém o comportamento anterior; lista vazia, repetição, a própria posição, índice fora do texto ou não inteiro são inválidos. A matriz continua a registrar a leitura a partir da mesma fonte validada.

Exemplo: em Gn 1,11, o *et* 7 realça `[5,6,8,9]` (*herbam viréntem* e *faciéntem semen*); o *et* 10 realça `[5,11,12]` (*herbam* e *lignum pomíferum*). Não se pode dar a *herbam* duas legendas simultâneas. `data-read-with` indica uma seleção dirigida, que não exige reciprocidade, não encadeia outros realces e não declara uma árvore sintática. A legenda e a explicação conservam o sentido sem o destaque visual. Não há ligações etimológicas inferidas desses vizinhos.

Em **Sentido e fontes**, até duas comparações ficam à vista. Listas maiores usam `details` inicialmente fechado, com a contagem no `summary`. Em Gn 1,28, escolher um *et* deixa seis outros disponíveis sem empurrar o restante da ficha para baixo. Selecionar uma comparação abre a posição exata, não a primeira grafia igual.

Em [Gn 1,3–4](APROFUNDAMENTO-GN-1-I.md), escolher *lux* ou *lucem* compara as duas ocorrências do nome no respectivo versículo. Escolher *Fiat* ou *vidit* leva a *facta* ou *divísit*. A legenda compartilhada mantém nome e verbo realçados juntos no texto, mas cada um oferece sua própria comparação.

### Uma fileira visível mesmo em tela baixa

Na [revisão dos relativos](APROFUNDAMENTO-GN-1-G.md), a explicação de *quam* em 21:11 deixava 15 px para a árvore em uma janela de 320 × 550 com a palavra centralizada. Restavam menos de 5 px visíveis do botão *quórum*. Ao pedir um toque nele, o Playwright rolava o documento 205 px para tentar expor o alvo. Não era uma mudança de ancoragem em resposta à rolagem. Em 28 das 538 aberturas nessa dimensão, o quadro da árvore tinha menos de 48 px.

No modo encaixado, a grade reserva pelo menos `4rem` para os ramos. Os comandos continuam fora das áreas roláveis. A explicação tem rolagem própria e recebe foco de teclado quando não cabe; o texto volta ao início quando se escolhe ou desmarca uma folha. A leitura completa também está em **Sentido e fontes**. Não se encurtam as explicações nem se criam ouvintes de rolagem. O teste verifica a parte visível dos botões nas 538 posições, além da rolagem por teclado e da seleção de *quórum* sem deslocar *quam*.

## Leituras que orientaram a decisão

- [Nielsen Norman Group, *Proximity Principle in Visual Design*](https://www.nngroup.com/articles/gestalt-proximity/) e [*Minimize Cognitive Load to Maximize Usability*](https://www.nngroup.com/articles/minimize-cognitive-load/): agrupar o que deve ser lido junto e retirar informação concorrente. Nesta proposta as explicações longas deixam de disputar espaço dentro de cinco folhas. Custo: comparar duas relações completas exige alternar a seleção; testar se isso atrapalha leitores avançados.
- [*Enhancing Digital Learning Through Spatial Contiguity*](https://doi.org/10.9743/jeo.2026.23.3.1): consultado o [resumo indexado](https://api.crossref.org/works/10.9743/jeo.2026.23.3.1), não o artigo integral. A aproximação de texto e ilustração é uma hipótese de projeto; esse trabalho não avaliou este leitor nem estas árvores.
- W3C, WCAG 2.2: [refluxo a 320 CSS px](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html), [alvo mínimo](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [foco não oculto](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) e [contraste não textual](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Meta local de 48 px de altura nas folhas e 44 px nos controles; não confundir com o mínimo de 24 × 24 e as exceções do critério 2.5.8. Manter informação textual além do desenho e não usar cor como única pista.
- [WAI-ARIA APG, Disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/): a palavra indica se a árvore está aberta com `aria-expanded`; botões de folha usam `aria-pressed`, não um segundo nível de expansão. O diagrama não é um menu hierárquico `tree`.

## Verificação e limites

`node tests/chapter-guide-browser.cjs` usa Chromium offline. Confere a ação de recolher nas 538 posições a 320, 375, 420, 520 e 1280 px; na primeira ocorrência de cada tronco verifica retângulos de folhas, vínculos e intermediários. Verifica *lenho → lenhoso* por toque e teclado, a diferença entre sufixo e empréstimo e a ausência de rótulos intermediários idênticos às folhas. Exercita a distinção *inane/inanição* por teclado e *apelido* por toque em 375 × 550. Isso não mede toda interseção entre curvas e texto, nem cobre todas as preferências de fonte, zoom, navegação por leitor de tela ou navegadores. O teste de pesquisa `pesquisa/ux-leitura/arvore-browser.cjs` também cobre animação reduzida e figuras estáticas após reconstruir o protótipo.

Próximo teste humano: abrir *inánis* sem instrução sobre as folhas, explicar qual forma passa por *inānītiō*, distinguir relação lexical de tradução, fechar e continuar a frase. Repetir com *médio* e comparar *meio* com *mediano*. Registrar se a pessoa localiza a palavra, descobre o gesto, lê a ressalva e volta à linha certa; não interpretar um toque como prova de aprendizagem.
