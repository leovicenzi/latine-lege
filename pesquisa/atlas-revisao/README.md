# Revisão do atlas: corrigir o modelo antes de desenhar outra interface

**Estado: atlas retirado da publicação por solicitação do usuário. Não há autorização para republicá-lo.** O acervo anterior continua no Git para auditoria, fora da construção principal e do artefato Pages. Esta pasta contém análise e proposta, não um novo atlas, uma migração aprovada ou uma cronologia corrigida.

## 1. Diagnóstico: não foi um problema resolvível com ressalvas

O usuário percebeu água como surgida em 2026 e um círculo “Romances · Tours” em 813 sem relação com a palavra. Essa leitura era previsível a partir do comportamento da interface. Explicar no rodapé que 2026 não era nascimento não desfazia a mensagem principal: **a palavra aparecia quando o dial chegava a 2026**.

O erro começou na unidade de informação escolhida. Um mesmo “nó” podia ser palavra, flexão, conjunto de grafias, registro de dicionário atual, testemunho antigo, marco de trabalho de uma pessoa ou evento cultural. Todos eram obrigados a receber `year` e `place`.

`time_kind` parecia tipar as datas, mas era apenas texto livre mostrado na ficha. O comportamento continuava baseado em `node.year <= year`. **Tipo que não governa o comportamento não protege o significado.**

Também houve falha de escopo dos testes. Eles conferiam contagens, grafias, funcionamento e exibição dos nós cadastrados — inclusive a aparição dos modernos em 2026. Assim, protegiam a implementação do erro em vez de rejeitar a inferência histórica falsa.

## 2. Inventário efetivo do que foi gerado

O relatório reproduzível está em `auditoria-metadados.json`, gerado por `auditar.py`, sem alterar o acervo rejeitado.

| Categoria revisada | Registros | Destino proposto |
|---|---:|---|
| Comparações modernas | 16 | Comparação lexical atual fora do dial; sem data de surgimento |
| Anos representativos de períodos | 7 | Remover o ano editorial; recuperar expressão/período da fonte ou declarar desconhecido |
| Marcos bíblicos em c.400 | 4 | Separar texto do corpus, versão textual e atividade de Jerônimo |
| Atestações referidas por dicionário | 5 | Alegações secundárias, com locus, grafia, sentido e data corretamente associados |
| Notícia com marca de edição | 1 | Preservar a expressão do TLFi; resolver a identidade e o papel bibliográfico da data |
| **Total lexical** | **33** | Não migrar automaticamente |

Além disso: **cinco contextos históricos, 15 lugares representativos e 29 relações lexicais** (18 rotuladas continuidade/herança, quatro uso bíblico, três empréstimo, duas intermediário discutido e duas transmissão de via não fixada). Há duas ligações biográficas adicionais. São classificações anteriores a reavaliar, não 29 relações recertificadas.

As 34 fontes e 36 registros de consulta anteriores continuam sendo acervo bibliográfico/auditoria, não 34 cronologias prontas para o mapa. Um hash correto não demonstra que a fonte sustente a data, o lugar e a seta escolhidos.

### Problemas concretos por comportamento

1. **2026 como início operacional:**16 comparações modernas só ficavam visíveis nesse ano. A data administrativa de comparação ocupou o lugar de uma data histórica.
2. **Precisão fabricada:** -50, -300, 250, 400, 1120, 1200 e 1250 foram usados como pontos anuais para informações de naturezas e precisões diferentes. “Início do XII” não fornece 1120.
3. **Substituição sem prova:** `latestNodes()` mantinha o registro mais recente por lugar. Uma variante sumia porque outra foi cadastrada depois — sem evidência de desaparecimento, substituição ou distribuição dialetal. `label_replaced_by` também controlava uma mudança de rótulo que podia parecer mudança linguística.
4. **Lugar da língua convertido em lugar da palavra:** um ponto representativo da França ou Portugal não localiza a ocorrência antiga, a composição da obra, a cópia do manuscrito ou a criação do vocábulo.
5. **Cronologia convertida em genealogia:** a lista egua/ewe/eaue/eau virou uma sequência de setas. Exemplos datados em um dicionário não provam, sozinhos, que cada grafia descenda diretamente da anterior ou a substitua.
6. **Sentidos apagados:** no TLFi, eaue em 1185 aparece no item relativo a secreção líquida do corpo. A história de uma grafia e a primeira documentação de uma acepção não são a mesma pergunta. Também não se devem homogeneizar as datas apresentadas em acepções diferentes.
7. **Contexto histórico sem pertinência estruturada:** os eventos eram revelados em todas as famílias pela mesma regra temporal, independentemente do objeto selecionado.
8. **Corpus posterior projetado no séculoIV:** a grafia clementina local era colocada em Belém/c.400. A conferência contra o corpus verifica a transcrição local, não prova que essa grafia, acentuação ou pontuação seja testemunho daquele lugar e ano.
9. **Fontes ligadas a blocos, não a proposições:** listas de IDs e notas gerais não tornam rastreável qual trecho sustenta a filiação, qual sustenta a data e qual sustenta o lugar.

## 3. Caso água: o que podemos dizer e o que ainda falta

### Informação aproveitável

A família latina aqua e a relação com a palavra portuguesa podem continuar na análise lexical, apoiadas nas fontes já identificadas. O nome moderno pode ser mostrado como comparação contemporânea **sem esperar um ano de nascimento no dial**. Aqua/aquas exigem separar lexema e flexão; não são duas origens.

### Informação que não temos pronta

Não estabelecemos nesta revisão uma primeira atestação portuguesa. O verbete português já obtido, relido agora com hash conferido, contém **“Datação: 973”**. A passagem não identifica ali documento, locus, grafia histórica ou critério de classificação linguística. É uma **notícia secundária a investigar**, não prova de que a grafia moderna água surgiu em 973, nem de que seu uso oral começou naquele ano.

Não vou substituir 2026 por 973 e manter a mesma falsa estrutura.

### Pesquisa necessária para uma ficha histórica utilizável

- Localizar a cadeia bibliográfica por trás da data citada; não atribuir leitura a dicionários ou corpora apenas ligados pelo verbete.
- Identificar documento, testemunho/exemplar, edição consultada e passagem.
- Registrar a grafia efetiva e o contexto: não modernizar uma leitura antiga para água sem manter as duas representações separadas.
- Distinguir data de composição, data da cópia, eventual data do ato transcrito e data da edição moderna.
- Justificar a classificação da língua/variedade: documento latino com elemento vernáculo não se converte automaticamente em texto português moderno.
- Identificar o sentido; separar documentação da palavra, da grafia e da acepção.
- Dizer “mais antiga entre as fontes examinadas”, quando houver pesquisa que justifique esse recorte — não “nascimento da palavra”.

**Primeira ocorrência escrita conhecida fornece evidência de existência, não um limite inicial demonstrado para todo uso anterior.** Ausência de testemunho cadastrado também não demonstra ausência da palavra.

## 4. Caso Tours 813: um evento não é uma etapa lexical

A síntese secundária anteriormente consultada relaciona o evento à pregação em vernáculo. Isso pode ajudar a discutir reconhecimento de diferenças entre latim e fala românica. Não documenta uma ocorrência de água, não determina sua filiação, não localiza uma transformação fonética e não data o nascimento simultâneo dos romances. Nesta revisão não foram cotejadas atas originais.

Seu tipo deve ser **evento sociolinguístico**, com evidências e uma alegação específica de relevância. No futuro, poderia entrar em uma faixa contextual independente, sob pergunta apropriada, e explicar o que demonstra e o que não demonstra.

Não se deve “resolver” o círculo solto desenhando uma seta arbitrária até água. Se não houver relação pertinente documentada com a pergunta selecionada, o evento não entra na cena lexical. O mesmo vale para Oea: 403 data a carta relatante, não o episódio; a recepção de Jonas não documenta automaticamente a trajetória de palavras de Gn 1,2–3.

## 5. Unidades de informação propostas

A proposta histórica de tipos TypeScript foi removida a pedido do usuário; permanece recuperável no histórico Git. A implementação ativa está em `../../core/`, com contrato em `../../core/SCHEMA.md`; não é uma tradução integral da proposta nem autorização para republicar o atlas. A discussão de entidades e critérios abaixo permanece como registro de revisão. Tipagem precisa vir acompanhada das regras abaixo.

| Entidade | Pergunta que responde | Não deve significar |
|---|---|---|
| `LanguageVariety` | Em que língua/variedade classificamos o dado, por qual critério? | Uma língua com aniversário único |
| `Lexeme` | Qual unidade lexical estamos acompanhando? | Uma grafia, um ponto ou um evento |
| `WrittenForm` | Qual grafia/flexão é registrada e como foi representada? | Um novo lexema a cada final ou acento |
| `Sense` | Qual acepção ocorre nesta passagem? | Todo significado possível do verbete |
| `Work` | Qual obra abstrata e sua história de composição? | O exemplar material que chegou até nós |
| `TextVersion` | Qual tradução/revisão/tradição textual? | Toda a Vulgata atribuída a uma única pessoa |
| `Witness` | Qual manuscrito, exemplar impresso ou transcrição? | A obra composta séculos antes |
| `Edition` | Qual edição e sua publicação? | Data do primeiro uso da palavra |
| `Attestation` | Qual forma/sentido aparece em qual testemunho e locus? | Nascimento do vocábulo |
| `AttestationReport` | O que uma fonte secundária noticia sem inspeção do testemunho? | Uma atestação primária inventada |
| `Claim<T>` + `Evidence` | Qual proposição é sustentada por qual passagem, com que limite? | Certeza genérica propagada de uma URL |
| `Dating` | Data de **qual objeto/evento** e com qual papel? | Campo `year` universal |
| `LexicalRelation` | Herança, empréstimo, derivação ou cognato, de quê para quê? | Rota marítima ou simples ordem de grafias |
| `SpatialClaim` | Que relação do objeto com o lugar é documentada? | Lugar de origem presumido pela língua |
| `HistoricalEvent` | Que acontecimento contextual está em questão? | Etapa da árvore lexical |
| `Consultation` | Quando e como recebemos/examinamos uma fonte? | Data histórica da informação recebida |
| `ModernComparison` | Que formas modernas ajudam a comparação? | Registro com início em 2026 |
| `ResearchGap` | O que falta conhecer e qual é a próxima ação? | Campo ausente preenchido com palpite |

### Datas: dois eixos independentes

**Expressão temporal:** ano como declarado, c.ano, século com qualificador, intervalo de incerteza, intervalo de duração, anterior/posterior a um limite, relação com outro evento, desconhecida ou expressão ainda não resolvida.

**Papel temporal:** composição da obra, produção da versão, produção do testemunho, publicação da edição, ocorrência do evento ou intervalo de mudança linguística. Datas de consulta ficam apenas no registro de consulta.

Regras:

- Não converter intervalos em pontos médios para satisfazer a interface.
- Não inventar margem estatística para “c.” ou limites numéricos de “início do século”.
- Não confundir precisão com força da evidência: uma fonte pode dar um ano preciso e estar errada ou ser apenas secundária.
- Distinguir duração de incerteza. “Entre 1200 e 1300” pode querer dizer uma coisa ocorreu em algum momento do intervalo, não que ocorreu durante todo ele.
- Aceitar data desconhecida como dado legítimo, com motivo e lacuna de pesquisa.
- Manter a expressão original da fonte e o papel não resolvido quando a normalização depender de pesquisa adicional. O caso “1490[éd.]” exige esse cuidado bibliográfico.
- Não validar filiação lexical comparando ingenuamente datas de manuscritos: um testemunho tardio da palavra ancestral pode ser posterior a uma atestação da descendente. A ordem dos documentos sobreviventes não é a ordem de nascimento dos lexemas.

### Espaço: vincular ao objeto certo

Separar lugar de composição, lugar de produção/cópia, lugar de impressão, lugar atual de conservação, lugar de uso linguístico relatado e lugar do evento. Guardar fonte e precisão espacial em cada alegação.

Uma coordenada escolhida para organizar a interface deve ficar em metadados de **layout**, fora das alegações históricas. Não pode controlar origem ou presença de uma palavra. Onde não há localização estabelecida, a entidade continua no acervo sem alfinete inventado. Isso vale especialmente para reconstruções.

### Relações: não misturar família, variantes e tradução

- Relações entre lexemas: herança, empréstimo, derivação e cognato distante.
- Relações entre formas: flexão, variante gráfica e normalização editorial, com limites claros.
- Correspondência de tradução: vincula passagens/sentidos, não prova descendência etimológica.
- Mudança semântica: alegação própria, apoiada por usos contextualizados; não deduzida de duas definições modernas.
- Intermediários desconhecidos devem ficar explícitos, não preenchidos com formas calculadas ou com uma linha geográfica contínua.
- Alegações concorrentes e revisões posteriores não devem ser apagadas por um único campo `certainty` ou porcentagem arbitrária.

## 6. Como organizar a coleta

Uma unidade de pesquisa não será mais “palavra + ano + latitude”. Será um pequeno dossiê com as seguintes camadas:

1. **Questão:** por exemplo, quais evidências ligam aqua à família portuguesa água e quais formas antigas conseguimos documentar?
2. **Identidades lexicais:** lexemas, línguas/variedades e sentidos; sem datas de nascimento presumidas.
3. **Documentação:** ocorrências ou notícias secundárias de ocorrências; grafia e locus exatos.
4. **Objetos documentais:** obra, versão, manuscrito/exemplar, edição e transcrição, sem colapsá-los.
5. **Alegações:** leitura, classificação linguística, filiação, datas, lugares e acepções — cada qual com evidência apropriada.
6. **Limites e alternativas:** hipóteses, discordâncias, objetos não examinados e lacunas.
7. **Representação possível:** somente depois decidir o que pode aparecer em árvore, faixa temporal, documento ou mapa.

Prioridade inicial: **uma família bem documentada**, começando por aqua/água. Buscar estudos lexicográficos históricos e corpora documentais portugueses/galego-portugueses, em acesso legal. Eles são alvos de pesquisa, não fontes que esta revisão alegue ter consultado. Não é preciso preencher todas as línguas para considerar um dossiê útil; é preciso saber o que cada registro efetivamente demonstra.

## 7. Possível interface futura — ainda não implementada

### Começar com árvore e documentos; mapa opcional

- A família lexical continua visível, mesmo onde faltam datas/localizações.
- A comparação moderna fica em uma coluna própria, fora do dial. Água não aparece apenas no “hoje”.
- Uma faixa documental apresenta atestações e notícias secundárias, com tipos/datas explícitos. Não anima uma grafia se transformando em outra sem evidência.
- Variantes podem coexistir. Inserir uma nova ocorrência não apaga uma anterior nem demonstra que ela deixou de ser usada.
- O mapa mostra apenas lugares com papel documentado; a atividade de Jerônimo pode ser contexto textual, não origem automática de cada palavra.
- Eventos gerais ficam numa faixa separada e só aparecem quando houver relevância explicitada para a pergunta, sem setas causais fabricadas.

### Definir primeiro a pergunta do controle temporal

“**Quais documentos cadastrados temos até esta data?**” é diferente de “**como se falava neste lugar nesta data?**”. A primeira pergunta é respondível com um acervo limitado e seus rótulos; a segunda exige reconstrução e cobertura muito maiores.

Se houver filtro documental até 813, uma atestação anterior pode continuar visível como **documento anterior**, não como prova de uso contínuo em 813. Se não houver testemunho português cadastrado, a mensagem é “não temos documento cadastrado para este recorte”, nunca “a palavra ainda não existia”.

Não reimplementar um dial anual universal antes de decidir e validar essa semântica com o usuário.

## 8. Critérios para qualquer futura aprovação

- Uma data de consulta/edição/comparação não pode virar data de origem lexical.
- Registro sem data ou sem lugar não recebe substitutos editoriais silenciosos.
- Cada alegação forte precisa de locus e fonte apropriados; leitura secundária é identificada.
- Nenhum pin representa criação ou distribuição de uma palavra por mera associação a uma língua.
- Nenhuma variante desaparece só porque outra foi cadastrada depois.
- Nenhuma seta transforma sequência documental em filiação sem evidência independente.
- Eventos contextuais não entram em toda família por terem um ano.
- Formas do corpus clementino não são certificadas como autógrafos de Jerônimo.
- Exemplos de teste precisam incluir água/2026, a notícia 973 sem documento, Tours 813, início do XII sem 1120, data de edição, testemunho tardio de lexema ancestral e duas variantes coexistentes.
- Revisão de conteúdo e teste da interpretação da interface vêm antes de republicação, que depende de aprovação do usuário.

## 9. O que foi feito nesta revisão

- Retirada real do Pages, incluindo página, recursos de execução, dados e cartografia; remoção do link do leitor.
- Leitura do JSON anterior, do filtro de exibição e do modelo de geração/validação; inventário dos 33 registros e 29 relações.
- Releitura verificada de duas seções já obtidas: verbete português água e história/etimologia de eau no TLFi. `consultas.json` separa essas releituras de novas requisições: **não houve nova obtenção HTTP filológica nesta revisão**.
- Proposta de tipos e critérios de representação, sem implementar interface ou migrar registros como se já tivessem sido corrigidos.

Não foram examinados novos manuscritos, atas ou edições antigas. Não se estabeleceu primeira ocorrência portuguesa, rota física de palavras, data de surgimento de línguas ou eficácia pedagógica. O esquema proposto também precisa de revisão: tipos ajudam a impedir confusões, mas não criam evidência onde ela falta.

### Arquivos

- `auditar.py` / `auditoria-metadados.json`: inventário determinístico e triagem do acervo rejeitado.
- A proposta de entidades TypeScript não integra mais a árvore atual; consulte o histórico Git se necessário.
- `exemplos-parciais.json`: casos conceituais para revisão, não base histórica migrada.
- `consultas.json`: duas releituras locais, bytes verificados e limites.

```sh
python3 pesquisa/atlas-revisao/auditar.py
python3 pesquisa/atlas-revisao/auditar.py --check
```
