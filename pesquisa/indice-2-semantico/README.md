# Pesquisa: índice 2 semântico

Branch de pesquisa: `pesquisa/indice-2-semantico`. Base: `a65d615`.
Consulta bibliográfica registrada em 5 de dezembro de 2026.

## Abrir o artefato

Abra **`pesquisa/indice-2-semantico/index.html`** diretamente no navegador.
O HTML é autossuficiente: estilos, SVG, bibliografia e interações estão incorporados.
Pode ser copiado sozinho para leitura; os JSONs e este README são anexos opcionais de auditoria.
Links ao leitor e aos anexos precisam do restante do repositório. Fontes externas só usam rede se abertas pelo leitor.

Alternativa, a partir da raiz do repositório:

```sh
python3 -m http.server 8080
# http://localhost:8080/pesquisa/indice-2-semantico/
```

O relatório funciona sem JavaScript; filtros e calculadora são aprimoramentos opcionais.
O tema segue o sistema. Não há gravação em localStorage, estado pessoal, coleta, dependências de execução ou chamadas a modelos.
A impressão inclui os aprofundamentos quando JavaScript está habilitado.

## Conteúdo

- Distinção entre forma, lexema, sentido lexical, conceito, tema e referente.
- Diagnóstico do corpus, homografia verificável (`os`: boca/osso) e sinonímia candidata
  entre lexemas (`gládium / ensem`: espada, em 1Cr 10,4).
- Abordagens lexicais/editoriais, regras, grafos, traduções e classificadores esparsos.
- Embeddings estáticos, por ocorrência, por definição e especializados semanticamente.
- Latin BERT, LaBerta, SPhilBerta, LatinCy/floret, fastText, E5, LaBSE, BGE-M3,
  Nomic v2, Jina v3 e ajustes de intertextualidade latina, incluindo Loci Similes.
- Comparação de métodos de clusterização, pipeline híbrido, protocolo de avaliação,
  custos de armazenamento e contrato de dados proposto.
- 39 entradas de fontes selecionadas e registro de 90 consultas/tentativas.

**Conclusão:** preservar o índice exato e a camada morfológica; propor uma camada semântica
por ocorrência, com inventário explícito de sentidos, candidatos lexicais/vetoriais, abstenção
e revisão humana. Agrupamentos temáticos ficam separados de equivalência conceitual.

## O que esta branch não faz

Não altera a página padrão, o corpus, as lições, as regras de famílias ou os índices atuais.
Não baixa pesos, extrai embeddings, treina ou executa clustering.
Não apresenta resultados de avaliação de modelos na Vulgata.
Números de amostragem, parâmetros e gates são **propostas**, não experimentos realizados.
Não inclui o corpus português de Matos Soares nem conteúdo integral das fontes externas.

A revisão é exploratória e prioriza fontes primárias, sem pretensão de exaustividade.
Alguns artigos foram consultados só pelo resumo oficial; o escopo consta em cada referência.
Cinco PDFs foram extraídos para consulta de métodos. Os PDFs e textos integrais não são publicados.
Falhas de acesso e links com título incompatível estão registrados e não sustentam afirmações.

## Arquivos e reprodução

| Arquivo | Papel |
|---|---|
| `relatorio.template.html` | Fonte editorial, estilos e JavaScript local do relatório |
| `fontes.json` | Entradas bibliográficas, escopo consultado, limites, URLs e hashes |
| `consultas.json` | Registro das tentativas, falhas e descartes |
| `auditoria-corpus.json` | Snapshot de contagens, citações exatas, IDs, posições e hashes locais |
| `construir.py` | Incorpora a bibliografia ao HTML, sem rede, usando só a biblioteca padrão |
| `index.html` | Artefato final gerado e autossuficiente; não editar diretamente |
| `validar.py` | Testes locais de conteúdo, referências, isolamento e auditoria |
| `testar-navegador.cjs` | Testes opcionais de navegador; Playwright só no desenvolvimento |

As contagens/citações do snapshot correspondem à base `a65d615`. O validador as confronta
com os dados locais existentes. Se corpus/regras forem alterados no futuro, reauditar o
snapshot e revisar as afirmações, não apenas atualizar hashes.

A partir da raiz do repositório:

```sh
python3 pesquisa/indice-2-semantico/construir.py
python3 pesquisa/indice-2-semantico/construir.py --check
python3 pesquisa/indice-2-semantico/validar.py

# Opcional, com Playwright disponível no ambiente de desenvolvimento:
PLAYWRIGHT_CHANNEL=chrome node pesquisa/indice-2-semantico/testar-navegador.cjs

# Verificações do projeto original, sem modificar seus arquivos:
python3 scripts/construir.py --check
python3 scripts/frequencia.py --check
python3 -m unittest discover -s tests -v
```

As fontes JSON registram hashes das respostas consultadas, não uma revisão imutável dos
modelos. Antes de qualquer experimento, fixar commits/releases de modelos, tokenizers,
datasets e bibliotecas e conferir licenças por artefato. LiLa/Lemma Bank, WordNet/Exeter,
WordNet Revision/CIRCSE e LEMLAT têm condições distintas, explicitadas no relatório.
