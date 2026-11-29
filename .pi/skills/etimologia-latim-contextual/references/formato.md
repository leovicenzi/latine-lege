# Formato da análise e dos cartões

## Ficha de pesquisa

Para cada forma, registrar:

- **Forma e contexto:** forma exata, lema, versículo e citação conferida.
- **Sentido local:** glosa breve. Não atribuir a Matos Soares uma tradução própria.
- **Formação:** partes reconhecíveis, alternâncias e limites da segmentação.
- **Parentes:** idioma, palavra, significado, percurso (se houver intermediário), tipo de relação e certeza.
- **Armadilhas:** palavras parecidas que não são da mesma família; mudança de sentido; forma que admite mais de uma análise.
- **Fontes:** URL, título/obra, conclusão apoiada, observações de acesso.
- **Retorno à leitura:** uma frase indicando como lembrar a ocorrência bíblica.

Modelo de ligação:

```json
{
  "language": "en",
  "term": "sew",
  "meaning": "costurar",
  "relation": "cognato distante",
  "via": "ancestral comum de suere e do ramo germânico; não empréstimo do latim",
  "certainty": "documentado nas fontes consultadas",
  "sources": ["URL do verbete que sustenta a ligação"]
}
```

Não é necessário adotar esse JSON se o projeto já tiver um formato; preservar a estrutura existente é preferível a uma migração desnecessária.

## Camadas para flashcards

1. **Frente:** forma + pequeno trecho latino + pergunta de reconhecimento. O trecho deve conter o contexto pressuposto pela pergunta.
2. **Resposta principal:** significado na cena e uma ou duas pistas de memória. Idealmente 40–90 palavras, sem transformar a revisão em uma dissertação.
3. **Aprofundamento opcional:** composição, genealogia curta, parentes em outras línguas, hipóteses e falsos amigos. Preferir 2–5 achados úteis a uma lista indiscriminada.
4. **Fontes:** disponíveis com o aprofundamento, não misturadas à tradução. Não exigir rede para revisar.

Se o usuário pediu tradução sempre ao revelar, preserve esse comportamento. Se pediu continuar a revisão livremente, não reintroduza encerramento por tempo, número de respostas ou cota diária.

## Exemplo de raciocínio

**pomiferum — Gn 1,11**

- Sentido: frutífero, não necessariamente macieira.
- Formação: pomum, “fruto”, + elemento ligado a ferre, “trazer/produzir”.
- Uma ligação útil a verificar: francês pomme, hoje “maçã”, por especialização do sentido de pomum.
- Outra ligação útil a verificar: português pomo/pomar, italiano pomo, inglês pome/pomade.
- Não concluir que a árvore de Gênesis era uma macieira pela história das palavras modernas.
- Na camada principal, selecionar a melhor ponte; deixar as restantes e suas fontes no aprofundamento.

## Selecionar um lote de pesquisa

Não é obrigatório aprofundar todas as palavras de uma lista de uma só vez. Fazer triagem:

- **Alta prioridade:** o achado muda a compreensão ou conecta palavras já estudadas.
- **Média:** família relativamente transparente; aprofundamento pode ser útil, mas não urgente.
- **Baixa:** partículas/expressões em que contexto e repetição rendem mais que etimologia remota.

Explicar por que cada grupo foi selecionado. Distinguir “pesquisado e aplicado”, “promissor ainda não verificado” e “hipótese não usada”. Não apresentar a triagem como pesquisa concluída de todas as entradas.

## Verificação final

- Cada afirmação forte tem fonte apropriada?
- “Da mesma família” esconde um percurso que deveria ser explicado?
- Há empréstimo chamado indevidamente de cognato ou vice-versa?
- Uma palavra rara foi apresentada como cotidiana?
- Um marcador como “talvez” foi perdido?
- Uma glosa etimológica substituiu indevidamente o sentido no versículo?
- Os IDs do baralho, o número de cartões e o progresso foram preservados?
- A explicação principal continua rápida de ler?
