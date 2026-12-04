# Frequência: formas, lemas e bases no percurso

## Escopo

Esta primeira contagem acompanha **somente Gn 1,1–5**, os versículos incorporados às lições. Cada versículo entra uma única vez. A contagem não muda quando alguém recarrega a página: não há rastreamento, progresso pessoal ou frequência de revisões.

O corpus integral continua disponível, mas não entra automaticamente neste ranking. O objetivo é construir aos poucos um registro verificável dos reencontros na leitura.

## Contexto recuperado da análise anterior

Foram localizadas duas conversas anteriores no projeto jgabc, de 18 de outubro de 2026:

- A análise por formas dos 73 livros ignorava números de referência, removia pontuação, normalizava minúsculas e acentos, expandia æ/œ e mantinha separadas as flexões. Informava 612.431 ocorrências, 46.316 formas e 51.038 ocorrências de et.
- Outra análise experimentava lematização com Stanza sobre formas isoladas e bigramas. Seu total era diferente (614.930), e identificou fragmentações artificiais em ligaturas com marcas combinantes. Não há equivalência automática entre esses resultados.

Esses números são **resultados históricos relatados, não recalculados nem certificados pelo novo projeto**. Não os misturamos ao ranking da lição. Também não herdamos a interpretação “lema = conceito” nem a suposição de que lematização sem contexto seja infalível. Caso e número diferentes podem pertencer ao mesmo lema; ambiguidades lexicais reais exigem contexto. Não copiamos os históricos privados para o repositório.

Da análise de cithara em outra conversa aproveitamos a distinção entre flexões de uma palavra e derivados de sua família: cithara e citharam podem ser agrupados por lema; uma palavra para o tocador de cítara não deve entrar automaticamente como flexão desse substantivo.

## Três unidades diferentes

1. **Forma normalizada:** Terra → terra, terram. → terram, ténebræ → tenebrae. terra e terram continuam distintas.
2. **Lema contextual:** as duas formas anteriores são anotadas como terra. Deus e Dei → deus. erat e erant → sum. Lema é entrada de dicionário, não “conceito”.
3. **Base didática:** terr- é o segmento anotado que ajuda a reconhecer terra/terram. Não é uma reconstrução etimológica nem um stemmer universal. As bases são definidas manualmente por ocorrência; não deduzidas removendo finais.

O agrupamento por lema e por base pode coincidir neste recorte, mas não são a mesma coisa. era- é a base visível em erat/erant e não em todas as flexões de sum; fer- de ferebatur não permite inventar uma evolução para outras bases do verbo. Uma palavra pode ganhar outra base anotada ao longo da leitura sem mudar de lema.

Em Gn 1,3, dixitque é uma forma escrita única: recebe o lema dico e a base dix-, sem acrescentar uma ocorrência de et para a conjunção enclítica -que. fiat recebe o lema fio; facta recebe facio. Mantemos essas duas entradas de dicionário distintas, embora fio funcione como passivo de facio nesta passagem. A relação gramatical é explicada na lição, não transformada silenciosamente em fusão de lemas. est recebe sum e base es-, enquanto erat/erant mantêm era-. lux aparece duas vezes com a base didática visível lux-, sem supor que futuras formas como lucis conservem essa grafia.

Em Gn 1,4, lucem reencontra o lema lux, mas introduz a base didática luc-, distinta de lux-. ténebris reencontra o lema tenebrae e a base tenebr-. esset reencontra sum e es-. quod é anotado como conjunção quod, não como pronome qui, pois introduz aqui o conteúdo da percepção. bona recebe o lema de adjetivo bonus, feminino singular no contexto; vidit recebe video e divisit recebe divido. Não fundimos esses dois verbos por semelhança gráfica.

Em Gn 1,5, Diem e dies recebem o lema dies e a base die-, contando como duas formas e um reencontro de lema dentro do versículo. ténebras reencontra tenebrae/tenebr-. factumque permanece uma forma escrita única, com lema facio e base fact-, como facta; não gera um token que separado. Appellavitque também permanece indiviso na contagem e recebe appello. unus é anotado como unus, não primus, apesar de “primeiro” na tradução de referência. vespere é vinculado ao lema vesper; mane é anotado como mane, sem base didática nesta etapa. Noctem recebe nox/noct-, sem ainda haver uma ocorrência da forma nox no percurso.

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
- `corpus/vulgate/`: texto de referência. O gerador verifica que os tokens correspondem exatamente a ele e rejeita referências duplicadas.
- `data/repeticoes.json`: log completo e rankings gerados.
- `docs/LOG-LEITURAS.md`: log legível por versículo e por ocorrência.
- `index.html`, entre os marcadores `FREQUENCY`: resumo estático gerado, sem fetch ou dependência de JavaScript.

```sh
python3 scripts/frequencia.py
python3 scripts/frequencia.py --check
python3 -m unittest discover -s tests -v
```

O gerador só substitui sua região marcada do HTML. As traduções e explicações continuam editoriais. Reexecutar o gerador não duplica ocorrências e não depende de relógio, rede ou estado de sessão.

## Como ler o log

Para cada ocorrência, há dois contadores anteriores:

- `previous_in_reading`: quantas ocorrências da mesma forma/lema/base já apareceram no percurso, inclusive antes no próprio versículo;
- `previous_in_prior_verses`: quantas já tinham aparecido antes de começar o versículo atual.

Assim, Terra em Gn 1,2 é uma **forma nova**, mas tem um encontro anterior de lema terra e base terr-. O segundo super reencontra a forma no mesmo versículo, não no anterior. erant é forma nova que reencontra o lema sum e a base era- já presentes em erat.

Rankings usam contagem decrescente; empates têm a mesma posição e ordem alfabética de exibição (1, 2, 2, 4). Não removemos palavras gramaticais: sua repetição também ajuda a aprender.

## Ao acrescentar um versículo

1. Conferir a citação no corpus e inserir a lição no HTML com IDs únicos.
2. Acrescentar exatamente uma entrada ordenada em `data/leituras.json` e anotar cada token em contexto.
3. Revisar ambiguidades de lema e base; não usar apenas semelhança gráfica. Bases desconhecidas ficam `null`.
4. Executar o gerador e os testes, conferir totais e os reencontros no diff.
5. Não confundir o número de ocorrências no recorte com frequência no corpus integral ou desempenho do estudante.
