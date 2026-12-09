# Padrões gramaticais nas Estatísticas

Painel dentro de **Estatísticas**, com versão independente em [`estatisticas/gramatica/index.html`](../estatisticas/gramatica/index.html). O leitor continua reading-first; não passou a carregar o jogo experimental.

## O que se pode contar com segurança

Há três populações, que **não são intercambiáveis**:

1. **Grafia integral:** 612.431 tokens dos 73 livros. As partições por último caractere, últimos dois ou últimos três contam cada token uma vez por comprimento. Expansão de ligaturas, minúsculas e remoção de acentos existem só no cotejo analítico; não alteram a fonte nem o índice 2. Grafias de palavras inteiras, inclusive conjunções e enclíticos, também entram. Um final `-et` pode ser o próprio *et*. Não são sufixos morfológicos inferidos.
2. **Contexto revisto:** os 91 tokens de Gn1,1–7. Dentre eles, selecionamos **33 substantivos** e **20 construções verbais em 23 tokens**. Só esses registros alimentam os mapas de casos/declinações e de tempo/modo/voz. Não classificamos automaticamente adjetivos, pronomes ou usos limítrofes de *vespere/mane* como substantivos. Os demais tokens não foram artificialmente distribuídos pelas categorias.
3. **Inventário verbal parcial, pesquisado no corpus inteiro:** 175 grafias declaradas de 13 verbos, sobretudo terceira pessoa singular/plural, com variantes e alguns enclíticos explicitamente listados. O mapa conta as grafias compatíveis, **não um ranking exaustivo de lemas nem os tempos efetivos das orações**. Inventários de tamanhos distintos não constituem comparação balanceada entre verbos. Faltam pessoas, vozes, formas nominais, contrações e tempos compostos. As formas ambíguas têm uma coluna própria e entram uma vez, não uma vez em cada interpretação.

Também são mostrados os totais dos quatro inventários nominais anteriores (principium, deus, caelum, terra), com links para paradigmas, exclusões, clíticos, exemplos e fontes. Isso não declara que são os quatro substantivos mais frequentes da Bíblia. Seus totais podem conter os -que explicitamente inventariados; não devem ser confundidos com as contagens só de formas livres.

**Ainda não existe uma anotação morfossintática integral deste corpus.** Logo não publicamos percentuais globais confirmados de nominativo, genitivo, declinações, verbos ou tempos. Para obter esse censo será preciso anotar/desambiguar ocorrências e construções em todo o corpus, tratar ambiguidades e revisar a qualidade — eventualmente com um processo editorial assistido e validação humana própria. Um corpus anotado de outra edição ou apenas parte dos livros não pode ser transferido como se fosse anotação desta edição. Nenhum novo modelo, serviço ou inferência automática foi introduzido.

## Análise contextual e padrões

No recorte de substantivos, há 14 acusativos, 12 nominativos, quatro ablativos e três genitivos. A distribuição por grupos é 13 da2ª, dez da1ª, seis da3ª, três da5ª e um da4ª. Esses números descrevem **os exemplos selecionados no começo de Gênesis**, não prevalência bíblica. Dativo, vocativo e locativo têm zero nesse mapa, mas aparecem em exemplos adicionais identificados como externos: *uxóri* (Gn3,21), *Dómine* (Gn15,2) e *domi* (Gn27,15). Esses três exemplos não são somados ao recorte. Domus é misto, não paradigma regular da4ª.

- A 1ª declinação mostra terra/terram, aqua/aquarum/aquis e o plural tenebrae. Genitivo/dativo singular e nominativo plural podem compartilhar -ae; dativo/ablativo plural compartilham -is.
- A 2ª mostra Deus/Dei, principio, caelum e firmamentum. Neutros podem manter a mesma grafia ao mudar de nominativo para acusativo. Caelum tem particularidades de gênero no plural; Deus tem vocativo irregular. O nominativo sozinho não define a classe.
- A 3ª mostra lux/lucem e nox/noctem; bases variam e há subgrupos consonânticos/em i. Não se deve tratar cada base como nova família.
- A 4ª aparece em spiritus; sua grafia pode ser sincrética, enquanto quantidade e construção diferenciam usos.
- A 5ª inclui faciem e dies/diem. -em também aparece na3ª: uma terminação não decide a declinação.
- Adjetivos também declinam, mas não são outra distribuição estatística implicitamente incorporada a este mapa. As tabelas de referência explicitam padrões regulares, não todos os nomes arcaicos, gregos e irregulares. O locativo residual fica separado.

Nas construções verbais revistas há **11 perfeitos, seis imperfeitos e três presentes**, com modo/voz discriminados. Oito unidades são perfeito indicativo ativo e três perfeito indicativo passivo; há quatro imperfeitos indicativos ativos, um passivo e um imperfeito subjuntivo; dois presentes subjuntivos com valor passivo (Fiat) e um ativo (dividat). A soma é 20, não23. Essa preferência pelo passado é esperável no recorte narrativo, mas não demonstra a distribuição em salmos, profecias, leis ou epístolas.

- *Facta est* e os dois *factum(que) est* são perfeitos passivos: não se acrescentam três presentes autônomos de sum. O particípio não é contado outra vez como substantivo.
- *Fiat* é presente do subjuntivo com valor jussivo, não forma morfológica de imperativo. Fio/facio envolve supleção.
- As quatro conjugações se distinguem pelo infinitivo presente e sua quantidade: -āre, -ēre, -ĕre, -īre. Facio é 3ª em -io, não quinta conjugação. Sum, fero e fio exigem atenção própria; deponência é uma particularidade de voz/sentido, não mais uma conjugação regular.
- -t/-nt, -ba-, -tur/-ntur e certos perfeitos em -vit/-verunt ajudam no reconhecimento, mas não são analisadores suficientes. Dico/dixit e facio/fecit ilustram bases distintas.
- *Venit* sem quantidade pode ser presente ou perfeito. *Videre* pode ser infinitivo ou variante do perfeito plural. As grafias agudas do corpus marcam tonicidade, não fornecem a quantidade ausente. As ambiguidades não são desfeitas por normalização.
- Tempo, modo, voz, pessoa e número são eixos distintos. O futuro perfeito e o perfeito subjuntivo também podem compartilhar formas; presentes e futuros não são sempre traduções portuguesas literais. Infinitivos, particípios, gerundivos e tempos compostos demandam tratamento próprio.

## Decisões de representação gráfica

- **Dois mapas pequenos lado a lado:** casos×declinações e tempos×modo/voz, com denominadores próprios e população indicada acima de cada tabela.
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

`data/gramatica-fontes.json` registra **14 obtenções/tentativas**, distinguindo **11 corpos consultados/utilizados** (nove páginas e duas imagens), uma página de categoria obtida sem uso como evidência e duas falhas404. As tabelas em imagens de casos das cinco declinações foram efetivamente examinadas visualmente. Não se apresentam os PDFs vinculados ou livros secundários como leituras diretas.

Fonte gramatical: **Allen & Greenough, New Latin Grammar, edição digital Meagan Ayer / Dickinson College Commentaries (2014)**, §§35–39,160–163,170–173,193–196 e338. O conteúdo é usado como referência de definição/paradigma, não evidência de frequências bíblicas. As descrições portuguesas e os gráficos são próprios; não se republicam as imagens ou páginas integrais.

As bibliotecas Gn1,1–3, suas etimologias, os inventários flexionais e as sete lições são reutilizados; releitura local não é nova requisição HTTP. Os dados novos não modificam esses acervos. Auditoria, URL e SHA256 identificam a evidência obtida; hash não atesta verdade filológica.

## Reprodução e manutenção

- Editorial: `data/gramatica-contextual.json` (anotações por ocorrência, unidades verbais, inventários, paradigmas e prioridades).
- Fontes/auditoria: `data/gramatica-fontes.json`.
- Motor: `scripts/gramatica.py`, integrado a `scripts/construir.py`.
- Interface: `assets/grammar.css`, `assets/grammar.js`; marcador `GRAMMAR_DASHBOARD` em `templates/index.html`.
- Gerados: `data/gramatica-contagens.json`, `estatisticas/gramatica/index.html`, seção correspondente em `index.html`.

Não edite mapas/JSON gerado à mão; edite a camada editorial e regenere. O gerador confere formas e intervalos exatos, referências, eixos, duplicação/sobreposição de unidades, inventários sem grafias duplicadas, fontes e partições. O relatório conserva hashes dos 73 livros e dos dois arquivos editoriais. Sincretismos não multiplicam ocorrências; não se remove -que por uma regra geral.

```sh
python3 scripts/construir.py
python3 scripts/construir.py --check
python3 scripts/frequencia.py --check
python3 -m unittest discover -s tests -q
node tests/vocabulary-model.cjs
PLAYWRIGHT_CHANNEL=chrome node tests/grammar-browser.cjs
```

O corpus inclui479 tokens entre colchetes. As contagens mantêm esses tokens e revelam os subconjuntos; fora dos colchetes não é garantia de texto bíblico criticamente depurado. A única preferência persistida continua sendo o tema. Não há rede obrigatória, serviço, rastreamento ou modelo. Revisão filológica externa, leitores de tela reais, Safari/Firefox e pesquisa humana de aprendizagem continuam pendentes.
