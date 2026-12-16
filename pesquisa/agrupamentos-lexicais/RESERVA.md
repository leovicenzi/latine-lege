# Referência reservada — Gênesis 2,8–12

Congelada em 2026-12-16 UTC, a partir do corpus da revisão `e07a479`. Os cinco versículos são consecutivos e entram completos, sem selecionar palavras pelas respostas dos analisadores. Os rótulos foram propostos por leitura local do contexto **antes de consultar Whitaker ou Collatinus para este recorte**. É uma amostra de pesquisa com revisão editorial local, não uma edição crítica, um padrão-ouro externo ou uma avaliação representativa da Vulgata. Os resultados anteriores de Gn 1,1–7 e dos seis contrastes continuam separados.

## Unidade e decisões

[`reserva-gn2.tsv`](reserva-gn2.tsv) usa livro `Genesis` e capítulo `2` implícitos. Cada linha preserva o versículo, a posição 1-based e a superfície inteira, incluindo pontuação. `atribuido` traz um rótulo lexical editorial; `pendente` não traz alvo. O traço `-` significa campo não preenchido, não uma categoria ou um lema. A coluna de hospedeiro declara apenas as duas segmentações estudadas, `Produxítque → produxit + -que` e `lignúmque → lignum + -que`. O token escrito inteiro continua sendo a unidade da consulta e da contagem; a coluna não autoriza corte automático.

| População | Contagem |
|---|---:|
| Ocorrências nos cinco versículos | 78 |
| Com atribuição editorial | 74 |
| Pendentes de identificação lexical mais precisa | 4 |
| Chaves gráficas normalizadas distintas | 62 |
| Chaves distintas que não foram consultadas no piloto anterior | 53 |
| Ocorrências dessas chaves novas | 61 |

“Nova” compara as chaves normalizadas com as 64 entradas do piloto anterior, não significa lexema novo nem atestação inédita. Nenhum endereço da reserva coincide com os 97 do piloto anterior.

### Convenções fixadas antes da avaliação

- Em `in quo` e nas ocorrências de `quem`/`qui` referidas a um antecedente, o alvo é o relativo `qui`. Não basta uma resposta com rótulo semelhante de um interrogativo ou indefinido tomado como identidade distinta.
- `a` em `a princípio` continua a preposição. A equivalência `ab` preposição com ablativo → `a` já foi registrada no desenvolvimento. `quátuor → quattuor` escolhe o rótulo convencional do numeral, sem reescrever a forma do corpus; `círcuit → circumeo` escolhe a entrada verbal na leitura de “rodear”. `óptimum → bonus` usa o paradigma supletivo. Se um fornecedor mantiver entradas distintas, documentar a convenção em vez de fundi-las silenciosamente.
- `Phison` e `Hévilath` são nomes próprios na passagem. Os rótulos editoriais `phison` e `hevilath` servem à avaliação do reconhecimento, sem identificar rios, povos, lugares ou tradições históricas.
- `visu` em `pulchrum visu` fica pendente: a leitura de supino de `video` é plausível, mas a análise nominal de `visus` não será descartada automaticamente. Em `in médio paradísi`, fica em aberto o tratamento lexical da forma substantivada (`medius` ou `medium` como entrada própria). Em `sciéntiæ boni et mali`, o sentido geral é inteligível; a convenção entre adjetivo substantivado e entrada nominal independente não está decidida. Esses quatro casos ficam dentro das 78 ocorrências. Não há classificação global de caso ou sentido.

## Protocolo congelado antes da avaliação

1. Guardar a revisão congelada e emitir as 62 chaves usando o mesmo pré-processamento empregado no desenvolvimento. Consultar a forma inteira nos três perfis, mesmo com hospedeiro declarado; se houver um ensaio com consulta suplementar do hospedeiro, reportá-lo separadamente.
2. Reportar presença e número de entradas reportadas para **78 tokens**. Calcular recuperação do alvo editorial nos **74 atribuídos**, exibindo também os quatro pendentes e a faixa de chaves já vistas versus novas. Não usar os pendentes como acertos, erros nem ausência de saída do analisador.
3. Preservar homógrafos e distinguir `sem entrada`, `entrada sem alvo mapeado` e `falha de execução ou de leitura`. Uma saída com uma única entrada não é uma decisão contextual. Mostrar a pontuação direta e com as remissões já congeladas; equivalências novas descobertas após rodar os fornecedores ficam em uma tabela exploratória separada, com justificativa e contagem, sem reajustar a referência para melhorar o resultado.
4. Mesmo após a medição, não extrapolar para o corpus inteiro nem trocar a interface. A amostra vem de um único episódio de Gênesis e tem vocabulário repetido.

### Verificação dos bytes e da cobertura

Na raiz do repositório:

```sh
runghc -Wall -Werror -icore/build-src -icore/json-src \
  pesquisa/agrupamentos-lexicais/Piloto.hs --reserva
```

O verificador exige o SHA-256 da referência (`cddfeb038e3c28cad85f10ce5c93942766ca51a476bd817465859f6bfab67ceb`) e da transcrição de Gênesis (`91fa21537870772741d8cae263ffddbcfa1673e0bd8b8be70a9c7cedfb7e6481`), verifica a sequência integral dos tokens e as duas declarações de hospedeiro, e calcula os denominadores. Nenhum analisador externo foi executado sobre a reserva antes do commit de congelamento `448cf35`. A [avaliação posterior](RESULTADO-RESERVA.md) preserva este protocolo e o TSV original. Não houve mudança nas lições, no índice ou na distribuição.
