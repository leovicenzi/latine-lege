# Procedência e notas editoriais

## Corpus público: Vulgata

Os 73 arquivos em `corpus/vulgate/*.txt` foram copiados sem alterações de `jgabc/vulgate/*.txt` (projeto de origem: https://github.com/bbloomf/jgabc). O texto histórico da Vulgata Clementina está em domínio público. A edição exata que deu origem à transcrição ainda deve ser identificada.

Cada linha tem capítulo, versículo e texto separados por tabulação. Os nomes dos livros seguem o projeto de origem. `corpus-manifest.json` registra SHA-256 e tamanho de cada arquivo. A integridade digital não comprova ausência de erros de transcrição.

## Separação das camadas e migração Haskell

Os textos de `corpus/vulgate/` continuam intocados. Os oito arquivos de lições/anotações foram movidos, sem alteração de bytes, de `data/licoes/` e `data/leituras.json` para `editorial/`. O catálogo em `editorial/livros.tsv` conserva a ordem/títulos anteriores; `editorial/projeto.json` declara a entrada textual como transcrição digital, sem certificar edição-base ou autógrafo. Referências locais nos metadados legados foram atualizadas para os novos caminhos, sem nova pesquisa ou reclassificação filológica.

O construtor Haskell gera contagens gráficas exatas, três índices/concordâncias, frequências globais/anotadas, progressão/log, livros/catálogo e lições estáticas, com manifesto dos bytes de entrada/saída. Os antigos geradores Python de índices/frequência foram removidos; os resultados inteiros preservam a paridade anterior. A normalização analítica usa Unicode 15.0.0, com tabelas oficiais versionadas, hashes/avisos/licença em `docs/unicode/`, sem alterar citações. JSON e SHA-256 foram integrados ao código, usando apenas bibliotecas fornecidas com GHC; não se reivindica auditoria criptográfica. As saídas migradas são verificadas contra o legado antes de publicadas. As lições HTML continuam idênticas em bytes; nenhuma citação portuguesa foi ampliada. Separar arquivo documental e editorial não transforma automaticamente uma transcrição ou notícia de dicionário em evidência primária para todas as alegações. Veja [escopo, testes e limites da migração](MIGRACAO-HASKELL.md).

## Matos Soares: somente citações breves

A página inicial conserva apenas breves citações de Gn 1,1–7, explicitamente atribuídas a Matos Soares. As citações de Gn 1,2–7 foram conferidas na cópia local antes de incorporadas à lição; o corpus português integral continua fora do projeto público. A ortografia “No principio” é a do arquivo consultado; as glosas próprias usam a ortografia atual. O corpus completo foi retirado dos arquivos e do histórico preparado para a primeira publicação. Uma cópia de referência foi preservada fora do repositório na instalação local; o projeto público não depende dela.

O scraper do projeto de origem aponta para https://www.liriocatolico.com.br/biblia_online/biblia_matos_soares/. A página consultada disponibiliza leitura, mas não foi encontrada nela uma autorização explícita de redistribuição integral. O endereço é pista de procedência, não identificação definitiva da edição de cada arquivo.

Pesquisa realizada antes da publicação:

- [Biografia de Padre Matos Soares](https://pt.wikipedia.org/wiki/Padre_Matos_Soares): fonte secundária que informa falecimento em 1957 e distingue a tradução da Vulgata da versão dos originais de 1956. O site paroquial citado como referência estava inacessível. O ano de nascimento não foi confirmado.
- [Lei brasileira 9.610/1998, Câmara dos Deputados](https://www2.camara.leg.br/legin/fed/lei/1998/lei-9610-19-fevereiro-1998-365399-publicacaooriginal-1-pl.html): art. 7º, XI, protege traduções; art. 41 estabelece a regra geral de vida mais 70 anos; art. 46, III, prevê citações justificadas para estudo com identificação de autoria e origem.
- Pela regra geral e considerando morte em 1957, o marco calculado é 1º de janeiro de 2028. Isso não é parecer jurídico nem liberação de revisões posteriores, contribuições de terceiros ou de qualquer edição específica.

Não reintroduza o corpus completo sem verificar a edição e uma autorização ou fundamento de domínio público aplicável.

## Adendo histórico a Gn 1,1

`data/adendos/genesis-1-1.json` preserva a base inicial; `genesis-1-1-medieval.json` acrescenta traduções, comentários e fichas de recepção, compondo 25 testemunhos, 18 comentários e seis fichas de transmissão. `genesis-1-1-consultas.json` e `genesis-1-1-medieval-consultas.json` conservam URLs, datas de acesso, estados HTTP, hashes do conteúdo obtido e avaliação de uso/descarte; as fontes novas estão em `genesis-1-1-medieval-fontes.json`. Não contêm corpora completos de traduções nem as páginas externas integrais. O relatório `BIBLIOTECA-MEDIEVAL.md` distingue os trechos examinados, metadados, imagens e pendências.

A citação de Figueiredo vem de um exemplar de Lisboa, 1885, no Internet Archive (`india.history.resource.105919`), conferido visualmente na página impressa 1 (folha digital n6) e no frontispício (n2). O OCR foi apenas auxiliar: reuniu-se a capitular N ao o inicial, declaradamente. A data histórica de publicação do AT de Figueiredo não foi usada para retrodatá-la. A capitular inicial de Sacy também foi reunida, preservando AU. Índices de versículos e notas não são parte das citações corridas.

Os textos patrísticos foram consultados em transcrições latinas (Ambrósio/Jerônimo) ou traduções inglesas identificadas (Basílio/Agostinho/Crisóstomo), além da tradução dominicana inglesa da Suma. As sínteses portuguesas são novas e próprias, não traduções atribuídas a edições portuguesas desses autores. Não afirmamos ter consultado diretamente monografias citadas por dicionários colaborativos.

A ampliação medieval inclui Beda pela imagem da PL 91, col. 13; Isidoro, Alcuíno e Comestor por transcrições latinas identificadas; Glossa e Lira por edição eletrônica de Martin Morard em Gloss-e. As frases francesas medievais vêm da transcrição de Berger 1884, com pp. 100, 101 e 121 conferidas visualmente, não dos manuscritos. As Cantigas 172 e 307 são alusões devocionais em grafia editorial moderna de Andrew Casson, não traduções de Gênesis nem transcrições diplomáticas. A filiação da Bíblia de Lamego a Comestor é apoiada pela ficha do museu, mas nenhuma abertura portuguesa antiga foi reconstruída. As citações catalã BCI, galega e romena são modernas; suas revisões impressas exatas não foram certificadas. Notícias secundárias de tradições antigas não retrodatam essas frases.

As versões modernas continuam restritas a citações breves de Gn 1,1 e paráfrases para estudo, com atribuição. A citação já existente de Matos Soares foi reutilizada sem ampliar o corpus público nem certificar a edição local como impresso de 1932. Não há parecer jurídico nem autorização inferida para redistribuir traduções integrais. As fontes bibliográficas específicas do adendo não validam retroativamente todas as etimologias preliminares das lições anteriores.

## Flexões de Gn 1,1: contagem no corpus e limites

`data/adendos/genesis-1-1-flexoes.json` registra os inventários morfológicos, explicações próprias, exemplos e exclusões por ocorrência. `LatineLege.Build.Flexions` gera a contagem dos 73 arquivos sem alterá-los e sem redefinir os grupos provisórios dos índices; `FlexionsRender` gera HTML/Markdown. O JSON gerado conserva o hash de cada livro, grafias exatas e subtotais; o relatório é `FLEXOES-GN-1-1.md`.

As 40 formas de referência atestadas não equivalem a 40 casos ou tempos sintaticamente desambiguados. Formas sincréticas contam uma vez; -que é conjunção, não terminação flexional. Todos os 15 creáta foram revistos em contexto, assim como os 15 príncipi de princeps, os seis creator e os 40 tokens nas três formas de creatura homógrafas de formas verbais teóricas. Os inventários de referência se apoiam nas tabelas latinas dos verbetes Wiktionary já recebidos na pesquisa etimológica, relidos em cache, e em Lewis & Short; isso não é uma nova consulta HTTP nem leitura direta dos livros que esses verbetes citam.

O corpus contém 479 tokens dentro de colchetes, incluindo notas editoriais, títulos e o prólogo de Eclesiástico. As contagens integrais conservam esses trechos; a nova camada mostra a parcela selecionada dentro/fora deles, sem chamar todo conteúdo entre colchetes de não bíblico nem apresentar o restante como edição crítica. Uma das 24 ocorrências de princípium vem da nota de Est 11,2. Essa distinção não altera retrospectivamente os números dos índices gráficos existentes.

## Etimologia contextual de Gn 1,1–2

As duas bibliotecas incluem análises editoriais das 25 posições, com 18 lemas compartilhados. Formação latina, flexão, história semântica, transmissão moderna e leitura espiritual são camadas distintas: principium pertence à família de princeps/primeiro; no Filho é interpretação cristológica com limite expresso em Jerônimo, não etimologia nem redação hebraica literal.

A pesquisa utilizou 91 fontes e registrou 126 tentativas separadamente da pesquisa de traduções/comentários. Foram lidas seções pertinentes de Lewis & Short em Alatius, TLFi via CNRTL, Wiktionary e Jerônimo em transcrição digital. Obras especializadas apenas citadas por esses verbetes não são apresentadas como consultas diretas. Páginas Priberam/Logeion sem o verbete pretendido, mensagens de ausência de conteúdo e bloqueios Etymonline não serviram de evidência. Os dados guardam URLs, datas e hashes, não cópias integrais dos dicionários. Veja [relatório e limites](ETIMOLOGIA-GN-1-1-2.md).

## Dossiês de Gn 1,1 e núcleo Haskell

A pesquisa documental em `data/etymology/genesis-1-1.json` reúne sete dossiês, 100 evidências, 66 recursos/URLs deduplicados e 27 ocorrências selecionadas. Os 112 registros da auditoria distinguem 92 tentativas HTTP novas de 20 registros locais/de cache/controle; não são 112 fontes independentes nem novas atestações. A API Dicionário Aberto não foi confundida com fac-símile ou edição antiga identificada. Quatro caches Priberam, antes descartados, foram reavaliados como úteis nesta pesquisa após leitura dos verbetes e confirmação de seus hashes; a auditoria antiga permanece como registro histórico. Extratos latinos de cache têm hash próprio, não falsa verificação do HTML original ausente.

Foram lidas passagens de Terêncio, Lucrécio e Cícero na The Latin Library, sem certificar edição-base ou manuscritos. A abertura de Gênesis em IA `bub_gb_bPXlOFEn6NYC`, p. 1, foi examinada em imagem; 1598 é data reportada pelo catálogo, não frontispício datado conferido nem origem das palavras. O núcleo mantém notícias secundárias, papéis temporais e leituras observadas separados. Estudos apenas citados por verbetes não foram apresentados como leitura direta. Corpos integrais e respostas ficam no cache privado; apenas referências, hashes, trechos breves e paráfrases entram no projeto.

O código Haskell é ferramenta de desenvolvimento offline, sem carga no leitor e sem republicar o atlas. IDs/datas/decisões/relações têm tipos próprios; parte dos registros bibliográficos ainda é JSON sob validação. Os testes verificam integridade e comportamento, não conclusões filológicas. Não foram estabelecidas primeiras ocorrências absolutas, datas de surgimento ou rotas. Veja [pesquisa, auditoria e limites](ETIMOLOGIA-CORE-GN-1-1.md).

## Biblioteca de Gn 1,2

`data/adendos/genesis-1-2.json` contém 22 citações de tradução, 18 fichas contextuais, 13 comentários, três fichas de transmissão/comparação e dez exercícios. `genesis-1-2-consultas.json` registra 42 obtenções: 36 consultadas/utilizadas, cinco obtidas sem uso como evidência e uma resposta inadequada, todas com HTTP200. A bibliografia tem essas 36 fontes externas e a proveniência local. Os hashes foram conferidos com os corpos recebidos; não certificam qualidade filológica.

Figueiredo1885 foi conferido visualmente em Gn I,2, reunindo apenas `tré-vas` em `trévas`, sem retirar o acento; Beda foi lido em imagem da PL91 cols.15–16. Basílio e Agostinho foram consultados em traduções inglesas identificadas, Tomás na tradução dominicana e outros autores em latim digital. As sínteses portuguesas são próprias. A página distingue `erant` / ausência de verbo expresso, `ferebátur` / `superferebatur`, a escolha de vento poderoso na NABRE e no galego, e a exegese judaica de Rashi da leitura trinitária cristã. Nenhuma redação portuguesa medieval ou alusão específica das Cantigas a Gn1,2 foi inventada.

As versões modernas são citadas apenas neste versículo e com atribuição; a breve citação de Matos Soares é a da lição já existente. Não se publicou seu corpus integral nem se certificaram edições locais ainda não identificadas. A implementação não altera o corpus, as anotações das lições ou o jogo experimental. Veja [relatório de consulta e limites](BIBLIOTECA-GN-1-2.md).

## Biblioteca de Gn1,3

A biblioteca em `data/adendos/genesis-1-3.json` reúne 22 traduções breves, oito posições, 13 comentários, três fichas de transmissão e dez exercícios. Há 36 fontes textuais/bibliográficas, incluindo a proveniência local; sua auditoria distingue 14 novas obtenções HTTP (13 usadas e uma resposta vazia descartada) de 22 releituras de cache com hashes verificados. Releituras não são novas obtenções nem testemunhos independentes. A resposta de Rashi1,3 não forneceu comentário; a ficha judaica efetivamente utilizada é de Ramban, na tradução inglesa Chavel1971–1976, com notas separadas do texto do autor.

Figueiredo1885 em GnI,3 e BedaPL91 cols.16–17 foram examinados visualmente; outros loci e traduções consultadas estão identificados no [relatório](BIBLIOTECA-GN-1-3.md). A breve citação de Matos Soares é a já existente na lição, não ampliação de seu corpus público. `genesis-1-3-etimologias*.json` acrescenta quatro análises e 17 fontes lexicográficas auditadas, reutilizando deus/et/sum da base anterior. A origem antiga conjectural de facio e a glosa medieval lux a luendo não são certificadas como etimologia moderna. Corpus, índices e lições anteriores permanecem intactos; revisão filológica externa continua pendente.

## Padrões gramaticais em Estatísticas

`data/gramatica-contextual.json` registra a revisão manual por posição dos 538 tokens de Gn1,1–31: seleção de 170 substantivos com caso decidido, três substantivos com dativo/ablativo pendente sob dominámini, 98 construções com tempo decidido e três ait com tempo pendente (presente histórico/perfeito). Não é anotação completa de todas as classes; há 101 exclusões posicionais de adjetivos, pronomes, formas não finitas e usos limítrofes. Os 29 lemas contextuais são independentes do inventário global, preservado em 175 grafias de 13 verbos. Mantêm-se três exemplos externos de casos e paradigmas; as sete lições não foram ampliadas. Os módulos Haskell `Grammar`/`GrammarRender` geram os mapas e as contagens sem alterar corpus, índices ou lições. Os antigos geradores Python de flexões/gramática foram removidos após comparação integral de JSON e HTML. A auditoria e suas datas não foram reescritas por esta migração; referências locais em `sources.reused` têm existência conferida, não são silenciosamente relidas ou usadas como fonte dos cálculos. Distingue finais gráficos integrais de casos/tempos contextuais e de perfis verbais compatíveis. Não há censo morfossintático integral nem ranking certificado de todos os verbos da Bíblia. Construções com auxiliar contam uma vez; sincretismos não duplicam contagens; ambiguidades não são decididas por grafia.

`data/gramatica-fontes.json` preserva os 14 registros originais: 11 corpos efetivamente utilizados (nove páginas de Allen & Greenough/Dickinson College Commentaries e duas imagens de tabelas, examinadas visualmente na pesquisa original), uma página de categoria obtida sem uso e duas falhas404. A ampliação acrescenta oito releituras locais de Lewis & Short em Alatius (cetus, reptilis, volatilis, animans/animo II.b, dominor, vescor, praesum, multiplico), cujos bytes haviam sido obtidos pelo agente principal, e duas novas obtenções efetivamente lidas (aio e volucris): 24 registros no total, não 24 novas requisições. Os registros novos identificam seção, propósito, data de obtenção distinta da leitura, SHA-256 do corpo recebido e do texto extraído. Os hashes dos dez corpos foram conferidos. Não se executaram materializadores editoriais históricos nem se reutilizaram verbetes sem leitura. São referência de gramática, não fonte para frequências bíblicas. Bibliotecas, etimologias, inventários e lições locais foram relidos sem novas requisições. Não são alegadas consultas a PDFs ou livros apenas vinculados. Os resumos portugueses são próprios; não se publicam os corpos integrais recebidos. Os 479 tokens entre colchetes são preservados e os subconjuntos declarados; o restante não é edição crítica depurada. Veja [método, cobertura e limites](GRAMATICA-ESTATISTICAS.md).

## Atlas etimológico e cartografia — experimento retirado

**Atlas retirado a pedido do usuário.** O modelo misturava estados modernos, atestações, janelas editoriais e eventos num único eixo operacional de anos; suas ressalvas textuais não impediam inferências históricas falsas. A descrição abaixo é registro do que foi produzido, não validação. Página, recursos de execução, dados e cartografia do atlas ficam fora da publicação; acervo preservado no Git para auditoria.

O protótipo reunia quatro famílias e 33 registros lexicais de Gn 1,2–3. Havia rótulos para diferentes tipos de datas, mas a filtragem por um único ano não respeitava essa distinção: comparações modernas pareciam surgir em 2026 e anos editoriais viravam marcos históricos. A associação visual do corpus clementino a Belém/c. 400 também induzia uma proveniência não demonstrada. As coordenadas das línguas eram referências editoriais aproximadas, não locais documentados das ocorrências. Raízes reconstruídas não receberam coordenadas, mas essa cautela não corrigia os outros problemas.

`data/atlas-fontes.json` distingue12 novas obtenções HTTP (dez utilizadas, duas sem uso) de24 releituras de cache com hashes verificados;34 fontes utilizadas. Foram consultadas seções pertinentes, não livros/edições/manuscritos meramente citados por verbetes. A carta71 de Agostinho foi lida em tradução inglesa:403 data a carta, não fixa o episódio de Oea. Natural Earth fornece o fundo físico em domínio público, com corpo/hash/termos registrados em `data/cartografia/README.md`. Não se publicam corpos integrais dos dicionários. A revisão dos dados e a proposta de novo modelo estão no acervo Git, em `pesquisa/atlas-revisao/`; não há novo atlas publicado ou aprovado.

## Material de contexto

De `jgabc/estudo-latim`, foram selecionados README, levantamento etimológico, baralho, etimologias e origens. Estão em `contexto/estudo-latim/`; são um retrato de referência, não módulos executados nesta página. A raiz do projeto de origem contém Unlicense. Isso não foi tratado como liberação de direitos de terceiros sobre traduções citadas. As notas não constituem uma edição integral da Bíblia portuguesa.

Do Missale: `translation-prompt.md` e `commentary-prompt.md`, em `contexto/missale/`. Os prompts orientaram a nova skill, mas têm exemplos inconsistentes; as instruções novas prevalecem. A skill de etimologia e suas referências foram trazidas da instalação pessoal do responsável pelo projeto. As outras duas skills foram preparadas para o Latine Lege.

Não foram copiados históricos de sessão, estado pessoal de revisão, credenciais, configurações privadas ou dependências. Nenhuma licença geral para código e notas novas foi escolhida; visibilidade pública não equivale a autorização irrestrita de reutilização.

## Conteúdo novo e revisão

O alinhamento, as explicações e as perguntas são material didático próprio, mantido em `data/licoes/*.json` e usado pelo leitor e pela versão estática. A migração preservou os cinco apoios anteriores; Gn 1,6–7 foram conferidos nos corpora latino e português locais. A citação de Gn 1,7 conserva a vírgula de “por baixo, das águas” tal como no arquivo de referência, separada da leitura própria. Os arquivos derivados de navegação em `assets/books/` preservam o texto latino original, sem alterar os 73 arquivos de referência. As explicações etimológicas são editoriais preliminares. Os seguintes links são sugestões para revisão, não fontes externas já consultadas para validar cada afirmação:

- Logeion: https://logeion.uchicago.edu/principium, https://logeion.uchicago.edu/creo, https://logeion.uchicago.edu/caelum, https://logeion.uchicago.edu/terra.
- Priberam: https://dicionario.priberam.org/princípio, https://dicionario.priberam.org/criar, https://dicionario.priberam.org/céu, https://dicionario.priberam.org/terra.

Os testes demonstram correspondência com o corpus latino e a citação portuguesa previamente conferida, não certificação filológica. Foram feitos testes de navegador com viewport móvel, mas não uma avaliação em aparelho físico ou com leitor de tela. Permanecem pendentes revisão linguística externa, escolha de licença, identificação mais precisa das edições e avaliação de acessibilidade por leitores reais.
