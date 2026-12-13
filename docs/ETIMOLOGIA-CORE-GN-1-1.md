# Gn 1,1: dossiês de evidências e núcleo Haskell

## Estado e escopo

Primeira implementação do núcleo de pesquisa, **não um novo atlas**, não uma substituição do leitor e não um censo de toda a história do latim. A proposta TypeScript anterior foi removida da árvore de trabalho e permanece recuperável no histórico Git; o código ativo desta etapa está em `core/`.

> In princípio creávit Deus cælum, et terram.

As sete posições são preservadas literalmente, inclusive caixa, acentos, ligatura e pontuação. No contexto, Deus é sujeito de creávit; céu e terra são o criado; In princípio situa a ação; et coordena os dois termos. Essas explicações são próprias, não citações atribuídas a Matos Soares.

### Arquivos principais

- `documental/etymology/genesis-1-1.json`: entrada curada canônica, com alegações editoriais (não fonte primária por estar em `documental/`), com fontes, evidências, ocorrências, atribuições, relações, notícias secundárias e lacunas. **Não é saída do gerador do leitor.**
- `documental/etymology/genesis-1-1-consultas.json`: origem da auditoria pública, incluindo falhas e materiais sem uso.
- As URLs anteriores `data/etymology/...` são cópias exatas reconstruídas por `sh scripts/construir_haskell.sh resources` ou `sync`, não entradas para editar. A mudança física preserva bytes, referências históricas, hashes, `readState` e `readAt`, sem nova pesquisa.
- `core/SCHEMA.md`: contrato de intercâmbio v1.
- `core/src/LatineLege/{Types,JSON,Validation,Query}.hs`: tipos, importação, validação e consultas puras.
- `core/app/Main.hs`: CLI offline.
- `pesquisa/etimologia-gn-1-1/IN-PRINCIPIUM-CREO.md` e `DEUS-CAELUM-ET-TERRA.md`: análises documentais extensas, com IDs resolvíveis no JSON canônico.
- `scripts/verificar_etimologia_core.py`: conferência dos bytes e posições do corpus, sem duplicar as consultas de domínio Haskell.

## O que foi efetivamente pesquisado

| Palavra local | Resultados relevantes | Limites preservados |
|---|---|---|
| **In** | Uso temporal; in principio lido em Terêncio, Hecyra; origem de em; inglês in por ramo germânico, não empréstimo latino | Reconstrução remota é secundária; nem todo prefixo in- pertence à mesma história |
| **princípio** | Família de princeps/princip-; usos de prioridade, começo e princípios constitutivos em Lucrécio; distinção -ceps/-cipis versus -ceps/-cipitis; francês principe por empréstimo | Não significa Filho por etimologia; quantidade vocálica e via específica de princípio português não foram arbitradas por fontes indiretas |
| **creávit** | Produzir, gerar, eleger e criar em contextos diferentes; creet/creari diretamente lidos em Lucrécio; contraste com credidi em Terêncio; espanhol criar herdado versus crear culto segundo a fonte | Raiz remota de creo não resolvida; italiano creare tem alternativa de transmissão; o verbo isolado não codifica toda a doutrina de criação do nada |
| **Deus** | deorum diretamente lido em Cícero; sentidos e referentes; relações românicas; deity e God com transmissões distintas; comparação remota atribuída ao AHD | Não se examinou inscrição deivos; etimologia não demonstra identidade entre referentes religiosos |
| **cælum,** | caeli e caelum diretamente lidos em Lucrécio; céu versus o homônimo cinzel e o verbo de gravar; céu/ciel/cielo com apoios identificados | Pré-história de caelum discutida; não se certificam whole/holy nem se normaliza a citação silenciosamente |
| **et** | Coordenação local; ocorrência em Lucrécio; conjunção portuguesa e separada da letra/prefixo nos dicionários; y/e espanhol, et francês, e/ed italiano | -que não é flexão de et; datas francesas referidas não são manuscritos examinados |
| **terram.** | terras em Lucrécio; solo, região e âmbito terrestre; diferença lexical de humus; earth versus comparação remota com thirst | A família histórica de secura não transforma toda terra bíblica em terra já seca; confirmação francesa independente de terre ficou pendente |

### Textos antigos lidos diretamente

- **Terêncio, Hecyra III.iii, janela 410–411:** in principio e, na linha anterior, credidi. A locução tem contexto matrimonial, não cosmológico.
- **Lucrécio, De rerum natura I:** caeli/terras (1,2–3), caelum (1,9), et (janela 1,14–16), creet (numeração visível 1,56), princeps (1,94), principium (1,149–150), creari (1,156–158), principiis (1,198).
- **Cícero, De natura deorum 1,1:** de natura deorum, no contexto da investigação sobre os deuses.

Foram abertas e lidas as transcrições da **The Latin Library**, não apenas as citações desses textos em dicionários. As páginas consultadas não identificam suficientemente a edição-base e o manuscrito. **Não alegamos leitura de manuscritos antigos nem datamos suas grafias pela época do autor.**

Há divergências concretas: deslocamento de blocos e numeração peculiar na página de Lucrécio; omnis na transcrição versus omnes no léxico para a passagem de creet. Foram conservadas, não harmonizadas como se houvesse uma edição crítica certificada.

### Um impresso conferido em imagem

Foi lida visualmente a abertura de Gênesis, p. 1, coluna esquerda, no exemplar IA **bub_gb_bPXlOFEn6NYC**, digitalização associada à National Central Library of Rome. A leitura linearizada é:

> IN PRINCIPIO creauit Deus cælum,& terram.

Fonte verificável: `https://archive.org/download/bub_gb_bPXlOFEn6NYC/page/n36.jpg`.

Reuniram-se declaradamente a capitular I ao N e a quebra tipográfica ter-/ram; a disposição em linhas não foi reproduzida diplomaticamente. **creauit, caixa alta e & foram mantidos.** A atribuição lexical do sinal & nesta passagem não cria uma regra automática para substituir símbolos ou remover enclíticas em todo o corpus.

O catálogo informa **1598**, mas o frontispício datado não foi localizado/conferido. Portanto:

- a leitura da passagem é direta, por imagem;
- a data/identificação da edição é notícia de catálogo;
- o testemunho do corpus local continua sem edição-base identificada;
- nenhuma data é transferida para a origem dos lexemas.

Os sete registros de data reportada têm papel **edition_publication**, não work_composition nem witness_production. No eixo de testemunhos, continuam sem data material estabelecida. O núcleo não fabrica essa data para tornar a consulta mais atraente.

## Dicionários: aproveitamento e revisão crítica

Foram consultadas seções de **Lewis & Short em Alatius**, **TLFi/ATILF via CNRTL**, **Treccani**, **American Heritage Dictionary e seu Appendix de raízes**, **Priberam**, **Dicionário Aberto** e verbetes colaborativos pertinentes.

Dicionários são fontes para suas análises e notícias: ler o verbete não significa ter lido os manuscritos, poemas ou estudos citados por ele. De Vaan, Kroonen, Weiss, FEW e outras obras meramente referidas **não se tornaram consultas diretas por aparecerem na bibliografia de uma página**.

A API Dicionário Aberto forneceu os registros lexicográficos portugueses, mas não um frontispício, exemplar ou página que certifique uma edição específica de Figueiredo. A documentação do serviço menciona modernização ortográfica. Datas de revisão digital, como 2011, não são datas dos vocábulos ou do impresso original.

**Correção de avaliação anterior:** quatro corpos Priberam em cache — Deus, céu, terra e a conjunção e — têm os hashes históricos confirmados e contêm a linha Origem pertinente. Nesta pesquisa foram reavaliados como utilizáveis, ao contrário do descarte anterior. A auditoria antiga não foi alterada silenciosamente; a reavaliação está registrada na nova. Para e foi necessário distinguir a conjunção da letra e do prefixo.

Para espanhol, os endpoints institucionais tentados responderam 403; algumas conclusões continuam apoiadas em mediação colaborativa. O endpoint francês terre não forneceu conteúdo etimológico apropriado nesta rodada. Essas lacunas aparecem nos dossiês; não se preencheram tabelas de cinco línguas com relações inventadas.

## Organização da evidência

O dossiê contém:

- **sete dossiês contextuais**, correspondentes às sete posições;
- **100 itens de evidência**, com trecho breve, locus, proposição apoiada e limites;
- **66 recursos bibliográficos/URLs deduplicados**, não 66 publicações independentes;
- **69 registros de consulta utilizados** pelo núcleo, distinguindo novo HTTP, cache e material local;
- **27 ocorrências selecionadas**: sete locais, sete no impresso e 13 em transcrições antigas;
- **31 lexemas**, incluindo comparações e contrastes, não um inventário global de lemas;
- **25 relações explicitamente tipadas**, com status e sustentação;
- **nove notícias secundárias**: sete sobre a data reportada da edição e duas formas francesas referidas pelo TLFi;
- **14 lacunas de pesquisa**.

As datas francesas são atribuídas aos lexemas franceses, **não ao ancestral latino**. Fim do XII permanece período qualificado; c. 1119 permanece aproximação. O papel bibliográfico dessas datas permanece não resolvido até exame adicional. Nenhum ano editorial ou tolerância estatística foi inventado.

Não se forçou herança/empréstimo quando a fonte só registra “do latim”. A origem parcial continua em nota apoiada e a lacuna continua aberta. Inversamente, criar/crer e princípio/príncipe não foram reunidos só por aparência. Comparações remotas são alegações atribuídas às fontes, não ocorrências observadas nem rotas geográficas.

### Auditoria completa

A auditoria tem **112 registros**: **92 tentativas HTTP novas e 20 registros locais/de cache/controle**. Os lotes de pesquisa têm 54 e 48 registros; a conferência de fac-símile/descoberta e a leitura local de integração acrescentam dez. Esses números não representam novas atestações ou fontes independentes.

Resultados dos registros: **69 utilizados, 20 falhas, nove inadequados/descartados, 12 examinados sem uso, um obtido sem uso e uma descoberta sem corpo conservado**. Entre as tentativas com status registrado, houve 71 respostas 200, 19 respostas 403 e uma 404. Os controles locais são distintos das releituras de cache; recusas de acesso não foram contornadas nem usadas como evidência.

Uma consulta inicial de descoberta no IA não teve corpo/hash ou instante exato conservados; está marcada assim e **não sustenta a identificação da edição**. A prova bibliográfica utilizada é uma obtenção separada do catálogo, cujo corpo/hash foi conservado.

O exame declarado (`readState`) é separado do timestamp (`readAt`). Quando o corpo foi lido mas o instante exato não foi registrado, `readAt` fica nulo: a hora de integração/revisão do registro não foi convertida em hora fictícia de leitura. Sem exame declarado, um timestamp por si só não autoriza evidência.

Hashes de extratos textuais não são apresentados como hashes do HTML original ausente. Corpos de respostas, inclusive erros, ficam no cache privado de pesquisa; o projeto publica apenas hashes, referências, trechos breves e paráfrases, sem cookies/cabeçalhos ou páginas integrais de dicionários.

## Núcleo Haskell: o que está implementado

- IDs nominais tipados, com construtor oculto.
- ADTs para datas, papéis de datação, decisões de identificação, relações e estados de revisão.
- Datas **sem instância Ord**: a cronologia parcial não vira ordenação total por conveniência.
- Dataset validado com construtor oculto; consultas não recebem entrada não validada.
- JSON com campos estritos e rejeição de chaves duplicadas, inclusive equivalentes por escape Unicode.
- Referências cruzadas, evidência não vazia, consulta efetivamente marcada como examinada e coerência fonte/consulta.
- Apenas ocorrências observadas exigem evidência de leitura direta. Estudos secundários podem sustentar legitimamente relações etimológicas, sem se disfarçar de documentos primários.
- Contagem literal e contagem por atribuição curada, com candidatos, disputas e relatos não revistos separados.
- Consulta de candidatos mais antigos, preservando sobreposição, datas imprecisas e desconhecidas.
- Separação entre eixos **testemunho**, **obra** e **notícias reportadas**; estas últimas são subdivididas por papel da data, sem um mínimo misturando publicação e composição.
- Exportação JSON determinística, sem normalizar grafias ou modificar a entrada editorial.

**Tipagem do núcleo:** a primeira versão mantinha parte dos registros como JSON validado. A migração posterior para `Document`/`Document.Codec` substituiu esses payloads por records/ADTs em toda a árvore do schema documental v1. Validação e consultas operam sobre referências nominais e records; JSON fica na borda. O `Dataset` opaco valida campos, referências e evidências antes de autorizar consultas; seu getter é função comum, sem record update externo. Construtores do DTO continuam editáveis e não constituem validação por si mesmos. Tipos não certificam fatos históricos ou o exame efetivo de uma fonte. O contrato está em `core/SCHEMA.md`.

### Executar

```sh
cd core
cabal build all
cabal test all --test-show-details=direct
sh test/cli.sh
cabal run latine-lege-core -- validate ../documental/etymology/genesis-1-1.json
cabal run latine-lege-core -- dossier ../documental/etymology/genesis-1-1.json la-principium
cabal run latine-lege-core -- counts ../documental/etymology/genesis-1-1.json la-creo
cabal run latine-lege-core -- earliest ../documental/etymology/genesis-1-1.json la-in --axis witness
cabal run latine-lege-core -- earliest ../documental/etymology/genesis-1-1.json la-in --axis reported
```

Na primeira consulta temporal acima, os testemunhos permanecem sem data estabelecida. Na segunda, 1598 aparece somente no grupo de data de publicação reportada, acompanhado de seu catálogo e limites. Não é erro ou zero de ocorrências: é uma resposta que preserva o que ainda falta conhecer.

Da raiz do projeto:

```sh
python3 scripts/verificar_etimologia_core.py
LATINE_LEGE_CORE="$(cd core && cabal list-bin exe:latine-lege-core)" \
  python3 -m unittest discover -s tests -p test_etymology_core.py -v
```

Validação local com **GHC 9.14.1 / Cabal 3.18.2**: 196 verificações no núcleo, smoke tests do executável, 112 testes Python (incluindo o binário contra os dados reais), conferência dos geradores existentes e regressões de navegador do leitor/diagramação. Testes técnicos não certificam as conclusões filológicas. Há workflow Haskell separado da publicação do site.

A implementação inicial usava GHC/Cabal/Aeson; a migração técnica posterior removeu Aeson e suas dependências transitivas. O núcleo e o construtor compartilham o parser JSON local. Com GHC instalado, `sh scripts/nucleo_haskell.sh compile|test` dispensa Cabal, índice de pacotes e downloads; o executável e as consultas continuam sem rede. O construtor de conteúdo publicado também foi migrado para Haskell, mas **o site pronto no navegador não exige GHC, Cabal ou Python**. As 236 respostas completas das consultas reais/sintéticas foram preservadas em bytes; 567 asserções do núcleo e 142 testes Python passaram após a tipagem dos registros. Esses números complementam o registro histórico de validação acima, não o transformam em nova pesquisa ou releitura das fontes. Não há backend, persistência de estudo, rede em execução ou modelos. A licença do código novo permanece pendente; o pacote usa `license: NONE`, sem escolher licença em nome do responsável.

## O que não está estabelecido

Não se determinaram primeiras ocorrências absolutas, datas de surgimento das palavras, rotas geográficas ou datas dos manuscritos subjacentes às transcrições. Não se resolveram as origens remotas controversas de creo/caelum nem se verificaram todos os intermediários românicos.

A próxima ampliação substantiva é identificar edições e testemunhos das passagens selecionadas, conferir fontes especializadas para pontos controversos e documentar ocorrências portuguesas antigas com grafia/contexto. A revisão filológica externa continua pendente. **O atlas permanece retirado.**
