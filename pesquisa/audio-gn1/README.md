# Escuta em latim com tradução sincronizada · Gn 1,1–8

Experimento local sobre o leitor de `fef4d0a`, na branch `experimento/audio-gn-1`. **Não faz parte do site público.** O Git contém apenas código, intervalos de tempo, correspondências e estas notas. A voz é comunitária; `licensed:false` no registro do teste anterior não estabelece permissão de publicação. Os WAVs, respostas do provedor, IDs de geração, scripts de síntese e cópia montada ficam fora do repositório. Não há modelo, credencial, serviço de alinhamento, telemetria ou armazenamento de preferências de estudo no leitor.

Cobre os dois primeiros dias da criação: 103 palavras latinas em 17 orações, 100 trechos portugueses e uma faixa de 57,081 s.

## Roteiro de escuta

1. **Ouvir** a 1× sem olhar para a tradução, depois a 0,8×. Os controles `‹`, `Gn 1,n ↺` e `›` levam ao versículo anterior, repetem o atual ou passam ao seguinte, sem marcar progresso nem mudar a referência em estudo.
2. **Comparar as duas linhas.** Tocar num trecho português recomeça a leitura pela palavra latina correspondente, dentro da frase, sem sintetizar palavras isoladas. Tocar no latim pausa para consultar a árvore; o número continua abrindo a gramática.
3. **Conferir as correspondências que não são uma por uma**, abaixo. Se o realce adiantar ou atrasar, anotar versículo, palavra e velocidade.
4. **Testar o h.** A amostra A mantém `nihil mihi`; B, adotada, envia `nikil miki`.

## Correspondências

A fonte do português é `reading` das lições (Gn 1,1–7) e do apoio do capítulo (Gn 1,8), não Matos Soares. Cada trecho português aponta para uma ou mais posições latinas da mesma oração ([alinhamento.json](alinhamento.json)). O realce segue a ordem do latim falado; os trechos portugueses podem acender fora da ordem da frase portuguesa.

- Uma palavra latina, vários trechos: *Vocavítque* (Gn 1,8) → “E … chamou”; *factúmque* (Gn 1,5) → “e … houve”.
- Várias palavras latinas, um trecho: *factúmque est* → “houve”; *factum est* (Gn 1,7) → “se fez”, e em Gn 1,8 → “Houve”; *ab his* → “daquelas”.
- Ordem invertida: *vidit Deus* → “Deus viu”; *lucem quod esset bona* → “que a luz era boa”; *dies unus* → “um dia”; *facta est lux* (Gn 1,3) → “a luz foi feita”.
- Contrações: quando o latim tem preposição própria, a contração portuguesa acompanha a preposição (*a* → “das”, *in* → “no”, *sub* → “debaixo do”, *super* → “acima do”). Sem preposição latina, o genitivo leva o trecho inteiro (*aquárum* → “das águas;”).
- Sem correspondente: o *et* de Gn 1,8 antes de *factum est*, porque a leitura própria começa nova frase em “Houve”. A declaração é explícita (`sem_par`); a montagem recusa qualquer outra palavra latina sem par.

Essas escolhas são pedagógicas para acompanhar a escuta, não uma análise gramatical completa.

## O que foi gerado

Todas as chamadas usaram `fish-audio/s3-pro:free` via OpenRouter, voz 2 **Italian Audio** (`7d98e1802f204c0a9742b080b5c828f9`), `response_format: mp3`, somente `fish-audio`, `allow_fallbacks: false`, e a mesma direção italiana entre colchetes do ensaio escolhido. Antes de cada envio, o catálogo de fala e o endpoint confirmaram preço zero; depois, consultas GET por ID confirmaram `total_cost = 0`. A gratuidade é uma constatação destas rodadas, não um compromisso futuro.

| Tomada | Entrada | Duração | Tratamento | Custo |
|---|---|---:|---|---:|
| Gn 1,1–3 | ensaio anterior, reutilizado sem nova chamada | 19,069 s | apresentação já existente (−23,6 LUFS, −1,0 dBTP) | US$ 0 |
| Gn 1,4–8 | uma chamada, 25/12/2026 UTC, primeira tomada | 37,381 s | ganho constante +3,8 dB (−24,6 LUFS, pico −1,1 dBFS) | US$ 0 |
| Sl 22,1 A / B / C | `nihil mihi` / `nikil miki` / `nichil michi` | ~4 s | ganho constante | US$ 0 |

- Gn 1,4–8 segue o mesmo tratamento de superfície da tomada aprovada: sem acentos de tonicidade, *æ* por *ae*, pontuação do corpus. O ganho foi limitado pelo pico, por isso esta parte fica cerca de 1 LU abaixo de Gn 1,1–3; não houve compressão, corte ou mudança de velocidade.
- A faixa combinada junta, em PCM16 mono 24 kHz, a tomada de Gn 1,1–3 sem alteração, 0,630625 s de silêncio e a de Gn 1,4–8, que começa exatamente em 19,700 s. Os SHA-256 das partes e da faixa estão em `alinhamento.json`; [Montar.hs](Montar.hs) recusa outra faixa.
- **Regra do h:** só *mihi*, *nihil* e formas derivadas recebem *k* na entrada da voz (`mihi → miki`, `nihil → nikil`); o texto mostrado continua o do corpus. O *h* inicial continua mudo: *his* (Gn 1,7) foi enviado sem mudança. Gn 1,1–8 não contém *mihi* nem *nihil*, então nenhuma troca foi aplicada. Na escuta, B e C soaram iguais; a análise do sinal mostrou fechamentos de 59/62 ms em B e 61/67 ms em C. Ficou B, por ser a grafia mais simples; C saiu da interface.
- Não se escutou automaticamente a pronúncia. A transcrição livre de Gn 1,4–8 devolveu as 70 palavras na ordem, sem omissão, com grafias do reconhecedor como *at tenebris*, *que* e *celum*; isso não valida acento, quantidade ou naturalidade.

## Como os tempos foram obtidos

- Gn 1,1–3: alinhamento de atenção e DTW do Whisper large-v3-turbo, corrigido manualmente por espectrograma e silêncios.
- Gn 1,4–8: a tomada passa de 30 s, então foi dividida na pausa entre os versículos 5 e 6 antes do alinhamento forçado com o texto enviado. Depois, cada fronteira próxima de uma pausa de pelo menos 120 ms (`silencedetect`, −41 dB) foi levada às bordas dessa pausa, e o realce se apaga durante ela. Silêncios mais curtos são oclusões de consoantes, como o *t* de *a ténebris*, e não viraram fronteira. Uma correção manual: o *a* de Gn 1,4 (4,46–4,62 s na tomada). As fronteiras foram conferidas numa visão geral do espectrograma marcado, não palavra por palavra em detalhe. Precisão esperada: cerca de 0,1 s; nada disso é timestamp do provedor.
- Intervalos `[início, fim)` em ms na faixa combinada. Nova geração, corte ou troca de voz exige novo alinhamento.

## Reconstruir sem chamadas externas

Na raiz desta branch, depois de uma construção Haskell limpa. A pasta privada deve estar fora do repositório, conter `genesis-1-8.wav`, `original.wav` e `k.wav` exatos e ainda não conter `leitor/`. Não instalar nem obter vozes como parte do build.

```sh
sh scripts/construir_haskell.sh build
sh scripts/construir_haskell.sh check
tmp=$(mktemp -d)
ghc -Wall -Werror -O1 -icore/build-src -icore/json-src -outputdir "$tmp" -o "$tmp/montar" pesquisa/audio-gn1/Montar.hs
"$tmp/montar" "$PRIVADO"
# Playwright disponível no ambiente de desenvolvimento, não no leitor
node pesquisa/audio-gn1/testar.cjs "file://$PRIVADO/leitor/index.html"
```

`Montar.hs` lê `alinhamento.json`, confere o hash da faixa declarada e das amostras do *h*, e embute o alinhamento na página como JSON seguro para `<script>`. No navegador, `escuta.js` recusa montar se o latim, a leitura portuguesa, a ordem dos tempos ou alguma correspondência divergir.

Para testar via HTTP, sirva **apenas** a pasta `leitor/` em loopback, com suporte a `Range`, e passe o endereço ao mesmo teste. [testar.cjs](testar.cjs) observa mídia real em Chromium a 320×550, 375×812 e 1280×900. Confere a sequência completa das 103 palavras com seus trechos, visibilidade do par durante a rolagem, as 23 pausas sem realce, correspondências conferidas à mão, navegação por versículo, pausa e velocidade, acesso à árvore, amostras exclusivas, mudança de aba/capítulo/modo, armazenamento bloqueado, ausência de requisições externas e alternativa sem JS. O teste verifica a interface, não a exatidão fonética dos limites nem o benefício pedagógico.
