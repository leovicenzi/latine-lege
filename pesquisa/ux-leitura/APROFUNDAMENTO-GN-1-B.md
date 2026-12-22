# Aprofundamento de Gn 1 · as trevas e o nome da noite

Segunda revisão, sobre `28f4297`. **12 famílias já cobertas, 30 ocorrências, 38 tópicos novos**. Nenhuma posição ou família nova. Em Gn 1,5, abra *ténebras*. A folha *trevas* mostra uma forma antiga que ajuda a reconhecer a palavra. Em **Sentido e fontes**, passe a *Noctem*. Os dois nomes estão no acusativo, mas um identifica o que se nomeia (plural) e o outro dá o nome (singular). Releia o par *lucem Diem* sem abrir a ajuda. Não é necessário consultar nada fora do leitor.

## De volta ao texto

Versículo:posição, a partir de 1. Na [matriz calculada](CONTRASTES-GN-1.md#matriz-calculada-sem-segunda-transcrição), filtre com `awk -F '\t' '$7 ~ /^(tenebrae|nox|mare|herba|a|sub|appello|voco|unus|medius|fero|inanis)$/' /tmp/gn1.tsv`. As [fichas](../../editorial/apoio-gn-1/arvores-gn-1.json) trazem `focus` para as 30 ocorrências. Os tópicos são da família, as pistas são da posição.

| Ficha | Posições | Tópicos | Contraste para releitura |
|---|---|---:|---|
| `tenebrae` | 2:8; 4:12; 5:5; 18:10 | 3 | *Ténebræ erant*, *a ténebris*, *ténebras* como objeto de nomeação ou de separação. |
| `nox` | 5:6; 14:13; 16:16; 18:5 | 4 | *Noctem* nome atribuído, depois objeto de *dívidant*. *Nocti* depende de *præésset* ou *præéssent*. |
| `mare` | 10:9; 22:10; 26:13; 28:18 | 3 | *Mária*, plural neutro, e três genitivos singulares *maris*. O caso de *píscibus* em 28 não precisa ser decidido para entender o genitivo. |
| `herba` | 11:5; 12:4; 29:7 | 3 | *Herbam* é objeto nas três cenas: ordem, realização, dádiva. |
| `a` | 4:11; 6:12; 7:11 | 3 | A separação é expressa com *a ténebris*, *ab aquis*, *ab his*. |
| `sub` | 7:9; 9:7; 20:13 | 3 | As águas e o voo localizados por *sub* com ablativo. Compare *super terram* e *sub firmaménto* na mesma descrição. |
| `appello` | 5:1; 10:8 | 3 | O mesmo verbo nomeia duas vezes em 5. Em 10 alterna com *vocávit*. |
| `voco` | 8:1; 10:2 | 3 | Firmamento chamado Céu, parte seca chamada Terra. |
| `unus` | 5:13; 9:12 | 3 | *Dies unus* conta; *locum unum* destaca um lugar só. *Unum* aqui é masculino. |
| `medius` | 6:7 | 3 | Neutro substantivado em *in médio aquárum*. Troque apenas o genitivo ao reler *in médio paradísi* (2,9). |
| `fero` | 2:16 | 4 | *Spíritus* é sujeito de *ferebátur*. A tradução ‘movia-se’ não torna o verbo latino depoente. Compare os compostos em 12 e 29. |
| `inanis` | 2:4 | 3 | *Inánis* e *vácua* descrevem *Terra*. Observe a passagem de *erat* a *erant*. |

A comparação `trevas-noite` também põe em contraste o dativo e o acusativo em 18. A interface compara dentro de um versículo; as remissões a outras passagens são convites à leitura, não ligações genealógicas. Conferidas na transcrição: Gn 2,9; 3,8; 4,4.26; 44,34; Fl 2,7 e 1Jo 2,1. Nenhuma ficha fora de Gn 1 foi acrescentada.

## Como se escolheram os caminhos

Os números são **índices de fontes na própria ficha**. A forma da transcrição e a análise contextual não são extraídas de um dicionário de etimologia. As setas abreviam rotas selecionadas, não documentam cada mudança fonética.

- **`tenebrae`**. O plural e os usos vêm de 1–3. O Priberam (4) dá a origem latina; o percurso *tenebrās → tẽevras → trevas* e a análise regressiva do singular *treva* são do Wiktionary (5–7). Não se datou o aparecimento da palavra. O derivado *tenebrōsus* (8–11) dá outro caminho para o PT e o FR, distinto de FR *ténèbres* e IT *tenebre* (12–13). A sequência pré-latina proposta em 1 permanece incerta.
- **`nox`**. *Noctem* explica a via românica em 2,4; 1,3,5 permitem confrontar as formas. *Noctū* é o advérbio citado por Lewis & Short para *nocturnus* (6–7,16), não o dativo *nocti*. *Pernoctāre* levou a *pernoitar* e à derivação regressiva de *pernoite* (8–11). O composto *aequinoctium* contém o elemento de *nox* (12–13); o capítulo não identifica um equinócio. EN *night* lateral em 14–15.
- **`mare`**. *Mar* já em galego-português (1,5–6); *marīnus* anterior a *marinho* (2–3,8). A análise PT *mar + -isco* é a do Priberam (9). *Maré* não foi desenhada como derivado português: passa por FR *marée*, de *mer* (4,10–11). IT *mare* em 7. EN *mere* ‘lago’ e *mermaid* em 12–14; não confundir com o adjetivo inglês de origem latina.
- **`herba`**. A pista deixada em [Árvores e fontes](ARVORES-FONTES.md) foi seguida de *herba* até *herbārius* e *herbārium* e conferida de volta a partir de *herbário* (3–7). O caminho segue Lewis & Short e American Heritage; não pressupõe que toda formação em *-ārium* passe por um nome de ofício. Já *ervaçal* é analisado no português (1,8); *herbívoro* usa *herbi-* (9–10). Compare FR *herbe* com EN *herb* via francês antigo (2,11). *Ervilha* tem outra origem imediata (12). O relato de divergência em 13 não justifica apresentar uma raiz remota como estabelecida.
- **`a`**. A variação *ā/ab* (1,6) não altera as três construções. De *absum* chega-se ao particípio *absēns* e ao nome *absentia* (2–5,7–9); os ramos não significam que a preposição se traduza por ‘ausente’. *Abstrahere* (10–12) permite reconhecer a ideia de afastamento. EN *off* lateral, não empréstimo (13–14).
- **`sub`**. Compare a via de *sob* com *subtus* para FR *sous* e IT *sotto* (1–7). Os sentidos próximos não unificam os compostos: *submittere*, *subdere* e *subicere* estão por trás de *submeter*, *súbdito* e *sujeito* por caminhos diferentes (8–14). Compare *subjícite* em 28.
- **`appello`**. As duas entradas de Lewis & Short (10) separam *appellāre* de *appellere*. Mantidos os caminhos por *appellātiō* e *appellitāre* (1–9). O Priberam escreve *apellito* no verbete de *apelidar*. Os termos portugueses e espanhóis foram conferidos separadamente (11–14); *apelido* não é apresentado como empréstimo de *apellido*. EN *appeal* via francês antigo (15).
- **`voco`**. *Vocātiō*, *vocābulum* e formas modernas em 1–6. Os compostos foram seguidos até *invocāre*, *convocāre* e *advocāre* (7–12). *Advocātus* como particípio e nome, PT *advogado* e FR *avocat* em 13–15. A família de *vōx* e *vocāre* (16–17) não implica que o verbo derive da palavra portuguesa *voz*.
- **`unus`**. *Ūnum → ũu → um* segundo 6; compare 1,3,5. *Ūnitās*, *ūnicus*, *ūnanimis* são três formações distintas (2,4,7–10). EN *one*, *once* e *alone* em 11–14 não passaram pelo latim.
- **`medius`**. Retomadas as rotas de *meio*, *médio*, *mediano* e FR *moyen* (1–7). *Meio-dia*, FR *midi* e *merīdiēs* ajudam a reconhecer os dois elementos (8–11). A explicação de *merīdiēs* por *medidies* é relatada, não uma datação. De *merīdiānus* vem *meridiano* (12–13). A raiz exibida segue a notação do American Heritage para situar EN *middle* (14–15); a etapa itálica de 1 ficou na prosa.
- **`fero`**. Supleção no paradigma, não evolução regular de *fer-* para *tul-* (4–7). Os compostos ajudam a reencontrar *prótulit*, *afferéntem* e *óbtulit*. *Preferir*, FR *offrir* e o falso atalho por *ferir* em 2–3,8–10. *Referir*, *transferir*, *traslado* e EN *translate* em 11–16. EN *bear*, verbo, é lateral em 1.
- **`inanis`**. O exemplo *vas inane* e a hipótese não resolvida de *in-* com `*ānis` (4–5) não dão uma tradução mecânica para a passagem. Mantém-se a [distinção entre descoberta e derivação](../../.pi/skills/familias-etimologicas-versiculo/references/inanis.md): *inane* não é antepassado português de *inanição*. O verbo *inānīre* e a formação sobre o supino dão acesso a *inānītiō* (1–3,6–7). Outros caminhos: *inānitās* (8–9) e *exināniō* (10–12).

## Evidências e limites

[Consultas e releituras](APROFUNDAMENTO-GN-1-B-CONSULTAS.tsv), 22 de dezembro de 2026 UTC, sem horários individuais de exame. **250 requisições: 243 HTTP 200 e sete 404**. Dos corpos 200, 135 apoiam fichas, 102 foram examinados sem uso e seis ficaram apenas obtidos, inclusive buscas de trechos sem resultado conclusivo. HTTP 200 não garante o verbete: `ls-abesse` devolveu vizinhos, `it-mezzo` um homônimo. As falhas incluem grafias e chaves exploratórias inadequadas; não são evidência de ausência de uma palavra.

Foram reaproveitados **31 corpos locais**, sem nova requisição. A URL de cache identifica a referência na ficha, não certifica o endereço original da coleta; a coluna HTTP traz `-`. Para requisições, registra-se o endereço solicitado. As referências `ficha:índice` dão acesso a cada vínculo, incluindo sete seções distintas do mesmo apêndice do American Heritage e duas remissões a Lewis & Short, *nox*. No lote: **173 remissões, 166 URLs sem fragmento**. Conferidos os hashes dos corpos disponíveis e os alvos dos fragmentos. SHA-256 verifica bytes, não a história da palavra. Autores e obras citados pelos verbetes são testemunhos indiretos nesta revisão.

## Balanço e próximo recorte

A matriz manteve as 508 posições externas ao lote e, nas outras 30, o endereço, a superfície, o lema do guia, o inventário gramatical, a ficha e a cobertura. Permanecem em aberto os três *ait* e as alternativas de caso em Gn 1,28. Não se alteraram corpus, lições, traduções ou bibliotecas.

- **538/538** com leitura local, fontes e acesso a aprofundamento opcional. **292 tópicos nas 127 famílias**, não 538 estudos independentes. Ainda são 531 posições com ramo selecionado.
- **492 termos selecionáveis**, contando os dois termos de cada par. 13 vínculos explícitos em 12 fichas, 19 famílias com cognato lateral e dez sem raiz exibida. **1.189 remissões a 1.128 URLs sem fragmento** no conjunto.
- Conferência das 538 figuras com os dados editoriais e os vínculos de cada tópico, localmente e na prévia Wi-Fi. No Chromium, uma rota por ficha revista, em 320 × 550, 320 × 680, 375 × 812 e 1280 × 900, sem deslocamento relativo ao rolar. Em telas curtas, a copa pode exigir rolagem interna. O protótipo também confere as 538 figuras sem JS. Isto não substitui leitura em aparelhos reais ou avaliação com tecnologia assistiva.

Próxima revisão: as cinco fichas sem ramo selecionado (`autem`, `semetipse`, `unusquisque`, `motabilis`, `valde`, sete posições) e as nove com um único termo (24 posições). Uma raiz ausente e uma copa sem descendente selecionado são lacunas diferentes. A quantidade de ramos não mede a qualidade de uma explicação.
