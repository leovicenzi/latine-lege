# Latine Lege

Aprender a ler latim em contexto, combinando tradução alinhada, famílias de palavras e recuperação ativa.

Primeiro protótipo: **Gênesis 1,1–2**, em uma única página HTML, sem instalação, backend, fontes remotas ou dependências. A página funciona sem JavaScript, exceto pelo botão de ocultar todas as respostas da revisão.

## Abrir

Abra `index.html` diretamente no navegador. Ou, na raiz do projeto:

```sh
python3 -m http.server 8080
```

Visite `http://localhost:8080`. Os links externos são opcionais; toda a lição está disponível offline.

## O que está incluído

- Citação latina exata e tradução de Matos Soares separada das explicações próprias.
- Alinhamento por palavra com glosas portuguesas.
- Explicação da cena, gramática e etimologia opcionais.
- Sete perguntas com respostas inicialmente ocultas; sem nota, cronômetro ou histórico pessoal.
- Contraste contextual entre terram (objeto de criou) e Terra (sujeito de estava).
- Log por ocorrência e rankings progressivos por forma, lema e base didática anotada.
- 73 livros da Vulgata, copiados sem alterações. O corpus completo de Matos Soares não faz parte da publicação; a página mantém apenas breves citações de Gn 1,1–2.
- Skills de tradução isotópica, pesquisa etimológica e preparação de lições.
- Contexto selecionado do Missale e de `jgabc/estudo-latim`, sem estados pessoais de revisão.

## Estrutura

```text
index.html                  leituras de Gn 1,1–2 e ranking offline
data/leituras.json          referências e anotações manuais por ocorrência
data/repeticoes.json        log e rankings gerados
scripts/frequencia.py       gerador reproduzível, sem dependências
docs/FREQUENCIA.md          método e contexto da análise anterior
docs/LOG-LEITURAS.md         log gerado, legível por ocorrência
corpus/vulgate/             livros latinos: capítulo TAB versículo TAB texto
docs/METODO.md              princípios pedagógicos
docs/PROVENIENCIA.md        origens, limitações e direitos
docs/corpus-manifest.json   SHA-256 dos arquivos copiados
docs/contexto/              referências históricas, não dependências executáveis
.pi/skills/                 instruções portáteis para preparar conteúdo
AGENTS.md                   orientações para trabalhar no projeto
tests/test_content.py       verificações automatizadas
```

## Skills no Pi

Inicie o Pi na raiz deste repositório. As skills de projeto ficam em `.pi/skills/`:

- `/skill:traducao-isotopica` — alinhamento e tradução contextual;
- `/skill:etimologia-latim-contextual` — pesquisa histórica e evidências;
- `/skill:licao-contextual` — lições e recuperação ativa.

Se já houver uma skill global com o mesmo nome, confira qual foi carregada; a skill de etimologia foi copiada da versão global existente. Não há chamada automática a modelos nem pipeline de tradução implementado.

## Atualizar contagens e testar

O ranking conta apenas os versículos anotados em `data/leituras.json`, uma vez cada — não a Vulgata inteira ou o número de visitas à página. No recorte atual há **25 ocorrências, 21 formas distintas e 18 lemas**. terra/terram são formas diferentes do mesmo lema, com a base didática terr-.

```sh
python3 scripts/frequencia.py        # gera JSON, log e região marcada do HTML
python3 scripts/frequencia.py --check # verifica sem escrever
python3 -m unittest discover -s tests -v
```

Veja `docs/FREQUENCIA.md` para os critérios e para acrescentar leituras sem duplicar contagens. Lemas e bases são anotações manuais em contexto, não resultados de stemming automático.

Os testes conferem integridade dos corpora, citações, alinhamento, links locais, perguntas e recursos offline. Não certificam a verdade linguística nem substituem revisão visual e de acessibilidade no navegador.

## Publicação

O corpus completo de Matos Soares foi excluído dos arquivos e do histórico preparado para publicação. A página conserva apenas breves citações atribuídas de Gn 1,1–2, para estudo. Não acrescente a tradução integral sem verificar autorização ou domínio público aplicável.

Nenhuma licença geral foi escolhida para o código e as notas novas. Repositório público não significa licença irrestrita; consulte `docs/PROVENIENCIA.md`.

A lição é um rascunho editorial: as explicações linguísticas ainda precisam de revisão externa. Referências sugeridas estão em `docs/PROVENIENCIA.md`.
