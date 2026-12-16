# De agrupamentos provisórios a uma consulta por lema

Etapas 1–3: modelo, cotejo editorial e triagem de recursos. Base pública `f4f1e20`; levantamento em 2026-12-15 UTC. Este é um estudo técnico-editorial: não muda o leitor, os agrupamentos, as lições, as citações ou a distribuição. Não executa um lematizador nem atribui novos lemas ao corpus.

## 1. Unidade da consulta

**Pergunta:** em quais ocorrências reconhecemos formas do mesmo lexema? Não: quais palavras têm a mesma origem, quais significam a mesma coisa, ou quais grafias se parecem.

| Unidade | Identidade e uso |
|---|---|
| Ocorrência escrita | Versão do corpus + livro/capítulo/versículo/palavra (1-based). Preserva a citação e a grafia; posição global é uma conveniência da versão do corpus. |
| Forma | Grafia observada; chaves em minúsculas e normalizadas são projeções de busca. Não determinam identidade lexical. |
| Lexema | ID editorial estável e independente da frequência, da primeira ocorrência e dos recursos externos. O lema é seu rótulo de dicionário, **não** sua chave única: dois lexemas podem ter o mesmo lema escrito. Remissões externas são qualificadas pela fonte e versão; não implicam equivalência automática. |
| Análise morfológica | Hipótese sobre uma ocorrência ou componente; alternativas de caso, número etc. podem coexistir sem impedir a identificação do lexema. Morfologia, função sintática e sentido são decisões distintas. |
| Sentido, derivação, etimologia | Anotações/relações próprias, fora do critério de agrupamento. Reconhecer `creo` não põe `creator` no mesmo lema; reconhecer `spiritus` não determina seu referente. |

### Candidatura, exame e decisão

- **Geração de candidatos:** lista deduplicada por ID lexical, com fonte, versão, regra e chave usadas; um mesmo candidato pode ter várias análises morfológicas. Distinguir **não processado**, **processado sem candidato**, **candidato único** e **múltiplos candidatos**. “Único” significa único entre as fontes consultadas, não único possível no latim.
- **Decisão contextual:** atribuição, alternativas ainda abertas ou abstenção justificada. Separar a decisão do estado de revisão. É possível revisar e manter a ambiguidade; não inventar probabilidade. Uma decisão válida pode acrescentar candidato ausente das fontes, com justificativa. Exclusões têm escopo por ocorrência e motivação, não viram proibição global da forma.
- **Contagem inicial de lemas:** somente ocorrências com atribuição contextual revista; os demais estados aparecem em diagnósticos próprios. Cada alvo lexical conta uma vez, mesmo com flexão sincrética ou várias fontes. Ausência de revisão não significa zero atestações. A próxima ocorrência deve explicitar que está limitada ao recorte revisto; não substituir a concordância gráfica integral.
- **Enclíticos:** manter o token inteiro e, somente quando justificado, relacionar um componente hospedeiro e um enclítico. A primeira contagem de lemas conta o hospedeiro uma vez; inventário de enclíticos à parte, sem entrar no denominador como token novo. Não cortar `-que` por sufixo universal nem tratá-lo como variante gráfica de `et`.
- **Proveniência:** evidência de paradigma é diferente de evidência contextual. Cada decisão precisa de âncora verificável no corpus, fonte/justificativa e escopo de revisão. As regras não devem usar JSON calculado como entrada analítica.

Em Haskell, o futuro modelo deve tornar estados incompatíveis irrepresentáveis tanto quanto possível, com IDs nominais e validação na leitura dos dados. O núcleo documental já fornece precedentes (`Document.hs`, `Types.hs`: lexema, forma, ocorrência, endereço, identificação e decisão separados). Não é preciso fundir o estudo editorial com o esquema de dossiês, migrar os IDs atuais ou alterar nenhuma API nesta fase.

## 2. Cotejo com o acervo local

Consulte [auditoria das 13 famílias](AUDITORIA-LOCAL.md). O cotejo identifica 53 tokens adicionais nos inventários específicos em relação aos cinco agrupamentos sobrepostos: 38 flexões livres de `creo` e 15 formas com `-que`. São **diferenças de critério e cobertura**, não uma nova população lexical revista. As sete fichas de flexões não são um padrão-ouro integral; o capítulo anotado gramaticalmente também é parcial por categoria. Nenhuma das 13 famílias deve ser promovida em bloco a “validada em contexto”.

## 3. Recursos externos e decisão de curto prazo

Consulte [triagem e ensaio documental](RECURSOS.md) e [registro de consultas](consultas.json). A comparação separa geradores de candidatos, banco de identidades e corpus anotado. Nenhuma fonte externa foi importada na construção.

**Pilotos concluídos:** [referência congelada, comparação local em Haskell e primeira sonda](PILOTO.md); [Whitaker e Collatinus no mesmo recorte, incluindo a extensão de Collatinus](COMPARACAO.md). Os 91 tokens de Gn 1,1–7 são um recorte de desenvolvimento; os seis contrastes são diagnósticos dirigidos, não uma amostra independente. A [referência reservada de Gn 2,8–12](RESERVA.md) foi congelada antes da consulta aos fornecedores e depois [avaliada nos três perfis](RESULTADO-RESERVA.md). O [piloto contextual](CONTEXTO.md) separa decisões por ocorrência e hipóteses de remissão por fornecedor. Próximo marco: testar em trechos mais variados sem promover hipóteses a decisões automáticas. Conservar os IDs atuais e não trocar a opção de interface antes de haver um recorte publicável com denominadores explícitos.
