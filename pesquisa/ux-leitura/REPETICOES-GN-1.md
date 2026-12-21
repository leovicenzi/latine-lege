# Por que «et» tinha árvore em Gn 1,1 mas não em Gn 1,8?

Até `69f783f`, as fichas eram associadas pelas lições de Gn 1,1–7 e, depois delas, pelas decisões gramaticais de substantivos e verbos simples. Esse inventário não pretende identificar todas as conjunções, preposições, particípios e adjetivos. A ausência de um endereço não é uma conclusão sobre a história de uma palavra.

## Rodada de 21 de dezembro de 2026

A matriz desta rodada está nas próprias fichas de [arvores-gn-1.json](../../editorial/apoio-gn-1/arvores-gn-1.json). Cada grupo em `occurrences` contém a superfície exata, o comentário aplicável às posições do grupo e a lista explícita de pares **[versículo, palavra]** (ambos a partir de 1). O lema é a chave da ficha. O Haskell rejeita duplicação, conflito com ocorrência simples do inventário, endereço fora de Gn 1,8–31 ou superfície divergente. Não há busca por sufixo, expansão automática de homógrafos ou modificação das contagens de gramática.

| Família | Posições adicionais em Gn 1,8–31 | Revisão |
|---|---:|---|
| et | 67 | 19 `Et`, 48 `et`, entre eles cinco pares de tarde/manhã. Nenhum `-que` separado. |
| in, super, autem | 14 + 6 + 1 | Lugar, direção, finalidade ou classificação com *in*; *super terram*; transição para a fala de Gn 1,14. |
| faciō, sum | 14 + 10 | Dez pares *factum est*, incluindo *Factúmque est*: particípio de *faciō* e auxiliar de *sum*, uma construção. Quatro particípios ligados a *herbam* ou *lignum*. *Est* em 30,17 já tem análise autônoma. |
| bonus, ūnus, dīcō | 6 + 1 + 1 | *bonum* em cinco avaliações, *bona* neutro plural em 31,9; *unum* qualifica *locum*, *dicens* introduz a bênção. |
| vesper, māne, sub | 5 + 5 + 2 | Novas famílias, além das posições já anotadas nas lições. |

As lições anteriores fornecem ainda seis endereços para as novas famílias: `a` 4,11; `ab` 6,12 e 7,11; `véspere` 5,9; `mane,` 5,11; `sub` 7,9. Assim, 132 + 6 posições novas, das quais 120 reutilizam famílias anteriores. Total: **333/538**, 39 famílias. As 205 restantes não foram decididas nesta rodada; por exemplo, *quod* conjunção em 4,5 e relativo em 26,23 exigem leituras distintas. «Sublinhar palavras com árvore» identifica as posições atendidas, sem mudar a leitura por padrão.

## Fontes e decisões

Os URLs dos 20 verbetes usados estão em `sources` nas quatro fichas. Requisições HTTP 200 nesta rodada; horários de leitura não anotados. Seções latinas e etimologias modernas lidas nos verbetes multilíngues, «Origem» no Priberam e «Étymologie et histoire» no TLFi. Escopo de chegada: português e francês; espanhol e italiano pendentes. Nenhum ramo precisa de tradução por semelhança gráfica.

- **ā / ab**: *a ténebris* e *ab aquis* exprimem separação. A via pelo prefixo, não uma derivação da forma flexionada, está na formação de *absum* (*ab-* + *sum*); o TLFi identifica explicitamente *absēns* como particípio de *abesse* e o empréstimo francês. O verbete português de *ausente* no Wiktionary remete a *absentem*, forma do mesmo particípio. Não adotamos a grafia `absents` do [Priberam](https://dicionario.priberam.org/ausente).
- **vesper**: «Derived terms» aponta para *vespertīnus*; «Related terms» sugere *vespera*, cuja própria entrada confirma a derivação. O Priberam remete *vespertino* e *véspera* a esses dois intermediários respectivamente. O TLFi registra *vêpres* com base no latim eclesiástico; não se examinou o texto antigo citado ali.
- **māne**: «Derived terms» inclui *dē māne*, expressão à qual o TLFi remete *demain*. A cadeia de *manhã* segue o verbete português do Wiktionary e a reconstrução latina, não mistura as variantes reconstruídas `*maneāna` e `*meneana` de fontes distintas. Não se tomou *demain* por tradução de *mane*.
- **sub**: o Priberam dá *sub* para *sob*. A leitura reversa de *sous* no TLFi levou a *subtus*, que a seção latina do Wiktionary analisa como *sub* + *-tus*. A raiz itálica é uma reconstrução atribuída à entrada colaborativa.

Outras consultas HTTP 200, não usadas como elos independentes: [ab-](https://dicionario.priberam.org/ab-), [sub-](https://dicionario.priberam.org/sub-), [mannãa](https://en.wiktionary.org/wiki/mann%C3%A3a#Old_Galician-Portuguese), [de mane](https://en.wiktionary.org/wiki/de_mane#Latin). Amostra de hashes SHA-256 dos corpos recebidos (verificação de bytes, não de filiação):

| Corpo | SHA-256 |
|---|---|
| TLFi absent | `825d52c5b0c21155a6718290d85fece0906937a5e1603b8fac8ea1ebe4c0467f` |
| Wiktionary vespera | `35688cce0e4609693c8130582ecd07750f92d7fd0bc7bb85524f043f1469a9a1` |
| Wiktionary manhã | `d51662c89205d19d154f724b10cd0deca5796ff26f67840b3412e93a8e3ecb33` |
| Priberam manhã | `02c55bb0f2eda1d482f3e4fe020047d6316354be2ba077be08bb112703149bfe` |
| TLFi sous | `10e6135c8ccdb84d1ee27c159562bbf96af00bcce15cf6082654cda1c7886762` |
