# Hospedagem pública no GitHub Pages

## Endereços

- Leitor, revisão, exploração e estatísticas: https://leovicenzi.github.io/latine-lege/
- Lições estáticas: https://leovicenzi.github.io/latine-lege/licoes.html
- Relatório de pesquisa: https://leovicenzi.github.io/latine-lege/pesquisa/indice-2-semantico/

Os endereços podem ser abertos em computador ou celular, compartilhados e guardados como favoritos. Não é necessário ter conta no GitHub. A hospedagem usa HTTPS, sem backend ou execução de modelos.

## Publicação e fontes

O repositório está configurado para publicar pelo **GitHub Actions**, no GitHub Pages. O workflow é `.github/workflows/pages.yml`.

1. Um push em `main` ou uma execução manual do workflow inicia a publicação.
2. O workflow obtém a `main`, confere os arquivos gerados e executa os testes Python.
3. Obtém separadamente a pasta `pesquisa/indice-2-semantico/` da branch de pesquisa.
4. Monta um artefato estático com o leitor, assets, dados, documentação, corpus público e relatório.
5. Publica o artefato no ambiente `github-pages`.

A pesquisa continua tendo sua própria branch de origem. O empacotamento não faz merge dessa branch nem altera os índices do leitor. Um push somente na branch de pesquisa não aciona o workflow da `main`: depois de atualizar a pesquisa, execute manualmente **Actions → Publicar páginas no GitHub Pages → Run workflow**, usando a `main`, ou aguarde a próxima publicação decorrente de um push na `main`.

O site não inclui `.git`, `.pi`, testes ou ferramentas de desenvolvimento da raiz. Os anexos e fontes do próprio relatório são públicos e acompanham sua pasta. O corpus português integral de Matos Soares continua fora do repositório e da hospedagem.

Na configuração do repositório: **Settings → Pages → Build and deployment → Source: GitHub Actions**. Os resultados, falhas e URL de publicação aparecem em **Actions** e no ambiente **github-pages**.

## Internet e uso offline

Acesso pelo endereço público exige internet para baixar a página e os arquivos necessários. Não há service worker ou garantia de que o navegador guarde o site inteiro para uso offline. Os índices integrais são carregados sob demanda e têm aproximadamente 14 MB antes da compressão da transferência.

O funcionamento offline original permanece: baixe o projeto completo e abra `index.html`. O relatório de pesquisa vem de sua branch e também pode ser baixado separadamente; seu HTML é autossuficiente para leitura, com links opcionais aos anexos e fontes externas.

## Estado pessoal e privacidade

Publicar a página não adiciona conta, analytics, rastreadores ou envio de respostas de estudo pela aplicação. Marcações e respostas continuam somente em memória; apenas a preferência de tema é salva no navegador. O GitHub, como provedor de hospedagem, recebe as requisições de acesso ao site conforme suas próprias políticas; isso é distinto da ausência de coleta implementada pela aplicação.
