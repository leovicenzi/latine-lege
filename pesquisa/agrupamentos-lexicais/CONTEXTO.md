# Decisão por ocorrência e remissão de fornecedor

Três perguntas independentes: o fornecedor devolveu uma entrada? Essa entrada pode corresponder a determinado lexema? Qual lexema foi identificado **nesta ocorrência**? O placar do [ensaio reservado](RESULTADO-RESERVA.md) responde à recuperação do alvo segundo o protocolo congelado. Este piloto posterior não o recalcula com regras novas.

## Decisões locais

[decisoes.tsv](decisoes.tsv) registra uma revisão contextual local **apenas dos seis contrastes** e explicita as quatro pendências da reserva. É uma camada de pesquisa posterior à medição, não uma segunda avaliação independente, certificação filológica, lição nova ou anotação publicada. A justificativa é obrigatória. A referência de avaliação não é, por si só, prova de revisão: o programa não transforma os 91 rótulos de desenvolvimento nem os 74 alvos da reserva em decisões revistas.

| Estado nesta camada | Ocorrências | Entra nas contagens revistas? |
|---|---:|---|
| Atribuição revista nos contrastes | 6 | Sim, uma vez por endereço |
| Aberta, com alternativas | 4 | Não |
| Sem decisão contextual registrada aqui | 165 | Não |
| Total dos três recortes disjuntos | 175 | — |

Em [Contexto.hs](Contexto.hs), o ID lexical não é o rótulo. `os:osso` (*os, ossis*) e `os:boca` (*os, oris*) aparecem uma vez cada, ambos com o rótulo `os`. Não se trata aqui de dois sentidos presumidos de um lexema único. `Creavítque` e `creáta` contam como duas ocorrências de `creo`; o enclítico não ganha uma segunda unidade de contagem. `princeps` e `creator` aparecem uma vez cada. **Esses números não são totais da Bíblia.** O inventário de IDs é fechado e local ao piloto, não um catálogo geral.

O verificador reaproveita as três referências já ancoradas ao corpus e lê as exclusões de `editorial/adendos/genesis-1-1-flexoes.json` pela revisão fixada na auditoria. Aplica apenas as exclusões de endereços presentes na amostra, conferindo a superfície e a chave. Assim, `principium` em Ex 22,28, palavra 5 e `creo` em Jdt 9,17, palavra 3 são recusados independentemente de candidatos externos. A exclusão não atribui sozinha o outro lema nem proíbe a grafia inteira. Alterações incompatíveis com a referência congelada exigem uma revisão explícita dos recortes, não uma correção silenciosa. `visu`, `médio`, `boni` e `mali` mantêm alternativas não pontuadas, que não pretendem esgotar todas as análises.

Na raiz do repositório, em ambiente UTF-8, com apenas GHC e bibliotecas integradas:

```sh
sh pesquisa/agrupamentos-lexicais/conferir-contexto.sh
```

O script compila em diretório temporário, confere as contagens e testa dez rejeições: duplicação, omissão, superfície divergente, troca dos homógrafos, duas contradições de exclusões, alternativas repetidas, promoção indevida de pendência, justificativa ausente e ID desconhecido. Passar nos testes não valida o conteúdo filológico das justificativas.

## Remissões posteriores ao ensaio

`Comparar.hs --remissoes` só inspeciona os quatro arquivos externos com os hashes do ensaio reservado. O modo requer uma única entrada compatível com a hipótese e um vínculo ao endereço, à consulta e ao alvo que **não** foi recuperado pelo critério congelado. Ele lista cinco pares perfil–ocorrência para três endereços, sem escrever decisões nem recalcular o placar:

| Escopo | Entrada observada → alvo | Limite |
|---|---|---|
| Gn 2,11, palavra 7 · três perfis | `circueo` verbo → `circumeo` | Hipótese de variante de entrada verbal; não é regra de alteração de prefixos. |
| Gn 2,10, palavra 14 · Words | `quatuor` numeral → `quattuor` | Correspondência específica do numeral; não é regra de geminação. |
| Gn 2,12, palavra 12 · Collatinus com extensão | chave `onychinus`, adjetivo → `onychinus` | O rótulo usa uma letra cirílica. Não converter alfabetos nem modificar a citação. |

Com `DIR` apontando para os artefatos externos da [reserva](RESULTADO-RESERVA.md#reprodução):

```sh
runghc -Wall -Werror -icore/build-src pesquisa/agrupamentos-lexicais/Comparar.hs --remissoes \
  "$DIR/referencia.tsv" "$DIR/ww-todos.txt" "$DIR/coll-todos.txt" "$DIR/coll-ext-todos.txt"
```

A saída desse modo não é consumida por `Contexto.hs`. As hipóteses devem ser revistas antes de qualquer reutilização e avaliadas prospectivamente em material novo. As dependências externas continuam fora da construção do leitor.
