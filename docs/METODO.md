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

O leitor organiza essas camadas em **Ler / Revisar / Explorar**: texto contínuo com foco em um versículo, ajuda por palavra sob demanda, uma pergunta por vez e exploração separada. A navegação cobre os 73 livros; o apoio contextual cobre Gn 1,1–6. Sem apoio revisado, mostre a lacuna, não uma análise automática ou glosa herdada de outro contexto.

Marcações e respostas de revisão são transitórias: só existem enquanto a página estiver aberta. Apenas o tema é persistido. Não há agendamento, histórico pessoal, exportação Anki ou geração automática de análise. O baralho e o código antigos são contexto, não funcionalidades prometidas.

## Limites da tradução isotópica

“Isotópica” é o nome de trabalho herdado do Missale para a preferência por correspondências etimológicas; não implica correspondência perfeita entre línguas ou adoção de uma teoria formal de tradução.

A escolha do cognato nunca autoriza mudar o significado. Uma expressão pode corresponder a uma contração portuguesa: In princípio → em + (o) princípio → No princípio. Terminações latinas não devem ser traduzidas por regras mecânicas universais.

## Revisão do material herdado

Os prompts originais contêm exemplos que precisam de revisão. Por exemplo, `est` já está expresso em `bonum est`, e não deve ser marcado como verbo implícito; o exemplo de `tabernaculum` não permite tratar todo `-culum` como sufixo instrumental; análises teológicas não devem ser apresentadas como significado obrigatório da etimologia. O novo projeto não certifica os exemplos antigos.

## Evidências

Uma fonte deve trazer URL, obra, afirmação sustentada e estado de consulta. Não chamar um link sugerido de fonte consultada. Não remover marcadores como “talvez”. O material de Gn 1,1–6 tem validação contra o corpus local; as explicações etimológicas são preliminares, com links para futura conferência externa.

## Registro progressivo de palavras

Cada novo apoio é preparado em `data/licoes/*.json` e recebe anotações por ocorrência em `data/leituras.json`. `scripts/construir.py` confere o texto contra o corpus e gera leitor, versão estática, livros locais, log editorial e contagens.

Mantenha separados o conteúdo preparado, os versículos explicitamente marcados como lidos na sessão e o corpus inteiro. Lemas e bases só cobrem ocorrências anotadas; a contagem global é apenas por forma. Navegação, consulta, exposição, resposta e domínio não são sinônimos. Frequência não determina o que o leitor aprendeu.

Separe forma normalizada, lema contextual e base didática. Terra/terram são formas diferentes do mesmo lema, com base terr-. Sujeito não é sinônimo de agente: em Gn 1,2 a terra é sujeito de uma descrição de estado. Veja `FREQUENCIA.md` para critérios, limites e contexto da análise anterior.

## Escopo de publicação

Código e notas novas devem receber uma licença escolhida pelo responsável. Corpus antigo, transcrição moderna, tradução portuguesa e arquivos herdados exigem avaliação separada. Git local não significa autorização para redistribuir publicamente.
