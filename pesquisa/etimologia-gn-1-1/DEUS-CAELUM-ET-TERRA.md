# Dossiê B — Deus, cælum, et, terram (Gn 1,1)

## 1. Escopo, leitura e hierarquia da prova

**Registro da pesquisa documental, anterior à integração Haskell.** A implementação está descrita no [relatório do núcleo](../../docs/ETIMOLOGIA-CORE-GN-1-1.md). Foram lidos `AGENTS.md`, a skill global `etimologia-latim-contextual` e suas duas referências integralmente; também `README.md`, `docs/METODO.md`, `docs/PROVENIENCIA.md`, `docs/ETIMOLOGIA-GN-1-1-2.md` e os três arquivos `data/adendos/genesis-etimologias*.json`. A fonte local foi conferida em `corpus/vulgate/Genesis.txt`, linhas 1–2. Não se executaram materializadores antigos, geradores do projeto ou comandos Git; não houve mudança no projeto. Todos os arquivos novos estão nesta pasta temporária.

> In princípio creávit Deus cælum, et terram.

A citação conserva **princípio**, **creávit**, **cælum,** e **terram.**. As quatro posições pesquisadas são 4–7. A pontuação não faz parte do lema, mas faz parte da forma citada. A leitura própria é: **Deus criou o céu e a terra**. Quem age: Deus. O que recebe essa ação: céu e terra. `et` liga os dois termos, não introduz outro criador. Esta glosa não é atribuída a Matos Soares.

As evidências estão no [dossiê canônico](../../data/etymology/genesis-1-1.json), com IDs `b-`, fonte, locus, trecho breve exato, alegação e limites. `primary_reading` significa leitura direta de passagem latina, não descoberta de manuscrito ou fac-símile. `secondary_report` marca informação lexicográfica/histórica: o verbete foi efetivamente lido, mas a história de uma palavra e os textos citados pelo dicionário continuam sendo notícia secundária. Os corpos integrais ficam apenas em `bodies/`, sob `/tmp`.

### Resultado de auditoria que exige atenção

Os quatro corpos **Priberam** presentes em `/tmp/latine-lege-etym/` foram relidos e confrontados com os SHA256 da auditoria anterior. **Os quatro hashes coincidem. Ao contrário da avaliação antiga, esses bytes contêm os verbetes e a linha “Origem” do alvo**:

- Deus: `Origem: latim deus, dei .`
- céu: `Origem: latim caelum, -i , abóbada celeste, céu.`
- terra: `Origem: latim terra, -ae .`
- e², conjunção: `Origem: latim et .`

Não se deve perpetuar a classificação antiga de inadequados sem olhar o corpo. A pesquisa atual **reavalia como usados** esses quatro caches, sem novo HTTP. Os registros antigos do projeto não foram alterados. No caso de **e**, separou-se a conjunção da letra e do prefixo: a primeira linha “Origem: latim e” pertence à letra, não à conjunção. Evidências `b-priberam-*`.

Já os quatro arquivos `lat-*-latin.txt` são **extrações textuais**, não os corpos HTTP HTML que produziram os hashes antigos. Seus próprios hashes foram calculados e conferidos por releitura; o hash HTTP antigo é conservado separadamente e não se alega igualdade entre objetos diferentes. Foram examinados antes das novas obtenções; fundamentam sobretudo limites e pistas remotas.

## 2. DEUS — significado lexical, forma e referente

### Forma e função

`Deus` é o nome na forma singular que funciona como sujeito de `creávit`. O lema é `deus`; o léxico histórico identifica masculino e formas irregulares. Em Gn 1,2, `Spíritus Dei` relaciona o Espírito a Deus. A notação de quantidade **deī** da explicação não altera a forma exata **Dei** do corpus.

A grafia isolada `dei` não decide sozinha entre genitivo singular e forma possível do nominativo plural. No grupo `Spíritus Dei`, a relação é **de Deus**, singular. Em outros contextos `dei` pode designar deuses. Não contar referentes ou casos por essa grafia sem ler a frase.

### História dos sentidos

Lewis & Short, s.v. **deus I**, dá o sentido amplo “a god, a deity”; **I.D** separa o emprego eclesiástico, especialmente o Deus dos hebreus e cristãos. A mudança/especialização de referência não exige postular outro vocábulo de origem independente. Maiúscula e minúscula são práticas editoriais, não prova suficiente de identidade religiosa. Em Gênesis, o criador é o Deus do relato bíblico; isso não se deduz de uma raiz reconstruída para “brilhar”.

**Leitura antiga direta:** Cícero, *De natura deorum* **1,1**, primeira frase: “et perobscura quaestio est de natura deorum”. O texto discute a natureza dos deuses, no plural. É um uso latino documentado na passagem efetivamente lida, não uma ocorrência reconstruída a partir do título nem uma citação apenas por dicionário. Mostra a amplitude lexical; não torna os referentes ciceronianos e bíblicos idênticos. Evidência `b-cic-deorum`.

### Origem mais remota: o que se pode e não se pode dizer

O cache Wiktionary relata `deivos` antigo → *deiwos → *deywós, na família de *dyew-. Nesta pesquisa **nenhuma inscrição deivos foi examinada**: é notícia secundária, não testemunho material próprio. Weiss p.225, De Vaan p.167 e Fortson são apenas referências citadas pelo verbete, não obras consultadas diretamente.

Há confirmação comparativa independente no **American Heritage Dictionary, Appendix, dyeu-**: a seção reúne latim **deus**, grego **Zeus**, sânscrito **deva** e ramos derivados. Essa é uma comparação por ancestral comum, não deus → Zeus e não declaração de equivalência teológica. O AHD usa convenções de reconstrução parcialmente diferentes: não harmonizamos silenciosamente suas formas. O grego **θεός** é equivalente de tradução em muitos contextos, mas a semelhança com `deus` não o torna seu descendente; Lewis & Short explicitamente separa essa aproximação.

### Pontes modernas documentadas

| Língua | Palavra | Relação e percurso | Evidência principal |
|---|---|---|---|
| Português | Deus/deus | continuação latina; o referente varia com o contexto | Priberam em cache e Dicionário Aberto |
| Espanhol | dios/Dios | herança por espanhol antigo `dios`, de `deus` | Wiktionary, seção Spanish; DLE bloqueado |
| Francês | dieu/Dieu | continuação de `deus` | TLFi/CNRTL, Étymologie |
| Italiano | dio/Dio | continuação latina, origem `dĕus` | Treccani **dio²**, não endpoint vazio `dio` |
| Inglês | deity | empréstimo: inglês médio `deite` ← francês antigo ← latim tardio `deitās`, de `deus` | AHD, deity |
| Inglês | god/God | linhagem germânica/inglês antigo, **não** descendente de `deus` | AHD, god; Appendix gheu(ə)- |

No espanhol, o verbete apresenta explicações alternativas para a conservação de **-s**: influência eclesiástica versus generalização de forma usada em vocativos. Não decidimos a controvérsia por mera aparência. Não tratar `Dios` como plural só por terminar em s.

O AHD analisa a história remota de **god** na seção **gheu(ə)-**, “To call, invoke”. Essa é a análise oferecida pelo dicionário, não demonstração de consenso absoluto nem licença para traduzir “God” sempre por “o invocado”. **Deity** e **God** podem aproximar-se no sentido moderno sem partilhar a mesma transmissão histórica.

**Volta à leitura:** reconhecer Deus/deus ajuda imediatamente; a história remota não substitui “Deus criou” por “o céu luminoso criou”.

## 3. CÆLUM — céu, variantes e homônimos

### Identificação contextual

`cælum,` é o céu criado, neutro singular, objeto de `creávit`. `æ` é ligatura de `ae`; não é acento tônico nem macron. Escrever `caelum` ao identificar o lema é explicitação gráfica, não correção silenciosa da citação. Em **caelō**, o macron sobre ō marca quantidade; em **cælum** não há esse sinal. A identidade gráfica de nominativo/acusativo do neutro não autoriza decidir a função fora da frase.

As fontes registram **caelum/cælum**, **coelum/cœlum**, **cēlum** e formas antigas/raras masculinas **caelus**. Essas variantes pertencem a tradições gráficas ou morfológicas; não são todas raízes independentes. Não transferir a grafia tardia `coelum` de outro texto para o corpus local.

### Três ambiguidades que uma busca ingênua perderia

1. **Caelum “céu” versus caelum “cinzel/buril”.** No Lewis & Short, o cinzel é **1. caelum**, e o céu é **2. caelum**. No Wiktionary, o céu aparece em Etymology 1 e o cinzel em Etymology 2. Não cruzar os números sem a palavra e a acepção. A origem ligada a `caedō`, cortar, pertence ao instrumento, não demonstra a origem do céu.
2. **Caelo nominal versus verbal.** `caelo` sem macron pode representar forma de `caelum`, mas também `caelō`, “gravo/lavro”, do verbo de gravar. O verbete **caelo I** foi diretamente lido. O contexto e a construção desambiguam; não a sequência de letras.
3. **Céu físico, clima, metonímia e figura.** O léxico distingue abóbada celeste, região/clima, morada dos bem-aventurados e exaltação figurada. Uma acepção figurada não transforma todas as ocorrências em linguagem espiritual. A ocorrência de Gn 1,1 contrapõe céu e terra; não diz por si “clima” ou “cinzel”.

### Passagem antiga diretamente lida

Lucrécio, *De rerum natura* **1,2–3**: “alma Venus, caeli subter labentia signa / quae mare navigerum, quae terras frugiferentis”. Na página, os versos vêm em linhas de HTML, e a extração textual junta os espaços; as formas exatas são **caeli**, **terras** e **frugiferentis**. `caeli` liga o céu aos sinais/astros; `terras` nomeia as terras fecundas. Não modernizamos `frugiferentis` para outra terminação.

Em **1,9**, “placatumque nitet diffuso lumine caelum.”: o céu sereno brilha com a luz difundida. É ocorrência efetivamente lida de **caelum** no poema. `-que` está em **placatumque**, coordenando; não constitui flexão do nome céu. Não se alegou que Lucrécio estivesse traduzindo Gênesis nem que essa fosse a primeira ocorrência latina. Evidências `b-lucr-caeli` e `b-lucr-caelum`.

### Origem remota: manter controversa

Lewis & Short registra explicação antiga por `cavus` e uma forma suposta `cavilum`. A análise moderna secundária no cache é explicitamente **“Uncertain; possibly…”**, propõe conexão com totalidade e relata objeção de Kroonen à conexão germânica. Os livros de De Vaan pp.80–81 e Kroonen p.200 **não foram lidos diretamente**. A explicação oitocentista não confirma automaticamente a proposta moderna; não são duas provas da mesma análise.

Portanto: **não certificar whole/holy como cognatos de caelum**, não traduzir a ocorrência por “o todo”, não segmentar uma suposta raiz portuguesa `cair`, não geolocalizar uma reconstrução.

### Transmissão segura versus dificuldade remota

- **Português céu:** origem latina `caelum` tanto no cache Priberam quanto na API Dicionário Aberto.
- **Espanhol cielo:** herança por espanhol antigo; fonte colaborativa efetivamente lida, com DLE bloqueado.
- **Francês ciel:** TLFi remete ao latim clássico `caelum`; menciona documentação medieval de sentidos religiosos e físicos. Essas datas são **notícias do TLFi**, não leitura própria de manuscrito de Eulalie/Alexis.
- **Italiano cielo:** Treccani dá `caelum`, com `coelum` como grafia tardia.
- **Inglês sky/heaven:** equivalentes contextuais, não descendentes demonstrados de `caelum` nesta pesquisa. Não se investigou integralmente sua etimologia.

**Volta à leitura:** `cælum` pode ser reconhecido pela família céu/ciel/cielo com segurança muito maior que qualquer proposta sobre sua pré-história.

## 4. ET — coordenação, herança e a armadilha dos homônimos

`et` é conjunção invariável: não há final de caso/gênero/número para decompor. Em Gn 1,1, liga `cælum` e `terram`. No versículo seguinte, a mesma palavra liga qualidades e orações; não transferir automaticamente a função sintática de um par de nomes para toda ocorrência.

Lewis & Short, cabeçalho e **I**, distingue coordenação de palavras e de frases; **II** documenta valores adicionais conforme a construção. Não significa que “ainda”, “também” ou “e então” substituam sempre “e” no texto bíblico.

### Comparação histórica e herança

A extração latina remete à partícula reconstruída ***(h₁)éti** e compara o grego **ἔτι**. O asterisco marca hipótese reconstrutiva, não forma inscrita. A associação de acréscimo não obriga a traduzir o `et` local por “ainda”.

- **Português e:** origem `et` na API, entrada **e:2**, e no Priberam **e²**; as entradas da letra e e do prefixo não são essa conjunção.
- **Espanhol y:** o verbete **Spanish / Etymology 2** identifica `et` → espanhol antigo `é/e` → `y`. A letra y tem outra etimologia. O emprego de **e** antes de som /i/ é variante contextual, não flexão por caso.
- **Francês et:** TLFi dá origem na conjunção latina e notícias dos Serments/Eulalie. Grafia conservadora não é evidência de empréstimo moderno.
- **Italiano e/ed:** Treccani dá `ĕt` e descreve `ed` diante de vogal; não paradigma flexional latino. A explicação do reforço fonossintático é informação do dicionário, não algo medido nesta pesquisa.
- **Inglês and:** equivalente funcional, não descendente de `et` demonstrado. Evitou-se preencher uma genealogia inglesa artificial para uma partícula que já ajuda pela comparação de frases.

### Leitura antiga direta

Em Lucrécio **1,14–16**, a página traz “inde ferae pecudes persultant pabula laeta” e “et rapidos tranant amnis”. `et` coordena o atravessar dos rios com a descrição anterior. **A transcrição imprime os índices 15/14/16 em ordem peculiar nessa região**; o dossiê registra a janela tradicional, sem renumerar silenciosamente a fonte ou apresentar a extração como edição crítica. Evidência `b-lucr-et`.

**Et e -que não são flexões uma da outra.** São recursos de coordenação distintos; `-que` é enclítica ligada à palavra precedente. Sua eventual presença em `terramque` ou `caelumque` não criaria outro caso do substantivo. Não remover -que automaticamente em inventários gráficos.

**Volta à leitura:** “céu **e** terra”: reconhecer o elo já resolve a construção, sem exigir uma longa reconstrução indo-europeia.

## 5. TERRA — terra, solo, região; não humus ou earth por etimologia

### Forma e relação na frase

`terram.` é a forma singular de `terra` que recebe a ação de criar; a segmentação didática **terr- + -am** descreve a forma, não a origem histórica da raiz. Em Gn 1,2 **Terra** é sujeito da descrição de estado `erat`. Mesmo nome, outra relação. A maiúscula de início de frase não torna a segunda ocorrência outro lema.

Lewis & Short, s.v. **terra**, cabeçalho, **I–II**, documenta o âmbito terrestre em oposição ao céu, mar ou ar, solo e país/região. Em Gênesis, o par céu/terra delimita o âmbito criado; não é necessário escolher a acepção moderna de “argila para vasos” ou impor um modelo astronômico moderno ao texto.

A passagem de Lucrécio **1,3** mostra **terras frugiferentis**, terras produtivas. A pluralidade de `terras` não modifica a história lexical de `terram`; tampouco cria identidade de referente entre todos os empregos.

### A família da secura e seus limites

A análise comparativa da extração latina aproxima terra de **\*ters-**, secar, por um intermediário itálico **\*tersā**. Lewis & Short traz “perh.” no cabeçalho: a cautela do léxico histórico deve ser conservada. De Vaan p.616 é apenas referência secundária do cache.

Há confirmação independente de família no **AHD Appendix, ters-**: a seção reúne **thirst** e descendentes de latim **terra**, além de `torrēre`. Isso sustenta o parentesco remoto **terra / thirst** no modelo do dicionário, não empréstimo de terra para formar thirst.

A história remota de “terra seca” **não autoriza traduzir Terra em Gn 1,2 por “terra já seca”**. A cena ainda será descrita em relação às águas. Origem da palavra, sentidos históricos e estado do referente naquela cena são perguntas diferentes.

### Descendentes e contrastes

| Forma moderna | Classificação | Base efetivamente conferida |
|---|---|---|
| pt. terra | herança/continuação latina | Priberam, API Dicionário Aberto |
| es. tierra | herança por espanhol antigo | Wiktionary Spanish; DLE403 |
| it. terra | continuação latina | Treccani, cabeçalho `tĕrra` |
| fr. terre | pista compatível com lista de descendentes do cache latino; não promovida a confirmação francesa independente | endpoint CNRTL devolveu página sem conteúdo etimológico |
| en. earth | equivalente de tradução, não descendente de terra | AHD: inglês médio `erthe`, inglês antigo `eorthe`; Appendix er-² |
| en. thirst | cognato remoto proposto na família de secura, não equivalente de tradução | AHD Appendix ters- |

**Humus** pode traduzir solo/terra em certos contextos e foi lido no Lewis & Short, mas é outro lema e outra análise histórica no cabeçalho. Não decorre daí `terra → humus`, `humus → earth` nem `terra = humus = earth` como equação etimológica. A fonte histórica pode ser antiga e ter transcrição imperfeita de grego; usa-se aqui a evidência semântica e a diferença lexical, sem certificar por ela toda reconstrução moderna de humus. A explicação pré-histórica completa de humus continua pendente.

O **AHD er-²**, efetivamente lido, situa `earth` em uma família diferente de `ters-`. Sinônimos são úteis para traduzir; genealogias precisam de cadeia histórica própria.

**Volta à leitura:** `terram` permite reconhecer terra imediatamente, mas a função depende de `creávit`; no versículo seguinte o mesmo nome é aquilo cujo estado se descreve.

## 6. Dicionário português antigo: o que a API realmente permite dizer

Foram obtidos e lidos os quatro endpoints pedidos. Os IDs internos são: **deus word_id41496; céu27849; terra119720; e conjunção46487**, esta última distinta da letra46486. Os XML incluem `<orth>`, `<gramGrp>`, `<def>` e `<etym>`. A fonte é identificável como **Dicionário Aberto**, transcrição digital da tradição atribuída a **Cândido de Figueiredo**; não se descobriu no payload um frontispício, número de edição ou página impressa que certifique essa atribuição bibliográfica em nível de exemplar.

Consequentemente, **não se certifica “edição1913” nem outra edição só pela reputação do serviço**, e não se chamam os JSON de fac-símiles. O `timestamp` de2011 e `revision_id:2` são metadados do registro digital; não datam a composição do dicionário, a palavra portuguesa ou um testemunho medieval. A documentação da API explicita o retorno de múltiplas entradas e apresenta notícia sobre revisão/modernização ortográfica. Isso torna inadequado usar a transcrição para garantir grafia original de impresso antigo. O trecho “em princípio do frase” no e:2 é o que veio no XML: não foi corrigido silenciosamente.

A identificação exata da edição histórica e o cotejo em imagem permanecem pendentes. Mesmo assim, os quatro campos etimológicos foram efetivamente obtidos e podem ser citados como **informação do serviço**, com essa ressalva, junto à confirmação independente do Priberam. Evidências `b-fig-*-origin` e `b-api-revision`.

## 7. Datas, testemunhos e limites de obtenção

- **Lucrécio e Cícero:** autores/obras da Antiguidade romana; a consulta é a transcrição moderna do The Latin Library. Datas precisas de composição, do manuscrito transmissor e da edição-base **não foram identificadas nessas páginas** e ficam desconhecidas nos registros. Não se converte uma data tradicional da obra em data material do exemplar lido. Nada aqui é apresentado como primeira atestação absoluta.
- **Vulgata local:** texto da tradição clementina, não autógrafo de Jerônimo. Edição-base exata da transcrição desconhecida, conforme documentação do projeto.
- **Lewis & Short:** obra histórica1879, em transcrição Alatius. Locus por verbete e seção; não se inventaram páginas de fac-símile. Citações de autores pelo léxico são notícias secundárias, exceto os loci de Lucrécio e Cícero abertos diretamente e separados.
- **TLFi:** páginas institucionais ATILF/CNRS/Université de Lorraine. As datas842,881 ou séculos medievais constantes dos verbetes pertencem a documentação reportada; edições e manuscritos citados não foram todos abertos. Copyright do portal não é data lexical.
- **AHD:** Fifth Edition, página com copyright2022; não se certifica que toda análise tenha sido redigida nesse ano. Appendix é dicionário comparativo, não conjunto de inscrições. Pokorny citado não foi diretamente lido.
- **Treccani:** verbetes públicos efetivamente recebidos. `dio` devolveu interface inadequada; `dio2` forneceu o verbete e sua etimologia. Não houve tentativa de burlar autenticação ou limitação.
- **DLE/RAE e Merriam-Webster:** sete respostas403, com corpos, tamanhos e hashes conservados. Nenhuma foi usada como evidência lexical nem contornada. Para espanhol, o suporte efetivamente lido foi colaborativo, mais fraco que a confirmação institucional desejada. Para inglês, houve AHD independente.

Nenhuma reconstrução ou ocorrência foi geolocalizada. O lugar moderno de consulta não é a origem da palavra. A tradição bíblica escrita não é a mãe de todas as formas românicas: estas continuam o latim histórico, com transmissão própria.

## 8. Balanço de evidências e prioridades

**Firme para uso editorial contextual:** as quatro formas no corpus, a coordenação de dois objetos, relações `Deus/Dei` e `terra/terram`, distinção caelum celeste/cinzel/caelo verbal, parentes românicos documentados, e `deity` versus `God`. Acrescentou-se suporte português efetivo e independente de Wiktionary; a leitura antiga direta está localizada.

**Comparação histórica utilizável com atribuição:** família de deus/Zeus/deva no AHD; terra/thirst na seção ters-. Isso é ancestral comum, não transmissão latina nem identidade religiosa. Não é necessário pôr essas reconstruções na resposta principal de um cartão.

**Retido como incerto:** pré-história de caelum e conexão com whole/holy; motivo exato do -s de Dios; hipóteses sobre god como “invocado”, se expostas, apenas como análise do AHD. Não arbitrar autores especializados não lidos.

**Pendências reais:** edição/fac-símile do Figueiredo por trás da API; confirmação direta do espanhol por dicionário histórico/institucional acessível; verbete francês independente terre; edição-base e testemunhos das transcrições antigas; consulta legal direta a De Vaan/Kroonen/Weiss para pontos controversos. Nada disso invalida a leitura local simples, mas impede afirmar pesquisa filológica encerrada.

**Auditoria:** 39 novas tentativas HTTP, quatro corpos de cache Priberam relidos com hash antigo confirmado, quatro extrações latinas de cache com hash próprio conferido, uma leitura de corpus local: **48 registros**. Destes, **37 usados, sete falhas, dois inadequados, dois obtidos sem uso**. Há **37 fontes utilizadas e45 evidências**; não37 novas obtenções. A [auditoria pública](../../data/etymology/genesis-1-1-consultas.json) guarda todas as tentativas, suas datas UTC, hashes/tamanhos, URL inicial/final, locus efetivo e alegação. Os hashes verificam bytes, não validam por si as conclusões linguísticas.
