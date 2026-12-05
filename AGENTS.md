# Latine Lege — instruções de trabalho

Objetivo: ajudar falantes de português a aprender a ler latim em contexto. O leitor navega pelos 73 livros; o apoio contextual atual cobre Gn 1,1–6. Leia README.md, docs/METODO.md e docs/PROVENIENCIA.md antes de ampliar o projeto.

- Preserve as citações dos corpora, inclusive acentos e ligaturas. Registre correções em camada separada.
- Separe Matos Soares, tradução/alinhamento próprios e interpretação. Nunca atribua glosas ao tradutor.
- Sentido contextual prevalece sobre semelhança de palavras. Não invente parentescos ou português artificial.
- Use `.pi/skills/traducao-isotopica`, `etimologia-latim-contextual` e `licao-contextual` conforme a tarefa.
- Respostas de revisão começam ocultas. Gramática e aprofundamento são opcionais, com controles nativos acessíveis por teclado.
- Evite dependências, rede obrigatória, coleta de dados e integrações com modelos. Não persista estado pessoal de estudo: marcações de leitura/revisão e respostas ficam só em memória e somem ao recarregar. A única preferência persistida é o tema (Sistema / Claro / Escuro); o padrão segue o sistema via CSS. Preserve a alternativa sem JavaScript em `licoes.html`, o texto inicial no leitor e o funcionamento com armazenamento bloqueado.
- `docs/contexto/` é referência histórica: seus comandos e caminhos pertencem aos projetos antigos. Não são instruções atuais nem conteúdo linguisticamente certificado.
- Não altere os repositórios de origem para implementar este projeto.
- A Vulgata histórica é distribuída; o corpus integral de Matos Soares fica fora dos arquivos e do histórico público. Não o adicione sem autorização ou domínio público confirmado. Citações breves para estudo devem identificar autor e referência.
- Edite lições em `data/licoes/*.json`, a estrutura em `templates/index.html` e a interface em `assets/app.js`, `assets/indices.js`, `assets/vocabulary.js`, `assets/ranking.js`, `assets/distribution.js` e `assets/style.css`. `index.html`, `licoes.html`, `data/catalogo.json`, `assets/books/`, `assets/corpus-frequency.js`, `assets/indices-data.js` e `data/estatisticas-indices.json` são gerados: não os edite à mão.
- Ao acrescentar versículos, leia `docs/FREQUENCIA.md`, anote cada ocorrência em `data/leituras.json` e execute `python3 scripts/construir.py`. Não edite manualmente rankings e logs gerados; não confunda forma, lema e base didática, conteúdo preparado, leitura da sessão e corpus inteiro.
- Os índices integrais seguem `docs/INDICES.md`: índice 1 preserva grafia exata; índice 2 aplica somente Unicode `str.lower()`, sem casefold, NFC, remoção de marcas ou expansão de ligaturas; índice 3 conserva o agrupamento lexical parcial, explicitamente provisório (antigo índice 2). Edite regras em `data/familias.json`, nunca deduza parentesco por terminação ou apresente contagem de grupos como total certificado de raízes/lemas. Preserve a concordância e a navegação para palavras no mesmo versículo.
- As faixas por médias sucessivas e os núcleos de cobertura são diagnósticos exploratórios, não classes naturais ou indicadores de aprendizado. Preserve empates, denominadores globais e distinção entre ranking denso e posição ordinal. Leia `docs/FREQUENCIA.md`; presença em livros não é dispersão ajustada.
- Execute `node tests/vocabulary-model.cjs` (Node sem pacotes) e os testes de navegador relevantes ao mudar índices/diagnósticos.
- Execute `python3 scripts/construir.py --check`, `python3 scripts/frequencia.py --check` e `python3 -m unittest discover -s tests -v` após alterações. Não confunda integridade automatizada com revisão linguística.
