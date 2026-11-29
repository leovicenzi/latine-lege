# Latim em contexto — estudo diário

A lição atual retoma as seis palavras anotadas na leitura de **Gn 4,5–8**: **cóncidit, égeris, appetítus, egrediámur, foras e interfécit**. A tradução é de Matos Soares. O apoio de palavras e origens é separado da tradução.

## Iniciar

Requer Node.js 18 ou mais recente, sem dependências adicionais:

```sh
npm run estudar
```

Não requer instalação nem acesso à rede. Para experimentar sem ler ou modificar o progresso:

```sh
npm run estudar -- --no-save
```

## Flashcards do caderno

Abra `flashcards.command` pelo Finder ou execute, na pasta do projeto:

```sh
./flashcards.command
```

O lançador também funciona de qualquer pasta se chamado pelo caminho completo. Ele localiza os textos automaticamente e contorna a incompatibilidade atual do Node/Homebrew sem alterar o sistema. Com uma instalação normal do Node, `npm run flashcards` continua disponível.

**86 cartões** transcritos manualmente da foto e conferidos com Gênesis 1–4. A repetição de *vescéndum* foi unificada. A grafia acompanha o latim impresso (acentos, æ e variantes i/j). A foto não é copiada para o projeto.

A frente mostra a palavra e uma expressão latina; a resposta só aparece após **Enter**. O verso traz o sentido na passagem e uma pista de memória, frequentemente com partes da palavra ou parentes em português. A tradução de Matos Soares aparece automaticamente junto com a resposta, sem precisar de outra tecla.

**19 cartões têm aprofundamento etimológico:** ao revelar com **Enter**, a composição, os parentes em outras línguas, as hipóteses, os falsos amigos e as fontes aparecem automaticamente junto com a resposta e Matos Soares. Não é necessário apertar outra tecla. Antes de revelar, essas informações permanecem ocultas. Tudo está disponível offline, inclusive na exportação para o Anki.

O levantamento [PESQUISA-ETIMOLOGICA.md](PESQUISA-ETIMOLOGICA.md) distingue os 19 cartões já melhorados, 22 prioridades futuras, 34 palavras de interesse médio e 11 cuja aprendizagem se beneficia principalmente de construções e repetição. Também registra as limitações de acesso às fontes e o uso da skill pessoal `etimologia-latim-contextual`. IDs e histórico de revisão foram preservados.

Algumas anotações receberam ajustes contextuais: *fons* é fonte/nascente, não primavera; *sumptus es* é “foste tomado”, não custo; *insidiáberis* é armar uma emboscada, não sofrê-la; *respéxit*, em Gn 4,4, é olhar favoravelmente. As glosas são explicações próprias, não citações de Matos Soares.

### Revisão espaçada

Após tentar lembrar e revelar, escolha:

| Tecla | Avaliação | Primeiro intervalo |
|---|---|---|
| `1` | Esqueci / não sabia | 1 minuto |
| `2` | Difícil | 1 dia |
| `3` | Bom | 1 dia |
| `4` | Fácil | 4 dias |

Nas revisões seguintes, os intervalos aumentam conforme a lembrança. Um esquecimento volta ao intervalo curto. “Difícil” reduz o fator de crescimento; “fácil” o aumenta. É um agendador simples inspirado em SM-2, **não uma implementação do Anki/FSRS**.

- **2 minutos** e **10 avaliações** são apenas metas sugeridas. A sessão continua normalmente quando você as ultrapassa.
- **3 palavras novas por dia** é apenas uma referência. Não há bloqueio nem confirmação para apresentar mais palavras.
- Revisões vencidas vêm antes de palavras novas; novas entram na ordem do caderno.
- Intervalos em dias representam períodos de 24 horas. Não é necessário revisar no segundo exato.
- O próximo cartão aparece diretamente, sem tela de fila concluída: revisões vencidas primeiro, depois palavras novas. Quando todos já tiverem sido apresentados, a revisão com vencimento mais próximo é antecipada automaticamente. A tela a identifica; avaliá-la altera seu agendamento normalmente.
- **u** desfaz a última avaliação da sessão, restaurando também o agendamento e a contagem de novas palavras.
- **q** sai. Enter não encerra a sessão. Sair sem avaliar não altera aquele cartão.

**Use os flashcards no lugar dos 2 minutos iniciais de preparação**, não como tempo adicional. Depois leia por nove minutos no livro e reserve os quatro restantes para uma dificuldade da leitura. `npm run estudar` continua disponível como exercício preparado, mas não é necessário fazer os dois percursos completos no mesmo dia.

```sh
./flashcards.command --stats
./flashcards.command --new 3       # referência diária, sem bloquear o fluxo
./flashcards.command --minutes 2 --new 3 --limit 10
./flashcards.command --no-save     # demonstração com baralho ainda não estudado
./flashcards.command --help
```

O progresso dos cartões fica separado das lições, em `~/.jgabc/estudo-latim/flashcards.json`. É salvo após cada avaliação ou desfazimento; abrir novamente recupera a agenda, não uma posição fixa. `--state ARQ` permite outro perfil. Uma trava evita duas sessões gravando simultaneamente. Encerramentos normais removem a trava; após um encerramento forçado, remova o arquivo `.lock` apenas depois de confirmar que não há outra sessão ativa. Progresso inválido não é sobrescrito.

### Usar no Anki

```sh
./flashcards.command --export /tmp/vulgata-anki.tsv
```

No Anki, importe o TSV usando um tipo de nota com frente e verso, como **Básico**. O arquivo indica o separador e o uso de HTML. Exporta os 86 cartões com contexto e respostas, **não o histórico de revisão**; o Anki passa a agendá-los por conta própria. A exportação recusa sobrescrever um arquivo existente. Não há sincronização entre os dois sistemas.

### Caso o Node não inicie neste Mac

Foi encontrada uma incompatibilidade da instalação Homebrew: o Node procura `libllhttp.9.3.dylib`, mas o atalho da biblioteca aponta para uma versão mais nova. `flashcards.command` testa o Node e, se necessário, procura a biblioteca compatível nas versões já instaladas do Homebrew. A configuração vale apenas para esse processo.

O lançador não reinstala pacotes nem muda atalhos do sistema. Se a biblioteca compatível tiver sido removida, ele informa o erro; será necessário corrigir a instalação do Node. Isso também evita depender de uma variável de ambiente fornecida antes de abrir o shell, que pode ser removida pelo macOS.

Para executar os testes na mesma situação:

```sh
DYLD_LIBRARY_PATH=/opt/homebrew/Cellar/llhttp/9.3.0/lib node --test estudo-latim/test/*.test.js
```

## A sessão atual: 15 minutos

- **2 minutos — preparação:** seis expressões de ontem com uma glosa curta. As explicações etimológicas ficam em consulta opcional, para não consumir o tempo do livro.
- **9 minutos — livro físico:** continuar a partir de Gn 4,9, sem meta de quantidade de versículos. Anotar dúvidas no caderno. Ao voltar, informar onde parou, ou avançar sem registrar.
- **4 minutos — recuperação:** quatro perguntas abertas cobrem as seis palavras. Responder mentalmente ou em voz alta, revelar a explicação e marcar **lembrei / tive dúvida**.

O tempo é uma orientação, não um cronômetro automático. A interface não presume que nove minutos passaram nem que a leitura chegou a um versículo predefinido. Um alarme pessoal é opcional.

O resumo retoma as expressões que causaram dúvida. Não há correção automática da resposta oral nem nota. As novas dúvidas podem ficar no caderno; não é preciso digitá-las nesta sessão.

### Conteúdo

- **Cóncidit:** o semblante caiu, ficou abatido; relação com *cadere*, cair.
- **Égeris:** em *si bene égeris*, “se agires bem”; relação com *agere*, agir.
- **Appetítus:** desejo, impulso; família de apetite, sem limitar o sentido à fome.
- **Egrediámur:** “saiamos”; quem fala se inclui no convite.
- **Foras:** “para fora”; a direção na expressão *egrediámur foras*.
- **Interfécit:** “matou”; em *interfécit eum*, Caim matou Abel.

As origens ajudam a reconhecer palavras, mas não substituem o sentido da frase. Em particular, *égeris* não é dividido em um suposto prefixo e-; *interfécit* não é traduzido pela soma literal de “entre” e “fez”. O apoio de *appetítus* distingue a glosa de *ejus* (“dele”) da opção de Matos Soares (“teu desejo”), sem exigir que o estudante resolva a interpretação da passagem.

## Controles

Digite o comando e pressione **Enter**:

| Comando | Ação |
|---|---|
| Enter ou `n` | Avançar; na pergunta, revelar a explicação |
| `1` | Depois de conferir: lembrei, avançar |
| `2` | Depois de conferir: tive dúvida, avançar |
| `t` | Mostrar/ocultar Matos Soares |
| `g` | Mostrar/ocultar palavras e origens |
| `p` | Voltar |
| `q` | Sair |
| `r` | Na conclusão, reiniciar mediante confirmação |

Na pausa para o livro, digite uma referência como `4,10` para registrar o último versículo lido. São aceitas também `Gn 4,10` e `4:10`. A referência deve existir em Gênesis e ser a partir de 4,8. Se você apenas releu, pode informar `4,8`. Enter permite continuar sem informar; nesse caso, o resumo não presume onde você parou.

Tradução e origens ficam ocultas ao mudar de tela. Ao rever uma pergunta já marcada, a primeira autoavaliação é preservada. Use “tive dúvida” se precisou consultar uma explicação antes de responder.

## Progresso

O salvamento é automático. A lição atual usa um progresso próprio, separado da anterior:

```text
~/.jgabc/estudo-latim/genesis-4-5-8-vocabulario.json
```

A próxima execução retoma a posição salva. Na conclusão, `r` permite refazer. O reinício substitui o progresso daquela sessão após confirmação; não há histórico de tentativas nem agendamento automático de revisões.

```sh
npm run estudar -- --no-save
npm run estudar -- --state /tmp/meu-estudo.json
npm run estudar -- --no-color
npm run estudar -- --help
```

Nenhum dado é enviado pela rede. Progresso inválido não é sobrescrito; falhas de gravação são informadas. Evite sessões simultâneas com o mesmo progresso.

## Lição anterior

A sessão mais longa de Gn 4,5–14 continua disponível, com seu progresso anterior preservado:

```sh
npm run estudar:anterior
```

Ela apresenta dez versículos na tela e seis perguntas de escolha. Seus controles próprios aparecem no rodapé; `d` mostra uma dica e `1–3` registra uma resposta.

## Verificar

```sh
npm run test:estudo
```

Os testes conferem as citações latinas, o percurso das lições e dos flashcards, a persistência, a validação das referências, os intervalos de revisão, a cota diária, a camada opcional de etimologia e a exportação. Não são uma verificação automática da verdade das explicações etimológicas.

A lição atual está em `vocabulario-4-5-8.js`, com a interface em `diario.js`. A sessão anterior está em `licao.js`, `origens.js` e `index.js`. O baralho está em `baralho.js`, o enriquecimento com suas fontes em `etimologias.js`, o agendador em `repeticao.js` e a interface dos cartões em `flashcards.js`. O conteúdo é preparado manualmente, não gerado automaticamente.
