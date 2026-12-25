# Escuta em latim com tradução sincronizada · Gn 1,1–3

Experimento local sobre o leitor de `fef4d0a`, na branch `experimento/audio-gn-1`. **Não faz parte do site público.** O Git contém apenas código, intervalos de tempo, correspondências e estas notas. A voz é comunitária; `licensed:false` no registro do teste anterior não estabelece permissão de publicação. Os WAVs, respostas do provedor, IDs de geração, script de síntese e cópia montada ficam fora do repositório. Não há modelo, credencial, serviço de alinhamento, telemetria ou armazenamento de preferências de estudo no leitor.

## Roteiro de escuta

1. **Ouvir** a 1× sem olhar para a tradução. Depois repetir a 0,8×. Conferir em especial *princípio → creávit*, os dois *super* e as duas ocorrências de *lux*. Os botões 1, 2, 3 retomam a leitura no início do versículo, sem marcar progresso nem mudar a referência em estudo.
2. **Comparar as duas linhas.** Na segunda, tocar em “sem forma”, “de Deus” e “Seja feita”. A leitura recomeça pelo termo latino correspondente, mantendo o restante da frase, sem palavras sintetizadas em isolamento. Tocar no latim pausa para consultar a árvore; o número original continua abrindo a gramática.
3. **Testar o h.** Ouvir A, B e C antes de abrir a chave. Qual gravação soa mais perto de *ní-kil mí-ki*, sem chiado ou vogal extra? E qual preserva melhor acento e naturalidade? Marcar separadamente cada palavra. A ordem é fixa, não é um teste duplo-cego. A velocidade escolhida também vale para as amostras.
4. **Revisar antes de ampliar.** Anotar versículo, palavra, velocidade e se o destaque adiantou ou atrasou. Não extrapolar a preferência para o restante da Vulgata. Se o contraste for promissor, repetir com o contexto de Jo 1,3 para *nihil* e outro trecho para *mihi*. Depois validar Gn 1,4–5, testar em aparelho físico e verificar os direitos de uso antes de qualquer publicação.

## O que foi testado em 25/12/2026 UTC

- OpenRouter, [catálogo de fala](https://openrouter.ai/api/v1/models?output_modalities=speech) e [endpoint de `fish-audio/s3-pro:free`](https://openrouter.ai/api/v1/models/fish-audio/s3-pro:free/endpoints): preços de entrada e saída zero. A rota sem `:free` tinha preço positivo e não foi usada. A gratuidade é uma constatação da rodada, não um compromisso futuro.
- Configuração escolhida em ensaio anterior: voz 2 **Italian Audio**, ID público `7d98e1802f204c0a9742b080b5c828f9`, `response_format: mp3`, somente `fish-audio`, `allow_fallbacks: false`. A direção italiana entre colchetes, preservada literalmente, pede leitura calma da Vulgata com pronúncia eclesiástica romana, sem canto, tradução nem comentários. A entrada não é IPA nem um modo fonético determinístico.
- Gn 1,1–3: **a mesma tomada escolhida**, 19,069375 s, PCM16 mono 24 kHz, custo histórico confirmado US$ 0. Reutilizada sem nova chamada. A entrada daquele teste usava letras sem acentos de tonicidade, *ae* por *æ* e pontuação levemente diferente. A tela preserva a transcrição do projeto. Não há *nihil* ou *mihi* nos três versículos.
- Sl 22,1, trecho após o título: `Dominus regit me, et … deerit.`. Só muda o par abaixo; ponto final para a frase isolada. Três pré-verificações de gratuidade e três POSTs de fala, sem repetição ou troca de provedor. As primeiras consultas de cobrança deram 404; novas consultas **GET** por ID confirmaram `total_cost = 0` para as três gerações em `fish-audio/s3-pro-20261202:free`. Não foram enviados dados do leitor ou amostras pessoais.

| Amostra | Entrada no lugar de … | Duração | Ganho de apresentação | Custo confirmado |
|---|---|---:|---:|---:|
| A | `nihil mihi` | 4,023 s | +5,4 dB | US$ 0 |
| B | `nikil miki` | 3,892 s | +6,2 dB | US$ 0 |
| C | `nichil michi` | 3,997 s | +7,8 dB | US$ 0 |

Decodificação de apresentação PCM16 mono a 24 kHz, sem cortes, compressão dinâmica ou mudança de velocidade. O italiano escreve *chi* para /ki/, daí C. Não se aplica regra geral a *h* nem se modifica o salmo na tela. Nas respostas MP3, `silencedetect` a −41 dB por pelo menos 40 ms encontra dois intervalos de baixa amplitude no trecho-alvo de B (2,375–2,433 e 2,845–2,906 s) e C (2,351–2,411 e 2,836–2,903 s), não em A. É sinal de diferença, não identificação de /k/. A transcrição automática também não resolve a qualidade da consoante. A preferência ainda depende da escuta humana.

## Como o realce funciona

- [escuta.js](escuta.js) registra o intervalo `[início, fim)` de cada ocorrência em milissegundos, incluindo o início e excluindo o fim. Primeira estimativa local pelo alinhamento de atenção e DTW do Whisper large-v3-turbo, conferida por contraste de grafias, espectrograma e intervalos de silêncio. O reconhecedor livre chegou a juntar *super faciem* e separar *inanis*. O áudio orienta os tempos, não o texto. Os limites revistos ainda são estimativas, não timestamps fornecidos pelo Fish nem uma validação auditiva.
- Cinco pares de linhas para 33 palavras. Gn 1,2 divide-se em três orações para manter os dois idiomas próximos. Cada segmento português corresponde a uma posição latina na oração, não a uma busca textual. *Dixítque* → “E disse”, *inánis* → “sem forma”. Em *Et facta est lux*, os últimos três realces em português visitam “feita”, “foi”, “a luz”, sem alterar a ordem de “E a luz foi feita”. A fonte é `reading` das lições, não Matos Soares. A montagem no navegador rejeita divergência do latim, da leitura portuguesa ou dos intervalos antes de inserir as linhas. Para novas passagens pode ser necessário admitir grupos de várias palavras latinas para um único trecho português.
- A reprodução segue `HTMLAudioElement.currentTime`, não estimativas pelo comprimento da palavra ou uma cadeia de temporizadores. Recalcula por quadro, inclusive após busca e mudança de velocidade. Nas pausas entre orações o par se apaga. A pausa manual conserva o par. Ao trocar de tela ou abrir a árvore, a voz para. O realce não altera a largura dos termos. O acompanhamento ajusta a rolagem por trecho se faltar espaço, sem rolar a cada palavra.
- O leitor continua utilizável por `file://`, inclusive sem JavaScript (controles nativos, sem sincronização). Os hashes de [Montar.hs](Montar.hs) vinculam os tempos à tomada correta. Nova geração, corte ou troca de voz exige novo alinhamento.

## Reconstruir sem chamadas externas

Na raiz desta branch, depois de uma construção Haskell limpa. A pasta privada deve estar fora do repositório, conter os quatro WAVs exatos e ainda não conter `leitor/`. Não instalar nem tentar obter vozes como parte do build.

```sh
sh scripts/construir_haskell.sh build
sh scripts/construir_haskell.sh check
tmp=$(mktemp -d)
ghc -Wall -Werror -O1 -icore/build-src -outputdir "$tmp" -o "$tmp/montar" pesquisa/audio-gn1/Montar.hs
"$tmp/montar" "$PRIVADO"
# Playwright disponível no ambiente de desenvolvimento, não no leitor
node pesquisa/audio-gn1/testar.cjs "file://$PRIVADO/leitor/index.html"
```

Para testar via HTTP use **apenas** a pasta `leitor/` e loopback, com suporte a `Range`. Passe o endereço local ao mesmo teste. Não sirva o diretório pai. [testar.cjs](testar.cjs) observa mídia real em Chromium a 320×550, 375×812 e 1280×900. Conferir 33 pares em sequência e visíveis, intervalos sem destaque, busca, pausa, velocidade, acesso à árvore, amostras mutuamente exclusivas, mudança de aba/capítulo, armazenamento bloqueado, ausência de requisições externas e alternativa sem JS. O teste verifica o comportamento da interface, não a exatidão dos limites fonéticos ou o benefício pedagógico.
