# Hospedagem pública no GitHub Pages

## Endereços

- Leitor, revisão, exploração e estatísticas: https://leovicenzi.github.io/latine-lege/
- Lições estáticas: https://leovicenzi.github.io/latine-lege/licoes.html
- Painéis gramaticais independentes: https://leovicenzi.github.io/latine-lege/estatisticas/gramatica/
- Relatório de pesquisa: https://leovicenzi.github.io/latine-lege/pesquisa/indice-2-semantico/

Os endereços podem ser abertos em computador ou celular, compartilhados e guardados como favoritos. Não é necessário ter conta no GitHub. A hospedagem usa HTTPS, sem backend ou execução de modelos.

## Publicação e fontes

O repositório está configurado para publicar pelo **GitHub Actions**, no GitHub Pages. O workflow é `.github/workflows/pages.yml`.

1. Um push em `main` ou uma execução manual do workflow inicia a publicação.
2. O workflow obtém a `main`, compila o construtor Haskell com bibliotecas fornecidas pelo GHC e verifica lições, catálogo, livros, índices, frequências, gramática e páginas completas do leitor/bibliotecas. Antes de `sync-check`, recompõe as 22 cópias públicas com `sh scripts/construir_haskell.sh resources`; a conferência de geração usa Haskell, não um renderizador Python. Executa os testes Python/modelo e testa navegação, gramática e diagramação com os payloads Haskell em Playwright (ferramentas de desenvolvimento, não dependências do usuário do site).
3. Obtém separadamente a pasta `pesquisa/indice-2-semantico/` da branch de pesquisa.
4. Monta o artefato estático: leitor, três bibliotecas históricas/etimológicas, lições, catálogo, 73 payloads, índices, frequências, resumos/log, inventários, painel gramatical e relatório exato/manifesto vêm da saída Haskell validada. Python permanece apenas nos testes/verificadores e na cópia/empacotamento de arquivos do workflow, não na geração do conteúdo. A publicação exige os novos materiais no manifesto, sem aceitar uma construção parcial como site completo. A integração é por whitelist e SHA-256, sem publicar os namespaces `editorial/`, `documental/`, `arquivo/`, `core/` ou artefatos de compilação. As 22 URLs públicas anteriores `data/...` vêm do plano fechado Haskell de cópias exatas, declarado em `editorial/distribuicao.json`, com origem/destino e SHA-256. Na origem Git, essas cópias são ignoradas, não espelhos editáveis; `resources` ou `sync` as recompõem. A exceção do recurso bruto anterior `data/estudo-guiado.json` não reintegra o runtime da Jornada. Esse plano ainda não é um empacotador integral de documentos/pesquisa. Veja `MIGRACAO-HASKELL.md`.
5. Publica o artefato no ambiente `github-pages`.

A pesquisa continua tendo sua própria branch de origem. O empacotamento não faz merge dessa branch nem altera os índices do leitor. Um push somente na branch de pesquisa não aciona o workflow da `main`: depois de atualizar a pesquisa, execute manualmente **Actions → Publicar páginas no GitHub Pages → Run workflow**, usando a `main`, ou aguarde a próxima publicação decorrente de um push na `main`.

O atlas foi retirado: seu diretório, scripts/CSS de execução, dados e cartografia não entram no artefato público. O acervo continua no Git apenas para auditoria. O workflow verifica a ausência da página e de seus links no leitor.

O site não inclui `.git`, `.pi`, testes, ferramentas de desenvolvimento da raiz ou os regeneradores/probes Unicode. A documentação de procedência e os avisos/licença dos dados Unicode acompanham a distribuição. Os anexos e fontes do próprio relatório são públicos e acompanham sua pasta. O corpus português integral de Matos Soares continua fora do repositório e da hospedagem.

Na configuração do repositório: **Settings → Pages → Build and deployment → Source: GitHub Actions**. Os resultados, falhas e URL de publicação aparecem em **Actions** e no ambiente **github-pages**.

## Internet e uso offline

Acesso pelo endereço público exige internet para baixar a página e os arquivos necessários. Não há service worker ou garantia de que o navegador guarde o site inteiro para uso offline. Os índices integrais são carregados sob demanda e têm aproximadamente 16,9 MB antes da compressão da transferência.

O funcionamento offline original permanece: baixe o site empacotado e abra `index.html`. Num checkout novo do código-fonte, execute antes `sh scripts/construir_haskell.sh resources` com GHC instalado para recompor as cópias públicas ignoradas; o site pronto não exige GHC. O relatório de pesquisa vem de sua branch e também pode ser baixado separadamente; seu HTML é autossuficiente para leitura, com links opcionais aos anexos e fontes externas.

## Atualizações e cache

O gerador acrescenta `?v=SHA256` às URLs dos scripts e estilos do leitor e das lições, e à URL dos índices carregados sob demanda. O identificador depende do conteúdo do arquivo: uma atualização muda a URL, sem duplicar assets, adicionar dependências ou exigir rede no projeto baixado. Isso evita reutilizar uma versão antiga desses arquivos com um HTML novo.

Se a consulta receber índices incompatíveis, faz **uma única tentativa automática** com uma URL que evita reutilizar a mesma entrada de cache. Se continuar incompatível, apresenta uma mensagem e permite nova tentativa em Estatísticas; não entra em recarga infinita nem apaga dados do navegador. Arquivos offline de versões diferentes precisam ser substituídos juntos.

Uma página que já estava aberta ou cujo próprio HTML está em cache pode precisar ser reaberta ou atualizada com recarga completa (Cmd+Shift+R no Mac; Ctrl+Shift+R no Windows/Linux). Recarregar limpa as marcações e respostas transitórias da sessão, mas não muda a preferência de tema.

## Estado pessoal e privacidade

Publicar a página não adiciona conta, analytics, rastreadores ou envio de respostas de estudo pela aplicação. Marcações e respostas continuam somente em memória; apenas a preferência de tema é salva no navegador. O GitHub, como provedor de hospedagem, recebe as requisições de acesso ao site conforme suas próprias políticas; isso é distinto da ausência de coleta implementada pela aplicação.
