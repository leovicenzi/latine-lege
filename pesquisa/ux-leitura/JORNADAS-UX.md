# Trajetos de leitura e diagnóstico técnico

Base `782c297`, Chromium 149.0.7827.55, arquivo local offline, 1280×800, 375×740 e 320×740. Repetir com `node pesquisa/ux-leitura/auditar.cjs` (Playwright de desenvolvimento). O roteiro automatizado navega pelo leitor, seleciona `Dei`, marca e revela resposta, retorna a Ler, escolhe Gn 1,8, abre Explorar e Estatísticas, inspeciona as lições e as três bibliotecas. As demais rotas abaixo vêm da inspeção de código/DOM e são tarefas para comparação. Não são entrevistas nem medidas de aprendizagem.

| Medida no leitor atual | 1280 | 375 | 320 |
|---|---:|---:|---:|
| Início do contêiner latino em relação ao topo da janela (px) | 369 | 511 | 582 |
| Altura do painel de ajuda de `Dei` (px) | 560 | 370 | 370 |
| Altura do bloco de índices inserido na ficha (px) | 611 | 662 | 739 |
| Marcar para rever cabe no painel sem rolagem? | Não | Não | Não |

A biblioteca aparece antes da seleção de passagem. A 320 px, a última aba não cabe integralmente na primeira faixa horizontal. Em Gn 1,8 o vínculo de biblioteca aponta para Gn 1,1. Os `details` das três bibliotecas somam respectivamente 285, 91 e 71 (inclusive aninhados). Em 375 px de largura, as páginas mediram 14.460, 16.585 e 11.097 px de altura no estado inicial. Isso justifica testar atalhos por assunto; não significa que alguém precise percorrer toda a página.

## Roteiro de 15 tarefas

| Tarefa | Hoje | Experiência a verificar |
|---|---|---|
| 1. Abrir pela primeira vez | Tema, abas, biblioteca e seletores precedem o latim | Texto inicial visível, instrução simples, sem configuração |
| 2. Começar em Gn 1,1 | Capítulo inteiro com referência ativa | Começar pelo versículo; comparar foco único com leitura contínua |
| 3. Descobrir `creávit` | Selecionar; índices também aparecem ao apontar/focar | Uma seleção mostra pista e glosa, sem gráficos nem estatísticas automáticas |
| 4. Compreender a frase | “Quem faz o quê?” dentro do apoio; no celular primeiro abrir a ajuda | Uma ação para a construção; lidar também com descrição e passiva |
| 5. Conferir o português | Modo de texto ou detalhe de tradução | Uma abertura identificada, citação histórica à parte, fechar para reler |
| 6. Avançar | Próximo ou número de versículo | Uma ação, sem exigir resposta ou marca |
| 7. Reconhecer `Dei` | Percorrer índices e abrir lista de encontros que inclui posteriores | Mostrar `Deus` em Gn 1,1 como encontro anterior, não prova de domínio |
| 8. Consultar uma flexão | Localizar a biblioteca que contém a ficha | Atalho só para a ficha existente, não inventar cobertura |
| 9. Investigar a origem | Entrar na biblioteca e procurar a posição | Seleção → aprofundar → ficha exata em nova aba |
| 10. Encontrar um comentário | Biblioteca geral e navegação interna | Explorar → comentários do versículo atual |
| 11. Retornar | Nova aba preserva a anterior; alternativa estática tem retorno genérico | Fechar aba e reencontrar palavra/painel; Esc ou botão devolve foco |
| 12. Rever | Marca abaixo dos índices, aba Revisar, revelar, Ler | Marcar sem busca vertical, revelar explicitamente, voltar à passagem |
| 13. Passagem sem apoio | Mensagem correta mas vínculo de biblioteca deslocado | Não extrapolar; indicar ausência e permitir avançar. Testar na migração além do recorte |
| 14. Celular | Painel fixo cobre parte da leitura | Sem obstrução do latim no início; ações táteis, foco visível, sem rolagem horizontal da página |
| 15. Sem JavaScript | Capítulo inicial, link de lições completas | Latim e consulta estática sem depender da interação; não mostrar controles mortos |

## Primeira comparação técnica com o piloto

Nas mesmas dimensões, `testar.cjs` mediu o topo de `#latin`: 172 px em 1280, 158 px em 375 e 158 px em 320. Em todas, a marca de `Dei` coube no diálogo sem rolar. Foram conferidos o texto dos três versículos, as 33 glosas e pistas, os destinos das fichas e as quatro saídas por passagem. O roteiro abriu a etimologia de `Dei` e os comentários de Gn 1,3 em outra aba, fechou-a e testou a continuidade do piloto; também verificou a referência ativa de Gn 1,4 no leitor completo. Esc devolveu o foco a `Dei`. A revisão mostrou o versículo com a ocorrência destacada, ocultou respostas na reabertura e perdeu as marcas ao recarregar, como previsto.

Também houve execução offline com armazenamento bloqueado, tema de sistema escuro em 375, verificação do fundo branco em mídia de impressão e acesso às sete lições sem JS. O teste não avalia o resultado em papel ou compreensão humana. A comparação de altura tem um custo: o piloto mostra apenas um versículo por vez e deixa a escolha de outros livros para o leitor completo. Um diálogo pode esconder a frase durante a consulta; testar uma alternativa em linha antes da migração.

## Protocolo de observação humana

Anotar versão, aparelho, tarefa, destino esperado, ações, rolagens, necessidade de instrução, conclusão, retorno e comentário espontâneo. Não registrar identificadores pessoais. Repetir com textos diferentes ou alternar a ordem para reduzir o efeito de familiaridade. Se só uma versão expõe determinada função, registrar “fora do escopo” em vez de computar vantagem. Separar três resultados: achar ajuda, entender a explicação e conseguir reler sem ela. Só o primeiro é parcialmente verificável por este roteiro automatizado.
