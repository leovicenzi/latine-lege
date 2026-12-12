#!/usr/bin/env python3
"""Gera contagens do percurso anotado, nunca do HTML nem de toda a Bíblia.

Sem NLP, stemming ou rede. Use --check para verificar arquivos sem alterá-los.
"""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import sys
import unicodedata

ROOT = Path(__file__).resolve().parents[1]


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
    readings = json.loads((root / 'editorial/leituras.json').read_text())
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
    return {
        root / 'data/repeticoes.json': json.dumps(report, ensure_ascii=False, indent=2) + '\n',
        root / 'docs/LOG-LEITURAS.md': render_log(report),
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
