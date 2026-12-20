# Gênesis 1: cobertura atual e migração do leitor

## O que o piloto já faz

| Camada | Cobertura | Procedência / limite |
|---|---:|---|
| Transcrição em sequência | 31 versículos, 538 ocorrências | Mesmo arquivo de Gênesis; sem modificar acentos, ligaturas ou pontuação. |
| Tradução própria e explicação da construção ao tocar no número | 31/31 | Gn 1,1–7: traduções das lições existentes e seleção nova das construções. Gn 1,8–31: leituras próprias e explicações curtas, **não** 24 lições completas. As citações de Matos Soares ficam nas sete lições que já as traziam. |
| Lições com glosa por posição e revisão | Gn 1,1–7 | Reutilizadas; não preenchidas automaticamente nos versículos novos. |
| Árvores | 183/538, 29 famílias | Cobertura integral nas primeiras 33 ocorrências; nos demais versículos, reaproveitamento de anotações por posição ou decisões de substantivos/construções simples do inventário contextual. As outras 355 posições não têm árvore nesse recorte. Palavra com lema conhecido, mas sem árvore, não é necessariamente «sem pesquisa». |
| Bibliotecas históricas | Gn 1,1–3 | Nenhuma biblioteca é oferecida como se fosse do versículo seguinte. |

`Capitulo.hs` cruza os endereços e as superfícies com a transcrição e não considera unidades verbais compostas como lemas para cada token. `construcoes-gn-1-7.json` e `capitulo-gn-1.json` trazem o apoio à frase; suas citações são verificadas no build. `arvores-gn-1.json` reúne a seleção etimológica. Exemplos de Gn 1,4–31 incluem *vidit* → *ver* e, via *vīsus* e *vīsiō*, *visão*; *firmaméntum*; *diem*/*dies*; *noctem*/*nocti*; *herbam*; *maris* e *seméntem*. Não ligar automaticamente *sēmen* a *semente* só pela grafia: o verbete português remete a *sēmentis* e o passo anterior não foi demonstrado nesta parcela.

A skill [famílias etimológicas de um versículo](../../.pi/skills/familias-etimologicas-versiculo/SKILL.md) orientou esta parcela, não autoriza marcar a pesquisa do capítulo como encerrada. A próxima rodada deve usar a matriz das 355 posições sem árvore, consolidar lemas por acepção, buscar os intermediários latinos e os termos relacionados das línguas de chegada, e registrar por posição o estado da pesquisa. É preciso distinguir «sem família selecionada», «ainda não consultada» e «análise pendente». As 183 ocorrências ilustradas incluem reaproveitamentos; não são 183 novas investigações.

## Escolhas do desenho

- Sem mapa. A ordem e a altura dos ramos servem à leitura, não codificam território, distância, data ou hierarquia entre línguas.
- Os prefixos compartilhados de um caminho formam um único nó visível. Para *inānis*, *inānīre* e *inānītiō* são dois nós latinos antes da bifurcação para português *inanição* e francês *inanition*. Português *inane* não é intermediário dessa cadeia. *Inānīre* é forma do verbo *ināniō*; o desenho abrevia a formação de *inānītiō* sobre o supino.
- Para *terra*, o nó lexical galego-português é compartilhado entre *terra* no galego e no português. *Terrestre*, via latim *terrestris*, é outro caminho. Não se extrapola essa bifurcação para empréstimos eruditos ou para formas cujo percurso não foi verificado, nem se impõe um esquema de ramificação a toda a Romania a partir do caso de uma palavra.

## Etapa de publicação ainda não concluída

Não copiar o HTML de pesquisa por cima de `index.html`: ele contém apenas Gênesis 1. O leitor principal precisa continuar oferecendo os 73 livros, índices, concordâncias e seus endereços históricos, Explorar/Revisar, temas, modo offline e alternativa sem JavaScript. A etapa de integração é portar a interação de leitura sequencial/árvore para `templates/index.html` e `assets/` preservando os endpoints do leitor e mover a seleção validada para o plano de publicação Haskell. O leitor antigo permanece no Git e deve poder ser restaurado com um commit reversível.

Antes de promover: testar diferença entre versículo com e sem apoio, Gn 1 → Gn 2, livros fora de Gênesis, links de palavra, retorno dos adendos, revisão transitória, índices e impressão; verificar whitelist/Pages e que o atlas/Jornada continuam fora do leitor. A interface experimental não muda o corpus, os relatórios calculados nem a publicação atual.
