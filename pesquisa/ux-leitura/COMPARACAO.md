# Uma passagem em foco ou três em sequência?

**Registro histórico, anterior à UI atual.** Na época desta comparação, a decisão ainda estava aberta. As duas opções usavam as mesmas 33 ocorrências de Gn 1,1–3 e a mesma ficha de consulta. O piloto não representa o custo de navegar por um capítulo inteiro. O protótipo atual usa apenas leitura contínua; a escolha não é uma validação de aprendizagem ou uma migração do leitor publicado.

## O que muda para quem lê

| Tarefa | Um versículo por vez | Em sequência |
|---|---|---|
| Seguir de Gn 1,1 para 1,2 | Acionar Próximo | Continuar pelo texto, rolando se necessário |
| Ver o sentido de `Dei` | Selecionar a palavra; abre diálogo modal | Selecionar a palavra; a ficha entra entre Gn 1,2 e 1,3 |
| Ler `Spíritus Dei` enquanto consulta | A página de fundo fica inativa | O texto permanece interativo; pode-se trocar de palavra diretamente |
| Conferir a tradução | Abrir o resumo | Selecionar o número e abrir o resumo |
| Voltar da ficha | Esc ou botão | Esc, botão ou nova seleção da mesma palavra |
| Consultar a biblioteca | Explorar abre a passagem em foco | Explorar indica a passagem selecionada; rolagem não muda a seleção |
| Prosseguir além do recorte | Chegar ao terceiro versículo e seguir o vínculo | Vínculo no fim da sequência |

O número dá acesso à frase, não a um teste. A marcação de uma ocorrência continua independente de outra com o mesmo lema: marcar a primeira `lux` não marca a segunda. Um encontro anterior se refere a outro versículo preparado no recorte, não à atividade do usuário. O retorno de Revisar ou Explorar preserva a ficha em linha. Trocar o modo fecha essa ficha, mantém o versículo e não reinicia a seleção de revisão.

## Medidas no Chromium offline

Para reproduzir esta medição histórica, use o protótipo do commit `a3c5df1` e seu roteiro `pesquisa/ux-leitura/comparar.cjs` (o teste não acompanha a UI nova). A coordenada inicial é a borda superior do primeiro parágrafo latino no topo da página, em pixels CSS, arredondada. A última coluna é a posição vertical da página após focar `Dei` e pressionar Enter na sequência, a partir do topo; não é uma contagem de gestos manuais.

| Janela | Focal, topo | Sequência, topo | Sequência, scrollY após a consulta |
|---|---:|---:|---:|
| 1280 × 800 | 185 | 221 | 0 |
| 375 × 740 | 172 | 229 | 0 |
| 320 × 740 | 172 | 253 | 43 |

A própria inclusão do seletor deslocou o início focal em 13–14 px em relação ao [primeiro protótipo](JORNADAS-UX.md). Já a sequência inclui uma orientação antes da passagem. O texto começa mais abaixo, mas não é preciso abrir o versículo seguinte para lê-lo.

Nas três janelas, para cada uma das 33 seleções em sequência, a palavra, a glosa, a pista e a marca ficaram simultaneamente dentro da altura da janela, com o centro de cada elemento acessível ao ponteiro. No focal o teste de `Dei` confirma que a marca está disponível e o texto de fundo não está interativo. Isso **não** mede o quanto dele ainda se enxerga através do fundo escurecido. O roteiro também verifica o foco após Esc e Tab (`Dei` → `ferebátur`), a reabertura por URL, os endereços do leitor e da biblioteca, a perda das marcas ao recarregar e a impressão dos três parágrafos sem a ficha.

Quando o conjunto não cabe, a prioridade é manter o título focado e a saída acessíveis. Em 320 × 420, com fonte raiz normal e a 200%, o teste abriu `Terra` de Gn 1,2, verificou título, botão de retorno e ausência de transbordamento horizontal, e devolveu o foco à palavra com Esc. Ampliar a fonte raiz não equivale a testar todos os mecanismos de zoom ou tecnologias assistivas.

## O que observar antes de escolher

1. Sem explicar os controles, pedir que a pessoa leia até `Fiat lux` e diga onde precisou interromper a leitura. Verificar se distingue fim de passagem e fim do piloto.
2. Pedir que confira `Spíritus Dei` e depois continue em `ferebátur`. Anotar se relê a expressão inteira, se consegue fechar a ajuda e se a inserção da ficha desloca demais o texto seguinte.
3. Pedir uma tradução de Gn 1,2. Observar se a função do número é descoberta sem instrução e se o toque extra é aceitável. Verificar se Explorar corresponde à passagem esperada depois de rolar sem selecionar.
4. Pedir que marque apenas uma `lux`, abra a outra e volte para rever. Perguntar a que passagem pertencia a marca; não converter a resposta em uma nota de domínio.

O ensaio troca simultaneamente o tamanho do trecho e o formato da ajuda. Se houver preferência, separar os efeitos antes de generalizar: testar a ficha em linha também no focal, sem mudar o texto nem o roteiro. Não promover um padrão global por causa da coordenada inicial ou do número de ações.
