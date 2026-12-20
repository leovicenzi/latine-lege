# Protocolo de busca e ficha de cobertura

## 1. Abrir duas trilhas, não uma lista de descendentes

Para cada **lema no sentido identificado**:

| Frente | Ação | O que pode provar |
|---|---|---|
| Corpus e gramática | Conferir a ocorrência e o entorno; comparar a forma do texto com a de dicionário. Se houver ambiguidade, manter as candidaturas separadas. | Forma atestada na transcrição e interpretação local, não origem. |
| Latim → família | Leia o lema e as seções de derivados, compostos, descendentes e remissões. Siga os intermediários latinos plausíveis, inclusive verbo, particípio, adjetivo e substantivo de ação. Consulte um léxico latino e, se a cadeia remota importar, uma fonte etimológica histórica ou comparativa. | Relações explicitadas pela fonte; listas editoriais são pistas até a verificação. |
| Família → língua de chegada | Abra a seção correta do termo moderno. Siga remissões de derivados/relacionados e compare dicionários etimológicos, gerais ou históricos daquela língua. Busque pelo termo + sua suposta base, e pelo intermediário + nome da língua. Use variantes só para procurar; não as introduza na citação. | Histórico da forma na língua de chegada, quando o verbete o declara. Traduções e sinônimos não provam relação. |
| Forma moderna → encontro com o latim | Leia a origem no verbete reverso. Continue até encontrar o lema ou um intermediário já sustentado, ou até o primeiro elo não confirmado. | Uma cadeia, por elos, ou uma proposta onde houver lacuna. |

Não pare no primeiro retorno de um mecanismo de busca, numa lista de links ou na falta de resultados do endpoint padrão. No Wiktionary, busque seções de língua/acepção mesmo quando o idioma da interface é outro. Registre o endereço com seção (e revisão fixa se puder identificá-la), mas não conte edições da mesma página, traduções, espelhos ou dicionários que repetem a mesma análise como confirmações independentes. Para fontes por língua, consulte `../../etimologia-latim-contextual/references/fontes.md`.

### Fila de pistas e regra de parada

1. Abra o entorno imediato: lema, derivados latinos propostos, equivalente românico **com origem latina verificada** quando houver. Nas páginas relevantes, percorra termos relacionados, derivados, descendentes e referências — tanto no latim quanto nas línguas de chegada. Guarde as pistas legíveis e prioritárias; não transforme todos os links em tarefas.
2. Abra os termos novos promissores descobertos nessas páginas. Em cada um, procure ao menos um caminho de confirmação na língua de chegada ou pelo intermediário. Priorize uma palavra corrente que ajude na leitura e uma ligação esclarecedora que a primeira página não mostrava. Não imponha um teto de dois saltos à cadeia histórica: verifique os intermediários necessários. Para descoberta indiscriminada, não siga além de dois arredores da semente sem justificar o próximo passo.
3. Se a copa continuar vazia, faça **uma segunda passagem**: outra fonte/edição, busca por variantes, um composto ou derivado latino documentado e pelo menos a investigação de chegada em português. Para uma investigação românica geral, acrescente espanhol, francês e italiano, anotando o estado de cada língua. Outras línguas entram se pedidas ou se um ramo reconhecível justificar. As quatro línguas prioritárias não são quota de quatro palavras.
4. Feche quando toda posição tiver sido classificada, a pesquisa de chegada no escopo estiver anotada, os elos selecionados tiverem sido conferidos e a fila útil estiver esgotada ou o limite de esforço explicitado. Em caso de bloqueio, busque outra fonte autorizada; não contorne acesso. Se um intermediário seguir sem fonte, preserve a pista somente no dossiê. Se houver mais material do que cabe nesta rodada, enumere próximas consultas concretas em vez de declarar «sem descendentes». Uma pesquisa parcial continua parcial.

### Rotule o que cada ligação é

- **Forma do mesmo lema:** flexão e variante gráfica não são descendência.
- **Derivação/composição no latim:** faça aparecer o intermediário quando ele sustenta o ramo moderno. Não derive um composto da forma flexionada do versículo.
- **Herança, empréstimo e origem sem via resolvida:** não classifique como popular ou erudito só pela aparência. Se a fonte diz apenas «do latim», mantenha essa classe.
- **Derivado na língua moderna:** só ligar diretamente a outro termo moderno quando a origem documentada o disser. Compartilhar um ancestral latino não prova derivação moderna.
- **Cognato:** ramo paralelo a partir de uma origem comum, não galho que sai do latim. A mesma grafia não basta.
- **Hipótese/reconstrução:** indique incerteza e atribua a análise. Asterisco não é atestação. Fases e glossas antigas não substituem a leitura do versículo.
- **Equivalente, homônimo ou falso cognato:** registrar como contraste no texto, não como descendente. Se o vínculo for apenas «relacionado» sem direção, é pista.

## 2. Registro mínimo reutilizável

Use o formato compatível com o acervo do projeto. Se não houver esquema para o ensaio, use tabelas Markdown equivalentes às abaixo; não crie outro schema de produção só para executar a skill.

**Passagem:** referência, corpus/transcrição, lista completa de posições. Os registros de cobertura são por **ocorrência**; caminhos e fontes podem ser reutilizados por lema/sentido.

| Posição (1+) | Forma exata | Lema/acepção ou dúvida | Leitura local | Raiz/etapas | Românicos pesquisados (estado por língua) | Resultado e próximo passo |
|---:|---|---|---|---|---|---|
| … | … | … | … | … | PT: …; ES: …; FR: …; IT: … | … |

**Estados sugeridos**, tanto para a raiz como para o recorte de chegada por língua: `confirmado no escopo`, `hipótese atribuída`, `buscado sem confirmação`, `fonte inacessível` (identificar a fonte, não toda a língua), `pendente` ou `fora do escopo` com motivo. Pode haver um ramo confirmado e outros pendentes na mesma língua. Sem dados não significa nenhum descendente conhecido em todas as fontes.

| Candidato | Caminho de descoberta | Cadeia histórica, elo por elo | Tipo e grau | Fonte **do elo**, não só URL geral | Decisão de exibição |
|---|---|---|---|---|---|
| … | página inicial → seção → termo sugerido → verbete de destino | origem → intermediário → termo moderno (ou lacuna explícita) | … | IDs ou links, com descrição do que sustentam | copa, lateral, origem hipotética, contraste ou só dossiê |

**Consultas:** para cada URL consultada, registre seção, tipo de fonte, alvo, resposta e uso efetivo. Distinga obtenção de leitura, releitura de cache de nova requisição, e resultado inadequado de falha. Registre data de consulta quando conhecida e hora de leitura só se observada. Guarde SHA‑256 dos bytes recebidos quando houver registro; o hash não atesta uma relação histórica. Diga o que a fonte afirma e o que não afirma. Ao citar um manuscrito, obra ou data mencionados por um léxico, deixe claro se foram realmente inspecionados. Prefira paráfrases e excertos curtos com atribuição, não transcrições integrais de verbetes.

## 3. Checklist de entrega

- [ ] Todas as posições batem com o corpus, inclusive repetições; o comentário local não vem por analogia.
- [ ] Segui derivados e termos relacionados por mais de uma entrada quando havia pistas; voltei a origem nos verbetes modernos.
- [ ] Separei descoberta e genealogia. Cada seta publicada corresponde a um elo sustentado ou explicitamente hipotético.
- [ ] Não há árvore vazia sem diagnóstico; lacunas dizem o que foi buscado e o que ainda seria verificável.
- [ ] Separei grau de confiança, tipo de ligação, fontes e dependência entre fontes. Nenhuma página indisponível foi citada como lida.
- [ ] Se houve representação, os poucos galhos escolhidos não substituem o dossiê, os cognatos não saem do tronco latino e não há mudança no sentido da ocorrência.
