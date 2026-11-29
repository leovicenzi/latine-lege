# Latine Lege

Aprender a ler latim em contexto, combinando tradução alinhada, famílias de palavras e recuperação ativa.

Primeiro protótipo: **Gênesis 1,1**, em uma única página HTML, sem instalação, backend, fontes remotas ou dependências. A página funciona sem JavaScript, exceto pelo botão de ocultar todas as respostas da revisão.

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
- Quatro perguntas com respostas inicialmente ocultas; sem nota, cronômetro ou histórico pessoal.
- 73 livros da Vulgata, copiados sem alterações. O corpus completo de Matos Soares não faz parte da publicação; a página mantém apenas a breve citação de Gn 1,1.
- Skills de tradução isotópica, pesquisa etimológica e preparação de lições.
- Contexto selecionado do Missale e de `jgabc/estudo-latim`, sem estados pessoais de revisão.

## Estrutura

```text
index.html                  primeira lição completa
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

## Testar

```sh
python3 -m unittest discover -s tests -v
```

Os testes conferem integridade dos corpora, citações, alinhamento, links locais, perguntas e recursos offline. Não certificam a verdade linguística nem substituem revisão visual e de acessibilidade no navegador.

## Publicação

O corpus completo de Matos Soares foi excluído dos arquivos e do histórico preparado para publicação. A página conserva apenas a breve citação atribuída de Gn 1,1, para estudo. Não acrescente a tradução integral sem verificar autorização ou domínio público aplicável.

Nenhuma licença geral foi escolhida para o código e as notas novas. Repositório público não significa licença irrestrita; consulte `docs/PROVENIENCIA.md`.

A lição é um rascunho editorial: as explicações linguísticas ainda precisam de revisão externa. Referências sugeridas estão em `docs/PROVENIENCIA.md`.
