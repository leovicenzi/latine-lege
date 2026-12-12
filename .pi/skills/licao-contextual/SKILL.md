---
name: licao-contextual
description: Criar lições curtas de leitura latina com alinhamento português, etimologia opcional e recuperação ativa. Use ao ampliar o apoio contextual do Latine Lege ou transformar uma passagem em cartões sem perder o contexto.
---

# Da leitura à recuperação ativa

Leia `AGENTS.md`, `docs/METODO.md` e os arquivos atuais antes de alterar a lição. Os caminhos são relativos à raiz do repositório.

- Comece com uma passagem curta, completa e conferida no corpus. Não expanda o escopo sem pedido.
- Dê uma pergunta de reconhecimento: quem age, qual ação, o que recebe a ação, quando/onde?
- Exiba a referência e a citação original. Separe Matos Soares das glosas próprias e não normalize silenciosamente a ortografia.
- Alinhe palavras para apoiar a leitura, não para criar uma falsa tradução literal automática.
- Disponibilize etimologia e gramática técnica em `details`, sem exigir paradigmas completos para ler.
- As perguntas de revisão devem ocultar respostas até ação explícita, ser acessíveis por teclado e não depender de hover.
- Uma pergunta, uma pista principal. Ofereça contexto suficiente no cartão. Não imponha cotas ou encerramento por tempo.
- Preserve IDs de perguntas para futuras migrações. Esta versão não tem repetição espaçada nem histórico pessoal persistido; marcações e respostas ficam só na memória da página.
- Prepare conteúdo em `editorial/licoes/*.json`, seguindo as lições existentes. Ao ampliar o percurso, leia `docs/FREQUENCIA.md` e anote cada ocorrência em `editorial/leituras.json`. Diferencie forma, lema e base didática; mantenha a classificação contextual manual e execute `python3 scripts/construir.py`. Não edite os HTMLs ou rankings gerados nem duplique um versículo para contar revisões.
- Separe conteúdo preparado, leitura marcada na sessão e corpus inteiro. Não aplique uma glosa automaticamente em outro contexto nem invente apoio para passagens ainda não revisadas.
- Não copie estado pessoal, sessões, credenciais ou histórico de revisão dos projetos de origem.
- Não acrescente backend, bibliotecas, fontes remotas ou chamadas a modelos para uma lição estática.
- Teste citações, ordem e integridade dos tokens, recursos offline e exibição/ocultação das respostas. Testes de software não provam etimologia.

Contexto histórico selecionado está em `docs/contexto/`; não execute os módulos antigos como parte desta aplicação. Corrija afirmações somente com evidência e mantenha a proveniência.
