# Latine Lege

Aprender a ler latim em contexto, combinando tradução alinhada, famílias de palavras e recuperação ativa.

Primeiro protótipo: **Gênesis 1,1–5**, em uma única página HTML, sem instalação, backend, fontes remotas ou dependências. A leitura, os rankings e a revelação de respostas funcionam sem JavaScript; o seletor manual de tema e o botão de ocultar todas as respostas usam JavaScript.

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
- Dezesseis perguntas com respostas inicialmente ocultas; sem nota, cronômetro ou histórico pessoal.
- Tema claro/escuro seguindo o sistema por padrão; seletor Sistema / Claro / Escuro no cabeçalho.
- Gn 1,3: Dixítque, a ordem Fiat lux e sua realização facta est lux.
- Gn 1,4: lux/lucem, ténebræ/ténebris, quod esset bona e a separação da luz das trevas.
- Gn 1,5: nomeação com dois acusativos, ténebras, factúmque est e Diem/dies unus.
- Contraste contextual entre terram (objeto de criou) e Terra (sujeito de estava).
- Log por ocorrência e rankings progressivos por forma, lema e base didática anotada.
- 73 livros da Vulgata, copiados sem alterações. O corpus completo de Matos Soares não faz parte da publicação; a página mantém apenas breves citações de Gn 1,1–5.
- Skills de tradução isotópica, pesquisa etimológica e preparação de lições.
- Contexto selecionado do Missale e de `jgabc/estudo-latim`, sem estados pessoais de revisão.

## Estrutura

```text
index.html                  leituras de Gn 1,1–5 e ranking offline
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

## Tema

Sem preferência salva, a página segue `prefers-color-scheme`, inclusive se o sistema mudar enquanto ela está aberta. O seletor permite fixar Claro ou Escuro e salva somente essa preferência em `localStorage`. Selecionar Sistema apaga a preferência e volta a acompanhar o sistema. Sem acesso ao armazenamento, a seleção funciona apenas durante a página atual; sem JavaScript, o CSS continua seguindo o sistema. A impressão sempre usa fundo branco.

## Atualizar contagens e testar

O ranking conta apenas os versículos anotados em `data/leituras.json`, uma vez cada — não a Vulgata inteira ou o número de visitas à página. No recorte atual há **58 ocorrências, 43 formas distintas e 33 lemas**. terra/terram são formas diferentes do mesmo lema, com a base didática terr-.

```sh
python3 scripts/frequencia.py        # gera JSON, log e região marcada do HTML
python3 scripts/frequencia.py --check # verifica sem escrever
python3 -m unittest discover -s tests -v
```

Veja `docs/FREQUENCIA.md` para os critérios e para acrescentar leituras sem duplicar contagens. Lemas e bases são anotações manuais em contexto, não resultados de stemming automático.

Teste de navegador opcional (requer Playwright e Chromium já instalados no ambiente de desenvolvimento):

```sh
node tests/theme-browser.cjs
# Ou usando o Google Chrome instalado:
PLAYWRIGHT_CHANNEL=chrome node tests/theme-browser.cjs
```

Ele verifica temas do sistema e manuais, persistência, mudança ao vivo, impressão, contraste, tela de celular, armazenamento bloqueado e funcionamento sem JavaScript. Playwright não é dependência da página.

Os testes conferem integridade dos corpora, citações, alinhamento, links locais, perguntas e recursos offline. Não certificam a verdade linguística nem substituem revisão visual e de acessibilidade no navegador.

## Publicação

O corpus completo de Matos Soares foi excluído dos arquivos e do histórico preparado para publicação. A página conserva apenas breves citações atribuídas de Gn 1,1–5, para estudo. Não acrescente a tradução integral sem verificar autorização ou domínio público aplicável.

Nenhuma licença geral foi escolhida para o código e as notas novas. Repositório público não significa licença irrestrita; consulte `docs/PROVENIENCIA.md`.

A lição é um rascunho editorial: as explicações linguísticas ainda precisam de revisão externa. Referências sugeridas estão em `docs/PROVENIENCIA.md`.
