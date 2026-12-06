#!/usr/bin/env python3
"""Protótipo isolado: só gera jogo/index.html; não toca no leitor ou na biblioteca."""
import argparse
import copy
import hashlib
from html import escape
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def build_data(root=ROOT, editorial=None):
    data = copy.deepcopy(editorial if editorial is not None else json.loads((root / 'data/jogo-contextual.json').read_text()))
    if data.get('schema_version') != 1 or len(data.get('rounds', [])) != 3:
        raise ValueError('O protótipo exige schema 1 e três cenas')
    ids = set()
    for scene in data['rounds']:
        if not re.fullmatch(r'[a-z]+', scene['id']) or scene['id'] in ids:
            raise ValueError('ID de cena inválido ou duplicado')
        ids.add(scene['id'])
        book, chapter, verse = scene['lesson'].split(':')
        lesson = json.loads((root / f'data/licoes/{book}-{chapter}-{verse}.json').read_text())
        if lesson['id'] != scene['lesson']:
            raise ValueError('Lição divergente')
        rows = [line.split('\t', 2) for line in (root / f'corpus/vulgate/{book}.txt').read_text().splitlines() if line.strip()]
        matches = [text for c, v, text in rows if c == chapter and v == verse]
        if len(matches) != 1:
            raise ValueError('Referência ausente ou duplicada')
        text = matches[0]
        words = list(re.finditer(r'\S+', text))
        if [m.group() for m in words] != [w['surface'] for w in lesson['words']]:
            raise ValueError('Texto diverge das palavras revisadas')

        def fragment(span):
            if len(span) != 2 or any(type(n) is not int for n in span) or not 1 <= span[0] <= span[1] <= len(words):
                raise ValueError('Intervalo inválido')
            return text[words[span[0]-1].start():words[span[1]-1].end()]

        scene['quote'] = fragment(scene['span'])
        used, piece_ids = set(), set()
        for piece in scene['pieces']:
            if piece['id'] in piece_ids or not re.fullmatch(r'[a-z]+', piece['id']):
                raise ValueError('ID de peça inválido ou duplicado')
            piece_ids.add(piece['id'])
            piece['text'] = fragment(piece['span'])
            positions = set(range(piece['span'][0], piece['span'][1]+1))
            if used & positions:
                raise ValueError('Peças sobrepostas')
            used |= positions
        expected = set(range(scene['span'][0], scene['span'][1]+1))
        fixed = scene.get('fixed_words', [])
        if len(set(fixed)) != len(fixed) or any(type(n) is not int for n in fixed) or used & set(fixed) or used | set(fixed) != expected:
            raise ValueError('Cobertura do trecho inválida')
        answers = [slot['answer'] for slot in scene['slots']]
        slot_ids = [slot['id'] for slot in scene['slots']]
        if any(not isinstance(id, str) or not re.fullmatch(r'[a-z]+', id) for id in slot_ids):
            raise ValueError('ID de encaixe inválido')
        if fixed and not scene.get('bridge'):
            raise ValueError('Palavra fixa sem orientação')
        if set(answers) != piece_ids or len(answers) != len(piece_ids) or len(set(slot_ids)) != len(slot_ids):
            raise ValueError('Encaixes devem corresponder uma vez a cada peça')
        if any(not scene.get(k) for k in ('title', 'goal', 'hint', 'reading', 'discovery', 'reference')):
            raise ValueError('Orientação editorial incompleta')
        if any(not slot.get('label') or not slot.get('error') for slot in scene['slots']):
            raise ValueError('Encaixe sem rótulo ou feedback')
    return data


def output(root=ROOT):
    data = build_data(root)
    boot = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c').replace('>', '\\u003e').replace('&', '\\u0026')
    html = (root / 'templates/jogo-contextual.html').read_text()
    values = {'GAME_DATA': boot, 'FIRST_QUOTE': escape(data['rounds'][0]['quote'])}
    for key, value in values.items():
        html = html.replace('{{'+key+'}}', value)
    if re.search(r'\{\{[A-Z_]+\}\}', html):
        raise ValueError('Marcador não substituído')
    for asset in ('jogo.css', 'jogo-model.js', 'jogo.js'):
        digest = hashlib.sha256((root / 'assets' / asset).read_bytes()).hexdigest()
        html = html.replace(f'../assets/{asset}"', f'../assets/{asset}?v={digest}"')
    return html


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    path = ROOT / 'jogo/index.html'
    html = output()
    if args.check:
        if not path.exists() or path.read_text() != html:
            raise SystemExit('Jogo desatualizado: execute python3 scripts/construir_jogo.py')
        print('Jogo experimental conferido; leitor e biblioteca independentes.')
    else:
        path.parent.mkdir(exist_ok=True)
        path.write_text(html)
        print('Gerado somente jogo/index.html.')


if __name__ == '__main__':
    main()
