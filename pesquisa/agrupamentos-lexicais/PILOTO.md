# Piloto 1 — referência congelada e recuperação de candidatos

## Referência e escopo

- **Desenvolvimento:** os 91 tokens de Gn 1,1–7, com os rótulos editoriais já existentes em `editorial/leituras.json` na revisão `cee6f2d`. Reutilizamos essas identificações; não são nova anotação independente nem gabarito universal. Por exemplo, conservamos a convenção da edição local `Fiat → fio`, mas `facta` e `factum` → `facio` nas construções com `est`. Antes de comparar outro esquema, explicitar equivalências em vez de contar divergência de convenção como erro morfológico.
- **Contrastes dirigidos:** [seis endereços](contrastes.tsv) fora do recorte, dos quais dois são ocorrências da mesma grafia `os`. Foram escolhidos por documentarem problemas conhecidos, não por sorteio; regras e fichas já conheciam parte deles. Não constituem teste independente de generalização. `os:osso`/`os:boca` são identificadores locais deste piloto, não novos sentidos de um único lexema nem chaves publicadas.
- **Unidade:** a ocorrência escrita com endereço 1-based e superfície conferida no corpus. O hospedeiro é o alvo do teste nas combinações explícitas com `-que`; não contamos o enclítico como sétimo contraste ou segundo token. Não inferimos revisão, frequência global ou morfologia contextual completa.

O [programa de auditoria em Haskell](Piloto.hs) confere os hashes dos dois arquivos de referência, endereços distintos e grafias originais. Usa o tokenizador gráfico e a normalização Unicode da construção, sem alterar a política editorial. Executar na raiz:

```sh
runghc -Wall -Werror -icore/build-src -icore/json-src pesquisa/agrupamentos-lexicais/Piloto.hs
```

## Linha de base local (não é um lematizador)

Na revisão `cee6f2d`, comparamos as regras de `editorial/familias.json` com a união delas e do inventário explícito de `editorial/adendos/genesis-1-1-flexoes.json`. A união deduplica o mesmo candidato sugerido pelas duas fontes e inclui apenas combinações com enclítico declaradas nesse inventário. A projeção testa o **paradigma como fonte de candidatos**: não aplica as decisões de exclusão como se fossem uma etapa automática. Grupos apenas gráficos não viram candidatos lexicais. Arquivos calculados não alimentam o teste.

| Recorte / regras | Tokens | Referência recuperada | Sem candidato | Candidato único | Vários candidatos | Tem candidato, mas não o de referência |
|---|---:|---:|---:|---:|---:|---:|
| Gn 1,1–7 / famílias | 91 | 33 | 58 | 33 | 0 | 0 |
| Gn 1,1–7 / famílias + inventário | 91 | 47 | 44 | 47 | 0 | 0 |
| Contrastes / famílias | 6 | 0 | 6 | 0 | 0 | 0 |
| Contrastes / famílias + inventário | 6 | 2 | 2 | 4 | 0 | 2 |

Em Gênesis 1, o ganho é de 14 ocorrências (de 36,26% para 51,65%). É recuperação do alvo editorial em um recorte conhecido, **não acurácia em texto inédito**. Nos contrastes, o inventário recupera `creo` para `Creavítque` e `creáta`, abstém-se nos dois `os` e sugere apenas o candidato errado para `príncipi` (`principium`) e `creátor` (`creo`). Esses erros simulam o que aconteceria ao projetar apenas o paradigma: **as fichas reais já documentam ambas as exclusões**. Ambiguidade zero nessa tabela revela uma limitação das listas restritas, não que o latim seja inequívoco.

## Sonda executada: Whitaker’s Words

Foi compilado o checkout `e958a5bbc17327884dacfcfe8ec5df789a30eaa4` de `mk270/whitakers-words` com `make` num contêiner Debian Bookworm ARM64, GNAT 12.2 (`gnat-12` `12.2.0-14+deb12u1`), GPRBuild `2023.0.0-3` e Make `4.3-4.1`. A consulta foi executada sem rede, com o diretório compilado montado em leitura, sem incorporar executável, banco ou saída bruta ao repositório. Data UTC: 2026-12-15. A análise abaixo é leitura manual das entradas de dicionário da saída, não um conversor de identificadores do fornecedor.

| Consulta | Observação |
|---|---|
| `os` (dois contrastes) | Sugere boca e osso, além de entrada menos comum para ossos; não distingue os dois contextos. |
| `principi` | Sugere `princeps` substantivo e adjetivo e `principium`; a referência nominal é recuperada, mas não é única. |
| `creavitque` | Reconhece o enclítico e devolve `creo` como entrada do hospedeiro. |
| `creata` | Devolve `creo`, um substantivo e um adjetivo; a leitura verbal está entre os candidatos. |
| `creator` | Devolve tanto `creator` substantivo quanto `creo` (análise verbal homógrafa); não resolve a ocorrência em Judite. |

O alvo contextual está presente nos **seis contrastes** (cinco consultas distintas). Isso não significa seis identificações corretas: o programa recebeu formas isoladas e não efetuou nenhuma decisão contextual. A sonda não foi estendida às 91 ocorrências; **Collatinus não foi executado**. Não há resultado comparativo entre analisadores nem alegação de cobertura além dessas sondas.

### Reprodução da sonda

Checkout e compilação fora do repositório do leitor. Imagem-base: `debian:bookworm-slim@sha256:e67eeead736ff7bbe258ef088bff683635c561b1fcfefad0806c1df4ab49ce0e`. Sobre essa imagem, instalar `make gnat gprbuild`; as versões acima são as efetivamente obtidas, não uma promessa de disponibilidade futura. Compilar com `make` na raiz do checkout fixado e executar, com `/work` apontando para esse checkout compilado:

```sh
docker run --network none --rm -v "$PWD:/work:ro" -w /work ll-words-piloto sh -ec '
  for key in os principi creavitque creata creator; do
    printf "\n=== %s ===\n" "$key"
    ./bin/words "$key"
  done'
```

SHA-256 da saída local (`stdout`): `c8ac4a5b218b87294777b58c191e446b1ff62ff9182950fd299edc329817318a` (registro de bytes da execução, não requisito de equivalência entre plataformas). Ver [triagem](RECURSOS.md) quanto à proveniência e às condições do fornecedor.

## Decisão para a fase seguinte

Não converter candidato único em lema confirmado, nem mesmo quando a consulta de desenvolvimento coincide com a ficha. Antes do lematizador de produção, comparar os dois fornecedores no mesmo recorte e registrar equivalências de lemas, análises não mapeadas e a distinção entre ausência de candidato e falha de execução. Em paralelo, separar as exclusões e identificações locais num formato contextual validado. Só depois medir uma amostra reservada e discutir publicar uma concordância de lemas com escopo explícito.
