# Migração Haskell — construção e cálculos ativos

## Objetivo e estado

Separar fonte textual/documental, interpretação editorial, cálculos e distribuição. Haskell importa as entradas, valida suas relações, calcula e gera material. A migração não altera o corpus, não amplia lições sem revisão e não republica o atlas.

**Já substituído:** importação dos 73 livros, catálogo, posições, contagens gráficas exatas, três índices/concordâncias, frequência global normalizada, frequência/progressão do percurso anotado, lições estáticas, inventários flexionais, cálculos/HTML gramaticais, painel independente, composição da página principal e as três bibliotecas históricas/etimológicas. **Não há mais gerador Python na construção de conteúdo publicada.** Python permanece nos testes/verificadores, na cópia de arquivos do workflow e em um exec de compatibilidade opcional. O JavaScript de interação permanece JavaScript.

Os seis geradores Python de índices, frequência, flexões, gramática, bibliotecas e etimologias foram removidos, não arquivados como implementações ativas paralelas. A composição principal foi substituída por `Reader`; `scripts/construir.py` só faz exec do comando Haskell para compatibilidade, não é necessário para construir. As antigas pontes saíram de `scripts/`: são adaptadores exclusivos de testes em `tests/{build,material,site}_adapter.py`, sem duplicar cálculos ou templates. O renderizador duplicado das lições estáticas também saiu. `scripts/legacy_text.py` foi retirado; seus auxiliares sobreviveram somente em `tests/text_oracle.py`, como comparação independente, nunca importados pela construção.

## Camadas e fluxo

```text
corpus/vulgate/*.txt            editorial/projeto.json
    transcrição                editorial/livros.tsv
                               editorial/leituras.json
                               editorial/licoes/*.json
                               editorial/familias.json
                               editorial/gramatica-contextual.json
                               editorial/adendos/*.json
                               documental/gramatica-fontes.json
                               documental/adendos/*.json
              \                   /
               importação/validação Haskell
                            |
                corpus e anotações tipados
                            |
            Unicode fixo / índices / frequências
                            |
                       dist/haskell/
             calculados + JS/JSON + lições/log
                            |
                paridade, manifesto e whitelist
                            |
                  integração no site do Pages
```

Lições/anotações foram **movidas**, sem alteração de bytes, de `data/licoes/` e `data/leituras.json` para `editorial/`. O catálogo TSV conserva ordem/títulos anteriores; as constantes duplicadas `ORDER`/`TITLES` saíram do gerador Python. Os 73 textos permanecem intocados e qualificados como `digital_transcription`, não autógrafos. As entradas restantes foram separadas fisicamente na etapa descrita abaixo; `data/` agora contém somente distribuição reconstruível, não arquivos para edição. Veja [as camadas](../editorial/README.md).

JS/CSS/templates são fontes de apresentação, não evidência linguística. O construtor copia o CSS existente. O usuário do site não precisa de GHC, Python, pacotes ou rede adicional.

## Código

Biblioteca interna `static-build`, em `core/build-src/LatineLege/Build/`:

| Módulo | Função |
|---|---|
| `Corpus` | TSV, grafias exatas, endereços 1-based, colchetes, frequências e primeiras ocorrências |
| `Editorial` | Records de projeto, lições, glosas, perguntas e anotações; validação cruzada |
| `Unicode` | Lowercase completo padrão, NFD, remoção somente de Mn e expansão de ligaturas |
| `UnicodeTables` | **Dados gerados** da versão Unicode 15.0.0, com procedência/licença |
| `Indices` | Três partições, IDs de primeira aparição, concordâncias, histogramas e frequência global |
| `Frequency` | Rankings anotados, reencontros internos/anteriores, progressão e log |
| `JSON` | Reexport do parser/encoder local único em `core/json-src/LatineLege/JSON/Value.hs`, compartilhado com o núcleo documental, sem normalização de citações |
| `Hash` | SHA-256 local sobre bytes, para manifestos |
| `Render` | Catálogo, payloads dos livros, relatório exato e lições HTML |
| `Flexions` / `Grammar` | Inventários, exclusões, casos/tempos decididos ou pendentes, finais gráficos e perfis parciais; sem inferência morfológica |
| `FlexionsRender` / `GrammarRender` / `RenderSupport` | HTML/Markdown, URLs UTF-8, mapas e decimais reproduzíveis; ausência não é zero |
| `Reader` | Leitor/apoio inicial, bootstrap tipado, log e versionamento de assets frescos |
| `Library` / `Etymology` | Validação e renderização das três bibliotecas existentes; cronologia editorial explícita e auditorias preservadas |
| `Inputs` / `Materials` / `Site` | IO estrito compartilhado, entradas declaradas, materiais calculados/renderizados e comandos de diagnóstico |
| `Pipeline` | Manifesto, verificação, exportação, planejamento e escrita |

`core/build-app/Main.hs` fornece `latine-lege-build`. Cálculos são puros; IO fica na borda. Tipos/datas/relações do núcleo documental anterior permanecem em `core/src/`, isolados deste construtor.

## Unicode: contrato explícito, não aproximação

A política analítica está fixada em **Unicode 15.0.0**, equivalente ao lowercase padrão de Python 3.12, não casefold. Inclui expansão de İ e sigma final contextual. O índice 2 aplica **somente minúsculas**: não retira acentos, expande ligaturas ou unifica sequências Unicode.

A normalização separada aplica lowercase → NFD → remoção **somente da categoria Mn** → æ/œ para ae/oe. Mc/Me são preservados; não há NFKD, aproximação por `Char.toLower`, troca i/j ou u/v, stemming ou lematização. A extração de palavras preserva o contrato de `[^\W\d_]+` após normalização, incluindo números não decimais Nl/No. Os algarismos decimais Nd são excluídos. No corpus atual essas distinções não alteram qualquer resultado anterior.

A citação/superfície original nunca passa por essa normalização. Caracteres não atribuídos no Unicode 15 ficam idênticos e não são palavras; surrogates isolados não são valores escalares aceitos pela API Text. [Contrato, fontes, testes e reprodução completos](unicode/README.md).

## Materiais e proveniência dos cálculos

O bloco opcional tipado `analyses` de `editorial/projeto.json` declara quatro entradas: inventário flexional, bibliografia etimológica, anotações gramaticais e auditoria das fontes gramaticais. Só aceita entradas nos namespaces `editorial/` e `documental/`, conforme o papel declarado; `data/`, `arquivo/` e resultados em `dist/` não podem se passar por entradas analíticas/de publicação, nem por aliases simbólicos. O build de fontes não lê os antigos espelhos de `data/`. O corpus e o catálogo textual permanecem a fonte dos tokens, endereços e hashes. A gramática recebe o inventário flexional **recém-calculado**, não o relatório persistido em disco.

Projetos parciais podem omitir `analyses`: o export retorna `materials:null`, sem alegações gramaticais nem zeros inventados. A configuração de produção contém o bloco e os testes/Pages exigem os materiais correspondentes. Não se publicou um projeto parcial como se fosse o site completo.

A verificação de `sources.reused` só comprova existência de caminhos confinados ao projeto. Não lê os corpos nem inventa releituras/data de exame. `reference_checks` fica separado de `inputs` no manifesto: em particular, `docs/FLEXOES-GN-1-1.md` não é fonte dos cálculos que o geram. Auditorias históricas e seus timestamps foram preservados.

Casos, tempos, declinações, número e decisões pendentes possuem tipos/somas próprios no motor; explicações editoriais não são recomputadas por terminações. HTML e JSON foram comparados integralmente com as saídas anteriores. Valores de mapas usam potências inteiras; casas decimais de apresentação usam arredondamento racional determinístico, sem libm. Isso não cria um censo morfossintático global.

## Composição, publicação e sincronização

O bloco opcional `publication` declara o template do leitor, as três bibliotecas, a base etimológica e as ampliações medieval/etimológica com seus próprios dados/fontes/auditorias. Exige `analyses` calculado na mesma execução. Projetos parciais sem esse bloco retornam `publication:null`; não podem sincronizar uma raiz como se fosse o site completo.

`Reader`, `Library` e `Etymology` são renderizadores puros mantidos em Haskell, com records e funções nomeadas, sem intérprete de expressões Python. `Site` lê fontes UTF-8 confinadas às camadas apropriadas. Uma saída calculada ou um template gerado não pode se passar por fonte via alias. Repetições de entradas/saídas só são coalescidas se bytes e papéis concordarem; divergências falham antes de escrever.

A composição preserva a ordem explícita dos marcos e das inserções, sem ordenar datas imprecisas nem fazer delas primeiras atestações. IDs/fontes/fragmentos/citações breves/auditorias são verificados conforme os contratos anteriores. Isso não confirma remotamente corpos citados nem inventa novas consultas ou datas de exame.

Os assets são restritos ao runtime atual: atlas e Jornada continuam retirados. Hashes de JS gerado vêm do plano fresco, nunca do arquivo antigo na raiz. Assets autorais são copiados sem alteração. As três bibliotecas e os três fragmentos etimológicos são idênticos em bytes. No leitor, o único desvio autorizado é a ordem das chaves do JSON embutido: todo o payload é comparado semanticamente, preservando arrays, e cada byte fora desse script é igual. JSONs e payloads locais agora usam a mesma serialização compacta/ordenada publicada pelo Haskell; a ordem de capítulos vem do catálogo, não das chaves de um objeto JSON.

`sync`/`sync-check` operam na raiz **somente** sobre rotas geradas conhecidas, incluindo as cópias públicas declaradas. Não escrevem corpus, editorial, documental, arquivo, templates, assets autorais ou manifesto sobre fontes. Preflight de todo o conjunto recusa arquivos/diretórios com aliases e temporários existentes antes da primeira escrita. `sync-check` não cria diretórios, não muda bytes ou mtimes. As limitações de rename por arquivo e de concorrência maliciosa continuam valendo; não é sandbox ou transação de diretório.

Um teste integra um projeto completo contendo apenas as entradas declaradas e referências de existência, sem scripts: o binário sincroniza com `PATH` vazio. Todos os bytes/mtimes das entradas permanecem iguais; uma pasta de saída aliased ao corpus é recusada antes de qualquer arquivo gerado. O Pages testa as páginas do plano e as publica por whitelist/SHA-256. A montagem dos demais arquivos documentais e da pesquisa ainda é empacotamento separado, não geração por Python.

## Dependências e direitos

O novo construtor utiliza somente os pacotes fornecidos com GHC: **base, text, containers, bytestring, directory, filepath**. Não usa Aeson, biblioteca Unicode adicional, shell de hash, Python, Cabal, backend ou rede na execução. O script oculta todos os outros pacotes e o package DB do usuário. Instalar o próprio GHC no desenvolvimento/CI pode exigir rede.

JSON aceita até 128 níveis de containers, verifica entrada completa, escapes/surrogates e chaves decodificadas duplicadas. O encoder pressupõe valores internos válidos; não se reivindica certificação RFC 8785. SHA-256 identifica bytes, não autentica fontes nem comprova verdade histórica; não há alegação de auditoria criptográfica. Não há quota fixa adicional de bytes de entrada.

Tabelas Unicode são dados derivados licenciados por Unicode, com avisos preservados em `docs/unicode/`. Seu regenerador também é Haskell, sem pacotes externos. O Python nessa pasta é um **oráculo independente de teste**, não gerador nem dependência do construtor. Não se escolheu uma licença geral pelo responsável: o Cabal continua `license: NONE`.

### Núcleo documental sem Aeson

O núcleo em `core/src/` agora usa o **mesmo parser/encoder local**, movido para `core/json-src/LatineLege/JSON/Value.hs`. `Build.JSON` apenas o reexporta: não há cópia nem segundo parser mantido. A biblioteca Cabal interna `json` serve aos dois componentes sem tornar consultas documentais dependentes da orquestração do site.

Aeson e seus pacotes transitivos saíram das dependências e do freeze. `core/cabal.project` e seu freeze desabilitam repositórios externos; Cabal é opcional. `scripts/nucleo_haskell.sh compile|test` compila somente com **base, text, containers, bytestring e time**, ocultando outros pacotes e o package DB do usuário, com `-Wall -Werror`. O smoke test aceita `LATINE_LEGE_CORE` sem executar Cabal.

Validadores e parsers de datas/decisões/relações retornam `Either String` diretamente; encoders/consultas constroem valores locais explícitos, sem imitação de typeclasses, operadores ou intérprete do Aeson. IDs nominais, `Dataset` opaco, evidências, consultas examinadas com timestamp desconhecido, estados disputados/candidatos e eixos obra/testemunho/notícia secundária permanecem distintos. Não houve pesquisa nova nem mudança nos dossiês.

O transporte agora exige UTF-8 e escalares válidos e o limite compartilhado de 128 containers. Números integrais em notação decimal/exponencial são interpretados exatamente, sem `Double`; o export documental os escreve como inteiros ordinários. O encoder estático continua preservando lexemas numéricos. Não se impôs teto histórico para anos positivos nem quota adicional de bytes; expoentes positivos enormes podem consumir recursos excessivos. Não é sandbox para entradas hostis.

**Verificação:** 412 asserções documentais; compilação direta somente com bibliotecas boot; Cabal offline; smoke CLI; **236 respostas completas** do conjunto real e da fixture sintética idênticas em conteúdo **e bytes** ao binário anterior (`45c43cf`): validate/summary/export/counts globais e dossier/counts/earliest padrão + três eixos para todos os lexemas dos dois conjuntos. Os 139 testes Python passaram sem skips; incluem execução com `PATH` vazio, UTF-8 inválido, chaves decodificadas duplicadas e imutabilidade de bytes/mtimes. Construção estática, paridade e sincronização permaneceram inalteradas. Nenhum conteúdo/relatório gerado precisou ser atualizado.

A revisão independente detectou uma lacuna na API pura: um `Value` construído diretamente podia ultrapassar 128 containers, ser aceito como `Dataset` e falhar ao reimportar seu próprio export. A validação agora aplica o mesmo limite compartilhado ao documento inteiro antes de validar o schema, com testes nos limites 128/129, datas profundamente aninhadas, chaves duplicadas construídas e igualdade independente da ordem de objetos/grafia numérica. A ordem dos arrays continua significativa.

A retirada do Aeson, isoladamente, **não concluía a tipagem dos payloads**. Essa etapa posterior está descrita a seguir. Naquela etapa, a separação física das entradas em `data/` continuava pendente; a etapa seguinte está registrada abaixo.

### Registros documentais tipados

`core/src/LatineLege/Document.hs` agora descreve toda a árvore do schema v1 com records explícitos: snapshot/arquivos, fontes, consultas, evidências, obras, edições, testemunhos, datações, lexemas, formas, endereços, ocorrências, identificações, relações, notícias, lacunas, notas e dossiês. Não há payload `Value` nesse modelo. IDs e referências possuem tags nominais; evidências obrigatórias usam `NonEmpty`; campos anuláveis usam `Maybe`; estados de consulta/leitura, modos de evidência, tipos de testemunho, uso e papéis cronológicos têm ADTs. Vocabulários editoriais abertos continuam texto, sem inventar categorias fechadas. Timestamps e SHA preservam a grafia exata, sem normalização para UTC ou conversão em ano histórico.

`Document.Codec` é a única autoridade dos campos dos registros. A tabela anterior de schemas foi removida; `JSON.checkShape` delega ao decodificador tipado. `JSON.Primitives` concentra escalares e somas existentes, sem duplicar parser ou domínio. `Dataset` guarda somente `Document`; sua validação usa mapas `Map (Id entidade) registro` e pattern matching nas relações/datas/decisões, não busca de campos JSON. As consultas também usam apenas records/ADTs para decidir contagens, fechamento de proveniência e fronteiras cronológicas; JSON aparece na saída, não como substrato do cálculo.

A revisão independente identificou uma falha de encapsulamento herdada: exportar um **seletor de record** permitia substituir o conteúdo de `Dataset` com record update, apesar do construtor oculto. O construtor agora é posicional e `datasetDocument` é função comum, somente de leitura. A mesma correção protege `Id`: `idText` também é função comum, impedindo alterar o texto de um ID sem passar por `mkId`. Testes de compilação rejeitam record update de `Dataset`/`Id`, coerção de `Document` para `Dataset`, consulta de documento não validado e troca/coerção de IDs de entidades diferentes. Os construtores do DTO `Document` continuam públicos/editáveis; isso não significa que seus valores já tenham referências/escalares válidos. Somente a importação validada autoriza consultas.

O contrato JSON e as respostas CLI foram preservados: **236 saídas completas idênticas em bytes** ao baseline `8cab091`. O schema tipado concordou com o anterior em **62.819 variantes**; a revisão comparou ainda **2.680 mutações CLI**, incluindo **1.936 respostas completas** de variantes aceitas, sem divergências. A suíte retida passou **567 asserções documentais e 142 testes Python sem skips**, incluindo todos os campos obrigatórios, duplicatas, roundtrips reais/sintéticos, timestamps literais e limites de profundidade. Não houve mudança no corpus, nos dossiês, nas auditorias ou nas páginas geradas, nem novas dependências.

A compatibilidade prometida é dos dados/CLI canônicos, não do `Show` derivado ou da ordem interna de objetos JSON. Uma correção estreita da API antiga ficou explícita: `lookupEntity` só atende listas com ID; dossiês e listas desconhecidas retornam `Nothing`. O antigo encontro acidental por ID vazio quando havia exatamente um dossiê não é preservado; use a consulta `dossier` ou o acesso tipado. Isso não afeta as 236 respostas CLI comparadas.

Tipos/validação não certificam filologia, exame real de documentos, autenticidade ou completude; o transporte continua sujeito às limitações de recursos descritas acima. A migração cobre o schema documental v1, não todos os JSONs editoriais do projeto.

## Separação física das entradas e cópias públicas

Esta etapa move 26 arquivos de origem sem alterar seus bytes: nove para `editorial/` (famílias, gramática contextual e conteúdo/inventários dos adendos), 12 para `documental/` (fontes, consultas, auditorias e dossiês etimológicos curados) e cinco para `arquivo/` (dois JSON do atlas, dois arquivos cartográficos e o acervo da Jornada). Dossiês em `documental/` contêm também alegações editoriais: o nome da pasta não os torna fontes primárias. Não houve pesquisa, novas datas, citações ou ampliação das lições. `readState`, `readAt`, hashes e referências históricas embutidas nos JSON permanecem literais.

| Editar/consultar como origem | Distribuição pública preservada |
|---|---|
| `editorial/familias.json`, `editorial/gramatica-contextual.json` | `data/familias.json`, `data/gramatica-contextual.json` |
| `editorial/adendos/*.json` | rotas correspondentes em `data/adendos/` |
| `documental/adendos/*.json`, `documental/gramatica-fontes.json` | rotas correspondentes em `data/` |
| `documental/etymology/*.json` | `data/etymology/*.json` |
| `arquivo/jornada/estudo-guiado.json` | somente o recurso bruto anterior `data/estudo-guiado.json`, sem runtime da Jornada |
| `arquivo/atlas/` (incluindo cartografia) | nenhuma: dados/runtime do atlas e cartografia continuam ausentes da publicação |

O campo opcional `distribution` de `editorial/projeto.json` aponta para `editorial/distribuicao.json`. Esse mapa é a autoridade das **22 cópias públicas exatas** de origens existentes, não uma autorização para publicar pastas inteiras. O plano fechado de recursos Haskell e o manifesto registram origem, destino e SHA-256; a whitelist conserva as URLs anteriores `data/...`, sem publicar os namespaces `editorial/`, `documental/` ou `arquivo/`. Essas cópias são ignoradas pelo Git, não espelhos editáveis rastreados. Os cinco JSON calculados já existentes continuam rastreados; também não são entradas.

`resources ROOT` recompõe somente essas 22 cópias. Em checkout limpo, execute-o **antes** de `sync-check`, testes de navegador e verificações de links por `file://`; `sync` completo também as recompõe. O build baseado nas origens não depende de haver cópias antigas em `data/`. As verificações de papéis/caminhos de entrada e a leitura das fontes são somente leitura; recusam `data/` e `arquivo/` como entradas ativas, inclusive aliases simbólicos. A exceção arquivada da Jornada é apenas cópia pública explicitamente autorizada, não entrada analítica.

O limite canônico abrange configuração, catálogo, anotações de leitura, diretório/arquivos de lições, diretório/arquivos do corpus e assets, além dos inventários e bibliotecas. Uma configuração com publicação mas sem distribuição pode produzir um plano parcial explícito; não autoriza `sync` nem `sync-check` da raiz. `Resource` tem construtor posicional oculto e acessores comuns, sem record update externo. Campos duplicados são recusados também em objetos construídos diretamente. Leituras repetidas de uma origem para análise e cópia precisam concordar nos bytes antes de compartilhar o papel no manifesto.

O preflight de todas as rotas antecede a primeira escrita e recusa diretório ocupando destino de arquivo, arquivo ocupando diretório-pai, aliases de pais, symlinks finais e temporários preexistentes. Não é transação de diretório nem proteção contra dispositivos/FIFOs, falhas de disco/permissão ou alterações concorrentes. As verificações de recursos não ocultam HTML ou contagens obsoletos. A montagem do Pages exige as 22 rotas e seus hashes, não faz cópia genérica de `data/` e exclui também eventual corpus privado local.

Referências históricas `sources.reused` continuam gravadas como antes. O resolvedor usa o mapa para verificar existência na nova origem, não para ler corpos citados, declarar nova consulta ou alterar auditorias. `reference_checks` e leituras efetivas de `inputs` permanecem distintos. Caminhos de metadados gerados e manifesto podem mudar; a comparação das páginas, contagens e payloads é uma verificação separada. Os resultados citados nas etapas anteriores são históricos; a verificação desta separação foi repetida: compilação/testes estritos somente com bibliotecas boot, construção/check/sync-check/paridade, Cabal offline com ambas as suítes e CLI, **567 asserções do núcleo documental**, **149 testes Python sem skips** e **12 suítes de navegador mais o modelo dos índices** passaram. Os sete testes de camadas incluem construção somente das origens com `PATH` vazio, oito classes de aliases canônicos e resolução de referência histórica sem espelho público.

Os 26 arquivos movidos foram comparados com os blobs Git de `8e9d86d` e seus hashes anteriores: bytes idênticos. Dos **100 artefatos anteriores**, 98 continuam idênticos em bytes; as únicas diferenças são o manifesto e uma instrução de autoria no Markdown flexional, agora apontando para `editorial/`. Foram acrescentadas as 22 cópias exatas. A montagem real do Pages foi exercitada localmente: exatamente 27 JSONs em `data/` (22 cópias + cinco calculados), com hashes conferidos e sem namespaces de origem, atlas/cartografia, ferramentas Unicode de desenvolvimento ou sentinelas privadas/não autorizadas. Esses testes não equivalem a publicação remota nem certificação filológica.

A revisão independente identificou e depois confirmou a correção de quatro lacunas: sincronização completa sem distribuição, aliases de entradas de leitura/catálogo/lições/corpus, colisões estruturais descobertas tarde e importação de módulo interno pelos testes Cabal. O teste empacotado usa as APIs públicas sem expor `Inputs`; há regressões retidas para os limites corrigidos.

A primeira execução desta etapa no CI Linux identificou uma diferença que os testes locais em macOS não revelaram: sob `LC_ALL=C`, a codificação de nomes de arquivos do GHC não reconhecia as ligaturas dos dez nomes de livros não ASCII, e o diagnóstico português podia falhar na própria impressão. O executável estático agora configura explicitamente UTF-8 para nomes de arquivos e stdout/stderr antes de ler argumentos. Os testes de camadas mantêm `PATH` vazio e `LC_ALL=C`, incluindo a construção integral e o diagnóstico UTF-8; não se contornou o problema trocando o locale do teste ou renomeando livros. O CLI documental e os bytes do corpus permanecem inalterados.

O plano de recursos não é ainda um empacotador integral: documentos/pesquisa continuam com montagem separada no CI. Python permanece em testes/oráculos e no empacotamento desses arquivos, nunca na geração de conteúdo. Imagens, licenças e avisos não são alterados.

## Executar

Da raiz, com GHC 9.14.1, sem Cabal/Python para gerar o conteúdo:

```sh
sh scripts/construir_haskell.sh test
sh scripts/construir_haskell.sh build
sh scripts/construir_haskell.sh check
sh scripts/construir_haskell.sh verify-legacy
sh scripts/construir_haskell.sh resources   # somente 22 cópias públicas; necessário em checkout limpo
sh scripts/construir_haskell.sh sync        # atualiza rotas geradas e cópias públicas na raiz
sh scripts/construir_haskell.sh sync-check  # verifica a raiz sem escrita
```

O script identifica a raiz pelo próprio caminho. Argumentos opcionais: `COMANDO ROOT OUTPUT`. `compile` apenas compila. Binários ficam em `core/dist-build/`, resultados em `dist/haskell/`, ambos ignorados pelo Git. Cabal também registra a biblioteca/executável por conveniência, mas não é necessário neste caminho.

```sh
core/dist-build/latine-lege-build build . dist/haskell
core/dist-build/latine-lege-build check . dist/haskell
core/dist-build/latine-lege-build verify-legacy .
core/dist-build/latine-lege-build resources . # somente cópias declaradas
core/dist-build/latine-lege-build export .   # JSON para diagnósticos/testes
core/dist-build/latine-lege-build report .   # apenas relatório/log anotado
```

`flexions ROOT` exporta inventário/HTML/Markdown frescos. `grammar ROOT` recebe `{"editorial":null}` em stdin para usar o arquivo, ou um objeto editorial de teste. Overrides recebem SHA-256 de seu JSON canônico, com `editorial_hash_scope` explícito e o hash dos bytes do arquivo-base separado; não se atribui o hash antigo a uma anotação alterada. Não se reivindica RFC 8785. `render ROOT` formata relatórios de diagnóstico sem promovê-los a anotações aceitas; a construção normal usa apenas resultados frescos.

`analyze` recebe JSON em stdin para fixtures de índices, sem escrita; `unicode` recebe uma lista JSON de strings e retorna minúsculas, normalização e palavras. Essas interfaces de desenvolvimento não são serviços HTTP nem backend.

`check` do binário não cria diretórios nem altera arquivos/mtimes. O script pode atualizar artefatos do compilador antes da verificação. `build` escreve conteúdo somente em subdiretórios de `dist/`, com preflight de rotas/symlinks, depois de validar entradas; `resources` e `sync` têm as escritas na raiz explicitamente limitadas às rotas declaradas. Cada arquivo é substituído por rename; não há transação atômica do diretório inteiro nem sandbox contra alterações concorrentes maliciosas. Arquivos desconhecidos não são apagados: a publicação copia somente a whitelist/manifesto atual.

Testes independentes podem usar Python, sem torná-lo parte da geração:

```sh
LATINE_LEGE_BUILD="$PWD/core/dist-build/latine-lege-build" \
  python3 -m unittest discover -s tests -v
```

Os adaptadores de testes usam `LATINE_LEGE_BUILD` ou compilam o binário quando ausente/desatualizado; seus caches existem apenas naquele processo. Os comandos antigos `python3 scripts/construir.py [--check]` continuam como exec opcional de `sync`/`sync-check`, sem função de cálculo/renderização. `library`/`etymology` recebem fixtures JSON em stdin, sem acesso arbitrário ao sistema de arquivos, para testar validações antigas. `artifacts ROOT` exporta o texto das rotas sincronizáveis para os testes. Não são backend nem endpoints web.

## Evidência de equivalência

- 73 livros / 1.334 capítulos / 35.809 versículos / **612.431 tokens**.
- **51.272 grafias exatas / 46.570 minúsculas / 46.316 normalizadas / 46.259 grupos provisórios**.
- Todos os IDs, membros, posições, referências, histogramas, resumos por livro e frequências globais foram comparados integralmente com as saídas anteriores à remoção dos geradores.
- **24.942 hapax exatos / 479 tokens entre colchetes**; et exato 44.453, minúsculo 51.038.
- Relatório anotado inteiro preservado: **7 versículos / 91 tokens / 59 formas / 40 lemas / 32 bases / 62 tokens com base**. Empates 1/2/2/4, null e diferença entre repetição interna e anterior preservados.
- Log inteiro preservado, exceto o comando de procedência do gerador. As sete lições HTML permanecem idênticas em bytes.
- Catálogo e 73 payloads equivalentes em conteúdo JSON; ordem/formatação de chaves não são identidade do conteúdo.
- Unicode: **95.370 verificações NFD oficiais**; sweep de 1.112.064 valores escalares; todos os 35.809 versículos e 20.000 strings contextuais pseudoaleatórias. Diferenças entre versões do oráculo foram registradas, não escondidas.
- Fonte/saída SHA-256, UTF-8 inválido, JSON estrito, aliases, overlays incorretos, determinismo e `check` sem escrita continuam testados.
- **Flexões:** 83.025 ocorrências selecionadas / 40 formas atestadas, com inventários explícitos e exclusões. Todas as 15 creata continuam revistas (5 feminino singular / 10 neutro plural); os 15 príncipi de princeps continuam excluídos.
- **Gramática:** 538 tokens no recorte; 170 substantivos decididos + 3 pendentes; 98 construções decididas em 111 tokens + 3 pendentes, sem somar componentes das 13 perífrases como verbos independentes. Inventário global parcial preservado: 175 formas / 13 verbos; três partições gráficas dos 612.431 tokens.
- Relatórios flexional/gramatical inteiros equivalentes em JSON; HTML inteiro do painel, fragmentos no leitor/biblioteca e página independente idênticos em bytes. Markdown flexional só mudou a indicação do gerador.
- Testes de leitor, flexões, gramática, diagramação, índices, cobertura/distribuição e ranking passaram com os novos dados.

O CI estático compila apenas com pacotes boot, executa paridade e usa Python 3.12 como oráculo Unicode independente. O manifesto identifica bytes/roles de entradas e saídas, versão Unicode e compilador. Não transforma interpretações em fatos filológicos.

## Publicação e estatísticas do GitHub

Pages publica as lições, catálogo, livros, índices, frequência global/anotada, inventários/relatórios flexionais e gramaticais, painel independente, resumos/log e CSS a partir da saída Haskell validada. Leitor e as três bibliotecas completas também vêm do Haskell; nenhuma composição de conteúdo fica com o legado Python. Relatório exato e manifesto estão em `calculados/`. URLs e comportamento offline são preservados. Os namespaces `editorial/`, `documental/`, `arquivo/`, `core/`, ferramentas de desenvolvimento Unicode e atlas permanecem fora do pacote; avisos/licença Unicode continuam disponíveis na documentação.

A barra de linguagens mede **bytes classificados**, não funcionalidades migradas. Na investigação, a API ainda retornava Haskell=58.042 bytes, exatamente os arquivos do núcleo anterior, embora o commit já contivesse 116.560 bytes Haskell; a atualização de estatísticas pode ser assíncrona. Não foi demonstrado que os nomes `build-*` causassem exclusão. `.gitattributes` declara essas pastas como código próprio não gerado/não vendorizado, mas exclui explicitamente a tabela Unicode realmente gerada. Não escondemos testes, pontes ou scripts Python ativos para fabricar uma migração estatística. Compare commits/reindexação concluída, não apenas a porcentagem momentânea.

## Próximas substituições

1. Eventual empacotador integral da distribuição, sem confundir o plano de recursos já fechado nem a cópia de documentos/pesquisa com geração de conteúdo.

Testes técnicos não certificam filologia, domínio ou eficácia pedagógica. As contagens globais não viraram censo morfossintático; fora dos colchetes não significa edição crítica. O atlas continua retirado.
