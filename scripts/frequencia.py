#!/usr/bin/env python3
"""Gera contagens do percurso anotado, nunca do HTML nem de toda a Bíblia.

Sem NLP, stemming ou rede. Use --check para verificar arquivos sem alterá-los.
"""
import argparse
from collections import Counter
from html import escape
import json
from pathlib import Path
import re
import sys
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
START = '  <!-- FREQUENCY:START -->'
END = '  <!-- FREQUENCY:END -->'


def normalize(text):
    """Normaliza grafia para contagem; não deduz lema, base, caso ou sentido."""
    text = unicodedata.normalize('NFD', text.lower())
    text = ''.join(c for c in text if unicodedata.category(c) != 'Mn')
    return text.replace('æ', 'ae').replace('œ', 'oe')


def words(text):
    return re.findall(r'[^\W\d_]+', normalize(text))


def read_verse(root, reading):
    path = root / 'corpus/vulgate' / (reading['book'] + '.txt')
    matches = []
    for line in path.read_text().splitlines():
        if not line.strip():
            continue
        chapter, verse, text = line.split('\t', 2)
        if (int(chapter), int(verse)) == (reading['chapter'], reading['verse']):
            matches.append(text)
    if len(matches) != 1:
        raise ValueError(f"Referência ausente ou duplicada: {reading['reference']}")
    return matches[0]


def rank(counter, occurrences, field):
    result = []
    previous_count = None
    position = 0
    for index, (key, count) in enumerate(sorted(counter.items(), key=lambda item: (-item[1], item[0])), 1):
        if count != previous_count:
            position = index  # Empates recebem a mesma posição (1, 2, 2, 4).
            previous_count = count
        found = [o for o in occurrences if o[field] == key]
        result.append({
            'rank': position, 'key': key, 'count': count,
            'forms': sorted({o['form'] for o in found}),
            'surfaces': list(dict.fromkeys(o['surface'] for o in found)),
            'references': list(dict.fromkeys(o['reference'] for o in found)),
        })
    return result


def build_report(root=ROOT):
    readings = json.loads((root / 'data/leituras.json').read_text())
    counters = {field: Counter() for field in ('form', 'lemma', 'base')}
    occurrences, progression = [], []
    seen_verses = set()
    for reading in readings['verses']:
        key = (reading['book'], reading['chapter'], reading['verse'])
        if key in seen_verses:
            raise ValueError(f'Versículo contado duas vezes: {key}')
        seen_verses.add(key)
        text = read_verse(root, reading)
        # Nesta fase os tokens editoriais mantêm a pontuação e a ordem do corpus.
        if [t['surface'] for t in reading['tokens']] != text.split():
            raise ValueError(f"Anotação não corresponde ao corpus: {reading['reference']}")
        before = {field: counter.copy() for field, counter in counters.items()}
        for index, token in enumerate(reading['tokens'], 1):
            parsed = words(token['surface'])
            if len(parsed) != 1:
                raise ValueError(f"Token exige revisão de segmentação: {token['surface']}")
            lemma, base = token['lemma'], token['base']
            if not lemma or words(lemma) != [lemma]:
                raise ValueError(f'Lema não normalizado: {lemma}')
            if base is not None and (not base.endswith('-') or words(base) != [base[:-1]]):
                raise ValueError(f'Base inválida: {base}')
            occurrence = {
                'reference': reading['reference'], 'token': index,
                'surface': token['surface'], 'form': parsed[0],
                'lemma': lemma, 'base': base,
                'previous_in_reading': {}, 'previous_in_prior_verses': {},
            }
            for field, counter in counters.items():
                value = occurrence[field]
                occurrence['previous_in_reading'][field] = counter[value] if value is not None else None
                occurrence['previous_in_prior_verses'][field] = before[field][value] if value is not None else None
                if value is not None:
                    counter[value] += 1
            occurrences.append(occurrence)
        progression.append({
            'reference': reading['reference'], 'added_tokens': len(reading['tokens']),
            'cumulative_tokens': sum(counters['form'].values()),
            'distinct_forms': len(counters['form']), 'distinct_lemmas': len(counters['lemma']),
            'distinct_bases': len(counters['base']),
            'repeated_forms_from_prior_verses': sorted({
                words(t['surface'])[0] for t in reading['tokens'] if before['form'][words(t['surface'])[0]]
            }),
            'repeated_lemmas_from_prior_verses': sorted({t['lemma'] for t in reading['tokens'] if before['lemma'][t['lemma']]}),
            'repeated_bases_from_prior_verses': sorted({t['base'] for t in reading['tokens'] if t['base'] and before['base'][t['base']]}),
        })
    return {
        'schema_version': 1,
        'scope': readings['scope'],
        'normalization': 'Minúsculas; NFD sem marcas combinantes; æ→ae e œ→oe; pontuação e números não são palavras; i/j e u/v preservados; enclíticas não separadas.',
        'annotation': 'Lemas e bases didáticas anotados manualmente por ocorrência; sem inferência por sufixos. null indica base não anotada. Não são raízes históricas nem contagens de conceitos.',
        'totals': {
            'verses': len(progression), 'tokens': sum(counters['form'].values()),
            'distinct_forms': len(counters['form']), 'distinct_lemmas': len(counters['lemma']),
            'distinct_bases': len(counters['base']), 'tokens_with_base': sum(counters['base'].values()),
        },
        'progression': progression, 'occurrences': occurrences,
        'forms': rank(counters['form'], occurrences, 'form'),
        'lemmas': rank(counters['lemma'], occurrences, 'lemma'),
        'bases': rank(counters['base'], occurrences, 'base'),
    }


def table(title, rows, category):
    heading = {'forms': 'Forma normalizada', 'lemmas': 'Lema', 'bases': 'Base didática'}[category]
    lines = ['<div class="table-scroll">', '<table>', f'<caption>{title}</caption>',
             f'<thead><tr><th scope="col">Posição</th><th scope="col">{heading}</th><th scope="col">Ocorrências</th><th scope="col">Grafias encontradas</th></tr></thead>', '<tbody>']
    for row in rows:
        surfaces = ' · '.join(row['surfaces'])
        lines.append(f'<tr data-ranking="{category}" data-key="{escape(row["key"], quote=True)}" data-count="{row["count"]}"><td>{row["rank"]}</td><td lang="la">{escape(row["key"])}</td><td>{row["count"]}</td><td lang="la">{escape(surfaces)}</td></tr>')
    lines += ['</tbody></table></div>']
    return '\n'.join(lines)


def render_html(report):
    total = report['totals']
    lines = [START, '  <section aria-labelledby="frequency-title">',
             '    <span class="label">Registro do percurso · contagem acumulada</span>',
             '    <h2 id="frequency-title">Palavras que voltam</h2>',
             f'    <p><strong>{total["verses"]} versículos · {total["tokens"]} ocorrências · {total["distinct_forms"]} formas · {total["distinct_lemmas"]} lemas.</strong> Contamos apenas os versículos incorporados às lições, uma vez cada. Não é um ranking da Vulgata inteira nem um registro de quantas vezes você abriu a página.</p>',
             '    <p>Uma <strong>forma</strong> é a palavra escrita normalizada, sem pontuação ou acentos: Terra → terra. Um <strong>lema</strong> reúne flexões da mesma palavra: terra e terram → terra. Uma <strong>base didática</strong> destaca a parte reconhecível anotada: terr-. Ela não é necessariamente uma raiz etimológica.</p>',
             '    <h3>Log: o que voltou ao avançar?</h3>',
             '    <ol>']
    for entry in report['progression']:
        forms = ', '.join(entry['repeated_forms_from_prior_verses']) or 'nenhuma'
        lemmas = ', '.join(entry['repeated_lemmas_from_prior_verses']) or 'nenhum'
        bases = ', '.join(entry['repeated_bases_from_prior_verses']) or 'nenhuma'
        lines.append(f'      <li><strong>{escape(entry["reference"])}</strong>: +{entry["added_tokens"]} ocorrências; {entry["cumulative_tokens"]} acumuladas. Formas de versículos anteriores: {escape(forms)}. Lemas reencontrados: {escape(lemmas)}. Bases reencontradas: {escape(bases)}.</li>')
    lines += ['    </ol>',
              '    <p>Dentro de Gn 1,2, et volta três vezes e super aparece duas vezes. Ao fim de Gn 1,2, et chega a quatro ocorrências no percurso. Terra é uma forma nova, mas seu lema terra e sua base terr- já estavam em terram. O mesmo acontece com Deus / Dei; erat / erant repetem o lema sum dentro do segundo versículo.</p>',
              table('Formas que se repetiram (duas ou mais ocorrências)', [r for r in report['forms'] if r['count'] > 1], 'forms'),
              table('Lemas que se repetiram (duas ou mais ocorrências)', [r for r in report['lemmas'] if r['count'] > 1], 'lemmas'),
              table('Bases anotadas que se repetiram', [r for r in report['bases'] if r['count'] > 1], 'bases'),
              '    <details><summary>Ver o ranking completo deste recorte</summary>',
              table('Todas as formas do percurso', report['forms'], 'forms'),
              table('Todos os lemas anotados', report['lemmas'], 'lemmas'),
              table('Todas as bases anotadas', report['bases'], 'bases'),
              '    </details>',
              f'    <p class="muted">As {total["distinct_bases"]} bases cobrem {total["tokens_with_base"]} das {total["tokens"]} ocorrências; preposições e conjunções ficam sem base anotada. de- é somente o recorte de Deus / Dei, não inclui a preposição de. era- reúne erat / erant, mas não representa todas as bases do verbo sum. Não há agrupamento automático por prefixo, nem retirada automática de terminações. Empates compartilham posição, com ordem alfabética para exibição.</p>',
              '    <p><a href="data/repeticoes.json">Log completo por ocorrência (JSON)</a> · <a href="docs/FREQUENCIA.md">Método e contexto da análise anterior</a></p>',
              '  </section>', END]
    return '\n'.join(lines)


def render_log(report):
    lines = ['# Log acumulado das leituras', '', '> Gerado por `python3 scripts/frequencia.py`. Não editar contagens à mão.', '', report['scope'], '']
    for entry in report['progression']:
        lines += [f'## {entry["reference"]}', '',
                  f'+{entry["added_tokens"]} ocorrências; acumulado: {entry["cumulative_tokens"]}.',
                  f'Formas distintas: {entry["distinct_forms"]}; lemas: {entry["distinct_lemmas"]}; bases anotadas: {entry["distinct_bases"]}.', '',
                  'Reencontros de versículos anteriores:',
                  '- Formas: ' + (', '.join(entry['repeated_forms_from_prior_verses']) or 'nenhuma') + '.',
                  '- Lemas: ' + (', '.join(entry['repeated_lemmas_from_prior_verses']) or 'nenhum') + '.',
                  '- Bases: ' + (', '.join(entry['repeated_bases_from_prior_verses']) or 'nenhuma') + '.', '']
    lines += ['## Cada ocorrência e seus encontros anteriores', '',
              '“Anteriores” inclui o que já apareceu no mesmo versículo; “versículos anteriores” não inclui repetições internas.', '',
              '| Referência | Token | Grafia | Forma | Lema | Base | Anteriores: forma / lema / base | Versículos anteriores: forma / lema / base |',
              '|---|---:|---|---|---|---|---|---|']
    for item in report['occurrences']:
        counts = lambda key: ' / '.join('—' if item[key][f] is None else str(item[key][f]) for f in ('form', 'lemma', 'base'))
        lines.append(f'| {item["reference"]} | {item["token"]} | {item["surface"]} | {item["form"]} | {item["lemma"]} | {item["base"] or "—"} | {counts("previous_in_reading")} | {counts("previous_in_prior_verses")} |')
    return '\n'.join(lines) + '\n'


def outputs(root=ROOT):
    report = build_report(root)
    html = (root / 'index.html').read_text()
    if html.count(START) != 1 or html.count(END) != 1:
        raise ValueError('Marcadores de frequência ausentes ou duplicados no HTML')
    left, rest = html.split(START)
    _, right = rest.split(END)
    return {
        root / 'data/repeticoes.json': json.dumps(report, ensure_ascii=False, indent=2) + '\n',
        root / 'docs/LOG-LEITURAS.md': render_log(report),
        root / 'index.html': left + render_html(report) + right,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Falha se houver arquivos gerados desatualizados; não escreve.')
    args = parser.parse_args()
    stale = []
    for path, text in outputs().items():
        if not path.exists() or path.read_text() != text:
            stale.append(str(path.relative_to(ROOT)))
            if not args.check:
                path.write_text(text)
    if args.check and stale:
        print('Arquivos desatualizados: ' + ', '.join(stale), file=sys.stderr)
        return 1
    print('Contagens conferidas.' if args.check else 'Contagens e log gerados.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
