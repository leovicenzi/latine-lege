# Aba “Ouvir” · Gênesis 1–2 em latim e em português

Experimento local sobre o leitor de `fef4d0a`, na branch `experimento/audio-gn-1`. **Não faz parte do site público.** **Plano: testes no plano gratuito, sem publicar os áudios; publicação só na etapa paga, com a voz do usuário clonada** — termos, custos e tudo o que já se aprendeu em [APRENDIZADOS.md](APRENDIZADOS.md). A aba **Ler** voltou a ser a do leitor principal; o áudio passou a ter aba própria, **Ouvir**, com o capítulo inteiro.

O português é uma **tradução isotópica própria**, não mais Matos Soares. Cada capítulo tem uma pasta (`gn-1/`, `gn-2/`, listadas em [capitulos.json](capitulos.json)) com a tradução (`isotopica.json`), os tempos (`latim.json`, `portugues.json`) e as correções de pronúncia (`pronuncia.json`). Por ser do projeto, tudo isso está no repositório. Só as gravações e a cópia montada ficam na pasta privada: as vozes comunitárias têm `licensed:false`, e o teste privado não autoriza publicação. Os arquivos da versão anterior com Matos Soares continuam só na pasta privada, fora de uso.

## Tradução isotópica

Segue `.pi/skills/traducao-isotopica` (Gn 1: 538 palavras latinas; Gn 2: 426): um segmento português para cada palavra latina, **na ordem latina** (nenhum dos 31 versículos precisou ser reordenado), preferindo palavras da mesma família quando o sentido permite (*divísit* → “dividiu”, *congregéntur* → “congreguem-se”, *appáreat* → “apareça”, *lúceant* → “luzam”, *Cete* → “cetáceos”, *motábilem* → “móvel”, *másculum* → “macho”, *Benedixítque* → “E bendisse”). Os acréscimos exigidos pelo português ficam **entre parênteses** — “(o) céu”, “(a parte) árida” — e aparecem na tela em itálico claro; a voz os lê sem os parênteses.

- Contrações que traduzem uma preposição latina ficam sem parênteses, como no prompt original do método: *In* → “No”, *a ténebris* → “das trevas”.
- Uma forma pode cobrir duas palavras latinas quando a ordem palavra a palavra ficaria opaca, preservando a família: *facta est* → “fez-se” (de *facere*), *ab his* → “daquelas”, *pósuit eas* → “pô-las”, *creávit illum* → “criou-o”. O interlinear não admite inverter a ordem: quando o português exige, as palavras latinas formam um só segmento (Gn 2: *custodíret illum* → “o custodiasse”, *non enim* → “pois não”, *in quocúmque enim die* → “pois em qualquer dia”, *Quam ob rem* → “Por isso”).
- Em Gn 2, famílias à vista: *cessáverat* → “cessara”, *plúerat* → “chovera”, *ascendébat* → “ascendia”, *cómede* → “come”, *adhærébit* → “aderirá”, *erubescébant* → “enrubesciam”, *sciéntiæ* → “ciência”; *Virágo*/*viro* → “Varoa”/“varão”, para conservar o jogo de palavras.
- Fica “dia um”, “dia segundo”, “dia terceiro”: o latim diz *dies unus* (cardinal) e põe o número depois.
- Para 1,1–7 partiu-se das glosas das lições, ajustadas para a leitura em voz alta (por exemplo, *In* → “No” em vez de “em (o)”). Não substitui as lições, a leitura própria da aba **Ler** nem Matos Soares; é texto experimental para a escuta e deve ser revisto antes de ir para `editorial/`.

## A página: uma unidade de respiração por vez

Em vez do capítulo corrido, a aba mostra **uma unidade de respiração** — grande, com latim e português alinhados palavra a palavra — e, **bem apagadas**, a anterior e a seguinte, para dar contexto. Quem ouve latim lê o português em destaque, e vice-versa.

- **Ao terminar a unidade, o áudio para e espera.** ‹ e › voltam ou avançam e tocam; ▶ toca, ❚❚ pausa (retoma do mesmo ponto), ↻ repete. Tocar numa palavra toca dali até o fim da unidade; tocar numa vizinha apagada vai até ela. No celular, deslizar para os lados também avança ou volta; no teclado, ← e → (e espaço para tocar/pausar quando nenhum botão tem o foco).
- Cada unidade toca só o seu trecho da faixa do capítulo (de 80 ms antes da primeira palavra a 180 ms depois da última, sem invadir a vizinha), então não foi preciso regravar nada. Na linha do capítulo, a posição: `1,2 · 2/112`.
- **Modo eco** (opção, desligado por padrão): latim → português → latim na mesma unidade, e para. O destaque visual não troca durante o eco; só o realce acompanha a voz que fala. Fica opcional porque a tradução já está à vista e porque, ligado, cada avanço levaria três vezes mais tempo. Apoio: o uso da língua materna como “compreensão dupla” em Butzkamm (2011, *RELC Journal*), na linha do método bilíngue de Dodson (1967), que apresenta equivalente materno e texto escrito junto com o áudio.
- A voz deixa tinta na linha falada (palavra atual preenchida, ditas escurecidas) e o marca-texto acende a correspondência logo acima. A página rola, se preciso, para que a unidade inteira fique entre as abas e a barra.
- **Sempre uma linha, centrada.** A frase encolhe o necessário para caber (até 72 % do tamanho normal; espaços e margens encolhem junto). Se nem assim couber, a unidade é mostrada em partes seguidas, cada uma numa linha e com seu trecho de áudio, cortadas entre pares de palavras de modo que as partes fiquem tão parecidas quanto possível; a linha de posição mostra a parte (`2,8 · 22/83 · 1/2`). A divisão depende da largura e da língua em destaque, e é refeita ao girar a tela ou trocar de língua, mantendo a mesma palavra. A 1280 px nenhuma unidade se divide; a 375 px, 41 partes a mais ao ouvir latim (29 ao ouvir português); a 320 px, 72 (57). As vizinhas apagadas também ficam em uma linha. As unidades editoriais não mudam: as partes são só apresentação.

**Por que unidades de respiração.** Jerônimo escreveu sua tradução de Isaías *per cola et commata*, “como se costuma fazer com Demóstenes e Cícero”, *utilitati legentium providentes* (prefácio a Isaías, Wikisource latino); Isidoro (*Etym.* I,20) define o *comma* como o lugar onde, “no início da fala, o sentido ainda não está completo, e no entanto é preciso respirar”. A linguística chama de unidades prosódicas os trechos delimitados por pausa e curva de entoação, que nem sempre coincidem com a sintaxe. Em leitura, marcar as fronteiras de frase melhora fluência e prosódia (Rasinski 1990, 1994; Rodgers & D'Agostino 2025) — evidência com crianças na própria língua, indireta para latim.

**Como foram feitas** ([gn-1/unidades.json](gn-1/unidades.json), [gn-2/unidades.json](gn-2/unidades.json)): ponto de partida nas pausas de pelo menos 300 ms da voz latina (todas caem em pontuação; nem toda pontuação tem pausa); unidades com mais de 8 palavras cortadas em pontuação ou antes de conjunção/relativo, perto do meio; nunca dentro de um segmento isotópico nem através de versículos. Revisão à mão de 10 versículos: pares separados (*cælum / et terram*, *boni / et mali*), palavras isoladas (*Créscite*, *Tigris*), cortes no meio da oração (*quæ habent / in semetípsis*) e unidades longas sem pontuação. Resultado: Gn 1, 112 unidades de 2 a 8 palavras; Gn 2, 83 unidades de 2 a 9 (a de 9 mantém *cælum et terram* juntos).

## Gravações

Todas via OpenRouter, `fish-audio/s3-pro:free`, somente `fish-audio`, `allow_fallbacks:false`, uma tomada por pedido. O preço zero foi conferido antes de cada envio e o custo de cada geração confirmado depois por GET: **US$ 0 em todas** (92 gerações neste experimento, incluindo as 31 de Matos Soares que deixaram de ser usadas). O limite gratuito é de 20 pedidos por minuto; um 429 em Gn 1,30 (latim), sem áudio gerado, foi repetido após espaçar os pedidos, e a recusa ficou registrada. A gratuidade é constatação destas rodadas, não compromisso futuro.

| Faixa | Voz | Conteúdo | Duração | Nível |
|---|---|---|---:|---|
| Latim | Italian Audio `7d98e180…` (a escolhida antes) | Gn 1,1–3 e 1,4–8 reaproveitadas; 1,9–31 uma tomada por versículo; 1,20, 21, 29 e 30 refeitos para a pronúncia | 5 min 07 s | −24 LUFS, pico −1,0 dBFS |
| Português | **Narrador** `dfe49f8d…` | tradução isotópica, uma tomada por versículo | 5 min 07 s | −24 LUFS por versículo |

**Escolha da voz portuguesa.** O catálogo descreve a voz italiana como masculina, de meia-idade, grave, séria, calma e pausada, de narração documental. Entre as vozes portuguesas masculinas de narração, foram excluídas as que imitam pessoas reais ou personagens. Três candidatas leram Gn 1,1–3 de Matos Soares, na versão anterior: **Narrador** (meia-idade, grave, séria, calma, pausada), *valentino portugues* (madura, solene) e *NARRAÇÃO VOZ GROSSA*. As duas primeiras não tiveram nenhum erro na transcrição automática; a terceira leu “em forma” por *informe*. Ficou **Narrador**, a mais próxima da descrição da italiana e do mesmo ritmo (19,5 s contra 19,1 s do latim em Gn 1,1–3). Escolha por descrição e verificação automática, não por escuta; *valentino portugues* é a alternativa natural.

**Entradas da voz** (o texto mostrado na tela não muda):
- Latim: sem acentos de tonicidade, *æ/œ* por *ae/oe*, como na tomada aprovada; *mihi → miki* e *nihil → nikil* (Gn 1 não tem nenhum dos dois; o *h* inicial de *his* continua mudo).
- Português: direção “[Leia apenas o texto em português, como uma leitura bíblica: calma, clara e pausada, sem cantar e sem comentários.]”; o texto isotópico sem os sinais de parênteses (as palavras acrescentadas são lidas).

**Conferência automática.** Transcrição livre de cada versículo (Whisper large-v3-turbo): português isotópico com 0 a 2,7 % de diferença de letras; no latim, diferenças de 0 a 3 % das letras depois de igualar grafias do mesmo som italiano (*acque/aquæ*, *cielo/cæli*, *erbam/herbam*, *facentem/faciéntem*). Isso detecta omissões e trocas; não valida acento, quantidade nem naturalidade.

## Pronúncia: IPA eclesiástico

A escuta revelou erros na voz latina: em 1,29, *ecce* saiu como “eke” (pronúncia clássica) em vez de [ˈɛt.t͡ʃe]; em 1,30, *cunctis* saiu com [tʃ] (a transcrição automática ouviu “ciunctis”) em vez de [ˈkuŋk.tis].

- **Referência.** [ipa.cjs](ipa.cjs) transcreve o latim do corpus em IPA pela pronúncia romana (regras no cabeçalho; sílaba tônica pelo acento do corpus). [IPA-GN-1.md](IPA-GN-1.md) traz o capítulo inteiro (`node ipa.cjs --capitulo 1`). Conferência com as transcrições “Ecclesiastical” do Wiktionary (também geradas por regras): **22 de 22 formas iguais** entre as coletadas até agora, desconsiderando pontos de sílaba, alongamento e abertura de *e/o*; muitas formas flexionadas não têm transcrição no Wiktionary, e a coleta segue lenta por limite de pedidos.
- **O Fish aceita IPA.** A documentação do S3 Pro admite IPA “para qualquer língua” em dicionários de pronúncia e marcadores `<|phoneme_start|>…<|phoneme_end|>` no próprio texto; o latim está entre as 68 línguas. Pelo OpenRouter, os dicionários (API própria da Fish) não estão disponíveis, mas os marcadores no texto passam: não foram lidos em voz alta.
- **Teste em 1,29–30** (quatro gerações gratuitas, US$ 0): *alvo* — texto normal com IPA só na palavra errada; *total* — todas as palavras em IPA. Com o IPA, a transcrição automática passou a ouvir “**et ce**dedi” e “**cunctis**” (antes, “ecce dedi”, inconclusivo, e “**ci**unctis”). A versão total ficou cerca de 20 % mais lenta e trouxe deslizes novos (“vorbis”, “volu cricelli”); a alvo conserva a frase natural. A transcrição automática ajuda a achar alguns erros, mas não julga a pronúncia: não percebeu o “eke” de *ecce*. A escolha depende da escuta, na página privada `comparar-ipa/`.



**Segunda rodada (escuta do usuário + reconhecedor de fonemas).** O IPA em todas as palavras foi descartado: palavras soavam erradas e a voz perdia a identidade. Com IPA só na palavra, *cunctis* melhorou, mas *ecce* virou “etke”. Para não depender só do ouvido, entrou um reconhecedor de fonemas que transcreve direto em IPA (wav2vec2 XLSR-53 espeak), sem a tendência da transcrição comum de “corrigir” a grafia: ele leu “e t k e” onde o usuário ouviu “etke” e “e k” onde ouviu “eke”, e confirmou que a voz produz [tʃ] em *princípio*, *cælum* e *dicens*. O erro de *ecce* é da palavra: a voz parece ter decorado a pronúncia clássica.

- Comparando o reconhecimento de cada versículo com [IPA-GN-1.md](IPA-GN-1.md), só nos contrastes de consoante que mudam a palavra (k/tʃ, g/dʒ, sk/ʃ, gn, ts), a faixa latina tem **5 suspeitos em 538 palavras**: *étiam* (20), *Cete* (21), *Ecce* (29), *cunctis* e *vescéndum* (30). Vogais e outros detalhes não entram nessa conferência.
- 23 gerações de teste, todas gratuitas. IPA na palavra resolveu *cunctis* e *étiam*, mas não *Cete*, *vescéndum* nem *ecce*. Grafias italianas na entrada da voz (a tela não muda) resolveram *étiam* (“ezziam”, “etsiam”), *Cete* (“Ciete”) e *vescéndum* (“vesciendum”, “vescèndum”). Para *ecce*, só “Etce” deu [ttʃ] — numa tomada sim, na seguinte não: a geração varia a cada pedido.
- Escuta do usuário: aprovados *cunctis* (IPA), *étiam* (IPA ou “ezziam”) e *vescéndum* (“vescèndum”; “vesciendum” alonga o *i*); “Ciete” também alonga o *i*; “Etce” dá *ecce* com [t] longo demais (“etche”), e o alvo é [ˈɛtʃe], “éche”.
- Terceira rodada (17 tomadas gratuitas, duas por grafia): o reconhecedor distingue [tʃ] simples (“e tʃ e”) de [ttʃ] (“e t tʃ e”). Para *ecce*, “Èce” e “E ce” deram [tʃ] simples nas duas tomadas; “Ece” e “ece” deram [k] nas duas; uma nota na instrução italiana acertou uma vez em duas (a nota não é lida). Para *Cete*, “cete” minúsculo acertou nas duas, “Cète” numa (na outra, vogal errada), IPA sem alongamento continuou [k]. Aguardando escuta.
- **Aplicado.** Escuta final: para *ecce*, “Èce” (duas tomadas) e “E ce” tomada 2 ficaram bons; para *Cete*, “cete” (duas tomadas) e “Cète” ficaram bons. Entraram na faixa latina (`gn1-latim-v2.wav`, 5 min 07 s) as tomadas registradas em [pronuncia.json](pronuncia.json): *étiam* e *cunctis* em IPA; *Cete*, *Ecce* e *vescéndum* com as grafias “cete”, “Èce” e “vescèndum”. Só esses quatro versículos foram refeitos e realinhados contra o texto do corpus; os demais conservaram seus tempos, deslocados pela nova duração. A conferência por fonemas da faixa nova não encontra nenhuma suspeita nos 31 versículos ([conferir-fonemas.py](conferir-fonemas.py), ferramenta de desenvolvimento com torch/transformers, fora da construção).
- Para outra passagem: transcrever com `ipa.cjs`, gerar, conferir com `conferir-fonemas.py`, corrigir os suspeitos com IPA na palavra ou grafia italiana (várias tomadas, escolha pelo reconhecedor) e confirmar por escuta, sobretudo vogais e comprimento, que o reconhecedor não julga.

## Gênesis 2

Mesmo processo, já com as ferramentas acima: tradução isotópica, latim em uma tomada por versículo (mesma voz e direção), português com a voz Narrador, alinhamento e conferência por fonemas. 25 + 25 gerações, mais 10 de correção, todas gratuitas.

- Latim: 4 min 01 s; português: 3 min 58 s (550 palavras). Transcrição livre dentro de 3,8 % de letras no latim e 2,5 % no português.
- A conferência por fonemas da primeira faixa latina achou 2 suspeitos, ambos em 2,9: *étiam* ([t]) e *sciéntiæ* ([k], “skientsie”; a mesma palavra em 2,17 saiu certa). Na regravação, *vescéndum*, que saíra certo, voltou a dar [k] em várias tomadas. A tomada escolhida corrige as três de propósito — *étiam* e *sciéntiæ* em IPA, “vescèndum” — e não tem suspeitas. 2,23 foi regravado porque um pico isolado deixava o versículo 3 dB abaixo. Registro em [gn-2/pronuncia.json](gn-2/pronuncia.json); **essas escolhas ainda não foram confirmadas por escuta**.
- [IPA-GN-2.md](IPA-GN-2.md): transcrição do capítulo. O transcritor ganhou o ditongo grego inicial *eu* (*Euphrátes*) e a tônica de *Igitur* (2,1), que o corpus deixa sem acento na maiúscula.
- Na página, uma linha discreta acima do texto escolhe o capítulo (Gênesis **1** · **2**); trocar de capítulo para a voz e mantém a língua e a velocidade. Cada capítulo só carrega seu texto e suas faixas quando é aberto.

## Tempos e correspondências

- **Tempos:** alinhamento forçado do Whisper com o texto enviado a cada tomada; as palavras do reconhecedor são remapeadas às do corpus pelas letras. Cada pausa de pelo menos 120 ms (`silencedetect`, −41 dB) é ligada à fronteira de palavra mais próxima (até 0,3 s); silêncios menores são oclusões de consoantes. Gn 1,1–8 conservam os tempos já conferidos. Precisão esperada de cerca de 0,1 s. Intervalos `[início, fim)` em ms na faixa de cada língua, com 0,4 s de silêncio entre versículos.
- **Correspondências:** saem da própria tradução — cada palavra latina acende as palavras do seu segmento, e vice-versa. Todas as 538 têm par; nenhuma ficou de fora.
- Pausas detectadas em sequência (menos de 20 ms entre elas) contam como uma só; uma palavra que o alinhamento espremeu abaixo de 60 ms recebe esse mínimo da vizinha contínua (três palavras no português). Com esse procedimento, os tempos de 18 palavras latinas de 1,9–31 foram refeitos; a faixa latina não mudou.

## Reconstruir sem chamadas externas

Depois de uma construção Haskell limpa, com uma pasta privada fora do repositório que contenha as faixas declaradas em cada `latim.json`/`portugues.json` (`gn1-latim-v2.wav`, `gn1-isotopica.wav`, `gn2-latim.wav`, `gn2-isotopica.wav`), exatas, sem `leitor/`:

```sh
sh scripts/construir_haskell.sh build
sh scripts/construir_haskell.sh check
tmp=$(mktemp -d)
ghc -Wall -Werror -O1 -icore/build-src -icore/json-src -outputdir "$tmp" -o "$tmp/montar" pesquisa/audio-gn1/Montar.hs
"$tmp/montar" "$PRIVADO"
node pesquisa/audio-gn1/testar.cjs "file://$PRIVADO/leitor/index.html"
```

`Montar.hs` lê `capitulos.json` e, para cada capítulo, confere os SHA-256 das duas faixas, o latim palavra por palavra contra o capítulo de `corpus/vulgate/Genesis.txt`, o português contra o `isotopica.json` da pasta, a ordem dos tempos e que toda palavra latina tenha correspondência; só então acrescenta a aba **Ouvir** à cópia privada.

[testar.cjs](testar.cjs) usa as faixas reais no Chromium. Para cada uma das 195 unidades: palavras, vizinhas e posição; parada no meio de cada palavra, nos dois sentidos (2.182). Depois, a 320×568, 375×812 e 1280×900, nas duas línguas: todas as telas dos dois capítulos em uma linha, sem transbordar, com a fonte acima do mínimo, reproduzindo todas as palavras na ordem e com as partes de cada unidade em sequência. E ainda: layout (vizinhas apagadas, unidade inteira entre abas e barra, inclusive a mais longa, interlinear alinhado), parada no fim de cada unidade, ‹ ›, toque na vizinha, teclado, deslizar, toque numa palavra, português, eco, velocidade, troca de capítulo e de aba. Versão anterior do teste: confere, com a faixa parada no meio de cada palavra, **todas as palavras de todos os capítulos** nos dois sentidos (2.182 em Gn 1–2) (palavra falada e exatamente as suas correspondências acesas); toca, troca de voz no meio da leitura, toca na tradução, muda a velocidade, troca de capítulo, pausa e troca de aba a 320×550, 375×812 (escuro, movimento reduzido) e 1280×900; confere o interlinear em cada tamanho (as duas linhas de cada par começam no mesmo ponto e se tocam, pares não se sobrepõem nem saem da tela, nenhum número se separa do seu versículo e nenhum versículo começa linha nova se ainda cabia na anterior); verifica que a aba **Ler** não tem áudio, armazenamento bloqueado, ausência de requisições externas e a versão sem JavaScript. Verifica a interface, não a exatidão fonética dos limites nem o benefício pedagógico.
