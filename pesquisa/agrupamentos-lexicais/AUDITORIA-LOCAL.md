# Cotejo inicial das 13 famílias

Base `f4f1e20`. Observações de cobertura, não revisão filológica de todos os contextos. A regra global continua sendo `normalize(grafia) → família ou grupo gráfico`; não distingue genuínas atribuições contextuais de coincidências de chave.

## População atual

| Família | ID atual | Chaves encontradas/declaradas | Grafias exatas | Tokens |
|---|---:|---:|---:|---:|
| terra | 7 | 6/6 | 10 | 3.142 |
| principium | 2 | 3/6 | 4 | 70 |
| creo | 3 | 4/13 | 6 | 50 |
| deus | 4 | 8/9 | 15 | 5.176 |
| caelum | 5 | 6/6 | 8 | 834 |
| aqua | 19 | 6/6 | 10 | 704 |
| lux | 22 | 4/6 | 6 | 150 |
| tenebrae | 12 | 4/4 | 5 | 165 |
| firmamentum | 40 | 3/6 | 4 | 40 |
| dies | 32 | 6/6 | 9 | 2.654 |
| nox | 33 | 8/8 | 11 | 353 |
| abyssus | 16 | 6/7 | 9 | 53 |
| spiritus | 17 | 6/6 | 10 | 722 |
| **Total** | | **70/89** | **107** | **14.113** |

“6/6” não significa paradigma completo. “Não encontrada” não significa inexistente em latim: das 89 chaves declaradas, 19 não são acionadas nesta versão do corpus. Para `principium`: `principii`, `principiorum`, `principiis`; para `creo`: `creare`, `creat`, `creant`, `creaverunt`, `creabat`, `creabant`, `creaverat`, `creaverant`, `creavisti`; para `deus`: `deis`; para `lux`: `luces`, `lucibus`; para `firmamentum`: `firmamenta`, `firmamentorum`, `firmamentis`; para `abyssus`: `abyssorum`.

## Sobreposição com as sete fichas de Gn 1,1

| Entrada | Grupo atual | Ficha: livres | Ficha: com enclítico | Diferença total |
|---|---:|---:|---:|---:|
| principium | 70 | 70 | 0 | 0 |
| creo | 50 | 88 | 1 | +39 |
| deus | 5.176 | 5.176 | 1 | +1 |
| caelum | 834 | 834 | 2 | +2 |
| terra | 3.142 | 3.142 | 11 | +11 |
| in | — | 22.662 | 0 | — |
| et | — | 51.038 | 0 | — |

`—`: não há família proposta, não é zero. A ficha de uma palavra invariável não resolve regências, sentidos ou a identidade de uma ocorrência automaticamente. Para as oito famílias sem ficha sobreposta, não há cotejo **com esse inventário**: não inferimos completude nem descartamos as análises locais existentes.

- **`creo`:** fora da família estão `creabit` (1), `creabitur` (1), `creabuntur` (1), `crearentur` (1), `crea` (1), `creatus` (5), `creata` (15), `creatum` (2), `creati` (3), `creatam` (1), `creans` (7), mais `creavitque` (1). São chaves da ficha, não citações normalizadas. As exclusões documentadas de `creator` e das grafias do substantivo `creatura` não devem voltar como identificações verbais. Os 15 `creáta` têm revisão específica; essa revisão não se estende automaticamente às demais formas da ficha.
- **`-que`:** a ficha explicita `creavitque`, `deosque`, `caelique`, `terraque`, `terraeque`, `terramque`, `terrisque`. Reaproveitar declarações e endereços, não uma operação geral de recorte. A primeira ocorrência aceita pela ficha depois de `creávit` em Gn 1,1 é `Creavítque` em Gn 1,21; o grupo hoje vai direto para Gn 1,27.
- **`principium`:** coincidência entre totais não é validação independente. `príncipi`/`Príncipi` (15) permanecem fora: as exclusões registradas na ficha atribuem estes tokens a `princeps`; a possibilidade paradigmática de `principi` não é atestação local de `principium`.
- **`os`:** 237 tokens no grupo gráfico; `os ex óssibus meis` (Gn 2,23) e `os meum annuntiábit` (Sl 50,17) distinguem dois lexemas. Dois exemplos não classificam os 235 tokens restantes.

## Como recotejar

1. Ler `editorial/familias.json` e o snapshot correspondente de `assets/indices-data.js`: para cada `family:<key>`, o ID é a posição 1-based em `groups`; `forms` referencia as grafias exatas, `positions` fornece o total. Contar as chaves distintas das grafias membros com o contrato `normalize` de `core/build-src/LatineLege/Build/Unicode.hs`. A soma de 70 chaves também confere com a redução de 57 entradas entre 46.316 chaves normalizadas e 46.259 grupos ao reunir 13 famílias.
2. Cotejar por `entries[].id` com `data/adendos/genesis-1-1-flexoes-contagens.json`: `free_count`, `enclitic_count`, `forms[].spellings` e `exclusions`. A fonte da interpretação é `editorial/adendos/genesis-1-1-flexoes.json`, não o JSON de contagens. Para endereços, conferir `locations` e as linhas em `corpus/vulgate/`.

| Arquivo do snapshot | SHA-256 |
|---|---|
| `editorial/familias.json` | `581a8895dcd8399d259e8c2e477416e3bc1783d2ba051d601b4e208f3001105a` |
| `assets/indices-data.js` | `a977d10620570f742dd2649eb3bb0f18fb3426b9d955c838952cc63ce4a8dce9` |
| `editorial/adendos/genesis-1-1-flexoes.json` | `4e88f7426505eb12fa5068ae76c1fbd6fda0d171c4f13328a8a56cd4743f82b8` |
| `data/adendos/genesis-1-1-flexoes-contagens.json` | `3264e7b4763db3ea109c014dec6c1a765f2964fd351a2ee93dc93c911836530c` |
