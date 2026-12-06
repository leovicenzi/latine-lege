# Procedência e notas editoriais

## Corpus público: Vulgata

Os 73 arquivos em `corpus/vulgate/*.txt` foram copiados sem alterações de `jgabc/vulgate/*.txt` (projeto de origem: https://github.com/bbloomf/jgabc). O texto histórico da Vulgata Clementina está em domínio público. A edição exata que deu origem à transcrição ainda deve ser identificada.

Cada linha tem capítulo, versículo e texto separados por tabulação. Os nomes dos livros seguem o projeto de origem. `corpus-manifest.json` registra SHA-256 e tamanho de cada arquivo. A integridade digital não comprova ausência de erros de transcrição.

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

## Material de contexto

De `jgabc/estudo-latim`, foram selecionados README, levantamento etimológico, baralho, etimologias e origens. Estão em `contexto/estudo-latim/`; são um retrato de referência, não módulos executados nesta página. A raiz do projeto de origem contém Unlicense. Isso não foi tratado como liberação de direitos de terceiros sobre traduções citadas. As notas não constituem uma edição integral da Bíblia portuguesa.

Do Missale: `translation-prompt.md` e `commentary-prompt.md`, em `contexto/missale/`. Os prompts orientaram a nova skill, mas têm exemplos inconsistentes; as instruções novas prevalecem. A skill de etimologia e suas referências foram trazidas da instalação pessoal do responsável pelo projeto. As outras duas skills foram preparadas para o Latine Lege.

Não foram copiados históricos de sessão, estado pessoal de revisão, credenciais, configurações privadas ou dependências. Nenhuma licença geral para código e notas novas foi escolhida; visibilidade pública não equivale a autorização irrestrita de reutilização.

## Conteúdo novo e revisão

O alinhamento, as explicações e as perguntas são material didático próprio, mantido em `data/licoes/*.json` e usado pelo leitor e pela versão estática. A migração preservou os cinco apoios anteriores; Gn 1,6–7 foram conferidos nos corpora latino e português locais. A citação de Gn 1,7 conserva a vírgula de “por baixo, das águas” tal como no arquivo de referência, separada da leitura própria. Os arquivos derivados de navegação em `assets/books/` preservam o texto latino original, sem alterar os 73 arquivos de referência. As explicações etimológicas são editoriais preliminares. Os seguintes links são sugestões para revisão, não fontes externas já consultadas para validar cada afirmação:

- Logeion: https://logeion.uchicago.edu/principium, https://logeion.uchicago.edu/creo, https://logeion.uchicago.edu/caelum, https://logeion.uchicago.edu/terra.
- Priberam: https://dicionario.priberam.org/princípio, https://dicionario.priberam.org/criar, https://dicionario.priberam.org/céu, https://dicionario.priberam.org/terra.

Os testes demonstram correspondência com o corpus latino e a citação portuguesa previamente conferida, não certificação filológica. Foram feitos testes de navegador com viewport móvel, mas não uma avaliação em aparelho físico ou com leitor de tela. Permanecem pendentes revisão linguística externa, escolha de licença, identificação mais precisa das edições e avaliação de acessibilidade por leitores reais.
