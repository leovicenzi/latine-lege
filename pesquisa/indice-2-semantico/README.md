# Pesquisa: índice 2 semântico

Branch de pesquisa: `pesquisa/indice-2-semantico`. Base: `a65d615`.
Consulta bibliográfica registrada em 5 de dezembro de 2026.

**Compatibilidade com o leitor atual:** a numeração deste caderno é histórica. Na evolução posterior da `main`, o índice 2 passou a comparar somente minúsculas e o antigo agrupamento provisório foi preservado como índice 3, com os mesmos IDs e membros. Faixas por médias sucessivas e núcleos de cobertura chegaram ao leitor como diagnósticos exploratórios. A pesquisa mantém o snapshot auditado da base `a65d615`; não implementa nem certifica lexemas, sentidos ou conceitos globais. O HTML explicita essa distinção antes das recomendações.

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
- 45 entradas de fontes selecionadas e registro de 101 consultas/tentativas.
- Nova seção **Zipf, Pareto e Mandelbrot** (`index.html#zipf-pareto`): fórmulas,
  distinção entre ranking ordinal e denso, diagnóstico log–log, concentração, cobertura
  acumulada e uma variante exploratória de head/tail breaks, com parada e sensibilidade
  explícitas. Compara estratégias de categorias sem apresentar escolhas editoriais como
  cortes naturais.

**Conclusão:** preservar o índice exato e a camada morfológica; propor uma camada semântica
por ocorrência, com inventário explícito de sentidos, candidatos lexicais/vetoriais, abstenção
e revisão humana. Agrupamentos temáticos ficam separados de equivalência conceitual.

## O que esta branch não faz

Não altera a página padrão, o corpus, as lições, as regras de famílias ou os índices atuais.
Não baixa pesos, extrai embeddings, treina ou executa clustering semântico.
Não apresenta resultados de avaliação de modelos semânticos na Vulgata.
O diagnóstico de frequências é descritivo e calcula uma classificação exploratória;
não ajusta Zipf/Zipf–Mandelbrot/Pareto, não testa formalmente leis de potência e não
muda as categorias da página padrão.
Números de amostragem, parâmetros e gates são **propostas**, não experimentos realizados.
Não inclui o corpus português de Matos Soares nem conteúdo integral das fontes externas.

A revisão é exploratória e prioriza fontes primárias, sem pretensão de exaustividade.
Alguns artigos foram consultados só pelo resumo oficial; o escopo consta em cada referência.
Nove PDFs foram extraídos para consulta de trechos de métodos. Os PDFs e textos integrais não são publicados.
Falhas de acesso e links com título incompatível estão registrados e não sustentam afirmações.

## Arquivos e reprodução

| Arquivo | Papel |
|---|---|
| `relatorio.template.html` | Fonte editorial, estilos e JavaScript local do relatório |
| `fontes.json` | Entradas bibliográficas, escopo consultado, limites, URLs e hashes |
| `consultas.json` | Registro das tentativas, falhas e descartes |
| `auditoria-corpus.json` | Snapshot de contagens, citações exatas, IDs, posições e hashes locais |
| `construir.py` | Incorpora bibliografia e diagnóstico ao HTML e gera `frequencias.json`, sem rede |
| `frequencias.py` | Calcula cobertura, rank ordinal, médias recursivas e simulação só em minúsculas |
| `frequencias.json` | Diagnóstico reproduzível por grafias exatas, empates completos e regra de parada |
| `index.html` | Artefato final gerado e autossuficiente; não editar diretamente |
| `validar.py` | Testes locais de conteúdo, referências, isolamento e auditoria |
| `testar-navegador.cjs` | Testes opcionais de navegador; Playwright só no desenvolvimento |

As contagens/citações do snapshot correspondem à base `a65d615`.
O diagnóstico novo usa a mesma versão dos dados integrais, conferida por SHA-256.
A recursão utiliza média não arredondada e preserva empates. Aceita uma divisão apenas
quando o subconjunto estritamente acima da média é uma minoria (<50%); a comparação
com limites de 30% e 40% explicita a dependência dessa regra operacional.
A curva utiliza todas as posições ordinais, não os 461 níveis do ranking denso.
As metas de cobertura de 50/80/90/95/99% são cenários editoriais, não cortes deduzidos
pela lei de Zipf. O validador as confronta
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
