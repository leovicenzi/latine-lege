# Acervo documental curado — entradas, não distribuição

Esta pasta contém bibliografias, auditorias de consultas e o conjunto documental de etimologia usado pelo núcleo Haskell. Os arquivos foram movidos de `data/` **sem modificar bytes**, incluindo hashes, citações, URLs, estados de uso/exame e timestamps.

- `adendos/*-fontes.json` e `adendos/*-consultas.json`: fontes e registros das consultas das três bibliotecas existentes.
- `gramatica-fontes.json`: auditoria e referências do inventário gramatical parcial.
- `etymology/genesis-1-1.json`: dossiês curados do schema documental v1; inclui evidência, identificações e alegações editoriais explicitamente diferenciadas.
- `etymology/genesis-1-1-consultas.json`: auditoria dessas consultas.

O nome da pasta **não certifica fonte primária**, inspeção de manuscrito, autenticidade, primeira atestação ou verdade histórica. Os dossiês continuam contendo decisões e interpretações editoriais qualificadas, não apenas transcrições. Ler um dicionário não equivale a examinar os documentos que ele cita. `readState` é independente de `readAt`; datas desconhecidas não recebem o timestamp desta mudança de arquivos.

`editorial/` contém as anotações, inventários e explicações; `corpus/` mantém a transcrição textual; `arquivo/` conserva materiais retirados. Fontes documentais são lidas por caminhos explícitos da configuração. Resultados calculados e cópias públicas em `data/` não são entradas analíticas.

## Endereços anteriores e URLs públicas

`editorial/distribuicao.json` declara as cópias em bytes para as **22 URLs públicas já existentes**. Os endereços `data/...` que constam de auditorias antigas permanecem literais; não foram reescritos como se uma nova consulta tivesse ocorrido. Referências locais declaradas são resolvidas pelo mapa somente para verificar existência, com a distinção em relação aos bytes consumidos preservada no manifesto.

As cópias de distribuição não são outra fonte editorial: são reconstruídas pelo Haskell e ignoradas pelo Git na raiz. Em uma instalação nova, prepare-as antes de verificar os caminhos locais:

```sh
sh scripts/construir_haskell.sh resources
sh scripts/construir_haskell.sh sync-check
```

`resources` escreve somente as cópias públicas declaradas; não atualiza páginas ou contagens para ocultar resultados obsoletos. `sync` também materializa essas cópias junto aos resultados conhecidos. O manifesto registra caminhos e hashes de construção, não exame histórico de fontes. A publicação usa as rotas de distribuição; não publica a pasta `documental/`.

Não reintroduza dados integrais privados de Matos Soares. Esta migração não autoriza nova pesquisa, datas, lições ou publicação do atlas. Consulte `core/SCHEMA.md`, `docs/ETIMOLOGIA-CORE-GN-1-1.md` e `docs/MIGRACAO-HASKELL.md`.
