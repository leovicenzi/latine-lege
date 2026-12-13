# Padrões gramaticais nas Estatísticas

Painel dentro de **Estatísticas**, com versão independente em [`estatisticas/gramatica/index.html`](../estatisticas/gramatica/index.html). O leitor continua reading-first; não passou a carregar o jogo experimental.

## O que se pode contar com segurança

Há três populações, que **não são intercambiáveis**:

1. **Grafia integral:** 612.431 tokens dos 73 livros. As partições por último caractere, últimos dois ou últimos três contam cada token uma vez por comprimento. Expansão de ligaturas, minúsculas e remoção de acentos existem só no cotejo analítico; não alteram a fonte nem o índice 2. Grafias de palavras inteiras, inclusive conjunções e enclíticos, também entram. Um final `-et` pode ser o próprio *et*. Não são sufixos morfológicos inferidos.
2. **Contexto revisto:** os **538 tokens de Gn1,1–31**, revistos manualmente por posição e construção. Seleção nominal: **170 substantivos com caso decidido + três com dativo/ablativo pendente**. Construções finitas: **98 com tempo decidido em 111 tokens + três ait com tempo pendente em três tokens** (101 construções / 114 tokens ao todo). Somente os registros decididos alimentam os mapas; pendências ficam listadas separadamente, sem repartição dupla. A seleção não é anotação completa de todas as classes: há **101 exclusões posicionais** de adjetivos/determinantes, pronomes, particípios/gerúndio e usos limítrofes. Não classificamos por terminação. O recorte está declarado nos dados (`reviewed_scope.refs/label`), não no código. As lições continuam apenas em Gn1,1–7; estes dados não inventam novas glosas ou traduções.
3. **Inventário verbal parcial, pesquisado no corpus inteiro:** 175 grafias declaradas de 13 verbos, sobretudo terceira pessoa singular/plural, com variantes e alguns enclíticos explicitamente listados. O mapa conta as grafias compatíveis, **não um ranking exaustivo de lemas nem os tempos efetivos das orações**. Inventários de tamanhos distintos não constituem comparação balanceada entre verbos. Faltam pessoas, vozes, formas nominais, contrações e tempos compostos. As formas ambíguas têm uma coluna própria e entram uma vez, não uma vez em cada interpretação.

Também são mostrados os totais dos quatro inventários nominais anteriores (principium, deus, caelum, terra), com links para paradigmas, exclusões, clíticos, exemplos e fontes. Isso não declara que são os quatro substantivos mais frequentes da Bíblia. Seus totais podem conter os -que explicitamente inventariados; não devem ser confundidos com as contagens só de formas livres.

**Ainda não existe uma anotação morfossintática integral deste corpus.** Logo não publicamos percentuais globais confirmados de nominativo, genitivo, declinações, verbos ou tempos. Para obter esse censo será preciso anotar/desambiguar ocorrências e construções em todo o corpus, tratar ambiguidades e revisar a qualidade — eventualmente com um processo editorial assistido e validação humana própria. Um corpus anotado de outra edição ou apenas parte dos livros não pode ser transferido como se fosse anotação desta edição. Nenhum novo modelo, serviço ou inferência automática foi introduzido.

## Análise contextual e padrões

No mapa nominal decidido há **80 acusativos, 45 nominativos, 21 genitivos, 13 ablativos e 11 dativos**. Por grupos lexicais: **55 da2ª, 49 da3ª, 47 da1ª, 16 da5ª e três da4ª**. O grupo da2ª inclui um plural grego excepcional (*Cete*), não um exemplo regular de seu paradigma. Esses números descrevem **a seleção do capítulo inicial de Gênesis**, não prevalência bíblica. Dativos estão presentes em Gn1,16.18.26.30; vocativo e locativo têm zero no mapa. Os três exemplos externos *uxóri* (Gn3,21), *Dómine* (Gn15,2) e *domi* (Gn27,15) permanecem fora das somas. Domus é misto, não paradigma regular da4ª. A camada original de Gn1,1–7 conserva seus 33 substantivos e 20 construções, sem alteração.

- A 1ª declinação mostra terra/terram, aqua/aquarum/aquis e o plural tenebrae. Genitivo/dativo singular e nominativo plural podem compartilhar -ae; dativo/ablativo plural compartilham -is.
- A 2ª mostra Deus/Dei, principio, caelum e firmamentum. Neutros podem manter a mesma grafia ao mudar de nominativo para acusativo. Caelum tem particularidades de gênero no plural; Deus tem vocativo irregular. O nominativo sozinho não define a classe.
- A 3ª mostra lux/lucem e nox/noctem; bases variam e há subgrupos consonânticos/em i. Não se deve tratar cada base como nova família.
- A 4ª aparece em spiritus; sua grafia pode ser sincrética, enquanto quantidade e construção diferenciam usos.
- A 5ª inclui faciem e dies/diem. -em também aparece na3ª: uma terminação não decide a declinação.
- Adjetivos também declinam, mas não são outra distribuição estatística implicitamente incorporada a este mapa. As tabelas de referência explicitam padrões regulares, não todos os nomes arcaicos, gregos e irregulares. O locativo residual fica separado.

Nas 98 construções temporalmente decididas há **46 perfeitos, 33 presentes, 17 imperfeitos e dois mais-que-perfeitos**. Por modo/voz: 43 indicativas ativas, 17 indicativas de forma/valor passivo, 25 subjuntivas ativas, cinco subjuntivas de forma/valor passivo, cinco imperativas ativas, duas imperativas de forma passiva e uma imperativa deponente. O mapa discrimina os eixos; não converte todas as ordens em imperativo. Treze construções de particípio + est contam uma vez cada; a soma é 98, não111. As três ait não entram num tempo artificialmente escolhido. O capítulo narrativo não demonstra a distribuição em salmos, profecias, leis ou epístolas.

- *Facta est* e os 12 *factum(que) est* são construções de perfeito passivo: não se acrescentam 13 presentes autônomos de sum. O particípio não é contado outra vez como substantivo. *Est anima vivens* (30) tem est autônomo e vivens modificador, não perfeito composto.
- *Fiat* é presente do subjuntivo com valor jussivo, não forma morfológica de imperativo. Fio/facio envolve supleção.
- As quatro conjugações se distinguem pelo infinitivo presente e sua quantidade: -āre, -ēre, -ĕre, -īre. Facio é 3ª em -io, não quinta conjugação. Sum, fero e fio exigem atenção própria; deponência é uma particularidade de voz/sentido, não mais uma conjugação regular.
- -t/-nt, -ba-, -tur/-ntur e certos perfeitos em -vit/-verunt ajudam no reconhecimento, mas não são analisadores suficientes. Dico/dixit e facio/fecit ilustram bases distintas.
- *Venit* sem quantidade pode ser presente ou perfeito. *Videre* pode ser infinitivo ou variante do perfeito plural. As grafias agudas do corpus marcam tonicidade, não fornecem a quantidade ausente. As ambiguidades não são desfeitas por normalização.
- Tempo, modo, voz, pessoa e número são eixos distintos. O futuro perfeito e o perfeito subjuntivo também podem compartilhar formas; presentes e futuros não são sempre traduções portuguesas literais. Infinitivos, particípios, gerundivos e tempos compostos demandam tratamento próprio.

### Decisões lexicais, de regência e limites

- *Réptile/reptília/réptili* e *volátile/volatílibus* são usos substantivos neutros lexicalizados da3ª; Lewis & Short distingue os usos adjetivais dos nominais e cita Gn1,24/21. *Volátile* em 20 é lido nominalmente, coordenado a reptile sob producant, não como verbo volare; o coletivo singular não implica um único animal. Não se impõe taxonomia zoológica moderna.
- *Cete* (21), com grandia, é acusativo neutro plural de objeto de creavit: plural grego excepcional ligado a cetos/cetus, registrado no grupo lexical da2ª com ressalva, sem fingir final latino regular em -a.
- *Animántibus* (28/30) é substantivo lexicalizado de origem participial (animo II.b em Lewis & Short), não verbo finito. *Vólucri* (30) é o substantivo volucris, ave, não adjetivo automaticamente deduzido de sua terminação.
- *Diéi/nocti* (16/18) e a série *píscibus…réptili* (26) são dativos por regência de praesum. *Animántibus/vólucri* (30) são destinatários de dedi, continuado do v.29. Já os três complementos sincréticos de *dominámini* (28: piscibus, volatilibus, animantibus) ficam com **dativo/ablativo pendente**: a fonte admite ambas as regências. Não são três ocorrências em cada caso.
- *Dominámini* (28) é imperativo presente deponente, com sentido ativo; *multiplicámini* (22/28) é imperativo presente de forma passiva de multiplico, verbo não deponente, com sentido reflexivo/intransitivo. *Multiplicéntur* (22) é subjuntivo jussivo, não imperativo morfológico. *Faciámus* (26) é subjuntivo exortativo da1ª plural. *Prodúxerant* (21) e *fécerat* (31) são mais-que-perfeitos, sem supor que todos os passados do capítulo são perfeitos.
- *Ait* (11/26/28) introduz fala narrativa. Lewis & Short registra presente com função de perfeito e tradição concorrente de perfeito homógrafo: as três ocorrências ficam temporalmente pendentes, uma construção cada. O contexto narrativo passado sozinho não decide entre presente histórico/perfeito.
- *Ad vescéndum* (30) é gerúndio de finalidade, não construção finita nem passiva por -ndum. Vescor é deponente de sentido ativo. Os modificadores vivens/viventem, faciens/facientem, habens, virentem, afferentem e dicens estão fora do mapa de construções finitas.
- Mantêm-se fora da seleção nominal *in medio*, *arida/aridam*, *masculum/feminam* e os usos temporais *vespere/mane*: são decisões editoriais limítrofes explícitas, não alegação de que toda tradição gramatical lhes atribua uma única classe. Os demais adjetivos/determinantes e pronomes revistos têm posições exatas em `exclusions`; não se anuncia análise morfossintática completa dessas classes.
- Os **29 lemas contextuais** são uma lista editorial independente. Nenhuma forma foi acrescentada aos **13 inventários globais / 175 grafias**, que conservam seus totais, assinaturas e ambiguidades. Ler um verbo novo no capítulo não o promove a ranking global.

## Decisões de representação gráfica

- **Dois mapas separados e empilhados:** casos×declinações e tempos×modo/voz, com denominadores próprios e população indicada acima de cada tabela. Cada painel pode usar a largura disponível; o mapa verbal não é espremido na metade da tela.
- **Colunas dimensionadas pelo conteúdo, sem sobreposição:** os mapas verbais usam largura intrínseca e espaço mínimo por coluna, não a divisão fixa que fazia palavras longas invadirem a célula vizinha. As formas ficam inteiras na tela; a rolagem é local à tabela, com região focável, instrução visível e navegação por setas. Na impressão, os painéis ficam empilhados e permitem quebra de linha para caber no papel, sem recortar ou ocultar formas.
- **Formas conjugadas visíveis em cada célula verbal:** no mapa contextual aparecem as construções exatas (inclusive facta est); no inventário global, uma grafia do primeiro encontro de cada forma, preservando acentos e sem pontuação. Variantes não encontradas são marcadas (0), não apresentadas como atestadas. Células sem inventário não recebem formas fabricadas. As contagens não mudam; formas repetidas no recorte são listadas uma vez e continuam contadas em todas as ocorrências.
- **Mapa separado de assinaturas verbais:** corpus inteiro, porém inventário parcial. Coluna ambígua; célula hachurada com traço quando não há forma inventariada. Não se fabrica um zero.
- **Intensidade log(1+n)** dentro de cada mapa: mantém células menores visíveis; os números exatos sempre aparecem. Tons de mapas diferentes não são comparáveis em valor absoluto.
- **Barras lineares** para os finais gráficos: comparação direta de tamanhos. Os 12 mais frequentes são exibidos, os outros são somados em nota; o JSON conserva todas as categorias, inclusive palavras curtas. Há tabela numérica equivalente, com parcela entre colchetes.
- **Tabelas de referência separadas das frequências:** paradigmas singular/plural, grupos nominais e verbais não recebem uma intensidade que fingiria frequência real.
- Contraste claro/escuro, impressão branca, números sem depender da cor, controles nativos, foco visível, tabelas roláveis sem alargar a página móvel, links de referência em outra aba e versão sem JS.
- Filtro de conjugação é visual e transitório: não recalcula denominadores, não persiste e não faz análise automática.

## Consequências para o jogo

As prioridades propostas são editoriais: relações Deus/Dei e terram/Terra; singular/plural com erat/erant; passado narrativo versus estado; construções completas com auxiliar; bases/supleção quando surgirem. Frequência e encontro próximo favorecem essas comparações, sem regras absolutas. A baixa frequência de creo não elimina a confusão relevante com creio/credo.

Não se usa zero na amostra para adiar universalmente dativo, vocativo, futuros ou subjuntivos. Também não se usa o ranking das 175 grafias como se fosse o ranking de todos os verbos. Os dados ajudam a escolher um primeiro teste; não medem dificuldade, domínio ou eficácia.

## Fontes e auditoria

`data/gramatica-fontes.json` preserva **14 registros originais**: **11 corpos consultados/utilizados** (nove páginas e duas imagens), uma categoria sem uso e duas falhas404. As imagens foram examinadas visualmente na pesquisa original, não novamente para esta ampliação. Acrescentam-se **oito releituras locais** de bytes obtidos anteriormente pelo agente principal, em `/tmp/ll-gramatica-gn1/`: cetus, reptilis, volatilis, animans (remissão a animo II.b), dominor, vescor, praesum e multiplico. As seções pertinentes foram efetivamente lidas e os hashes raw conferidos. Não foram feitas outras oito requisições. **Duas novas obtenções HTTP** (aio e volucris, ambas200) foram lidas para os limites temporais de ait e o uso nominal de volucri. Total: **24 registros / 21 corpos usados**, não 24 novas consultas de rede. Cada registro novo distingue data de obtenção e leitura/registro, seção, propósito e hashes do corpo recebido e do texto extraído. As fontes são Lewis & Short em Alatius; livros apenas citados nesses verbetes não foram consultados diretamente. Não se apresentam PDFs vinculados como leituras diretas.

Fonte gramatical: **Allen & Greenough, New Latin Grammar, edição digital Meagan Ayer / Dickinson College Commentaries (2014)**, §§35–39,160–163,170–173,193–196 e338. O conteúdo é usado como referência de definição/paradigma, não evidência de frequências bíblicas. As descrições portuguesas e os gráficos são próprios; não se republicam as imagens ou páginas integrais.

As bibliotecas Gn1,1–3, suas etimologias, os inventários flexionais e as sete lições são reutilizados; releitura local não é nova requisição HTTP. Os dados novos não modificam esses acervos. Auditoria, URL e SHA256 identificam a evidência obtida; hash não atesta verdade filológica.

## Reprodução e manutenção

- Editorial: `editorial/gramatica-contextual.json` (`reviewed_scope` declara o recorte; `nouns/units` decididos; `pending_nouns/pending_units` com alternativas e nota; `exclusions` por posição; `lexical_decisions` com fonte; `contextual_lemmas` independente de `verbs`; paradigmas e prioridades).
- Fontes/auditoria: `documental/gramatica-fontes.json`. As URLs anteriores `data/gramatica-contextual.json` e `data/gramatica-fontes.json` são cópias públicas exatas, reconstruídas por `resources` ou `sync`, não arquivos de edição. O caminho da auditoria citado na descrição histórica acima foi preservado como registro; não houve novas consultas na mudança física.
- Motor: `core/build-src/LatineLege/Build/Grammar.hs`; HTML em `GrammarRender.hs`, integrados diretamente ao compositor Haskell `Site`. As antigas pontes Python agora são adaptadores somente de testes. Os antigos geradores Python de flexões/gramática foram removidos. O painel independente e os relatórios publicados vêm da saída Haskell, após comparação integral com os anteriores.
- Entradas explícitas: bloco `analyses` de `editorial/projeto.json`. A gramática recebe o relatório flexional recém-calculado, nunca os totais antigos em disco. Os oráculos Python permanecem somente em `tests/`; não são dependências da construção Haskell.
- Referências de `sources.reused`: existência e confinamento no projeto são verificados, mas essa conferência não equivale a ler os documentos novamente. O manifesto registra `reference_checks` separado dos bytes de entrada; um relatório gerado não vira sua própria fonte.
- Interface: `assets/grammar.css`, `assets/grammar.js`; marcador `GRAMMAR_DASHBOARD` em `templates/index.html`.
- Gerados: `data/gramatica-contagens.json`, `estatisticas/gramatica/index.html`, seção correspondente em `index.html`.

Não edite mapas/JSON gerado à mão; edite a camada editorial e regenere. O gerador confere formas e intervalos exatos, referências, eixos, duplicação/sobreposição de unidades, inventários sem grafias duplicadas, fontes e partições. O relatório conserva hashes dos 73 livros e dos dois arquivos editoriais. Sincretismos não multiplicam ocorrências; não se remove -que por uma regra geral.

```sh
python3 scripts/construir.py
python3 scripts/construir.py --check
sh scripts/construir_haskell.sh build
sh scripts/construir_haskell.sh check
python3 -m unittest discover -s tests -q
node tests/vocabulary-model.cjs
PLAYWRIGHT_CHANNEL=chrome node tests/grammar-browser.cjs
```

O teste `tests/layout-browser.cjs` mede cada linha de texto em relação aos limites de sua própria célula, além da largura da página. Confere Estatísticas, painel independente, três bibliotecas e atlas em320/375/768/1280px, com detalhes abertos. A suíte gramatical também cobre1024/1600px, fontes alternativas, temas, impressão em largura A4 e ausência de JavaScript. Assim, um texto que invade a coluna vizinha não passa só porque a página inteira ainda cabe na tela.

O corpus inclui479 tokens entre colchetes. As contagens mantêm esses tokens e revelam os subconjuntos; fora dos colchetes não é garantia de texto bíblico criticamente depurado. A única preferência persistida continua sendo o tema. Não há rede obrigatória, serviço, rastreamento ou modelo. Revisão filológica externa, leitores de tela reais, Safari/Firefox e pesquisa humana de aprendizagem continuam pendentes.
