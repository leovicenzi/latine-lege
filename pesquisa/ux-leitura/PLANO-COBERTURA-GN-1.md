# Gênesis 1: cobertura de cada palavra e revisão das famílias

Plano editorial e de interface, não resultado de pesquisa concluída. Base reproduzível: `0c30135`. Meta: quem abre uma palavra consegue entender seu papel na frase, seguir os vínculos que têm evidência e voltar ao latim. Não é necessário conhecer a etimologia para continuar lendo.

## Dois compromissos, duas medições

1. **Ocorrências:** 538/538 posições com ficha individual revisada, contando repetições, flexões e partículas. Conferir superfície, endereço, sentido, construção e identificação no contexto. Uma dúvida real pode receber ficha com alternativas, mas não vira lema decidido. Medir separadamente fichas revisadas, identidades decididas, árvores disponíveis e árvores com pelo menos um ramo documentado. Uma mensagem genérica ou um link para o índice não conta como ficha.
2. **Famílias:** rever as 39 existentes e aplicar o mesmo padrão às novas. Não congelar o denominador em 39: o número final depende das decisões lexicais. Separar família revisada de família rica em descendentes. Para cada elo exibido indicar fonte, tipo de relação e ressalva pertinente. Uma raiz remota pode ficar em aberto. Não exigir uma quota de folhas ou de idiomas.

Gerar os indicadores a partir das entradas e do corpus, sem manter contagens paralelas no leitor. A tabela abaixo é uma fotografia da base, não um contador vivo. Foram contados `figure` e marcadores vazios de cada versículo do modelo `word-trees` no HTML gerado. O total não mede a qualidade das fichas.

| Lote | Com árvore | Sem árvore | Pendências por versículo, em ordem | Foco |
|---|---:|---:|---|---|
| Gn 1,1–7 | 85/91 | 6 | 0, 0, 0, 1, 0, 1, 4 | Piloto de qualidade; funções de partículas e pronomes |
| Gn 1,8–13 | 69/109 | 40 | 1, 7, 3, 14, 14, 1 | Terra, vegetação e produção; distinguir *sēmen* de *sēmentis* |
| Gn 1,14–19 | 57/87 | 30 | 5, 4, 12, 4, 4, 1 | Luzeiros, finalidade, comparativos e tempo |
| Gn 1,20–25 | 56/110 | 54 | 6, 17, 7, 1, 13, 10 | Seres vivos, espécies, ordens e bênção |
| Gn 1,26–31 | 66/141 | 75 | 15, 10, 15, 16, 15, 4 | Imagem, domínio, alimento e avaliação final |
| Total | 333/538 | 205 | 31 versículos | 205 posições não significam 205 lemas novos |

## Entrega 1 — testar o padrão em Gn 1,3

**Implementação e evidências:** [Fiat, facta est e os caminhos das duas famílias](FIAT-FACTA.md). As duas fichas abaixo passaram pela primeira revisão; a contagem de 333 ocorrências não mudou. O teste com leitores e as pistas sem confirmação continuam abertos.

Começar sem aumentar a contagem. Confrontar as posições 3, 4, 6, 7 e 8 com [o dossiê](../../editorial/adendos/genesis-1-3-etimologias.json), [as fontes](../../documental/adendos/genesis-1-3-etimologias-fontes.json), [as consultas](../../documental/adendos/genesis-1-3-etimologias-consultas.json) e [as árvores](../../editorial/apoio-gn-1/arvores-gn-1.json). Reusar as evidências pertinentes por referência, não duplicar o dossiê nem projetar a nota de um versículo nos demais.

- **Fiat lux**: «Faça-se a luz». *Fiat* é verbo, não substantivo: terceira pessoa singular do presente do subjuntivo de *fīō*, com valor de ordem. *Lux* é o sujeito. Mostrar o empréstimo da forma verbal em francês e recuperar o inglês *fiat* ‘decreto’ do dossiê, com a história da mudança de uso. Verificar eventuais usos portugueses antes de incluí-los. Não confundir a forma emprestada com uma evolução do infinitivo.
- **Et facta est lux**: «E a luz foi feita». Mostrar *facta* junto de *est* ao selecionar qualquer dos dois. *Facta* concorda com *lux* no feminino singular; *est* é o auxiliar. A expressão narra a realização da ordem. Mostrar *faciō, facere, fēcī, factum* como formas do paradigma, não uma genealogia. Repor o estágio galego-português de *fazer* registrado na biblioteca. Verificar separadamente *feito/feita*, *feito* substantivo, *fato/facto*, *faire*, *hacer*, *fare* e *fact*; estes são alvos de investigação, não setas aprovadas.
- **Relação entre as duas frases**: dar acesso recíproco a «ordem» e «realização». Explicar supleção em linguagem simples: formas de histórias diferentes cooperam no mesmo paradigma passivo. Não traçar uma seta *fiat → facta*. Destacar as duas ocorrências de *lux* na comparação, sem abrir duas árvores simultâneas.
- **Interface:** exibir a frase curta e a explicação local junto da seleção; deixar a análise detalhada e a fonte a um toque. A folha mostra idioma por extenso, relação, etapas e sentido de chegada. Se a copa ficar cheia, usar «Outros ramos» na ficha, sem diminuir a letra. Adaptar o validador de idiomas e o título «formas românicas» antes de mostrar empréstimos ingleses; não reutilizar o tratamento de cognato lateral para um empréstimo.
- **Teste de transferência:** após ler Gn 1,3, distinguir *Fiant luminária* (1,14) de *Fiat lux* e reconhecer o papel de *est* em *factum est ita* (1,7). Nem toda ocorrência de *est* é auxiliar: contrastar com 1,30, posição 17. Observar se o leitor consegue explicar a diferença sem a árvore; não bloquear a leitura nem guardar desempenho.

## Entrega 2 — fechar as primeiras lições e auditar o acervo

**Progresso:** [contrastes e matriz de 538 posições](CONTRASTES-GN-1.md). As seis lacunas abaixo receberam fichas; 91/91 nas lições e 363/538 no capítulo. Cinco fichas antigas revistas nesta etapa. A auditoria das demais famílias continua em aberto. Os números de partida abaixo são históricos.

Os seis endereços em aberto são 4:5 `quod`, 6:2 `quoque`, 7:7 `quæ`, 7:12 `his,`, 7:13 `quæ` e 7:20 `ita.`. Não atribuir ao relativo de 26:23 a análise da conjunção de 4:5. Comparar o que cada `quæ` retoma no próprio período.

Na base, sete fichas têm no máximo uma folha (*autem, super, dīcō, fīō, faciō, diēs, sēmentis*), 11 não trazem fontes diretamente no objeto de árvore e 14 não exibem raiz. Os conjuntos se sobrepõem. Localizar também fontes nos dossiês antes de declarar falta de evidência. Começar pelas sete fichas curtas, depois pelas de maior recorrência. Revisar inclusive as copas cheias: um ramo sem sustentação deve sair mesmo que isso reduza a contagem.

## Entregas 3–6 — um bloco por vez

**Entrega 3:** [Gn 1,8–13 e repetições posteriores](GN-1-8-13.md). A matriz já é calculada; o primeiro bloco chegou a 109/109. Restam 28, 34 e 58 ocorrências sem ficha nos três blocos seguintes. Os números da tabela inicial continuam como linha de base.

**Entrega 4:** [Gn 1,14–19 e a família da luz](GN-1-14-19.md). As 287 posições até Gn 1,19 têm ficha. No capítulo: 453/538, das quais 448 com galho selecionado. Restam 32 em Gn 1,20–25 e 53 em Gn 1,26–31. Oito famílias anteriores ainda precisam das referências dentro da ficha.

**Entrega 5:** [Gn 1,20–25, viventes e bênção](GN-1-20-25.md). As 397 posições até Gn 1,25 têm ficha; no capítulo, 501/538, 495 com galho. Restam 37 em Gn 1,26–31.

**Entrega 6:** [Gn 1,26–31 e auditoria do capítulo](GN-1-26-31.md). 538/538 com ficha, pista local e fontes; 531 com galho selecionado. As 23 novas famílias e oito anteriores com referências recuperadas trazem 67 tópicos novos. A cobertura por posição foi atingida. Naquele fechamento, 19 famílias ainda não tinham tópicos em **Explore a família**.

**[Aprofundamento A](APROFUNDAMENTO-GN-1-A.md):** sete dessas famílias, 45 posições. Mais 27 tópicos, totalizando 254 em 115 fichas (508 posições). Restavam 12 famílias sem tópicos, em 30 posições.

**[Aprofundamento B](APROFUNDAMENTO-GN-1-B.md):** essas 12 famílias receberam 38 tópicos. As 538 posições dão acesso a **Explore a família** (292 tópicos nas 127 fichas). Restavam sete posições sem ramo selecionado em cinco famílias.

**[Aprofundamento C](APROFUNDAMENTO-GN-1-C.md):** reexame das cinco famílias. *Autem* e *ūnusquisque* ganharam ramos em três posições. São 534 posições com ramo selecionado e quatro com explicação sem ramo. Mais seis tópicos, total de 298. Próximo recorte: as nove famílias com um único termo, em 24 posições. A presença de tópicos não encerra a revisão das relações nem os testes com leitores.

**[Aprofundamento D](APROFUNDAMENTO-GN-1-D.md):** revistas as nove famílias de um termo (24 posições) e 14 posições que se leem com elas. Seis famílias ganharam termos; *quoque*, *volucris* e *vēscor* mantêm um termo cada, com novos contrastes. 507 termos, 314 tópicos, 534 posições com ramo. Próximo recorte: distinguir o papel de *et* e *in* em cada construção e rever as lacunas de origem separadamente, sem exigir uma raiz ou um número mínimo de galhos.

**[Aprofundamento E](APROFUNDAMENTO-GN-1-E.md):** 79 ocorrências de *et* e 16 de *in* com explicações próprias e realces por posição. 469 das 538 posições têm `focus`; as outras 69 já têm pistas de leitura, mas ainda não esse destaque. 513 termos, 324 tópicos. Próximo recorte proposto: os usos restantes de *sum* e *faciō*, depois possessivos e relativos. Manter separadas a investigação da origem, a validação de gramática e a avaliação com leitores.

**[Aprofundamento F](APROFUNDAMENTO-GN-1-F.md):** mais 19 destaques completam *sum* (29) e *faciō* (22), inclusive os seis fechos *factum est véspere et mane* com sua variante em *-que*. 488/538 com `focus`, 516 termos e 331 tópicos. Restam 50 posições com pistas mas sem destaque, entre elas oito de *suus* e sete de *quī*.

**[Aprofundamento G](APROFUNDAMENTO-GN-1-G.md):** 19 novos destaques completam *quī*, *suus*, *juxta* e a preposição *secundum*. 507/538 com `focus`, 520 termos e 339 tópicos. Entre as 31 posições ainda sem esse destaque, dez estão depois das lições iniciais: seis *super*, dois *ait* e dois *ut*. Distinguir o papel de introduzir uma fala da decisão, ainda pendente, sobre o tempo de *ait*.

**[Aprofundamento H](APROFUNDAMENTO-GN-1-H.md):** dez realces novos completam as 447 posições de Gn 1,8–31 e as três famílias *super*, *ut* e *aiō*. São 517/538 destaques, 525 termos e 353 tópicos. As 21 posições restantes estão nas sete lições: confrontar o realce com a glosa e a construção já existentes, sem substituir o apoio da lição.

**[Aprofundamento I](APROFUNDAMENTO-GN-1-I.md):** 21 leituras nas sete lições completam 538/538 com `focus`. Em 449 posições a seleção ilumina acompanhantes; em 246 oferece uma ou mais comparações. A meta de explicação individual foi atingida, não a de esgotar as famílias. Próximo recorte de profundidade: comparar as vias propostas para *vácua*, *fáciem* e *abýssi*, em que a explicação de uma etapa incerta pode ser mais útil que uma folha nova.

**[Aprofundamento J](APROFUNDAMENTO-GN-1-J.md):** *vácua*, *fáciem* e *abýssi* passaram de três para 19 tópicos ao todo. O capítulo reúne 533 termos e 369 tópicos. Em vez de multiplicar traduções na copa, *vazio* e *vide* ficam na exploração, com as respectivas bases latinas. Próximo recorte: comparar *Congregéntur* e *congregationésque* em Gn 1,9–10, junto de *appáreat* e *árida*. Verificar as etapas entre reunir as águas, o nome dado aos conjuntos e os usos posteriores dessas famílias.

**[Aprofundamento K](APROFUNDAMENTO-GN-1-K.md):** Gn 1,9–10. Cinco famílias, seis ocorrências, mais uma construção ao abrir o número 9. A árvore agora distingue também prefixos de sufixos. O capítulo tem 540 termos e 390 tópicos. Nove famílias ainda têm apenas um tópico cada. Próximo recorte: em Gn 1,11–12, seguir *Gérminet* e *viréntem* e comparar os critérios expressos por *genus* e *species*, sem impor categorias botânicas modernas.

### Procedimento dos blocos

Antes da expansão, criar uma matriz calculada com uma linha por posição: referência, superfície, lema ou alternativas, acepção, vínculo com construção, família, evidências e pendência. Usar os 538 endereços do corpus como denominador. Não guardar a matriz calculada como novo corpus. Atribuições individuais e reutilizações vêm de decisões editoriais explícitas; conferir no build cada superfície e rejeitar conflitos.

Em cada bloco da tabela, começar pelas famílias que voltam em mais de um versículo. Verificar todas as ocorrências relacionadas já neste capítulo; descontar as posições resolvidas de lotes futuros. Manter uma lista distinta para novas famílias e para novas posições de uma família conhecida. Não deduzir lemas por desinência, nem separar automaticamente *-que*.

### Critérios de revisão em todos os lotes

- **Aqui:** trecho curto, glosa própria, quem ou o que participa e como ler junto das palavras vizinhas. Incluir forma, flexão e contraste quando ajudam. Diferenciar sujeito e agente, acento e quantidade, tradução e etimologia.
- **História:** ler do latim em direção aos derivados e voltar da palavra de chegada até a origem. Priorizar o português, depois comparar espanhol, francês, italiano e inglês conforme o valor para a leitura. Verificar intermediários, sentidos, homônimos e mudança semântica. Separar herança, empréstimo, derivação, cognato lateral, hipótese e contraste gramatical. Não transformar tradução ou «termo relacionado» em descendente.
- **Evidência:** registrar por elo verbete, seção, língua, afirmação e grau de certeza. Distinguir consulta direta, notícia indireta, falha de acesso, busca sem confirmação e pesquisa pendente. Fazer segunda passagem nas copas vazias conforme [o protocolo](../../.pi/skills/familias-etimologicas-versiculo/references/protocolo.md). Se não houver descendente comprovado, explicar o que se sabe e mostrar o uso contextual, sem fabricar folhas.
- **Verificação:** testes de endereços, duplicações, fontes e contagens; comparar com a biblioteca. No leitor, testar 320/375 px e desktop, toque, teclado, movimento reduzido, seleção de ramo, rolagem sem salto e retorno à palavra. Conferir a alternativa estática, operação offline e ausência de alterações no corpus. Distinguir build, publicação e inspeção da versão pública.
- **Saída de cada lote:** informar quantas posições ganharam ficha, quantas ganharam árvore, quantas famílias foram criadas ou revistas, quais elos ainda aguardam fonte e quais casos permanecem ambíguos. Ao fechar o capítulo, auditar separadamente as 538 posições e todas as famílias. Ampliar a outros capítulos só depois de validar esse modelo.
