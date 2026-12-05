# Frequência: formas, lemas e bases no percurso

## Escopo

O leitor separa três recortes, sem misturar preparação editorial com aprendizado:

1. **Conteúdo preparado:** Gn 1,1–6, com 71 ocorrências, 51 formas, 36 lemas e 31 bases didáticas (51 ocorrências com base). Cada versículo entra uma vez em `data/repeticoes.json`, independentemente de visitas ou revisões. É um registro editorial verificável, não um histórico pessoal.
2. **Marcado como lido nesta sessão:** somente versículos explicitamente marcados pelo leitor. Navegar ou consultar uma palavra não marca leitura. As formas são contadas a partir do texto; lemas/bases cobrem apenas as passagens que também têm anotação editorial. Desmarcar remove o versículo; marcar novamente não duplica. Tudo fica na memória da página e desaparece ao recarregar.
3. **Vulgata inteira:** contagem reproduzível de **formas**, sem lematização global ou inferência de bases. Os 73 livros atuais têm 35.809 linhas de versículo, 612.431 ocorrências e 46.316 formas. `et` aparece 51.038 vezes com esta normalização.

A aba **Estatísticas** mantém, separadamente, os novos índices de primeira aparição: 51.272 grafias exatas e 46.259 grupos provisórios. Esses IDs não são posições nos rankings. O primeiro preserva caixa/acentos/ligaturas; o segundo tem análise lexical parcial, não lematização integral. Veja `INDICES.md` para os critérios, a cobertura das famílias propostas e a concordância completa.

Os rankings exibem recorte e cobertura. Ocorrência não significa compreensão, memorização ou domínio. Não há perfil pessoal persistido, rastreamento, agenda de revisão ou mistura das respostas com as contagens.

## Contexto recuperado da análise anterior

Foram localizadas duas conversas anteriores no projeto jgabc, de 18 de outubro de 2026:

- A análise por formas dos 73 livros ignorava números de referência, removia pontuação, normalizava minúsculas e acentos, expandia æ/œ e mantinha separadas as flexões. Informava 612.431 ocorrências, 46.316 formas e 51.038 ocorrências de et.
- Outra análise experimentava lematização com Stanza sobre formas isoladas e bigramas. Seu total era diferente (614.930), e identificou fragmentações artificiais em ligaturas com marcas combinantes. Não há equivalência automática entre esses resultados.

Esses relatos históricos não são fonte de verdade do projeto. A construção atual recalculou independentemente a contagem de formas, reproduzindo os 612.431 tokens, 46.316 formas e 51.038 encontros de et; não reproduziu nem certificou a lematização experimental. Não misturamos nenhum desses recortes ao ranking das lições. Também não herdamos a interpretação “lema = conceito” nem a suposição de que lematização sem contexto seja infalível. Caso e número diferentes podem pertencer ao mesmo lema; ambiguidades lexicais reais exigem contexto. Não copiamos os históricos privados para o repositório.

Da análise de cithara em outra conversa aproveitamos a distinção entre flexões de uma palavra e derivados de sua família: cithara e citharam podem ser agrupados por lema; uma palavra para o tocador de cítara não deve entrar automaticamente como flexão desse substantivo.

## Três unidades diferentes

1. **Forma normalizada:** Terra → terra, terram. → terram, ténebræ → tenebrae. terra e terram continuam distintas.
2. **Lema contextual:** as duas formas anteriores são anotadas como terra. Deus e Dei → deus. erat e erant → sum. Lema é entrada de dicionário, não “conceito”.
3. **Base didática:** terr- é o segmento anotado que ajuda a reconhecer terra/terram. Não é uma reconstrução etimológica nem um stemmer universal. As bases são definidas manualmente por ocorrência; não deduzidas removendo finais.

O agrupamento por lema e por base pode coincidir neste recorte, mas não são a mesma coisa. era- é a base visível em erat/erant e não em todas as flexões de sum; fer- de ferebatur não permite inventar uma evolução para outras bases do verbo. Uma palavra pode ganhar outra base anotada ao longo da leitura sem mudar de lema.

Em Gn 1,3, dixitque é uma forma escrita única: recebe o lema dico e a base dix-, sem acrescentar uma ocorrência de et para a conjunção enclítica -que. fiat recebe o lema fio; facta recebe facio. Mantemos essas duas entradas de dicionário distintas, embora fio funcione como passivo de facio nesta passagem. A relação gramatical é explicada na lição, não transformada silenciosamente em fusão de lemas. est recebe sum e base es-, enquanto erat/erant mantêm era-. lux aparece duas vezes com a base didática visível lux-, sem supor que futuras formas como lucis conservem essa grafia.

Em Gn 1,4, lucem reencontra o lema lux, mas introduz a base didática luc-, distinta de lux-. ténebris reencontra o lema tenebrae e a base tenebr-. esset reencontra sum e es-. quod é anotado como conjunção quod, não como pronome qui, pois introduz aqui o conteúdo da percepção. bona recebe o lema de adjetivo bonus, feminino singular no contexto; vidit recebe video e divisit recebe divido. Não fundimos esses dois verbos por semelhança gráfica.

Em Gn 1,5, Diem e dies recebem o lema dies e a base die-, contando como duas formas e um reencontro de lema dentro do versículo. ténebras reencontra tenebrae/tenebr-. factumque permanece uma forma escrita única, com lema facio e base fact-, como facta; não gera um token que separado. Appellavitque também permanece indiviso na contagem e recebe appello. unus é anotado como unus, não primus, apesar de “primeiro” na tradução de referência. vespere é vinculado ao lema vesper; mane é anotado como mane, sem base didática nesta etapa. Noctem recebe nox/noct-, sem ainda haver uma ocorrência da forma nox no percurso.

Em Gn 1,6, aquárum, aquas e aquis reencontram aqua/aqu-. Dívidat reencontra o lema divido de divísit, mas usa a base divid-, não divis-. Dixit reencontra dico/dix-, sem ser a mesma forma escrita de Dixítque. Quoque é uma palavra independente. Ab e a são formas diferentes do mesmo lema a. Médio recebe medius/medi-, anotado conforme o uso substantivado no contexto; firmaméntum recebe firmamentum/firmament-.

As bases são escolhas de segmentação pedagógica, não uma análise morfológica completa: spirit- não descreve sozinho todo o tema flexional de spiritus. de- só anota o segmento de Deus/Dei; não agrupa a preposição de nem outras palavras que comecem com essas letras. Partículas como et, in, autem e super recebem base `null` e continuam contadas por forma e lema. O ranking de bases é, portanto, parcial e explicita sua cobertura.

## Normalização

1. Usar apenas o campo textual de cada versículo selecionado, sem capítulo/versículo numéricos.
2. Converter para minúsculas.
3. Decompor em Unicode NFD e remover marcas combinantes **antes** de segmentar, para não quebrar palavras nas marcas de acento.
4. Expandir æ → ae e œ → oe.
5. Extrair sequências de letras: pontuação e números não são palavras.
6. Preservar i/j e u/v. Não separar enclíticas como -que; não fazer stemming.

A citação original nunca é normalizada na página. A anotação mantém grafia e pontuação exatas do corpus. Nesta versão, cada token editorial é uma palavra delimitada por espaço; o gerador rejeita tokens que, após normalização, não resultem em exatamente uma palavra. Novos tipos de segmentação exigem decisão explícita e testes.

## Fonte de verdade e geração

- `data/leituras.json`: referências ordenadas e anotações manuais por ocorrência (grafia, lema, base opcional).
- `data/licoes/*.json`: glosas, cenas, traduções e perguntas editoriais; as palavras e os metadados devem corresponder às anotações.
- `corpus/vulgate/`: texto de referência imutável. Os geradores conferem os tokens e rejeitam referências duplicadas.
- `data/repeticoes.json`: log completo e rankings do conteúdo preparado.
- `docs/LOG-LEITURAS.md`: log editorial legível por versículo e ocorrência.
- `assets/corpus-frequency.js`: ranking global de formas, gerado diretamente do corpus com a mesma função de normalização, carregado só ao pedir esse recorte.
- `assets/books/*.js` e `data/catalogo.json`: livros e catálogo gerados para navegação local, inclusive com `file://`; não exigem fetch, rede externa ou servidor.
- `index.html`: gerado de `templates/index.html`; incorpora as lições e o relatório editorial para a interface. `licoes.html` conserva todo o apoio em uma alternativa sem JavaScript.

```sh
python3 scripts/construir.py          # gera todo o leitor, inclusive contagens
python3 scripts/construir.py --check  # confere todos os derivados sem escrever
python3 scripts/frequencia.py         # gera apenas JSON e log editorial
python3 scripts/frequencia.py --check
python3 -m unittest discover -s tests -v
```

Não existe mais região `FREQUENCY` editável no HTML. Traduções, glosas e explicações permanecem editoriais em JSON. Reexecutar a construção não duplica ocorrências nem depende de relógio, rede ou estado de sessão. O ranking de leitura da sessão é calculado em memória pela interface, nunca escrito nos arquivos gerados.

## Como ler o log

Para cada ocorrência, há dois contadores anteriores:

- `previous_in_reading`: quantas ocorrências da mesma forma/lema/base já apareceram no percurso, inclusive antes no próprio versículo;
- `previous_in_prior_verses`: quantas já tinham aparecido antes de começar o versículo atual.

Assim, Terra em Gn 1,2 é uma **forma nova**, mas tem um encontro anterior de lema terra e base terr-. O segundo super reencontra a forma no mesmo versículo, não no anterior. erant é forma nova que reencontra o lema sum e a base era- já presentes em erat.

Rankings usam contagem decrescente; empates têm a mesma posição e ordem alfabética de exibição (1, 2, 2, 4). Não removemos palavras gramaticais: sua repetição também ajuda a aprender.

## Ao acrescentar um versículo

1. Conferir o corpus e criar `data/licoes/Livro-capitulo-versiculo.json`, seguindo as lições existentes. Preservar IDs de perguntas e usar IDs novos únicos.
2. Acrescentar exatamente uma entrada ordenada em `data/leituras.json` e anotar cada token em contexto.
3. Revisar ambiguidades de lema e base; não usar apenas semelhança gráfica. Bases desconhecidas ficam `null`. Não transferir glosas automaticamente de outra ocorrência.
4. Executar `python3 scripts/construir.py` e os testes; conferir texto, totais e reencontros no diff. A construção inclui o gerador de frequência.
5. Não confundir o número de ocorrências no recorte com frequência no corpus integral ou desempenho do estudante.
