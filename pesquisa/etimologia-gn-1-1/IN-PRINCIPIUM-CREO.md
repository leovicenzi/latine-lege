# Dossiê A — IN, PRINCIPIUM, CREO em Gn 1,1

**Registro da etapa de pesquisa documental, agora integrado ao núcleo Haskell.** Esta etapa não editou o projeto nem executou materializadores históricos. Os IDs de evidência abaixo resolvem no [dossiê canônico](../../data/etymology/genesis-1-1.json); a [auditoria pública](../../data/etymology/genesis-1-1-consultas.json) conserva as consultas, sem corpos integrais. Veja o [relatório de integração](../../docs/ETIMOLOGIA-CORE-GN-1-1.md). Na integração, `direct_reading` foi reservado às passagens/documentos diretamente observados; afirmações históricas e etimológicas de dicionários são `secondary_report`, mesmo quando o próprio verbete foi lido diretamente. As glosas portuguesas são próprias, não traduções atribuídas a Matos Soares.

## 1. Resultado central e método

A leitura inicial de **In princípio creávit** é **“No começo, [Deus] criou”**. `In princípio` localiza a ação no tempo; `creávit` diz o que Deus fez. A história das palavras ajuda a reconhecer essa relação, mas não substitui o contexto por “dentro do príncipe” nem por uma reconstrução indo-europeia.

Foram revisadas as três fichas existentes e seus registros de fontes/consultas, além dos caches pertinentes em `/tmp/latine-lege-etym/`, antes de qualquer nova requisição. A principal ampliação é a leitura direta de **Terêncio, Hecyra 410–411**, e de passagens de **Lucrécio, De rerum natura I**, incluindo `princeps`, `principium`, `creet`, `creari` e `principiis`. Isso acrescenta textos efetivamente lidos, e não apenas referências copiadas de léxicos.

**Hierarquia de evidência:**

- Uma passagem de texto antigo lida na transcrição é `primary_reading`, com a limitação de que a transcrição não equivale a um manuscrito antigo identificado.
- Lewis & Short, de 1879, é primário para aquilo que seu verbete registra. Sua notícia sobre Cícero ou Lívio permanece `secondary_report` se não abrimos o texto desses autores. A etimologia de 1879 não é consenso moderno automático.
- TLFi/ATILF e outros dicionários fornecem relatos históricos; datas e citações internas não significam leitura direta das obras medievais citadas.
- Wiktionary é mediação colaborativa. De Vaan, FEW, Allen, Sihler, Grandgent, Servius e Pompeius **não foram lidos diretamente**. A tentativa de abrir Sayeed, “Osthoff’s Law in Latin”, foi bloqueada com HTTP403.
- As duas páginas da Latin Library não identificam no corpo consultado o exemplar ou a edição-base. A descrição adotada é **“transcrição digital de exemplar não identificado”**. Não se fornece uma data de cópia que não foi estabelecida.

## 2. IN — preposição, não prefixo a dissecar

### Ocorrência e sentido

A forma do corpus é `In`, no início da locução `In princípio`. Aqui não significa deslocamento “para dentro”: situa o acontecimento **no começo**. O Lewis & Short organiza `in` com ablativo e acusativo; na seção **I.B, In time**, registra “in, during, in the course of” (`a-ls-in-tempo`). Essa é uma descrição de construção, não uma tradução universal para todo `in`.

### Texto antigo diretamente lido

**Terêncio, Hecyra III.iii, 410–411** (`a-terencio-in-principio`):

> nam olim soli credidi\
> ea me abstinuisse in principio quom datast.

A primeira linha está imediatamente antes da marca 410 no HTML; a segunda é a continuação até 411. Glosa própria contextual: **“Pois outrora confiei só a ele que me abstivera dela, no começo, quando me foi dada [em casamento].”** Pânfilo receia que Parmenão descubra o parto e procura afastá-lo; a locução se refere ao começo da vida conjugal, não ao começo do universo. Foi lido o entorno narrativo, aproximadamente 375–414, não apenas o recorte reproduzido no Wiktionary.

A transcrição também permite ver que `credidi` é “confiei”, distinto de `creavi`, “criei”. Isso torna a passagem especialmente útil para os três lemas deste lote.

A obra é republicana, do século II a.C.; o verbete colaborativo de `credo` noticia 165 a.C. para Hecyra. Nesta pesquisa, essa data precisa é **notícia secundária**, não datação de um exemplar diretamente examinado. A didascália e os prólogos da página foram lidos, mas não se pretende resolver a história das diferentes apresentações da comédia. É a mais antiga obra em escopo diretamente lida que aqui documenta `in principio`, não a primeira ocorrência universal da locução.

### Formação e transmissão

`In` é uma unidade preposicional antiga. Não se propõe `i-` + `-n`. O cache latino relata a comparação com *en e *h₁én, com asteriscos de reconstrução, e cita De Vaan p.300 (`a-cache-in-raiz`). A reconstrução remota continua secundária.

| Língua | Forma | Relação e grau de controle |
|---|---|---|
| Português | **em** | Continuação de `in`; origem registrada tanto no Wikcionário como na API Dicionário Aberto. A API também registra usos de tempo. Não fornece demonstração fonológica completa. |
| Espanhol | **en** | Continuação românica indicada na lista do cache latino; não houve nova verificação em verbete espanhol específico. |
| Francês | **en**, preposição | Continuação românica no cache. A tentativa CNRTL devolveu o homônimo nominal sem conteúdo; a tentativa adicional de URL devolveu404. Não há confirmação francesa nova. Não confundir com o pronome `en`. |
| Italiano | **in** | Continuação indicada no cache; a URL Treccani consultada não ofereceu o verbete, apesar do200. |
| Inglês | **in** | **Cognato distante**, não empréstimo latino: a seção inglesa lida dá inglês médio → inglês antigo → protogermânico (`a-en-in-via`). |

A tabela separa as ligações de controle mais forte das apenas reapresentadas do cache. Duas listas da mesma tradição colaborativa não são confirmações independentes. Em português, `no` é a contração sincrônica **em + o**; não é necessário imaginar uma preposição latina *no. Esse comentário gramatical não depende de reconstrução remota.

**Limite:** o prefixo latino negativo `in-` não é identificado automaticamente com a preposição. Tampouco se explica `inánis` por esta locução. Retorno à leitura: reconhecer **In + princípio** como “no começo”.

## 3. PRINCIPIUM — a base princip-, não “filho” nem caput automático

### Separar três níveis de segmentação

1. **Flexão na frase:** `princípio` é a forma contextual de `principium`. Em notação de quantidade: `principiō`. Pode-se mostrar `principi- + -ō` para a forma flexionada. O agudo do corpus marca tonicidade; não equivale ao macron.
2. **Derivação do nome:** `principium` é um abstrato da família de `princeps`, com base **princip-** e sufixo **-ium**. Isso não significa concatenar mecanicamente o nominativo `princeps` inteiro com `ium`; `principis` torna visível a base alternante. O cache descreve `princeps + -ium`; L&S registra `[princeps]`; Treccani explicita `princeps -cipis` no sentido de “primo” (`a-cache-principium-derivacao`, `a-ls-principium-forma`, `a-it-principio-etimo`).
3. **Composição histórica de princeps:** a análise tradicional relaciona **primus** e **capio/capere**, “primeiro” e “tomar/ocupar”. L&S escreve `[primus-capio]` (`a-ls-princeps-segmentacao`). “Aquele que toma a primeira posição” é uma glosa histórica explicativa, não a tradução obrigatória de cada ocorrência.

A sequência final **-ceps** não autoriza dizer sempre “cabeça”. O verbete específico distingue:

- `-ceps`, genitivo **-cipitis**, ligado a **caput**;
- `-ceps`, genitivo **-cipis**, ligado a **capio**, com **princeps** entre os derivados.

É evidência de controle importante (`a-ceps-caput`, `a-ceps-capio`). De Vaan pp.91 e108 é citado pelo verbete, mas **não foi consultado**. A comparação remota de *kap- e a árvore reconstruída não recebem aqui certificação adicional. Também não se faz da diferença de genitivo uma máquina para resolver qualquer composto desconhecido.

### Dois usos diretamente lidos em Lucrécio

**De rerum natura I.94**, no relato do sacrifício de Ifianassa:

> quod patrio princeps donarat nomine regem;

No contexto, ela fora a primeira a dar ao rei o nome de pai. `Princeps` exprime prioridade, não o título “príncipe”, muito menos uma etimologia de “filho de rei” (`a-lucrecio-princeps`). A personagem é chamada `Iphianassa` na transcrição; a citação não foi alterada para outro nome.

**I.149–150**:

> Principium cuius hinc nobis exordia sumet,\
> nullam rem e nihilo gigni divinitus umquam.

A primeira frase anuncia o começo/fundamento do raciocínio; a segunda enuncia que coisa alguma nasce do nada por ação divina. Trata-se de argumento epicurista, não de uma glosa bíblica (`a-lucrecio-principium`).

**I.198**:

> quam sine principiis ullam rem existere posse.

No argumento material, o plural se refere aos constituintes/princípios indispensáveis à existência das coisas (`a-lucrecio-principiis`). Temos, na mesma obra, prioridade pessoal, ponto inicial de raciocínio e princípios constitutivos. A família semântica “o que vem primeiro” é produtiva, mas não se deve reduzir todas essas ocorrências a uma tradução única.

L&S também registra `in principio`, com referência explícita a **Cícero, De oratore 1.48.210**, e o plural `principia rerum` em **Academica 2.36.117**. São **loci relatados pelo dicionário**, não obras diretamente lidas nesta rodada (`a-ls-principium-locus`, `a-ls-principium-elementos`).

### Transmissão moderna e usos antigos relatados

- **Português princípio:** origem em `principium`, confirmada no registro português contemporâneo e no Dicionário Aberto. Essas entradas não classificam expressamente a via culta. Pode-se registrar “origem latina”; para afirmar “empréstimo erudito” como conclusão nova faltou uma fonte portuguesa que o explicite. **Príncipe** é outro ramo da família, não a palavra portuguesa de que `princípio` teria sido derivado.
- **Espanhol principio:** a seção espanhola lida o classifica como **empréstimo culto** (`a-es-principio-culto`). A RAE respondeu403; não atribuir essa leitura diretamente ao DLE.
- **Francês principe:** o TLFi registra expressamente **empréstimo de principium**, com sentidos de começo e fundamento. Noticia a forma antiga **principle**, fim do século XII, na *Prise d’Orange* (`a-fr-principe-via`, `a-fr-principe-antigo`). O poema/edição não foi aberto: é uma atestação relatada, não um manuscrito lido.
- **Italiano principio:** Treccani confirma a origem latina e os sentidos de começo/fundamento; a seção italiana colaborativa o chama **borrowed**. Como ela remete à Treccani, não contar essa relação como duas provas independentes de empréstimo (`a-it-principio-via`).
- **Inglês principle:** **empréstimo por francês antigo**, com estágio inglês médio, não uma palavra germânica herdada do latim (`a-en-principle-via`). A forma antiga francesa `principle` é documentada secundariamente pelo TLFi; isso não prova por si uma rota única de cada ocorrência inglesa. Etymonline e Middle English Dictionary não puderam ser lidos por bloqueio403.

A quantidade inicial de `princeps` é discutida no verbete colaborativo: ele noticia dados gregos e gramáticos latinos, e análises alternativas para formas italianas (`a-princeps-quantidade`). Esses testemunhos e estudos **não foram lidos diretamente**. A decisão sobre essa quantidade não é necessária para reconhecer a sílaba tônica de `princípio` no corpus.

### Interpretação no Filho

A ficha preexistente já separa adequadamente a interpretação cristológica de uma genealogia lexical. Não foi feita nova pesquisa exegética. **“No Filho” não é a tradução etimológica de principium**, nem se deriva da acepção portuguesa “príncipe = filho do rei”. O que está documentalmente reforçado nesta rodada é a prioridade semântica em textos antigos. Retorno à leitura: `In princípio` indica o começo; uma leitura teológica adicional exige fontes e argumento próprios.

## 4. CREO — produzir/criar; não CREDO

### Forma bíblica

`creávit` pertence a **creō, creāre, creāvī, creātum**. O reconhecimento imediato é **creāv- + -it**, perfeito, “ele criou”, tendo Deus como sujeito no versículo. Também se pode mostrar didaticamente creā-v-it, sem fazer do `-v-` um prefixo lexical. Não se segmenta em `credo` ou em palavras portuguesas modernas. A conjugação e o registro do perfeito estão nas fontes já revisadas e no cabeçalho de L&S (`a-ls-creo-paradigma`).

O léxico distingue produzir/gerar e **eleger para cargo**, além do uso **eclesiástico de criação divina**, remetendo expressamente a **Vulgata, Gn1,1** (`a-ls-creo-politica`, `a-ls-creo-biblico`). A existência de outros sentidos não apaga a ação criadora de Deus no contexto; tampouco permite impor um único conteúdo teológico a todo emprego latino do verbo.

### Leitura antiga nova e o limite de ex nihilo

**Lucrécio I.56**, no bloco de apresentação da investigação:

> unde omnis natura creet res, auctet alatque,

Glosa própria: “de onde a natureza produza todas as coisas, as aumente e alimente”. O sujeito é `natura`; `creet`, `auctet` e `alat` são ações distintas. Não é uma descrição lexical cristã (`a-lucrecio-creet`).

**I.156–158**, no argumento do nada:

> quas ob res ubi viderimus nil posse creari\
> de nihilo, tum quod sequimur iam rectius inde\
> perspiciemus, et unde queat res quaeque creari

O verbo `creari` ocorre justamente na negação da possibilidade de geração a partir do nada (`a-lucrecio-creari`). Logo, **a construção e o argumento determinam a afirmação**: o verbo sozinho não significa invariavelmente “criar do nada”. Esse achado evita tanto negar o sentido criador de Gn1,1 quanto atribuir a toda ocorrência pré-cristã a doutrina cristã completa.

**Cuidado textual concreto:** nesta página, o bloco50–61 aparece depois de135; o bloco156–158 antecede155. A ordem dos nós HTML não deve virar “ordem original dos versos”. Além disso, L&S cita o excerto de `creet` com `omnes`, enquanto a transcrição lida traz `omnis`; sua referência aparece como1,51, ao passo que a numeração visível da passagem lida situa a linha em56. São divergências de registro/localização a conservar, não corrigidas silenciosamente. Nenhuma das fontes foi chamada de edição crítica do exemplar identificado.

A obra de Lucrécio pertence ao século I a.C., bem anterior à redação latina cristã em estudo. Não se atribui um ano de origem ao verbo nem um ano exato de composição à linha. Não se fez censo da literatura latina para descobrir sua primeira ocorrência. As referências de L&S a Plauto e outras obras não foram promovidas a leitura primária.

### Raiz remota: incerteza preservada

O cache de `creo` propõe parentesco com **crēscō** e **crēber**, mas traz a marca **“Can this (+) etymology be sourced?”**. L&S, em contraste, aproxima o verbo do sânscrito `kar, kri`, “fazer” (`a-cache-creo-incerteza`, `a-ls-creo-raiz-antiga`). Não são duas provas cumulativas da mesma reconstrução: são análises de natureza e época diferentes.

De Vaan142–143 e FEW2,1296 são apenas referências bibliográficas encontradas. Não foram lidos. **A conclusão nova não é que a raiz está resolvida**, mas que a genealogia latina e as transmissões modernas mais próximas podem ser explicadas sem escolher uma reconstrução remota. Não publicar como fatos novas ligações a *grow*, *Ceres* ou a qualquer cognato distante não verificado neste lote.

### Descendência, empréstimo e diferenciação semântica

| Língua | Forma(s) | Balanço documental |
|---|---|---|
| Português | **criar** | Continuação latina segura no nível da origem; registro do infinitivo `creare` na API e do lema `creo` no Wikcionário. Há sentidos de dar existência, gerar, educar e amamentar. A classificação estrita da via não é explicitada pela API. |
| Espanhol | **criar / crear** | O verbete colaborativo distingue **criar herdado**, “criar/educar”, e **crear culto**, “criar”. É o achado contrastivo mais útil do lote, com ressalva de que a RAE esteve bloqueada. |
| Francês | **créer** | TLFi: **empréstimo do latim clássico creare**. Noticia **crier**, aproximadamente1119, no sentido religioso, e **creer**,1155. São notícias do léxico, não leitura de Philippe de Thaon ou Wace. |
| Italiano | **creare / criare** | A fonte colaborativa é explicitamente cautelosa: se não for diretamente herdado, `creare` pode ser relatinização de `criare`, forma antiga mais seguramente nativa. Não transformar a alternativa em certeza. Treccani forneceu só sentidos na seção MAPPA, sem etimologia utilizável. |
| Inglês | **create** | Empréstimo: inglês médio `createn`, remetendo ao particípio latino **creatus**, não transmissão germânica herdada. A entrada consultada não impõe francês como intermediário obrigatório. MED/Etymonline ficaram inacessíveis. |

O Wikcionário português noticia `crear` como grafia antiga. **Não se deve transportar automaticamente a oposição lexical espanhola crear/criar para as grafias históricas portuguesas.** Nesta rodada não houve leitura de legislação ortográfica ou corpus português que permitisse explicar integralmente a história dessa alternância. As datas1911/1943 do verbete não foram adotadas como datas universais de ocorrência ou de extinção de grafia.

No Dicionário Aberto, `criar` inclui **“Afagar, acarinhar”**, marcado `Ant.` (`a-pt-criar-historico`). Isso é evidência do registro lexicográfico, não uma ocorrência textual antiga localizada. Os corpos da API são XML encapsulado em JSON; a página “about” não permitiu identificar edição-base, autor ou exemplar. Não apresentar como leitura de um volume específico de Figueiredo. Os timestamps2011 são revisões digitais, não datas da palavra.

### Contraste com CREDO

**creō / creāre / creāvī / creātum** é “criar, produzir”; **crēdō / crēdere / crēdidī / crēditum** é “crer, confiar, dar crédito”. L&S registra paradigmas e campos semânticos distintos; a leitura de **credidi** em Hecyra dá controle contextual direto (`a-ls-credo-paradigma`, `a-terencio-in-principio`).

A seção latina de `credo` noticia a análise remota com elemento relacionado a “coração” e “pôr” (`a-credo-etimo`), citando De Vaan141–142. Não se afirma leitura desse livro e não se usa a reconstrução para explicar `creavit`. O contraste dos dois verbos já é seguro independentemente dessa hipótese remota. Retorno à leitura: **creávit = criou**, não “creu”.

## 5. O que pode ser aproveitado, o que deve continuar pendente

### Achados novos fortes

1. `In principio` em **Terêncio410–411**, diretamente lido, fora do contexto cosmológico e próximo de `credidi`.
2. `Princeps` em **Lucrécio1,94** com sentido de prioridade; `principium` em1,149 e `principiis` em1,198, diretamente lidos.
3. `Creari` no argumento lucreciano sobre **não** surgir do nada: forma e doutrina não se confundem.
4. Registro explícito dos dois tipos de **-ceps**, com genitivos diferentes; reforço de **capio**, não caput automático, para `princeps`.
5. Contraste espanhol **criar herdado / crear culto** e limite da classificação italiana de `creare`.
6. Formas antigas francesas **principle, crier, creer**, com datas e loci **relatados pelo TLFi**, sem alegar leitura dos textos originais.
7. Divergências concretas de ordem, grafia e localização entre a transcrição de Lucrécio e a citação de L&S.

### Pendências e exclusões

- Raiz pré-latina de `creo`: não certificada; consulta direta especializada continua pendente.
- Via estrita de princípio português e creare italiano: não nivelar a certeza à de créer francês.
- História de cada forma românica de `in`: apoio desigual, explicitado na tabela.
- Primeiras ocorrências absolutas, manuscritos/exemplares antigos, datações de cópia e origem geográfica: não estabelecidos, não inferidos.
- Nenhuma expansão de comentário teológico, nenhum conteúdo de atlas, nenhum relacionamento inventado para preencher cinco línguas.
- Não houve alteração de citações do corpus, índices ou fontes antigas do projeto.

## 6. Auditoria resumida

O lote A da auditoria contém **54 registros**: **44 tentativas HTTP novas** e **10 releituras/cópias locais de controle**. Das tentativas HTTP,31 retornaram200,12 retornaram403 e uma404. Cinco respostas200 foram inspecionadas sem uso lexical probatório: CNRTL `en` sem conteúdo, duas páginas Treccani sem verbete, Treccani `creare` apenas MAPPA e “about” do Dicionário Aberto sem edição-base. Dos dez registros locais, três extratos latinos foram usados, quatro interfaces/cache Priberam/Logeion descartados e três JSON do projeto usados apenas para revisão/controle.

O lote A de pesquisa reúne **45 evidências**, com **29 fontes/corpos efetivamente utilizados**:26 novas obtenções e três extratos de cache. IDs distinguem fonte de evidência. Todos os corpos recebidos, inclusive erros, estão em `bodies/`; cada requisição registra URL inicial/final, UTC, status, bytes e SHA256. Falhas não foram contornadas.

**Limite de hash importante:** os três caches latinos disponíveis são extratos `.txt`, não o HTML original. O SHA256 dos extratos foi calculado e preservado; o hash de HTML que consta da auditoria antiga foi registrado apenas como **relatado e não verificável pelo extrato**. Não se forjou uma verificação do corpo ausente. As seis novas obtenções L&S/CNRTL pertinentes, por sua vez, tiveram hashes idênticos aos antigos registros do projeto; isso verifica identidade de bytes recebidos nessas obtenções, não independência filológica.

As verificações finais desta pesquisa são de integridade documental: existência dos arquivos, hashes e presença das citações nos corpos. Não equivalem a revisão filológica externa. Não foram executados testes/materializadores do projeto, porque não houve implementação nem edição do projeto.
