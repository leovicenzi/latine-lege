# Gn 1 · A mesma água, três perguntas

O capítulo inteiro já tinha fichas, fontes e pistas de leitura. Faltava trazer para dentro da árvore, antes da escolha de um ramo, a explicação de 21 posições que já tinham glosa nas primeiras sete lições. Com esta revisão sobre `4495fde` ([rodada H](APROFUNDAMENTO-GN-1-H.md)), as **538 ocorrências** têm `focus`: uma legenda e uma leitura breve para aquela posição. Não são 538 lições nem 538 palavras diferentes.

## Experimente em Gn 1,6

> Fiat firmaméntum in médio aquárum: et dívidat aquas ab aquis.

Toque em [*aquárum*](https://leovicenzi.github.io/latine-lege/#Genesis/1/6/8) e abra **Sentido e fontes**. Escolha uma das duas outras formas. A glosa, o endereço da palavra e o controle de revisão passam à posição escolhida.

| Posição | Pergunta | O que a frase mostra |
|---|---|---|
| 8 · *aquárum* | No meio de quê? | Genitivo plural que completa *médio*. A preposição *in* rege *médio*, não *aquárum*. |
| 11 · *aquas* | O que o firmamento deve separar? | Objeto de *dívidat*, no acusativo plural. Compare *super aquas* em 2:18: mesmo caso, agora regido pela preposição. |
| 13 · *aquis* | Separar de quê? | Ablativo plural com *ab*. Em 7:11–12, *ab his* retoma o segundo grupo sem repetir *aquis*. |

Há seis caminhos de comparação entre as três posições. Para ler os dois lados da separação juntos, toque em *dívidat* ou em *ab*. Não são três estágios na história da palavra *aqua*.

## Posições e decisões

As posições começam em 1 na [transcrição](../../corpus/vulgate/Genesis.txt). O texto das sete lições, as [construções](../../editorial/apoio-gn-1/construcoes-gn-1-7.json) e o [inventário gramatical](../../editorial/gramatica-contextual.json) foram conservados. Esta é uma releitura de material existente, sem nova consulta externa nem nova atribuição de origem. As explicações próprias estão nas [fichas](../../editorial/apoio-gn-1/arvores-gn-1.json), não na tradução de referência.

| Lição | Novas posições | Decisão de leitura |
|---|---|---|
| [Gn 1,1](../../editorial/licoes/Genesis-1-1.json) | 2, 4, 5, 7 | *In princípio* responde a «quando?». *Deus* vem depois do verbo e é o sujeito. *Cælum* e *terram* são os dois objetos; no neutro *cælum* não se distingue o acusativo pela forma isolada. |
| [Gn 1,2](../../editorial/licoes/Genesis-1-2.json) | 1, 6, 11, 12, 14, 15, 18 | *Terram* reaparece como *Terra*, agora sujeito. *Inánis* e *vácua* concordam com ela. Em *super fáciem abýssi* o genitivo completa o nome, não a preposição. Em *Spíritus Dei*, *Dei* indica de quem. O sujeito de *ferebátur* não identifica por si um agente da passiva. |
| [Gn 1,3](../../editorial/licoes/Genesis-1-3.json) | 2 | *Deus* é sujeito de *Dixítque*; depois dos dois-pontos, *lux* é sujeito de *Fiat*. |
| [Gn 1,4](../../editorial/licoes/Genesis-1-4.json) | 3, 4, 10 | O sujeito se mantém entre *vidit* e *divísit*. Compare os dois *lucem*: o mesmo objeto, duas ações. |
| [Gn 1,5](../../editorial/licoes/Genesis-1-5.json) | 2 | *Lucem* recebe o nome *Diem*. Os dois acusativos não designam duas coisas que Deus chamou. |
| [Gn 1,6](../../editorial/licoes/Genesis-1-6.json) | 8, 11, 13 | Três perguntas para *aqua*, acima. |
| [Gn 1,7](../../editorial/licoes/Genesis-1-7.json) | 3, 6 | Deus fez o firmamento e separou as águas. *Aquas* é objeto de *divisítque*; a primeira relativa diz quais águas. |

**Comparar nomes com nomes.** Desvinculou-se a ficha `lux` do grupo de comparação dos verbos. Em 3:4 e 3:8, o leitor que pergunta pela luz vai à outra ocorrência de *lux*, sem deixar de ver *Fiat* ou *facta est* realçados na frase. Quem escolhe o verbo continua a comparar 3:3 com 3:6. Em 4:4 e 4:10, as alternativas são os dois *lucem*, não *esset*. Em 18:8 e 18:15, desaparece uma sugestão indevida entre *lucem* e *esset*. A comparação de *vidit* com *divísit* em 4 permanece.

**Realçar não é comparar.** Os novos destaques usam posições explícitas. Quatro leituras já existentes receberam listas de acompanhantes sem mudar de texto: *inánis*, *Appellavítque*, *dívidat* e *ab* em 6:12. Outras escolhas passam a realçar palavras pela legenda em comum. Por exemplo, *ferebátur* agora ilumina *Spíritus Dei*. Os agrupamentos não precisam ser recíprocos nem representam uma análise sintática completa.

## Como conferir

Na raiz, depois de regenerar o leitor, com Playwright e Chromium disponíveis para testes:

```sh
node pesquisa/ux-leitura/conferir-leituras.cjs
node tests/chapter-guide-browser.cjs
```

O [primeiro teste](conferir-leituras.cjs) cruza as posições das fichas com as palavras da transcrição e monta as expectativas das comparações em ordem textual. Abre localmente cada árvore e seu painel, confere as posições realçadas e aciona cada alternativa, inclusive as recolhidas. Verifica o endereço de destino, a leitura, a glosa e o índice da revisão quando há lição. Não grava nem marca palavras. O segundo usa também toques, teclado, telas estreitas e a alternativa sem JavaScript.

| Indicador calculado | Resultado |
|---|---:|
| Posições com legenda e leitura | 538/538 |
| Posições com pelo menos uma palavra acompanhante | 449 |
| Dessas, com lista explícita em vez de legenda em comum | 159 |
| Posições que oferecem comparação no mesmo versículo | 246 |
| Destinos oferecidos, contando a direção e o ponto de partida | 405 |
| Posições com glosa e controle da lição | 91 |

Uma posição pode oferecer mais de um destino. As 89 sem acompanhantes continuam a ter leitura. Nem toda vizinhança vale um realce. O teste verifica coerência, não a qualidade de cada decisão.

Na [matriz](CONTRASTES-GN-1.md#matriz-calculada-sem-segunda-transcrição), 517 linhas permaneceram idênticas e 21 mudaram apenas na leitura. A matriz não contém as listas de acompanhantes nem os grupos de comparação. Na passagem em arquivo e HTTP local, as 91 leituras iniciais e as duas afetadas em Gn 1,18 foram verificadas com 69 opções de comparação em 320, 375 e 1280 px. A conferência das 538 posições e 405 destinos foi feita em arquivo local. Não houve mudança nas 127 famílias, nos 525 termos selecionáveis, nos 353 tópicos ou nas referências da rodada H. Permanecem quatro posições sem ramo escolhido e as dúvidas gramaticais já registradas.
