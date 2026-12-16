# Auditoria de redundâncias e decisões de apresentação

Base `782c297`. Inspeção de `assets/app.js`, `assets/indices.js`, `Build.Reader`, `Build.Render`, templates e páginas locais. Reproduzir com `node pesquisa/ux-leitura/auditar.cjs` com Playwright disponível. O teste compara presença de texto no DOM, incluindo detalhes fechados, após uniformizar espaços; não mede leitura, não prova identidade integral de parágrafos e não descobre paráfrases. Conferência editorial continua necessária antes de suprimir textos.

## O que se repete, de fato

- **Lições estáticas × apoio:** nas sete seções estáticas estão a tradução própria, a breve citação, a cena e as notas que alimentam o apoio. Também foram localizados os 91 pares de glosa e pista e as 23 perguntas/respostas. Os campos vêm dos mesmos arquivos. O problema imediato é haver dois destinos de estudo que parecem independentes; há também código de apresentação repetido entre HTML inicial, atualização JS e saída estática. Não há três conjuntos independentes de lições.
- **Bibliotecas × apoio:** em Gn 1,1, 1,2 e 1,3 localizamos o texto latino e o trecho atribuído a Matos Soares em ambas as apresentações. Nas bibliotecas, a busca **não** encontrou a frase inteira de `reading` nem a de `novelty`, nem as 33 pistas integrais das três lições. A sobreposição maior é temática, não uma cópia literal da lição. O teste procurou cada string no documento todo: localizar um trecho não equivale a atribuí-lo a uma edição específica.
- **Dentro do leitor:** as notas de construção do versículo são repetidas integralmente na ficha de cada palavra preparada. A glosa e a pista são seguidas por uma segunda apresentação da própria palavra e pelos índices, antes da ação para revisão. A tradução pode aparecer no corpo do texto e no painel ao mesmo tempo.

## Decisões propostas

| Sobreposição observada | Categoria | Destino e tratamento | Salvaguarda |
|---|---|---|---|
| Leitor e lição estática | Formato alternativo | Ler é o início; nomear a outra opção “Lições sem JavaScript / impressão”, com âncora do versículo | Manter sete seções, perguntas, tradução e citações sem JS |
| `supportHTML`, `renderSupport`, `lessonPage` | Apresentação paralela | Compartilhar o contrato de campos; avaliar uma montagem estática comum antes de mexer no gerador | Não unificar marcação sacrificando controles apropriados a cada formato |
| Tradução do foco e tradução corrida | Repetição simultânea | Uma tradução própria ao alcance de uma ação, com alinhamento opcional | Matos Soares continua identificado e separado |
| Cena da lição e notas completas na palavra | Escopo incorreto | Uma única seção da frase; da palavra, voltar à frase sem copiar todas as notas | Não mover para fora do leitor o que é necessário à compreensão |
| Glosa do alinhamento e pista contextual | Reforço útil | Alinhamento para varrer a frase; selecionar a palavra para obter a explicação | A glosa depende da ocorrência, não da grafia |
| Popup de índices e painel de palavra | Competição de prioridade | Uma ficha: glosa → pista → marcar → encontro anterior → aprofundar. Concordância via consulta explícita | Conservar os dados, grafias e atalhos avançados no leitor de referência |
| Gn 1,2: `terram` e `Terra`, cena e “descobertas” da biblioteca | Repetição pedagógica | Manter o contraste no leitor e contexto introdutório breve na biblioteca | Sujeito de descrição não é agente automático |
| Gn 1,3: `Fiat lux` e `facta est lux` | Explicações complementares | Explicar a construção no leitor; deixar diferenças de tradução e comentários na biblioteca | Não reduzir o perfeito passivo a uma soma de glosas |
| Exercícios da biblioteca e Revisar | Objetivos diferentes | Revisar palavras e construções da sessão; desafios históricos opcionais na biblioteca | Comparar interpretações não é condição para avançar |
| Texto latino e tradução histórica em mais de uma página | Contextualização e prova | Preservar localização independente das citações; auditar divergências por edição antes de centralizá-las | Não substituir traduções, grafias ou atribuições por aproximação |
| Explorar e Estatísticas | Consultas relacionadas, populações diferentes | Testar entrada única de exploração, mantendo recorte, denominação e fonte em cada consulta | Não tratar formas, grupos, lemas e ocorrências como equivalentes |
| Dois painéis gramaticais | Componente reutilizado | Um ponto de consulta mais rota independente para acesso direto/impressão | Testar sem JS e preservar as populações parciais |
| Biblioteca de Gn 1,1 fora de Gn 1,1–3 | Destino não contextual | Não oferecer vínculo da passagem quando ela não tem biblioteca; catálogo separado para descobrir outras | Em Gn 1,8 continuar lendo sem glosa herdada |

Não foram encontradas, por este método, razões para eliminar em bloco qualquer biblioteca ou a alternativa sem JS. A prioridade é reduzir o que aparece antes da leitura e facilitar o acesso à seção correta, não apagar evidência.
