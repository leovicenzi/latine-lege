# Áudio: plano e aprendizados para a etapa paga

## Plano (decidido em 27/12/2026)

1. **Fase atual — testes no plano gratuito.** Continuar experimentando com `fish-audio/s3-pro:free` via OpenRouter e registrar aqui o que funciona, com números, para que a etapa paga gaste o mínimo.
2. **Nada de publicar os áudios da fase gratuita.** Os termos da Fish (*Terms of Use*, em vigor desde 18/08/2024) limitam o plano gratuito a uso “internal, personal, non-commercial … not on behalf of or for the benefit of any third party”; usuários de *Paid Services* recebem licença comercial. As vozes usadas (“Italian Audio”, “Narrador”) são da comunidade e têm `licensed:false`; entre as 147 vozes italianas e portuguesas mais usadas do catálogo, nenhuma tinha licença. A aba **Ouvir** fica só na cópia privada; o site público não muda.
3. **Etapa paga — opção B: clonar a voz do usuário no plano pago** (2ª das opções apresentadas: voz própria + uso pago, direitos limpos; exige gravar amostras e revalidar a pronúncia). *A confirmar com o usuário que “B” é esta opção e não a regravação paga com as vozes atuais.*
4. Antes da etapa paga: fixar a configuração (instrução, tratamento do texto, correções de pronúncia, forma de dividir as gravações) e só então gerar, com orçamento estimado a partir desta tabela.

## Custo

**Unidade de cobrança.** Os cálculos históricos abaixo usavam caracteres e o preço de entrada do catálogo do OpenRouter (`prompt 0.000015`). Para estimar a [API direta da Fish](https://docs.fish.audio/developer-guide/models-pricing/pricing-and-rate-limits), usar **US$ 15 por milhão de bytes UTF-8** do texto, incluindo instrução, espaços, pontuação e marcações (consulta de 31/12/2026). Acentos e IPA podem ocupar vários bytes. São simulações, não cobranças. Reconfirmar preços, [termos](https://fish.audio/terms/) e direitos sobre a voz antes de produzir.
- Até 27/12/2026: 214 pedidos, 70.465 caracteres → **US$ 1,06** se fossem pagos.
- **57 % desses caracteres são a instrução entre colchetes** repetida em cada pedido (≈ 260 caracteres). Sem ela, seriam US$ 0,45. Testar instrução curta ou nenhuma (pendente).
- **Gravando por unidade de respiração** (decisão de 27/12, abaixo): 433 pedidos (390 unidades + 43 regravações), 93.332 caracteres → **US$ 1,40** se pagos; **85 % é instrução** — sem ela, US$ 0,21. Encurtar a instrução passa a ser o teste de maior retorno.
- Gn 1–2 completos, uma tomada por versículo nas duas línguas: ≈ 112 pedidos; por unidade de respiração: 390 pedidos (Gn 1: 112 + 112; Gn 2: 83 + 83). Correções: ≈ 11 % de regravações (43).

Recontagem de Gn 1–2 (433 pedidos): 94.127 bytes com instruções completas ≈ US$ 1,41; 19.611 com a instrução C só no latim ≈ US$ 0,29; 13.923 sem instruções ≈ US$ 0,21. Extrapolando pelo volume do corpus latino (4.274.577 bytes contra 6.503 na amostra), inclusive as repetições observadas, a Bíblia bilíngue daria aproximadamente US$ 928, US$ 193 ou US$ 137, respectivamente. Não inclui clonagem, tradução, revisão ou distribuição. Português sem instrução, voz definitiva e taxa de regravações no restante do corpus ainda não foram validados.

## O que funciona (e o que não)

**Infraestrutura**
- Limite do plano gratuito: 20 pedidos por minuto; o 429 não gera áudio e pode ser repetido. Espaçar ≥ 4,5 s.
- Fixar `provider.only = ["fish-audio"]` e `allow_fallbacks: false`; conferir preço zero antes de cada pedido e o custo por ID depois (a consulta de cobrança pode dar 404 por alguns segundos).
- O macOS não distingue maiúsculas nos nomes de pasta: dar nomes distintos às tomadas (`sciEnzie` e `scienzie` colidiram).
- **Uma tomada por versículo** é melhor que tomadas longas: corrigir um erro custa um versículo; o alinhamento automático trabalha em janelas de até 30 s.

**Instrução e texto**
- Latim com a voz italiana e instrução italiana entre colchetes: boa pronúncia eclesiástica de base. A instrução não é lida.
- Texto **sem acentos** (configuração inicial): a voz adivinha a tônica e erra em parte (*paradísi* → paRÁdisi, *cómedas* → coMÉdas).
- Texto **com os acentos agudos do corpus**: em teste, *paradísi* acertou nas 4 tomadas e o *p* de *voluptátis* apareceu nas 8; falta a escuta.
- Português (tradução isotópica) com a voz Narrador: transcrição automática sem erros de palavra.

**Correções de pronúncia**
- Marcadores de fonemas em IPA (`<|phoneme_start|>…<|phoneme_end|>`) passam pelo OpenRouter. Funcionaram para *cunctis*, *étiam* e às vezes *sciéntiæ*; falharam para *ecce* (“etke”), *Cete* e *vescéndum*. **IPA em todas as palavras estraga a voz** (muda de timbre, palavras erradas).
- Quando a voz “decorou” a forma clássica, funciona **grafia italiana** só na entrada: *ecce* → “Èce”, *Cete* → “cete” (minúscula), *vescéndum* → “vescèndum”, *étiam* → “ezziam”. “Ciete” e “vesciendum” alongam o *i*; “Etce” alonga o *t*.
- *mihi*, *nihil* → “miki”, “nikil” (escolha do usuário); o *h* inicial fica mudo.
- A variação entre tomadas é grande: a mesma entrada acerta numa e erra na seguinte. Gerar 2–3 tomadas e escolher pela conferência automática.

**Conferência automática (antes da escuta, não no lugar dela)**
- Transcrição livre (Whisper): acha omissões e trocas, mas “corrige” a grafia latina e não percebe erros como o “eke”.
- Reconhecedor de fonemas (wav2vec2 XLSR-53 espeak, direto em IPA): concorda com o ouvido nas consoantes; usar **janelas por palavra** (a janela do versículo inteiro mascarou *sciéntiæ*); a marca de alongamento indica onde caiu a tônica.
- Altura da voz (pyin): saltos de mais de 12 semitons são defeito do sintetizador (*Adæ vero*, 18 semitons); entoação normal fica abaixo de ~10.
- Volume: normalizar cada tomada para −24 LUFS com pico ≤ −1 dB; um pico isolado pode obrigar a regravar.

**Divisão em unidades de respiração**
- As pausas de ≥ 300 ms da voz caem todas em pontuação; servem de ponto de partida para as unidades.
- Finais de unidade “interrompidos” (observação do usuário, 27/12): nenhum corta som (o som se apaga em até 80 ms, dentro da margem de 180 ms); a voz baixa o tom na maioria dos finais (mediana −2,7 semitons em ponto, vírgula ou dois-pontos), mas fica quase plana nos cortes sem pontuação (−1,0); 18 finais, em latim e português, caem onde não há pausa. Em teste: esmaecer o volume no fim, cortar as partes de tela onde houver pausa, e gravar unidades como frases independentes.
- Aplicado na página: esmaecimento do volume nos últimos 140 ms de cada trecho (no iOS o volume não é controlável por página; ali o corte continua seco), e partes de tela cortadas, quando possível, onde a voz pausa (375 px: 30 de 70 cortes; 320 px: 44 de 129 — nos demais não há pausa dentro da unidade).
- **Unidades gravadas sozinhas** (Gn 1,1–9, 25 pedidos gratuitos, mesma voz, instrução e texto): todas leram todas as palavras; o final desce mais que no recorte da leitura contínua na maioria das unidades (ex.: *In princípio … terram*: +0,1 → −3,0 semitons; *Dixit quoque Deus: Fiat firmaméntum…*: +0,9 → −4,3); a voz sai em média ~1 semitom mais aguda (103 × 96 Hz) e com menos variação entre unidades. Custo: os mesmos caracteres de texto, mas a instrução se repete por unidade (≈ 3,5 pedidos por versículo em vez de 1) — com a instrução atual, quase o triplo; com instrução curta, perto do mesmo. Escuta do usuário (27/12): o esmaecimento não resolve todos os casos; **a unidade gravada sozinha é melhor → adotada**.
- **Gravação por unidade (adotada, 27/12).** As 195 unidades de Gn 1–2 gravadas uma a uma, em latim e em português (mesma voz, instrução e texto; correções aprovadas aplicadas por unidade), unidas numa faixa por capítulo com 0,25 s de silêncio — a página toca cada unidade inteira, com o final natural. Conferência automática por unidade, regravação das sinalizadas (até duas rodadas) e escolha da tomada com menos suspeitas: latim 38 unidades sinalizadas na 1ª passagem, 5 restam (todas “tônica suspeita”, o critério menos confiável, e um *p* em *voluptátis*), listadas em `gn-*/pronuncia.json` como “a ouvir”; português, só falsos alarmes de transcrição (“Dia 2º”) e um salto de altura, regravado. Lida sozinha, a unidade pausa mais nas vírgulas: nas telas estreitas, mais partes de tela caem em pausas (375 px: 42 de 70; 320 px: 62 de 129).
- O que resolveu nas regravações: **o acento do corpus** na palavra (tônica, e o *p* de *-pt-*: *séptimo*, *óptimum*, *voluptátis* na maioria); grafias italianas *celi* (*cæli*), *animanzia* (*animántia*, [ts]); IPA para *Gehon* ([dʒ]) e *sumpta* (*p*). *lignum* ([ɲ]) acertou só com nova tomada.

**Instrução curta (teste de 27/12, Gn 3,1–5).** 18 unidades provisórias (cortes na pontuação, ainda sem pausas de gravação), 4 variantes × 2 tomadas = 144 pedidos gratuitos; mesma voz e texto sem acentos.

| Variante | Instrução | Caracteres | Tomadas limpas | Custo pago (36 tomadas) | Velocidade |
|---|---|---:|---:|---:|---:|
| A | a atual, completa, em italiano | 240 | 30/36 | US$ 0,146 | 3,93 sílabas/s |
| B | “[Latino ecclesiastico, pronuncia romana: c e g dolci davanti a e, i.]” | 70 | 29/36 | US$ 0,054 | 3,93 |
| C | “[Latino ecclesiastico.]” | 24 | 30/36 | US$ 0,029 | 4,06 |
| D | nenhuma | 0 | 29/36 | US$ 0,017 | 4,15 |

- **B leu a própria instrução em voz alta** numa tomada (“c e g dolci davanti a e, i…”) e teve o pior salto de altura (29 semitons): **instruções que descrevem letras e sons podem ser lidas** — evitar.
- **O *sc* antes de *e/i* depende da instrução completa**: *véscimur* deu [ʃ] numa tomada de A e [k] (“véskimur”) nas duas tomadas de B, C e D. Sem a instrução completa, corrigir *sc* por palavra (a testar: grafia italiana ou IPA).
- O restante é equivalente: as mesmas tônicas suspeitas em todas (*fécerat*, *éritis*), *lignum* sem [ɲ] ocasional em A e C. Sem instrução a leitura é ~6 % mais rápida (a instrução pede calma; a página já tem 0,8×).
- Hipótese de trabalho para a etapa paga: **instrução mínima (C) ou nenhuma (D) + dicionário de correções por palavra** — 80–89 % mais barato que A. Falta a escuta: estilo, naturalidade e “italiano eclesiástico” não são medidos pela conferência automática (`comparar-ipa/instrucao/`).

## Gn 3 completo · 01/01/2027

- **102 unidades por idioma**, decididas pela sintaxe e pontuação, sem uma gravação preliminar de cada um dos 24 versículos. Mantivemos as instruções completas e as vozes de Gn 1–2. Do teste A, 16 tomadas latinas de 3,1–5 tinham texto e limites idênticos e passaram na triagem de fonemas e altura. A pergunta de 3,1 foi dividida depois de *Deus*; *éritis* em 3,5 foi regravado com acento. Não reutilizar as tomadas gratuitas em produção.
- 86 novas em latim + 102 em português + 30 repetições (27 + 3) = **218 gerações novas, US$ 0**, sem 429, com preço conferido antes e custo por ID depois. As 16 reutilizadas já tinham custo zero confirmado. De 204 posições bilíngues, 15 ficaram com uma repetição (14 + 1). Repetir uma gravação com os mesmos parâmetros não garante melhora.
- Os 218 pedidos novos somaram 46.254 bytes; os 16 reaproveitados pouparam 4.302 bytes de novas entradas. Para repetir todo o processo de Gn 3, sem o restante do ensaio A–D: 234 pedidos, 50.556 bytes (US$ 0,758). Substituir a instrução latina por C e remover a portuguesa daria 10.197 bytes (US$ 0,153); sem nenhuma, 7.101 (US$ 0,107). **Simulação sobre as mesmas tentativas**, não teste de equivalência de pronúncia ou entoação.
- **Conferência**: na primeira passagem latina, 21 de 102 unidades sinalizadas, 12 por fonema, tônica ou salto de altura. Reconhecer a unidade inteira além da palavra ajuda a distinguir erros de transcrição: em *Ubi es?* o Whisper escreveu “OBS”, mas a sequência fonética foi [u b i e s]. Em português, nenhum alerta automático acima dos limiares; repetimos mesmo assim *comerdes*, *porei* e *comesses*. Só em *porei* a transcrição mudou (“porém” → “porei”); a leitura fonética indica [poɾeɪ] nas duas. Preservamos o texto exibido em todos os casos.
- **Cinco tentativas de cada palavra, com a instrução completa.** Em 3,19, *vescéris*: “vescèris” e IPA resultaram em [k], “veshèris” em [s], “vescièris” e a forma simples “vesceris” em [ʃ]. Ficou a simples. Em 3,23, *sumptus*: o detector não encontrou [p] na grafia simples, em IPA nem com “súmptus”; encontrou em “sùmptus” e “sump-tus”. Só nesta última a frase inteira também deu [s u m p t u s]. São observações de uma tomada por grafia, não regras gerais. Em 3,20 “vivénzium” recuperou [ts]. Ouvir ainda *illíus*, *cognovíssent* (a janela isolada e a frase divergem sobre [ɲ]) e o fim de *Ejecítque*; ver [pronuncia.json](gn-3/pronuncia.json).
- **Não confundir o silêncio antes de um /t/ com o fim da palavra.** Em dois *comédit*, três *dixit* e um *respóndit*, apareceu nova energia depois da primeira pausa ≥120 ms. Para Gn 3, a partir de 60 ms depois do fim estimado, buscar até o fim da tomada a última janela de 10 ms acima de −46 dBFS RMS e, se houver, estender a marca até 10 ms depois dessa janela. Seis marcas avançaram 210–230 ms, sem cortar ou modificar o áudio. Nenhuma das 204 unidades completas deixou uma janela acima desse limiar fora das margens de reprodução (−80/+180 ms). Isso não avalia a naturalidade nem os cortes de tela em dispositivos estreitos.

## Pendentes para a fase gratuita

- [ ] Escuta das tomadas com acentos (Gn 2,8–20); se aprovado, regravar Gn 1–2 com acentos.
- [x] Unidades gravadas como frases independentes × recorte da leitura contínua → **adotada a gravação por unidade**.
- [ ] Escutar as unidades marcadas `a_ouvir` em `gn-*/pronuncia.json` (5 em Gn 1–2 e 3 em Gn 3).
- [x] Instrução curta ou nenhuma: medida (acima); **falta a escuta**.
- [ ] Corrigir *sc* + *e/i* por palavra com instrução mínima (*véscimur*, *sciéntes*, *Scit*).
- [ ] Lista de grafias/IPA aprovadas reutilizável como dicionário de pronúncia (a etapa paga direto na Fish também aceita dicionários).
