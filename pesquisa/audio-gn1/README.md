# Aba “Ouvir” · Gênesis 1 em latim e em português

Experimento local sobre o leitor de `fef4d0a`, na branch `experimento/audio-gn-1`. **Não faz parte do site público.** A aba **Ler** voltou a ser a do leitor principal; o áudio passou a ter aba própria, **Ouvir**, com o capítulo inteiro.

O Git contém apenas o código, este texto e os tempos do latim ([latim.json](latim.json)). Ficam fora do repositório, na pasta privada: as gravações, o texto de **Matos Soares** e seus tempos e correspondências (`portugues.json`, `correspondencias.txt`), as respostas do provedor e a cópia montada. A tradução de Matos Soares não foi liberada para redistribuição integral (veja `docs/PROVENIENCIA.md`); as vozes comunitárias têm `licensed:false`. O teste privado não autoriza publicação.

## A página

Só o texto. Cada versículo tem duas linhas; quem está **ouvindo latim lê o português em destaque**, e quem ouve **português lê o latim em destaque**. A língua falada fica embaixo, menor.

- **A voz deixa tinta:** na linha falada, as palavras já ditas escurecem e a palavra atual se preenche da esquerda para a direita, no ritmo da voz, com um traço fino abaixo.
- **Marca-texto na tradução:** as palavras correspondentes do texto grande recebem um traço de marca-texto. Quando a ordem das línguas difere (*vidit Deus* → “Deus viu”), o traço salta, e a diferença fica visível sem explicação.
- **Foco:** durante a leitura, os outros versículos esmaecem; ao pausar, voltam ao normal. A página acompanha o versículo atual sem rolar a cada palavra.
- **Navegação:** tocar numa palavra, de qualquer língua, recomeça dali (no texto grande, pela primeira palavra falada que corresponde a ela); o número do versículo recomeça o versículo, também pelo teclado.
- **Controles:** uma barra flutuante com tocar/pausar, **Latim | Português** e velocidade (1×, 0,8×, 0,65×). Trocar de língua durante a leitura continua no mesmo versículo, na outra voz. Uma linha fina na barra indica o progresso.
- Acréscimos entre parênteses de Matos Soares, como “(e foi)”, aparecem em itálico mais claro. Movimento reduzido: sem animações; tema claro/escuro seguem o leitor. Sem JavaScript, há dois links para as faixas.

## Gravações

Todas via OpenRouter, `fish-audio/s3-pro:free`, somente `fish-audio`, `allow_fallbacks:false`, uma tomada por pedido. O preço zero foi conferido antes de cada envio e o custo de cada geração confirmado depois por GET: **US$ 0 em todas** (61 gerações neste experimento). O limite gratuito é de 20 pedidos por minuto; um 429 em Gn 1,30 (latim), sem áudio gerado, foi repetido após espaçar os pedidos, e a recusa ficou registrada. A gratuidade é constatação destas rodadas, não compromisso futuro.

| Faixa | Voz | Conteúdo | Duração | Nível |
|---|---|---|---:|---|
| Latim | Italian Audio `7d98e180…` (a escolhida antes) | Gn 1,1–3 e 1,4–8 reaproveitadas; 1,9–31 uma tomada por versículo | 5 min 05 s | −24,1 LUFS, pico −1,0 dBFS |
| Português | **Narrador** `dfe49f8d…` | Matos Soares, uma tomada por versículo | 5 min 22 s | −24,0 LUFS, pico −4,2 dBFS |

**Escolha da voz portuguesa.** O catálogo descreve a voz italiana como masculina, de meia-idade, grave, séria, calma e pausada, de narração documental. Entre as vozes portuguesas masculinas de narração, foram excluídas as que imitam pessoas reais ou personagens. Três candidatas leram Gn 1,1–3: **Narrador** (meia-idade, grave, séria, calma, pausada), *valentino portugues* (madura, solene) e *NARRAÇÃO VOZ GROSSA*. As duas primeiras não tiveram nenhum erro na transcrição automática; a terceira leu “em forma” por *informe*. Ficou **Narrador**, a mais próxima da descrição da italiana e do mesmo ritmo (19,5 s contra 19,1 s do latim em Gn 1,1–3). Escolha por descrição e verificação automática, não por escuta; *valentino portugues* é a alternativa natural.

**Entradas da voz** (o texto mostrado é sempre o do corpus):
- Latim: sem acentos de tonicidade, *æ/œ* por *ae/oe*, como na tomada aprovada; *mihi → miki* e *nihil → nikil* (Gn 1 não tem nenhum dos dois; o *h* inicial de *his* continua mudo).
- Português: direção “[Leia apenas o texto em português, como uma leitura bíblica: calma, clara e pausada, sem cantar e sem comentários.]”; parênteses retirados (as palavras são lidas); *principio* → *princípio* para a sílaba tônica.

**Conferência automática.** Transcrição livre de cada versículo (Whisper large-v3-turbo): português sem nenhuma diferença de palavras em 31 versículos; no latim, diferenças de 0 a 3 % das letras depois de igualar grafias do mesmo som italiano (*acque/aquæ*, *cielo/cæli*, *erbam/herbam*, *facentem/faciéntem*). Isso detecta omissões e trocas; não valida acento, quantidade nem naturalidade.

## Tempos e correspondências

- **Tempos:** alinhamento forçado do Whisper com o texto enviado a cada tomada; as palavras do reconhecedor são remapeadas às do corpus pelas letras. Cada pausa de pelo menos 120 ms (`silencedetect`, −41 dB) é ligada à fronteira de palavra mais próxima (até 0,3 s); silêncios menores são oclusões de consoantes. Gn 1,1–8 conservam os tempos já conferidos. Precisão esperada de cerca de 0,1 s. Intervalos `[início, fim)` em ms na faixa de cada língua, com 0,4 s de silêncio entre versículos.
- **Correspondências** (alinhamento próprio, não do tradutor): para cada uma das 538 palavras latinas, as posições correspondentes nas 714 de Matos Soares. Artigos acompanham o nome; contrações seguem a preposição latina quando ela existe (*in* → “no”, *ab* → “das”); uma forma pode valer por várias palavras (*factum est* → “fez-se”). Ficam **sem par**, de propósito, os acréscimos do tradutor (“(e foi)”, “(elemento)”, “isto”, o “Deus” de 1,11) e o que ele não traduziu (o primeiro *firmaménto* de 1,7, *terræ* em 1,24–25, *juxta genus suum* em 1,12). São escolhas pedagógicas para acompanhar a escuta, não análise gramatical.

## Reconstruir sem chamadas externas

Depois de uma construção Haskell limpa, com uma pasta privada fora do repositório que contenha `gn1-latim.wav`, `gn1-portugues.wav` e `portugues.json` exatos, sem `leitor/`:

```sh
sh scripts/construir_haskell.sh build
sh scripts/construir_haskell.sh check
tmp=$(mktemp -d)
ghc -Wall -Werror -O1 -icore/build-src -icore/json-src -outputdir "$tmp" -o "$tmp/montar" pesquisa/audio-gn1/Montar.hs
"$tmp/montar" "$PRIVADO" "$MATOS_SOARES/Genesis.txt"
node pesquisa/audio-gn1/testar.cjs "file://$PRIVADO/leitor/index.html" "$PRIVADO/portugues.json"
```

`Montar.hs` confere os SHA-256 das duas faixas, o latim palavra por palavra contra `corpus/vulgate/Genesis.txt`, o português contra o arquivo privado de Matos Soares, a ordem dos tempos e as correspondências; só então acrescenta a aba **Ouvir** à cópia privada.

[testar.cjs](testar.cjs) usa as faixas reais no Chromium: confere, com a faixa parada no meio de cada palavra, **todas as 1.252 palavras** nos dois sentidos (palavra falada e exatamente as suas correspondências acesas); toca, troca de voz no meio da leitura, toca na tradução, muda a velocidade, pausa e troca de aba a 320×550, 375×812 (escuro, movimento reduzido) e 1280×900; verifica que a aba **Ler** não tem áudio, armazenamento bloqueado, ausência de requisições externas e a versão sem JavaScript. Verifica a interface, não a exatidão fonética dos limites nem o benefício pedagógico.
