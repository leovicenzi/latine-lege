# Resultado da avaliação reservada — Gênesis 2,8–12

Execução em 2026-12-16 UTC, após a publicação da referência no commit `448cf35`. A amostra, os alvos e os quatro pendentes permaneceram inalterados. As mesmas 62 chaves entraram nos três perfis offline em Debian Bookworm ARM64, nos mesmos checkouts e configurações do [piloto de desenvolvimento](COMPARACAO.md). Nenhum perfil recebeu frases ou endereços. As duas formas com `-que` foram consultadas inteiras; os três perfis recuperaram o lema do hospedeiro em ambos os casos, sem precisar enviar uma segunda consulta.

## Cobertura: todas as 78 ocorrências

| Perfil | Sem entrada | Uma entrada | Várias entradas |
|---|---:|---:|---:|
| Whitaker’s Words | 2 | 46 | 30 |
| Collatinus, base | 7 | 54 | 17 |
| Collatinus, com extensão | 0 | 52 | 26 |

As 62 consultas retornaram um bloco por perfil. `Sem entrada` é uma consulta concluída sem entrada reportada, não um bloco ausente nem falha de execução. `Uma entrada` conta entradas reportadas no formato do fornecedor, não identificações únicas no latim. Os quatro pendentes fazem parte desta tabela; todos os perfis lhes ofereceram entradas, mas a presença de candidatos não resolve a pendência editorial.

## Recuperação: apenas as 74 ocorrências com alvo

| Perfil | Total | Chaves novas | Chaves vistas |
|---|---:|---:|---:|
| Whitaker’s Words | **66/74** | 50/58 | 16/16 |
| Collatinus, base | **66/74** | 50/58 | 16/16 |
| Collatinus, com extensão | **72/74** | 56/58 | 16/16 |
| Alvo presente em pelo menos um perfil | **73/74** | 57/58 | 16/16 |

Das 78 ocorrências, 61 usaram chaves novas (58 atribuídas e três pendentes) e 17 usaram chaves vistas (16 atribuídas e uma pendente). As remissões congeladas no desenvolvimento não mudaram os resultados diretos neste trecho. Para o relativo `qui`, exigimos a entrada `qui2` que o próprio léxico de Collatinus identifica como relativa; em Words, o cabeçalho anônimo com análises pronominais não identifica o relativo de maneira recuperável. Não tomamos a glosa como substituto do identificador. As métricas medem **presença do alvo entre candidatos**, não acurácia de escolha contextual.

### Onde os perfis diferem

- **Collatinus base:** não ofereceu entradas para os dois nomes próprios (`Phison` e `Hévilath`), as três ocorrências de `paradisus`, `bdéllium` e `onýchinus`. Ofereceu entrada a `círcuit`, mas não com o rótulo editorial.
- **Extensão:** ofereceu entradas em todos os endereços. Recuperou os nomes, `paradisus` e `bdellium`, e aumentou as ocorrências com várias entradas (17 → 26, entre os 78 tokens). Dois resultados não passaram pela comparação congelada: `círcuit` e `onýchinus`.
- **Words:** não ofereceu entradas para os dois nomes. Ofereceu análises sem um rótulo de relativo recuperável nas quatro ocorrências de `quo`/`quem`/`qui`, e rótulos diferentes para `quátuor` e `círcuit`. Por outro lado, seu rótulo `onychinus` é recuperável em `onýchinus`.

### Achados exploratórios — fora do placar

| Ocorrência e alvo congelado | Observação após executar |
|---|---|
| Gn 2,11, palavra 7: `círcuit → circumeo` | Os três perfis oferecem `circueo` (verbo). É uma hipótese de remissão entre convenções lexicográficas, não falta de análise. É o único alvo não recuperado em nenhum perfil pelo critério congelado. |
| Gn 2,10, palavra 14: `quátuor → quattuor` | Words apresenta `quatuor` como cardinal; Collatinus reúne as duas grafias sob `quattuor`. A coincidência do numeral sugere uma remissão específica, não duplicação sistemática de consoantes. |
| Gn 2,12, palavra 12: `onýchinus → onychinus` | A extensão de Collatinus tem a chave interna latina `onychinus`, mas o rótulo de apresentação usa `ў` cirílico (U+045E). Retirar marcas produz `у` cirílico, não `y` latino. É uma diferença de representação do fornecedor; no ensaio, não aplicamos correspondência entre alfabetos nem mudamos a normalização do leitor. |

Nenhum desses achados alterou o denominador, a referência ou a pontuação reportada. O ganho da extensão neste episódio recomenda investigá-la, não selecioná-la como vencedora para a Vulgata inteira. Antes de publicar uma consulta por lema, o projeto ainda precisa de remissões explícitas revisadas, decisões por ocorrência, tratamento dos pendentes e validação em trechos mais variados.

## Reprodução

A partir da raiz do leitor, com `DIR` apontando para uma área de trabalho externa:

```sh
runghc -Wall -Werror -icore/build-src -icore/json-src \
  pesquisa/agrupamentos-lexicais/Piloto.hs --reserva-tsv > "$DIR/referencia.tsv"
tail -n +2 "$DIR/referencia.tsv" | cut -f6 | LC_ALL=C sort -u > "$DIR/chaves.txt"
```

Executar os mesmos comandos de Words e Collatinus da [comparação anterior](COMPARACAO.md#reprodução-local), agora com `DIR` apontando para os arquivos da reserva. Depois executar:

```sh
runghc -Wall -Werror -icore/build-src pesquisa/agrupamentos-lexicais/Comparar.hs --reserva \
  "$DIR/referencia.tsv" "$DIR/ww-todos.txt" "$DIR/coll-todos.txt" "$DIR/coll-ext-todos.txt"
```

| Artefato da execução local | SHA-256 |
|---|---|
| `referencia.tsv` | `761181905984d66666b3f5b3cd7239eefdf6c36f253f540610f92ac7f05bf605` |
| `chaves.txt` | `79dd05837c7bf1dfc7c2175d2339d1642c7992fcd0fc9bf48c03fe78dce44ca7` |
| `ww-todos.txt` | `80307c4c07ec75ddf13e6db09cbfcd40d1cb068fd658db550ca9df7b9f77de14` |
| `coll-todos.txt` | `f2c4f2b346d56b729197291fc8cda82fd7af070f2757d33d9181343b2175ef6a` |
| `coll-ext-todos.txt` | `0c6471791e447bddcf9a22c10ffde64bd8effb0df7595dc3214bd350312e4e73` |
| `comparacao.txt` | `36a37d408d5080a66aad5e0f7b97588675901dba587c17944761c20478ed5a1c` |

Não são distribuídos executáveis, léxicos ou saídas brutas externas; o índice e a construção do leitor permanecem inalterados.
