# Entradas editoriais e distinção das camadas

## 1. Fonte textual/documental

`corpus/vulgate/*.txt` contém os 73 livros da transcrição recebida. É a fonte para a leitura e as contagens desta versão do projeto. Não é autógrafo, fac-símile ou edição crítica identificada. Classificamos explicitamente como `digital_transcription`; a grafia, a ordem e os colchetes não são corrigidos pelo construtor.

Ser entrada documental de um programa não torna uma fonte primária para qualquer alegação: um dicionário pode apoiar uma análise etimológica secundária, e uma transcrição digital não equivale à inspeção do manuscrito. A qualificação das fontes e da evidência continua necessária.

## 2. Camada editorial já separada fisicamente

- `projeto.json`: declara os caminhos e o tipo/limites da fonte textual consumida. O bloco `analyses` declara os quatro JSON editoriais/documentais de flexões/gramática ainda em `data/`. É opcional para projetos parciais, mas obrigatório para a publicação completa; sua ausência não gera zeros gramaticais. O bloco `publication` declara o template do leitor, as três bibliotecas e as entradas/auditorias das ampliações medieval e etimológica; exige `analyses` fresco. Projetos parciais sem publicação retornam `publication:null`.
- `livros.tsv`: ordem dos livros e títulos em português, extraídos sem alterações do catálogo anterior. Formato `id TAB título`.
- `leituras.json`: referências e anotações explícitas por ocorrência; lemas e bases didáticas não são inferidos de terminações.
- `licoes/*.json`: glosas, leitura própria, breves citações atribuídas, notas e perguntas. Arquivos movidos de `data/` sem alterar os bytes do conteúdo.

Haskell valida a correspondência das palavras e dos endereços entre essas entradas e o texto. Não gera novas lições por extrapolação. HTML nos campos `scene_html`, `notes_html` e nas perguntas/respostas é conteúdo editorial confiável já existente, conservado; não é um mecanismo para incorporar HTML arbitrário de fontes externas.

## 3. Legado ainda não movido

A migração não está concluída. Continuam em `data/`, por compatibilidade:

| Entradas editoriais | Saídas calculadas |
|---|---|
| `familias.json` | `catalogo.json` |
| `gramatica-contextual.json`, `gramatica-fontes.json` | `gramatica-contagens.json` |
| `adendos/*.json`, exceto os relatórios de contagens | `adendos/*-contagens.json` |
| `etymology/*.json` | `estatisticas-indices.json`, `repeticoes.json` |

O acervo do atlas e da primeira Jornada está retirado do fluxo ativo; não deve ser reintroduzido sob o pretexto da migração. Dados cartográficos e arquivos arquivados não fazem parte das entradas do novo construtor.

A separação restante deve ser feita por contratos de entrada/saída e verificação, não copiando indiscriminadamente toda a pasta `data/` para uma nova fonte de verdade.

## 4. Cálculos e distribuição

`dist/haskell/`, ignorado pelo Git, contém artefatos reconstruíveis:

- `calculados/frequencias-exatas.json`: contagens gráficas integrais e primeiras posições observadas no corpus local.
- `data/catalogo.json`, `assets/books/*.js`: dados para distribuição no navegador.
- `assets/indices-data.js`, `assets/corpus-frequency.js`: três índices/concordâncias e frequência global.
- `data/estatisticas-indices.json`, `data/repeticoes.json`, `docs/LOG-LEITURAS.md`: resumos, rankings e progressão anotada.
- `licoes.html`: sete apoios estáticos existentes, gerados a partir das duas camadas de entrada.
- `data/adendos/genesis-1-1-flexoes-contagens.json`, `docs/FLEXOES-GN-1-1.md`: inventários explícitos e relatório flexional, sem inferência de -que.
- `data/gramatica-contagens.json`, `estatisticas/gramatica/index.html`: populações, mapas e painel independente; pendente e ausente não viram zero.
- `index.html` e `adendos/genesis-1-{1,2,3}/index.html`: páginas compostas integralmente por Haskell a partir dos templates e das entradas declaradas, com fragmentos flexionais/gramaticais calculados na mesma execução.
- Os JS/CSS autorais referenciados são copiados, não reinterpretados; atlas e Jornada permanecem fora da lista de runtime.
- `assets/style.css`: apresentação copiada, sem transformação do conteúdo.
- `manifest.json`: caminhos, papéis e SHA-256 dos bytes de entrada e saída; não contém hash de si próprio nem certifica fatos históricos.

As operações analíticas usam Unicode 15.0.0 fixo, separado das superfícies citadas. As tabelas em `core/build-src/LatineLege/Build/UnicodeTables.hs` são dados gerados oficiais, não corpus nem interpretação editorial; procedência/licença estão em `docs/unicode/`. Os geradores Python de índices/frequência/flexões/gramática/bibliotecas/etimologias foram retirados; o compositor principal também foi substituído. As antigas pontes agora são adaptadores de testes, não dependências de geração. Os auxiliares textuais Python são somente oráculos de testes em `tests/text_oracle.py`. Referências locais da auditoria são verificadas apenas por existência, separadas no manifesto como `reference_checks`, sem inventar uma releitura nem fazer de um relatório gerado sua própria fonte.

Não edite esses resultados à mão. O diretório contém leitor, lições, bibliotecas e cálculos, mas não é o pacote completo: recursos documentais/de auditoria e o relatório da pesquisa ainda são montados pelo Pages por whitelist. Não publica este diretório editorial nem o código Haskell. `sync` atualiza somente os resultados conhecidos na raiz; `sync-check` verifica-os sem escrita. Não copia os assets autorais de volta sobre suas fontes.

`assets/` na raiz ainda mistura o JS/CSS autoral com dados gerados do site anterior. O construtor Haskell não toma os livros JavaScript como fonte textual; lê o corpus, gera novos payloads e só usa os anteriores como referência de teste durante a transição.
