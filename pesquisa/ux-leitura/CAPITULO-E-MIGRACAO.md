# Gênesis 1: cobertura atual e migração do leitor

## O que o leitor integrado oferece em Gn 1

| Camada | Cobertura | Procedência / limite |
|---|---:|---|
| Transcrição em sequência | 31 versículos, 538 ocorrências | Mesmo arquivo de Gênesis; sem modificar acentos, ligaturas ou pontuação. |
| Tradução própria e explicação da construção ao tocar no número | 31/31 | Gn 1,1–7: traduções das lições existentes e seleção nova das construções. Gn 1,8–31: leituras próprias e explicações curtas, **não** 24 lições completas. As citações de Matos Soares ficam nas sete lições que já as traziam. |
| Lições com glosa por posição e revisão | Gn 1,1–7 | Reutilizadas; não preenchidas automaticamente nos versículos novos. |
| Árvores | 538/538, 127 famílias | [Cada posição](GN-1-26-31.md) tem leitura local e referências. [534 têm galho selecionado](APROFUNDAMENTO-GN-1-C.md). As identidades vêm das anotações por posição, das decisões simples do inventário contextual ou de endereços revistos em `occurrences` (veja [a rodada de repetições](REPETICOES-GN-1.md)). |
| Explicação por posição | [538/538](APROFUNDAMENTO-GN-1-I.md) | A árvore dá a leitura antes da escolha do ramo. 449 posições realçam também palavras acompanhantes; 246 oferecem comparações no versículo. |
| Explore a família | 369 tópicos nas 127 fichas | [538 posições](APROFUNDAMENTO-GN-1-J.md); os mesmos tópicos podem ser retomados em diferentes ocorrências. |
| Bibliotecas históricas | Gn 1,1–3 | Nenhuma biblioteca é oferecida como se fosse do versículo seguinte. |

`core/build-src/LatineLege/Build/ChapterGuide.hs` cruza os endereços e as superfícies com a transcrição e não considera unidades verbais compostas como lemas para cada token. Em `editorial/apoio-gn-1/`, `construcoes-gn-1-7.json` e `capitulo-gn-1.json` trazem o apoio à frase; suas citações são verificadas no build. `arvores-gn-1.json` reúne a seleção etimológica. Exemplos de Gn 1,4–31 incluem *vidit* → *ver* e, via *vīsus* e *vīsiō*, *visão*; *firmaméntum*; *diem*/*dies*; *noctem*/*nocti*; *herbam*; *maris* e *seméntem*. Não ligar automaticamente *sēmen* a *semente* só pela grafia: o verbete português remete a *sēmentis* e o passo anterior não foi demonstrado nesta parcela.

A skill [famílias etimológicas de um versículo](../../.pi/skills/familias-etimologicas-versiculo/SKILL.md) orientou esta parcela, não autoriza marcar a pesquisa do capítulo como encerrada. A [matriz calculada](CONTRASTES-GN-1.md) identifica todas as ocorrências. A revisão de profundidade continua: conferir intermediários e rotas, distinguindo «sem galho selecionado», «ainda não consultado» e «análise pendente». As 538 ocorrências incluem reaproveitamentos; não são 538 investigações independentes. A rodada focada em *Appellavítque* e *médio* acrescentou também *dīvidō*, *vocō*, *bonus* e *ūnus*: seis famílias em doze posições.

## Escolhas do desenho

- Sem mapa. A ordem e a altura dos ramos servem à leitura, não codificam território, distância, data ou hierarquia entre línguas.
- Os prefixos compartilhados de um caminho formam um único nó visível. Para *inānis*, *inānīre* e *inānītiō* são dois nós latinos antes da bifurcação para português *inanição* e francês *inanition*. Português *inane* não é intermediário dessa cadeia. *Inānīre* é forma do verbo *ināniō*; o desenho abrevia a formação de *inānītiō* sobre o supino.
- Para *terra*, o nó lexical galego-português é compartilhado entre *terra* no galego e no português. *Terrestre*, via latim *terrestris*, é outro caminho. Não se extrapola essa bifurcação para empréstimos eruditos ou para formas cujo percurso não foi verificado, nem se impõe um esquema de ramificação a toda a Romania a partir do caso de uma palavra.

## Integração no leitor principal

`templates/index.html` e `assets/app.js` conservaram os 73 livros, os endereços, os índices, Explorar e Revisar. Em Gn 1 no modo Latim, o número abre tradução e flexões no texto, e a ocorrência ilustrada abre a árvore sem deslocar a página. `assets/etym-tree.js` e `.css` são compartilhados com o protótipo local. **Sentido e fontes** mantém a ficha com índices, marcação e evidência. F2 continua disponível nas palavras com árvore, sem a caixa automática de índices competir com a árvore. As glosas e o modo Tradução permanecem alternativas; outros capítulos conservam o comportamento anterior. A biblioteca deixa de recair indevidamente em Gn 1,1 nos versículos sem adendo.

`publication.genesis_guide` declara as entradas editoriais; o build usa as mesmas fontes contextualizadas já validadas, gera o conteúdo para `index.html`, acrescenta a alternativa sem JS e mantém a publicação em rotas autorizadas. Não foi copiado o HTML autônomo do protótipo para a raiz. Os totais e índices do corpus não mudam. A prática em fases continua no protótipo; não se introduz jogo no leitor principal.

`tests/chapter-guide-browser.cjs` faz a passagem Gn 1 → Gn 2 → Êxodo, compara as 538 superfícies do texto e das fichas com o corpus e confere o foco sem reflow e as 31 traduções estáticas. A promoção pública deve conferir também os fluxos legados e a whitelist do Pages; atlas/Jornada continuam fora da interface. A cobertura das fichas não resolve automaticamente os casos e tempos pendentes nem certifica as genealogias.
