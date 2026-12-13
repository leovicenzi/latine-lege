# Método: ler, reconhecer, recuperar

## O que combinar dos projetos anteriores

Do **Missale**: leitura interlinear, preferência por famílias etimológicas reconhecíveis, distinção entre palavra traduzida e acréscimo gramatical, comentários opcionais.

De **jgabc/estudo-latim**: sentido da palavra na passagem, perguntas curtas com revelação explícita, famílias em português e outras línguas quando úteis, evidências e incertezas registradas, cuidado com falsos cognatos, funcionamento offline.

## Camadas de uma lição

1. **Texto**: referência e citação exata do corpus.
2. **Compreensão**: quem faz o quê, a quem, quando e onde.
3. **Ponte lexical**: glosa por palavra e leitura corrida, identificadas como próprias.
4. **Tradução de referência**: Matos Soares, preservada e atribuída.
5. **Aprofundamento opcional**: gramática, formação, descendentes, empréstimos e cognatos distantes, com graus de evidência separados.
6. **Recuperação ativa**: perguntas pequenas, respostas ocultas até ação do leitor, sem interromper a leitura por cota ou tempo.

O leitor organiza essas camadas em **Ler / Revisar / Explorar**, com Estatísticas em área separada. Em Ler, a tela principal é a consulta livre do capítulo com apoio sob demanda, restaurada após o teste da Jornada. Experimentos de jogo ficam em branch separada, não como substitutos do leitor. A navegação cobre os 73 livros; o apoio contextual cobre Gn 1,1–7. Sem apoio revisado, mostre a lacuna, não uma análise automática ou glosa herdada de outro contexto.

Marcações e respostas de revisão são transitórias: só existem enquanto a página estiver aberta. Apenas o tema é persistido. Não há agendamento, histórico pessoal, exportação Anki ou geração automática de análise. O baralho e o código antigos são contexto, não funcionalidades prometidas.

## Primeira Jornada: registro de um protótipo retirado da interface

**O texto abaixo registra a primeira tentativa, não o leitor atual.** Ela foi retirada da tela principal por excesso de elementos e falta de um percurso evidente. O acervo editorial foi preservado para novos experimentos em branch separada; o leitor não carrega nem apresenta o jogo antigo.

Cada versículo preparado era uma fase. O percurso começa em Gn 1,1 e permite avançar e voltar palavra por palavra, inclusive entre versículos. O texto original permanece inteiro na tela; o jogador precisa identificar uma relação contextual antes de conferir a explicação. Reconstruir o sentido do versículo fecha a fase.

Os selos têm símbolo e texto acessível: ◷ Quando?, ◆ Quem age?, ◇ O que recebe a ação?, ◎ O que é descrito?, ↔ De quem/de quê?, ⌖ Onde?, entre outros. São **funções na construção, não equivalências de casos**. Terra em Gn 1,2 não recebe o selo de agente: ela é aquilo cujo estado se descreve. Cæli pode ser do céu em um trecho e os céus em outro. Não se deve converter uma terminação em um selo sem ler a frase.

A forma não necessariamente muda o sentido lexical; muda número, relação, função ou apresentação da ação. O treino compara ocorrências: terram/Terra, Deus/Dei, princípio/princípium, creávit/creáta sunt. In e et não são apresentados como palavras flexionáveis. A preposição pode permanecer igual enquanto muda a construção ao redor.

A próxima comparação é escolhida por posição no corpus, entre exemplos posteriores revisados, priorizando mudança de forma/função antes de repetir o mesmo padrão. O critério é pedagógico e parcial: **não significa próxima flexão global comprovada nem paradigma completo**. A prévia é inline e não avança a leitura; se o jogador abrir a ocorrência distante, pode voltar ao ponto de origem.

O protótipo possui 13 unidades e 42 ocorrências, conferidas contra o corpus. O primeiro versículo tem desafio fechado para cada palavra. Nos demais, lacunas são treino aberto: o leitor compara seu raciocínio com a pista editorial, sem nota automática. Uma ocorrência anotada fora de Gn 1,1–7 não implica que o versículo inteiro ganhou apoio.

Pontos recompensam tentativas interpretativas: 10 por acerto, 5 após erro e zero se a explicação foi revelada; não se pontua novamente o mesmo desafio. Interpretar uma prévia e identificar seu selo são tarefas distintas, com IDs próprios. Acertos, pontos e fases percorridas **não certificam retenção ou domínio**. A fase pode ser percorrida com ajuda, e o texto continua livre para exploração sem completar o jogo.

Nada do jogo persiste. Não há repetição espaçada, ranking entre pessoas, vidas ou pressão de tempo. O pedido atual é testar a natureza dos exercícios antes de escolher um agendador. Os nomes técnicos ficam sempre numa expansão opcional.

O acervo dos exemplos está em `arquivo/jornada/estudo-guiado.json`, fora do fluxo ativo; alterações experimentais exigem branch separada. Sua cópia pública bruta anterior `data/estudo-guiado.json` é reconstruível, não arquivo de edição nem reintegração da Jornada. Os registros contêm: referência, palavra exata, intervalo do trecho, padrão contextual, análise, selo e exercício. `scripts/estudo_guiado.py` rejeita citações diferentes, intervalos inválidos, duplicatas, funções ausentes e divergências com as anotações das lições. A geração não infere morfologia por grafia ou pelos grupos provisórios.

## Biblioteca opcional de Gn 1,1

A biblioteca de Gn 1,1 (`adendos/genesis-1-1/index.html`) compara a história das traduções e sua recepção. Não é uma etapa obrigatória nem ganha pontos. O link na tela principal abre outra aba para não substituir a leitura nem perder as marcações da sessão. Seu conteúdo e sua interface foram preservados na restauração do leitor.

Cada testemunho deve indicar língua, tradição, base, edição consultada, citação breve e limites. Data de primeira tradução, revisão, exemplar e consulta não são intercambiáveis. Sem fac-símile, não certifique ortografia antiga. A pesquisa de Figueiredo 1885 inclui conferência visual do versículo e do frontispício; a divergência entre os testemunhos digitais espanhóis não foi corrigida em segredo.

Os comentários priorizam santos, com obra/locus e indicação de original latino ou tradução inglesa consultada. Sínteses próprias não podem aparecer como citações portuguesas dos autores. Separe função contextual, sentido lexical, discussão do hebraico, interpretação doutrinal e aplicação espiritual. Não faça de uma controvérsia exegética uma alternativa pontuada como se fosse apenas uma questão de vocabulário.

Fontes usadas, páginas obtidas sem utilização, descartes e falhas ficam separados no registro. HTTP 200 sozinho não atesta leitura nem adequação. As 57 fontes incluem uma fonte local; as 114 tentativas registradas são de obtenção externa. O arquivo editorial e o registro de acessos são dados revisáveis, não uma certificação filológica automática.

## Limites da tradução isotópica

“Isotópica” é o nome de trabalho herdado do Missale para a preferência por correspondências etimológicas; não implica correspondência perfeita entre línguas ou adoção de uma teoria formal de tradução.

A escolha do cognato nunca autoriza mudar o significado. Uma expressão pode corresponder a uma contração portuguesa: In princípio → em + (o) princípio → No princípio. Terminações latinas não devem ser traduzidas por regras mecânicas universais.

## Revisão do material herdado

Os prompts originais contêm exemplos que precisam de revisão. Por exemplo, `est` já está expresso em `bonum est`, e não deve ser marcado como verbo implícito; o exemplo de `tabernaculum` não permite tratar todo `-culum` como sufixo instrumental; análises teológicas não devem ser apresentadas como significado obrigatório da etimologia. O novo projeto não certifica os exemplos antigos.

## Evidências

Uma fonte deve trazer URL, obra, afirmação sustentada e estado de consulta. Não chamar um link sugerido de fonte consultada. Não remover marcadores como “talvez”. O material de Gn 1,1–7 tem validação contra o corpus local; as explicações etimológicas são preliminares, com links para futura conferência externa.

## Registro progressivo de palavras

Cada novo apoio é preparado em `editorial/licoes/*.json` e recebe anotações por ocorrência em `editorial/leituras.json`. `scripts/construir.py` confere o texto contra o corpus e gera leitor, versão estática, livros locais, log editorial e contagens.

Mantenha separados o conteúdo preparado, os versículos explicitamente marcados como lidos na sessão e o corpus inteiro. Lemas e bases só cobrem ocorrências anotadas; a contagem global é apenas por forma. Navegação, consulta, exposição, resposta e domínio não são sinônimos. Frequência não determina o que o leitor aprendeu.

Separe forma normalizada, lema contextual e base didática. Terra/terram são formas diferentes do mesmo lema, com base terr-. Sujeito não é sinônimo de agente: em Gn 1,2 a terra é sujeito de uma descrição de estado. Veja `FREQUENCIA.md` para critérios, limites e contexto da análise anterior.

## Escopo de publicação

Código e notas novas devem receber uma licença escolhida pelo responsável. Corpus antigo, transcrição moderna, tradução portuguesa e arquivos herdados exigem avaliação separada. Git local não significa autorização para redistribuir publicamente.
