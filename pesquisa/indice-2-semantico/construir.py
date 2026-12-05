#!/usr/bin/env python3
"""Gera somente o HTML da pesquisa; biblioteca padrão, sem rede/modelos."""
import argparse
import html
import json
from pathlib import Path
from frequencias import analyze, render

HERE = Path(__file__).resolve().parent
MARKER = '<!-- BIBLIOGRAFIA -->'


def bibliography(sources):
    output = []
    for source in sources:
        sid = source['id']
        links = []
        for n, doc in enumerate(source['documentos'], 1):
            url = doc['url']
            if doc.get('status') != 200 or not url.startswith('https://'):
                raise ValueError(f'Fonte selecionada sem consulta bem-sucedida: {sid}: {url}')
            if url.endswith('.pdf') or '/pdf/' in url:
                label = 'Artigo (PDF)'
            elif '/abs/' in url or 'aclanthology.org' in url:
                label = 'Artigo / resumo oficial'
            elif 'LICENSE' in url:
                label = 'Licença'
            elif 'config.json' in url:
                label = 'Configuração'
            elif 'README' in url:
                label = 'README / model card'
            else:
                label = 'Site / documentação'
            links.append(f'<a href="{html.escape(url, quote=True)}">{label} · {n}</a>')
        output.append(
            f'<article id="{html.escape(sid, quote=True)}" class="source">\n'
            f'<h3>[{int(sid[1:])}] {html.escape(source["titulo"])}</h3>\n'
            f'<p><strong>Consulta:</strong> {html.escape(source["escopo_consultado"])}</p>\n'
            f'<p><strong>Limite:</strong> {html.escape(source["limite"])}</p>\n'
            f'<p class="source-links">{" ".join(links)}</p>\n</article>'
        )
    return '\n'.join(output)


def generate(report=None):
    template = (HERE / 'relatorio.template.html').read_text(encoding='utf-8')
    sources = json.loads((HERE / 'fontes.json').read_text(encoding='utf-8'))['fontes']
    if template.count(MARKER) != 1:
        raise ValueError('Marcador de bibliografia ausente ou duplicado')
    if template.count('<!-- ZIPF_DIAGNOSTICO -->') != 1:
        raise ValueError('Marcador do diagnóstico de frequências ausente ou duplicado')
    return template.replace(MARKER, bibliography(sources)).replace('<!-- ZIPF_DIAGNOSTICO -->', render(report if report is not None else analyze()))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Confere sem escrever arquivos')
    args = parser.parse_args()
    report = analyze()
    outputs = {'index.html': generate(report), 'frequencias.json': json.dumps(report, ensure_ascii=False, indent=2)+'\n'}
    for name, result in outputs.items():
        path = HERE / name
        if args.check:
            if not path.exists() or path.read_text(encoding='utf-8') != result:
                parser.exit(1, f'{name} desatualizado. Execute construir.py nesta pasta.\n')
        else:
            path.write_text(result, encoding='utf-8')
            print(f'Gerado: {path}')
    if args.check:
        print('HTML e diagnóstico de frequências atualizados; nenhum arquivo escrito.')


if __name__ == '__main__':
    main()
