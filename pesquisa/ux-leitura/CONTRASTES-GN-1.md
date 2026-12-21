# Gn 1 — duas sementes, dois usos de quod e seis lacunas das lições

Rodada de 21 dez. 2026 UTC, após `5b0d255`. Cinco fichas revistas (32 posições), seis novas (30 posições). São **363/538 posições com ficha**, das quais **361 com ao menos um galho**. Os dois usos de *autem* continuam sem galho selecionado. Em *ita* há um composto latino, não um descendente moderno. As 45 fichas são chaves editoriais: não representam 45 raízes independentes. A contagem não mede aprendizagem nem revisão filológica integral.

| Gn 1 | Fichas antes | Agora | Sem ficha |
|---|---:|---:|---:|
| 1–7 | 85 | 91/91 | 0 |
| 8–13 | 69 | 78/109 | 31 |
| 14–19 | 57 | 59/87 | 28 |
| 20–25 | 56 | 61/110 | 49 |
| 26–31 | 66 | 74/141 | 67 |

## Matriz calculada, sem segunda transcrição

Na raiz do repositório, com GHC e sem rede:

```sh
runghc -Wall -Werror -ipesquisa/ux-leitura -icore/build-src -icore/json-src \
  pesquisa/ux-leitura/Prototipo.hs --matriz > /tmp/gn1.tsv
awk -F '\t' 'NR>1 {n[$8, $9]++} END {for (k in n) print k,n[k]}' SUBSEP=' / ' /tmp/gn1.tsv
```

[Matriz.hs](Matriz.hs) usa o capítulo validado, posições a partir de 1, leituras, inventário, fichas e número de figuras construídas. A saída é transitória; não é entrada editorial. `lema_guia` registra apenas a atribuição disponível ao guia. `gramática_inventário` mostra a unidade completa vinculada a cada posição, inclusive a nota em casos pendentes. Ver *facta est* nas duas linhas não duplica a ação nem atribui *faciō* a *est*. O relatório não tenta alinhar texto livre por grafia. As URLs são as da ficha, não evidência independente para cada ocorrência. Os campos em branco significam ausência naquela camada, não inexistência de análise em outro lugar.

- **175 sem ficha:** 85 com lema no guia e 90 sem essa atribuição. A última classe inclui as três ocorrências de *ait* com tempo em aberto e os três nomes de Gn 1,28 com alternativas de caso; a pendência não é necessariamente de identidade. As alternativas permanecem no inventário e na coluna de gramática.
- **269 com pista local:** glosa ou dica de lição, grupo explícito em `occurrences` ou destaque `focus`. Ainda se deve avaliar a qualidade e especificidade delas. Outras **94 com ficha** têm como apoio do guia apenas identificação de inventário, sem esses campos locais. Não confundir essa triagem com ausência de explicação do versículo ou de notas gramaticais.
- **10 fichas sem URLs próprias**, reutilizadas em 160 posições. Antes de procurar novas fontes, recuperar as já examinadas nos dossiês, sobretudo *et*, *sum*, *Deus*, *in*. As 94 pistas a rever incluem 19 ocorrências de *Deus* e 19 de *terra*.

## O que se lê na ocorrência

As citações vêm do [corpus](../../corpus/vulgate/Genesis.txt); as glosas são próprias. Nas primeiras sete lições, o endereço e o lema preexistem em `editorial/leituras.json`. Nos demais versículos, o guia reutiliza o inventário ou as posições explicitamente conferidas em [arvores-gn-1.json](../../editorial/apoio-gn-1/arvores-gn-1.json). `focus` não é uma nova identificação. Em cada versículo, **Comparar** oferece apenas legendas diferentes do mesmo grupo `contrast` (por padrão a própria chave). Assim se comparam as duas construções de *lux* sem listar a fala introdutória como se fosse mais uma realização.

| Novos endereços (versículo:palavra) | Decisão |
|---|---|
| 4:5; 10:13; 12:25; 18:14; 21:26; 25:21 | *quod* conjunção depois de *vidit*. Só em 4:5 se lê *bona*, com a luz. |
| 6:2; 24:2 | *quoque* ‘também’, depois de *Dixit*, não uma enclítica destacada. |
| 7:7; 7:12; 7:13 | O primeiro *quæ* retoma *aquas*. *His,* depois de *ab* designa as outras águas. O segundo *quæ* retoma essas. Os dois relativos são sujeitos; *his* não é. |
| 7:20; 9:19; 11:28; 15:12; 24:22; 30:27 | *ita.* retoma como a ordem se cumpriu. Em 7 integra a leitura conjunta com *factum est* sem pertencer à flexão do verbo. |
| 9:6; 11:18; 21:11; 26:23 | *quæ* sujeito de *sunt*; *cujus* genitivo; *quam* objeto de *prodúxerant*; *quod* retoma *réptili* e é sujeito de *movétur*. |
| 28:25; 29:15; 30:10; 30:16; 31:4 | Três *quæ* sujeitos, *quibus* regido por *in*, depois *quæ* objeto de *fécerat*. Não se conclui o caso de *animántibus* em 28:24 pelo caso do relativo. |
| 11:9; 11:19; 12:8; 29:9 | *semen* objeto, sujeito, objeto e objeto. Em 12 e 29, comparar com *seméntem* (12:18, 29:19), já coberto, de outro nome. |

## Trilhas e seus limites

Os números abaixo são posições em `sources` da respectiva ficha nesta revisão. Os tópicos de `explore` levam às referências de cada explicação. O [registro das consultas](CONTRASTES-GN-1-CONSULTAS.tsv) associa as respostas às fichas, com URL pedida e hash dos bytes. As seções de língua encontram-se nos links das fichas. Não se inspecionaram as edições antigas citadas pelos dicionários.

| Chave | Pista, volta ao verbete e decisão |
|---|---|
| `dico` | O [dossiê de 1,3](../../editorial/adendos/genesis-1-3-etimologias.json) já separava o paradigma de *-que*. 1–6: *dizer* galego-português e *dezir* espanhol antigo em vias distintas. 7–10: *dictum* substantivado e *dictāre* frequentativo. 11–14: o TLFi permite seguir o tema do supino até *dictiō* e *dictionarium*; o Priberam confirma a chegada ao português pelo francês. Não representar o inglês como filho do português. |
| `dies` | 1–3: a hipótese de *\*dia* vem do TLFi, não do Priberam. 4–10: registro e pagamento diários, *diurnus* substantivado no ramo francês; *day* é contraste. 11–16: *hodiē* não é filho do português *dia*. Os léxicos variam na explicação do primeiro componente. |
| `super` | 1–4: estágios românicos; *sor* é variante antiga, não caminho exclusivo. 5–10: graus de *superus*, posição e hierarquia, além do prefixo produtivo. 11–13: o ramo de *over* é lateral. Para a reconstrução segue-se a convenção do American Heritage, sem decidir todas as propostas para o s- latino. |
| `sementis` | 1–4: o verbete da forma portuguesa sugere derivação mais direta de *sēmen* do que o verbete latino admite. Reter a incerteza, apesar da lista de derivados de *sēmen*. 5–7: o TLFi explica o plural *sementia* de *sementium*; a Treccani só exige a passagem pelo latim tardio *sementia* para o italiano. 8: *sementeiro* é formação portuguesa. |
| `semen` | 1–6: de *sēmen* ao verbo de semear e ao viveiro. O American Heritage explicita *sēminārius*; o Dicio confirma a chegada de *seminarium* ao português. 7–11: o italiano *seme*, o português *sêmen*, o empréstimo inglês *semen* e o cognato *seed* não têm a mesma via. A rota de *semilla* com intermediários propostos continua em investigação. |
| `quod` e `qui` | `quod` 1–6: o DEX registra *că*; *what* é paralelo ao pronome de origem. A etimologia de *que* não autoriza seta direta. `qui` 1–7: distinguir as formas flexionadas de que partem *quem* e *quórum*. A passagem adjetival de *cuius* na história de *cujo* é uma proposta do verbete português, não uma identificação automática de toda forma *cujus*. |
| `hic` e `quoque` | `hic` 1–4: não ligar *hīs* diretamente a *aqui*; o ramo passa pelo advérbio local. `quoque` 1–4: formação disputada e testemunho secundário para o empréstimo da expressão *tu quoque* em inglês, não do advérbio isolado. |
| `ita` | 1–4: *itaque* é composição latina atestada, não ramo moderno. A derivação de *da* romeno é marcada como improvável no próprio índice e não entrou. 5–8: português *assim*, francês *ainsi* e italiano *così* apontam para *sic*. DLE de *así* bloqueado; aprofundamento espanhol pendente. |
| `autem` | 1–6 e [dossiê de 1,2](../../editorial/adendos/genesis-etimologias.json): ligação de discurso e comparação com *aut*. PT *porém* e *ora*, IT *tuttavia* não confirmam descendência. Segunda busca: *tu autem* e variantes, inclusive aglutinadas, sem confirmação nas páginas PT, ES e IT tentadas. O DLE não abriu. A URL francesa de expressão foi mal codificada, portanto não sustenta conclusão; a busca francesa permanece pendente. Próxima pista: verificar em repertórios históricos se houve uso lexicalizado da fórmula litúrgica, distinguindo citação em latim de palavra recebida. |

**Escopo documental.** 238 requisições (214 HTTP 200, 21 HTTP 404, três HTTP 403). Destas, 92 respostas sustentam referências nas fichas; duas referências anteriores foram mantidas sem nova obtenção (American Heritage em `dico`, Wiktionary latino em `super`). As 97 remissões incluem reaproveitamentos e seções de uma mesma página. O registro distingue trecho examinado, ausência de verbete útil e obtenção sem uso; esta última não certifica leitura. Houve também alvos de descoberta inadequados, como *itaqui*, que não são evidência. Horários individuais de leitura não registrados. Hash identifica bytes, não confirma a análise. As verificações de chegada são seletivas; línguas e rotas não apontadas permanecem pendentes, não negativas.
