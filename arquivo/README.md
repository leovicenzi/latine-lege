# Materiais retirados — conservação para auditoria

Esta pasta não é uma camada de entradas do construtor analítico. Os cinco arquivos foram movidos de `data/` sem modificar seus bytes ou suas alegações históricas.

## Atlas

`atlas/` conserva os dois JSONs do protótipo e a referência cartográfica Natural Earth com seu README e avisos originais. O modelo cronológico foi rejeitado; sua presença no Git e a integridade dos hashes **não validam suas conclusões**. Fontes, eventos, relações e datas exigem as distinções documentadas em `pesquisa/atlas-revisao/README.md`.

Nada desta pasta do atlas é incluído no mapa de recursos públicos. `atlas/`, seus scripts de navegador e os antigos dados/cartografia continuam fora do pacote do Pages. Não execute a ferramenta arquivada para republicar o atlas sob o pretexto de mover arquivos. Caminhos históricos internos permanecem como foram registrados; ferramentas de auditoria usam os novos caminhos físicos sem inventar novas consultas.

## Jornada

`jornada/estudo-guiado.json` é o material editorial antigo, sem carga no leitor atual. Seu recurso bruto na URL pública já existente `data/estudo-guiado.json` é preservado por uma cópia explícita declarada em `editorial/distribuicao.json`. Isso **não reintroduz a Jornada na interface**, não publica novos exercícios e não autoriza integrar o jogo experimental ao leitor.

O mapa contém somente essa exceção de arquivo para conservar uma URL existente; não faz varredura nem copia pastas arquivadas. Análises recusam entradas em `arquivo/` e resultados em `data/`, inclusive por aliases. O namespace `arquivo/` nunca é publicado.
