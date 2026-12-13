# Etimologia contextual de Gn 1,1–2

## Escopo

Ampliação das duas bibliotecas, sem alterar o corpus, as anotações das lições, os índices ou o jogo experimental. Cada uma das **25 posições** (sete + dezoito) tem ficha etimológica e retorno à sua função na frase. As fichas compartilham **18 análises de lemas**; a repetição de `et`, `super`, `erat/erant`, `Deus/Dei` e `terram/Terra` não fabrica raízes novas.

As fichas separam:

1. forma exata do corpus e identificação do lema;
2. flexão e formação lexical, sem confundir ambas;
3. história de sentidos, sem traduzir a ocorrência por uma raiz remota;
4. herança, empréstimo, família próxima, cognato distante, supleção e contraste;
5. percurso e grau de segurança de cada comparação;
6. incertezas e volta ao versículo.

O usuário pode entrar pelo item **Etimologia** da navegação, pelo link de cada palavra ou por `#etimologia-N`. As fichas usam `details/summary`, são fechadas inicialmente e continuam disponíveis sem JavaScript e offline. Não há busca externa na execução, novos dados pessoais ou persistência de respostas.

## Arquivos e reprodução

- `editorial/adendos/genesis-etimologias.json`: análises compartilhadas e 25 registros de forma/contexto;
- `documental/adendos/genesis-etimologias-fontes.json`: **91 fontes utilizadas**, com tipo de acesso, URL, data e hash;
- `documental/adendos/genesis-etimologias-consultas.json`: **126 tentativas de obtenção**;
- as URLs públicas anteriores `data/adendos/...` são cópias exatas reconstruíveis, não origens editáveis; a separação física preserva as auditorias e não constitui nova pesquisa;
- `core/build-src/LatineLege/Build/Etymology.hs`: validação e renderização pura Haskell, integrada por `Site` às bibliotecas. O antigo renderizador Python foi retirado após paridade integral dos três fragmentos HTML, sem alterar dados/auditorias;
- `templates/adendo-genesis.html` e `templates/adendo-genesis-1-2.html`: seção e navegação;
- `tests/test_etymologies.py` e `tests/etymologies-browser.cjs`: integridade e uso no navegador.

```sh
sh scripts/construir_haskell.sh resources # cópias públicas em checkout limpo
sh scripts/construir_haskell.sh sync
sh scripts/construir_haskell.sh sync-check
sh scripts/construir_haskell.sh build
sh scripts/construir_haskell.sh check
python3 -m unittest discover -s tests -q
node tests/vocabulary-model.cjs
# Playwright e um navegador instalado:
node tests/etymologies-browser.cjs
```

A nova bibliografia e a auditoria são **compartilhadas e contadas separadamente** das fontes anteriores de tradução/comentário. Cada página mostra apenas os verbetes pertinentes às suas fichas. Não se alteram retroativamente os totais ou as avaliações das pesquisas anteriores.

## O que foi lido e usado

### Léxico latino

Foram lidos os verbetes pertinentes do **Lewis & Short, 1879**, em transcrição pública de Alatius: `in`, `principium`, `princeps`, `creo`, `deus`, `caelum`, `et`, `terra`, `autem`, `sum`, `inanis`, `vacuus`, `tenebrae`, `super`, `facies`, `abyssus`, `spiritus`, `fero` e `aqua`. Para homônimos, como o instrumento `caelum`, o sentido foi separado do céu de Gn 1,1. Exemplos e acepções são evidência de uso; a etimologia oitocentista não foi automaticamente aceita como reconstrução moderna.

As seções latinas dos verbetes Wiktionary foram consultadas para formação, flexão, famílias e limites, acompanhadas das entradas auxiliares `princeps`, `capio`, `-ceps`, `spiro`, `aut` e do grego `ἄβυσσος`. Em `-ceps`, distingue-se o elemento ligado a tomar, com genitivo `-cipis`, daquele ligado a cabeça, com `-cipitis`. O inglês `bear` foi lido na entrada verbal (Etimologia 2), não na história do nome do urso. Entradas com muitas línguas foram controladas pela seção pertinente, não pela primeira etimologia da página.

Os livros de **De Vaan, Kroonen, Schrijver** e outros citados por verbetes colaborativos **não foram consultados diretamente**. As referências que apontam para eles são mediação secundária. Não chamamos duas reproduções do mesmo texto de confirmação independente. A associação remota de `creo` a crescer permanece como proposta não certificada nesta ampliação, pois o verbete consultado pede fonte para sua reconstrução e a aproximação antiga do Lewis & Short é diferente.

### Línguas modernas

Foram lidas as etimologias portuguesas efetivamente disponíveis no Wikcionário para as palavras utilizadas nas fichas: em, princípio, príncipe, criar, Deus, céu, e, terra, ser, vácuo, vazio, treva, tenebroso, sobre, face, abismo, espírito, ferir e água. O resultado 404 para `inane` não foi tomado como prova de inexistência da palavra.

No **TLFi/ATILF via CNRTL**, foram lidas as seções etimológicas de `principe`, `prince`, `créer`, `ciel`, `vide`, `ténèbres`, `face`, `abîme`, `esprit`, `eau` e `et`. A classificação de `ténèbres` como empréstimo segue explicitamente a fonte; o percurso de `vide` inclui a forma reconstruída `*vocitus`, e `abîme` tem intermediário discutido. Não se inventou uma cadeia regular única por semelhança gráfica. As remissões bibliográficas internas do TLFi não equivalem a leitura direta de todas as monografias ali citadas.

As entradas modernas do Wiktionary usadas incluem as seções inglesas de `principle`, `prince`, `deity`, `God`, `be`, `bear`, `water`, `earth`, `create`; as espanholas de `principio`, `Dios`, `agua`, `espíritu`; e as italianas de `principio`, `Dio`, `cielo`, `acqua`, `spirito`, `tenebre`. A afirmação de cada ligação está na ficha e em suas referências. Não se preencheram cinco línguas artificialmente para cada partícula sem descendentes pertinentes.

### Princípio e a interpretação no Filho

O latim de **Jerônimo, Questões hebraicas, Gn 1,1**, foi novamente lido, distinguindo `BRESITH` de `BABEN` e `secundum sensum` de tradução verbal. A ficha explica quatro pontos:

- `principium` é nome abstrato da família de `princeps`, primeiro;
- `princeps` relaciona primeiro e tomar/ocupar a primeira posição;
- o sentido moderno de príncipe como filho de rei não é a definição de `principium`;
- no Filho é leitura cristológica que relaciona o princípio à ação criadora por meio do Filho; não etimologia de `principium`, nem redação hebraica literal certificada por Jerônimo.

O argumento cristológico não é uma transformação histórica de letras. A biblioteca mantém a distinção entre comentário teológico, história de um título político, significado do nome latino e tradução da ocorrência.

## Achados e limites por família

- **in**: em/en como continuações românicas; inglês in como cognato distante, não empréstimo latino. No é contração portuguesa.
- **principium**: princípio/príncipe, francês principe e inglês principle/prince, com intermediários e sentidos diferentes.
- **creo**: forma do perfeito e transmissão em criar/créer/create; hipótese pré-latina não certificada como fato.
- **deus**: Deus/Dei como formas do mesmo nome; parentesco remoto com Zeus não implica identidade de referente religioso; theós e God não foram chamados de descendentes de deus.
- **caelum**: cælum/caelum e céu/ciel/cielo; origem pré-latina controversa. Não se certificou associação a whole/holy.
- **et**: partícula de adição e transmissão em e/et; conjunções equivalentes não são automaticamente cognatas.
- **terra**: terram/Terra, funções distintas; earth é contraste, thirst é a comparação remota indicada nas fontes.
- **autem**: família de aut e transição de perspectiva; sem decomposição artificial auto + em, nem tradução porém tratada como descendente.
- **sum**: erat/erant e supleção; português ser com fusão de paradigmas; inglês is como cognato da base es-, não was como descendente de erat.
- **inanis**: origem explicitamente incerta, sentidos atestados; informe não significa derivação de forma, e vazio tem outra história.
- **vacuus**: vacua/vácuo, vacivus/vazio, vide por intermediário reconstruído; sinônimos não viram raízes idênticas.
- **tenebrae**: plural lexical, treva/tenebroso/ténèbres/tenebre e diferenciação entre formação, transmissão e aplicação espiritual.
- **super**: sobre e comparação remota com hypér; a história de superioridade não demonstra movimento físico em toda construção.
- **facies**: faciem como forma nominal; relação moderna proposta com facio e aproximação antiga diferente registradas sem alegar duas confirmações independentes.
- **abyssus**: empréstimo grego e profundidade aquosa; os intermediários de abismo/abîme têm detalhes controversos; ab- não é prefixo latino demonstrado neste nome.
- **spiritus**: família de spirare e história de sopro/respiração/espírito; origem mais remota de spirare discutida; ruach não se resolve automaticamente pela etimologia latina.
- **fero**: ferebatur, ferre/tuli/latum, bear/borne; ferir vem de ferire, não de ferre; comparação não usa a etimologia do urso.
- **aqua**: água/agua/acqua/eau, com testemunhos franceses intermediários; water tem outra base histórica, não é descendente de aqua.

## Auditoria de acesso

Das **126 tentativas**, **91 foram consultadas e utilizadas**, **quatro obtidas e não utilizadas como evidência**, **20 descartadas para a finalidade pretendida** e **11 falharam**. Os 91 hashes utilizados foram confrontados com os corpos efetivamente recebidos na pesquisa.

- Dez tentativas no Etymonline devolveram HTTP403; não houve contorno de bloqueio.
- A entrada portuguesa `inane` no Wikcionário devolveu404; isso não atesta inexistência lexical.
- Dezessete páginas Priberam devolveram200, mas o conteúdo recebido não forneceu o verbete/etimologia alvo: apresentava interface, palavras próximas e material de outras entradas. Não se usaram esses trechos vizinhos como origem da palavra pesquisada.
- Logeion devolveu uma interface JavaScript sem o verbete pretendido; não é fonte lexical utilizada.
- CNRTL `terre` e `en` devolveram200 com mensagem sem conteúdo; também foram descartados.
- As quatro páginas obtidas sem uso (`fr-prince`, `wpt-conferir`, `w-en`, `w-ciel`) foram conservadas no registro, sem entrar no total de fontes utilizadas. Em particular, ler a entrada francesa prince não a tornou necessária como prova da ligação inglesa, que usa outra fonte.

## Validação da implementação

Passaram **59 testes Python**, a conferência dos geradores e das frequências, o modelo dos índices e **oito suítes de navegador**: bibliotecas Gn 1,1 e Gn 1,2, etimologias, leitor, índices, ranking, distribuição e temas. A suíte nova verifica as 25 posições, links por palavra e fragmento, abertura de ancestrais nas referências, teclado, offline/`file://`, ausência de JavaScript, armazenamento bloqueado, ausência de requisições externas, largura móvel de320/375px, tema e impressão branca. Corpus, dados das lições, índices e leitor principal foram mantidos sem alterações. Nenhuma alteração foi aplicada ao worktree do jogo experimental.

O hash identifica bytes, não certifica uma interpretação ou uma genealogia. As fichas são análises editoriais em português, não cópias de verbetes integrais. Permanecem pendentes revisão filológica externa, consulta direta às obras especializadas e aprofundamento de hipóteses remotas. A cobertura integral das posições não significa certeza integral sobre as raízes. Testes automatizados verificam integridade e uso, não verdade filológica ou aprendizagem.
