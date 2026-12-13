# Biblioteca de Gn 1,2

Biblioteca opcional, no mesmo formato da de Gn 1,1: [abrir a página](../adendos/genesis-1-2/index.html). Não é uma nova etapa obrigatória nem uma substituição do leitor.

## Conteúdo e construção

- **22 testemunhos de tradução**, em nove línguas: latim, português, espanhol, francês, italiano, inglês, catalão, galego e romeno.
- **18 fichas contextuais**, uma por posição do versículo, inclusive os três `et` e os dois `super`.
- **13 comentários**: Jerônimo, Basílio, Ambrósio, Agostinho (duas fichas), Beda, Isidoro, Alcuíno, Glossa ordinaria, Comestor, Tomás de Aquino, Rashi e Nicolau de Lira.
- **3 fichas de transmissão/comparação** e **10 exercícios**, com respostas inicialmente ocultas.
- **37 fontes utilizadas**: 36 respostas externas e uma fonte local de proveniência.
- **42 tentativas de obtenção**: 36 consultadas e utilizadas, cinco obtidas mas não utilizadas como evidência e uma resposta inadequada. Todas retornaram HTTP 200; não houve falha de transporte nesse conjunto. Isso não equivale a 42 fontes lidas/utilizadas.

Origem editorial: `editorial/adendos/genesis-1-2.json`; auditoria: `documental/adendos/genesis-1-2-consultas.json`. As URLs públicas `data/adendos/...` continuam como cópias exatas reconstruíveis, nunca como arquivos de edição. Estrutura em `templates/adendo-genesis-1-2.html`; renderização/validação compartilhada com Gn 1,1 no módulo Haskell `Library`, integrado por `Site`. O bloco `publication` de `editorial/projeto.json` declara explicitamente as três bibliotecas e seus caminhos. `sh scripts/construir_haskell.sh sync` gera as páginas; dados, auditorias e HTML da biblioteca foram preservados na migração.

Os dados e as citações da biblioteca anterior permanecem intactos; foi acrescentado apenas um link de continuação à sua página. No leitor, o link da biblioteca aponta para Gn 1,2 ao selecionar esse versículo; nos demais contextos conserva a entrada de Gn 1,1. Continua abrindo em nova aba com `rel="noopener"`, sem apagar as marcas da aba original. `licoes.html` também dá acesso a ambas.

```sh
python3 scripts/construir.py
python3 scripts/construir.py --check
sh scripts/construir_haskell.sh build
sh scripts/construir_haskell.sh check
python3 -m unittest discover -s tests -v
node tests/vocabulary-model.cjs
# Com Playwright e um navegador instalado:
node tests/addendum-browser.cjs
node tests/addendum-next-browser.cjs
```

## O que foi efetivamente consultado

### Traduções

Foram lidos os segmentos de Gn 1,2 no Vaticano (Nova Vulgata), Wikisource (Sacy/1855 e Segond/1910), LaParola (Volgare, Martini, Diodati), CEI2008, USCCB/NABRE, BibleGateway (KJV, Wycliffe/Noble, Douay1899, NET, NVI-PT, ARC2009, RVA, RVR1960), BCI catalã, A Biblia Galega e BibliaOrtodoxa.ro. As chamadas de notas foram separadas do texto; as notas NET, CEI e NABRE foram lidas e utilizadas, não confundidas com a redação do versículo.

**Figueiredo**: examinadas visualmente a página digital `n6` (p.1, Gn I,2) e a folha de rosto `n2` do exemplar de Lisboa, **1885**, Archive.org `india.history.resource.105919`. A citação conserva `vãa`, `cobrião`, `abysmo`, `Espirito`, `Deos` e `agoas`. A hifenização de fim de linha `tré-vas` foi reunida como `trévas`, preservando o acento; as quebras de linha e espaços de composição não foram reproduzidos. Não se deduziu daí uma redação portuguesa medieval nem uma mudança fonética certificada.

**Controles de data**: metadados LaParola distinguem Jenson1471/reimpressão1882–1887, conclusão de Martini1781 e Diodati1607/revisão1821/edição1877. A informação KJV do próprio provedor identifica impressão1987, não a primeira1611. Os créditos de Noble2001, Douay1899, NVI©1993/2000, ARC2009 e RVR1960/1988 foram lidos nas páginas correspondentes. Metadados gerais de Wycliffe e RVA foram obtidos, mas não usados para certificar redação medieval ou impressão1909. As informações já documentadas da família de tradução em Gn 1,1 não tornam antigas as palavras de um portal moderno.

**Português local**: a Vulgata mantém integralmente o versículo do corpus, com acentos, ligatura, pontuação e `erant`. Matos Soares aparece apenas em breve citação atribuída de Gn 1,2, idêntica à lição já preparada. Não foi copiado/publicado seu corpus integral.

### Comentários antigos e medievais

- **Basílio, Hexaemeron II §§1–6**, especialmente §6: lida a tradução inglesa de Blomfield Jackson, NPNF1895. A terra ainda sem ornamento e luz, as trevas e a preferência pelo Espírito Santo foram distinguidas da leitura como ar. O sírio que explica a ave não foi automaticamente identificado com Efrém.
- **Ambrósio, Hexaemeron I, 7.25–8.30**, especialmente25–26 e29: lida a transcrição latina da PL14. `Invisibilis et incomposita`, a crítica ao argumento de eternidade baseado em `erat`, `superferebatur` e `fovebat` não foram harmonizados ao corpus.
- **Jerônimo, Questões hebraicas, Gn1,2**: lido o latim; `MEREFETH`, `incubabat, sive confovebat`, ave e ação vivificadora. A explicação não foi declarada a única tradução lexical admissível.
- **Agostinho, Confissões XII3–8 e24–25; XIII4–9 §§5–10**: lida a tradução inglesa de J. G. Pilkington, NPNF1887. Matéria informe, intenção de Moisés, leitura trinitária e caridade/repouso são camadas identificadas, não uma paráfrase única do versículo.
- **Beda, In Genesim I, PL91 cols.15–16**: a imagem `page/n11.jpg` foi examinada visualmente, em particular15D–16A e16C. `Superferebatur` é explicado não por posição local, mas por poder divino, com a imagem da vontade do artífice e conclusão trinitária. A imagem anterior, cols.13–14, foi obtida, mas não contada como evidência nova dessa ficha.
- **Isidoro, Quaestiones, In Genesin I §2, PL83 col.209**: lido o latim da aplicação à carne, doutrina, ignorância e coração. Não foi inserida como tradução literal de Terra/ténebræ.
- **Alcuíno, perguntas29–30, PL100 cols.519D–520A**: lido o latim sobre poder vivificador e terra invisível/incomposita, preservando a distinção entre redação e variantes editoriais/manuscritas.
- **Glossa ordinaria, Gloss-e Gn1,2**: lidos o texto e glosas interlineares/marginais pertinentes. Distinguem-se carne/doutrina, privação de luz, poder criador, atribuições a Beda/Agostinho e aparato `erant`, `Dei/Domini`. Não se atribui a compilação inteira a um só autor.
- **Comestor, Historia scholastica/Genesis cap.II**: lido o latim sobre falta de ornamento, ausência de luz, artífice e ave. História bíblica/comentário não é uma nova tradução completa.
- **Tomás, Suma I q.66 a.1**: lida a tradução inglesa dos dominicanos, corpo e respostas finais aos argumentos em contrário. Não se confundem as posições de Agostinho e de outros santos nem o movimento corporal com a vontade criadora.
- **Nicolau de Lira, Gloss-e Gn1,2, postilla §§1–4**: lido o latim da explicação sobre água, plantas, abismo e artífice. `Moraliter`, `differentia` e `additiones` não foram fundidas à postilla nem atribuídas indiferentemente a Lira.
- **Rashi, Gn1,2**: lidos o texto hebraico exibido e a tradução inglesa de Rosenbaum/Silbermann1929–1934 na API Sefaria. Vazio, águas, trono da Glória e pomba estão numa tradição judaica distinta, não trinitária. As formas francesas `estordison` e `acoveter` são identificadas como glosas mediadas pelo testemunho editorial; não constituem Bíblia francesa corrida ou colação de manuscritos.

O texto hebraico de Gn1,2 da API Sefaria (`Miqra according to the Masorah`) e a transcrição grega de Gn1 do Wikisource foram lidos como controles das expressões comparadas. Não se identificou um exemplar crítico da transcrição grega; não se fez reconstrução do original nem certificação de etimologias apenas por semelhança.

## Diferenças preservadas

1. **`Terra ... erat` / `ténebræ erant`**: sujeitos e números distintos; sujeito não significa agente.
2. **`erant` / ausência de verbo expresso**: corpus e Nova Vulgata mantidos separados.
3. **`inánis/vácua` / `invisibilis/incomposita`**: não são citações idênticas; autores comentam tradições distintas.
4. **`ferebátur` / `superferebatur` / `fovebat`**: texto do corpus, testemunho patrístico e explicação não foram fundidos.
5. **NABRE**: `and` inicial em minúscula e travessão final preservados; v.2 é segmento de uma frase que vai de1,1 a1,3.
6. **Espírito/vento/sopro**: redação principal e notas separadas. O galego reorganiza a oração com um vento que agita as águas; não é só troca de nomes na mesma sintaxe.
7. **RVA `haz` / RVR1960 `faz`** e maiúsculas/minúsculas de Espírito: preservadas, sem inferência doutrinal automática.
8. **Wycliffe**: modernização2001 identificada e alternativa entre colchetes mantida; não rotulada como grafia medieval.
9. **Romeno**: `Ş/ş`, `Duhul`, `Se purta` e pontuação preservados; não retrodatados para1582/1688.

## Auditoria, limites e prioridades

Cada fonte externa utilizada tem URL, data/hora, SHA-256 do corpo recebido, locus, tipo de acesso e descrição do que sustenta. Os **36 hashes** foram conferidos com os corpos de resposta usados na redação. Hash prova identidade de bytes, não verdade do conteúdo.

A URL de metadados tentada para a ARC respondeu HTTP200 com **“Version not found”**. Foi descartada para essa finalidade; os créditos2009 foram conferidos na página real de Gn1,2. As cinco obtenções sem uso foram Beda cols.13–14, imagem de Berger p.121, página grega do Blue Letter Bible e páginas gerais de Wycliffe/RVA. Não são contadas como evidência de uma passagem ou grafia que não certificaram.

Continuam pendentes a edição exata dos textos locais, os originais portugueses antigos, testemunhos medievais franceses/catalães/galegos e romenos antigos, revisões modernas exatas de BCI/galego/romeno, colação crítica dos Padres e revisão filológica externa. As alusões das Cantigas estudadas para Gn1,1 não foram reclassificadas como comentários diretos a Gn1,2.

A página não exige rede/backend, não executa inferência e não salva respostas. Conserva navegação por teclado, `file://`, texto/controles nativos sem JavaScript, armazenamento bloqueado, celular, temas e impressão branca. Testes de código e navegador não certificam a filologia, a interpretação, a acessibilidade com leitores de tela reais ou a eficácia pedagógica. O jogo experimental permanece separado.
