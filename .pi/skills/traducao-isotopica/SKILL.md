---
name: traducao-isotopica
description: Preparar ou revisar traduções didáticas latim-português alinhadas por palavra, preservando famílias etimológicas quando o sentido permitir. Use nas lições do Latine Lege, distinguindo tradução própria e Matos Soares.
---

# Tradução isotópica contextual

Leia `references/prompt-original.md` como contexto histórico do Missale. As regras abaixo prevalecem sobre seus exemplos: o documento original tem inconsistências e não é autoridade linguística.

1. Leia o versículo completo em `corpus/vulgate/`, a partir da raiz do projeto. Se houver acesso autorizado à tradução de Matos Soares fora do repositório, confira o correspondente; o corpus português integral não é distribuído. Não finja consulta se ele não estiver disponível. Confira também os versículos próximos quando necessários.
2. Explique primeiro quem faz o quê, a quem, onde e quando. A tradução deve preservar o sentido local, não a aparência das palavras.
3. Preserve literalmente a citação do corpus: acentos, æ, i/j, u/v e pontuação. Acento tônico não é mácron de quantidade vocálica.
4. Prefira descendentes ou empréstimos reconhecíveis: creávit → criou; princípio → princípio. Não invente português nem force cognatos como “eripirei”. Cognatos raros ficam no aprofundamento.
5. Separe três camadas: citação latina; tradução de Matos Soares exata; alinhamento/glosa de autoria do projeto. Não atribua glosas próprias ao tradutor.
6. No alinhamento, indique acréscimos portugueses com parênteses. Uma contração pode ser distribuída: In → em; princípio → (o) princípio; leitura corrida: “No princípio”. Explique essa diferença em vez de fingir equivalência mecânica de tokens.
7. Mantenha a ordem latina quando inteligível, inclusive “criou Deus”. Não duplique possessivos nem artigos. Preserve pessoa, tempo e modo dos verbos.
8. Leia as glosas concatenadas. Se a ordem exigir adaptação, dê também uma leitura corrida explicitamente identificada como própria.
9. Valide exemplos do prompt original: est já significa “é”, portanto não é auxiliar acrescentado; não marque como ausente. Não aceite flexões erradas apenas porque aparecem no exemplo.
10. Registre referência, forma exata, lema, sentido, glosa, observação opcional e fontes com estado de verificação. Use a skill de etimologia quando uma relação histórica precisar de pesquisa.
11. Não generalize a correspondência entre versículos: os corpora podem representar tradições textuais diferentes ou erros de transcrição. Sinalize divergências.
12. Releia a lição como texto em português e execute os testes. Não publique corpus ou notas de terceiros sem esclarecer direitos.

Formato sugerido para conteúdo estruturado (a primeira lição pode ser HTML estático):

```json
{
  "reference": "Gn 1,1",
  "latin": "creávit",
  "lemma": "creo",
  "portuguese": "criou",
  "observation": "Ação concluída; Deus é quem cria.",
  "sources": []
}
```

Profundidade é opcional: deixe a resposta principal curta e o material histórico em uma camada expansível.
