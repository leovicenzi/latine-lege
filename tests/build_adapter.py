"""Adaptador exclusivo dos testes aos diagnósticos Haskell.

Não implementa índices, contagens, normalização ou renderização. A construção
publicada não depende deste módulo nem de Python. Mantém oráculos independentes.
"""
from functools import lru_cache
import hashlib
import json
import os
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]


@lru_cache(maxsize=1)
def binary():
    configured = os.environ.get('LATINE_LEGE_BUILD')
    if configured:
        return configured
    path = ROOT / 'core/dist-build/latine-lege-build'
    sources = [ROOT / 'scripts/construir_haskell.sh', ROOT / 'core/build-app/Main.hs',
               *list((ROOT / 'core/build-src').rglob('*.hs')),
               *list((ROOT / 'core/json-src').rglob('*.hs'))]
    if not path.exists() or any(p.stat().st_mtime_ns > path.stat().st_mtime_ns for p in sources):
        subprocess.run(['sh', str(ROOT / 'scripts/construir_haskell.sh'), 'compile'], check=True)
    return str(path)


def invoke(command, *args, value=None):
    result = subprocess.run([binary(), command, *map(str, args)],
                            input=None if value is None else json.dumps(value, ensure_ascii=False),
                            text=True, encoding='utf-8', capture_output=True)
    if result.returncode:
        raise ValueError(result.stderr.strip())
    return json.loads(result.stdout)


@lru_cache(maxsize=4)
def bundle(root=ROOT):
    # Cache apenas deste processo de construção; não é estado de estudo.
    data = invoke('export', Path(root).resolve())
    # JSON objects are unordered; preserve the legacy renderer's textual order.
    data['books'] = {b['id']: {c: [dict(verse=v['verse'], text=v['text'], word_start=v['word_start'])
                       for v in data['books'][b['id']][c]] for c in b['chapters']} for b in data['catalog']}
    return data


def corpus(root=ROOT):
    data = bundle(root)
    return data['books'], data['catalog'], data['frequency']


def build_indexes(library, catalog, root=ROOT):
    """Adaptador para fixtures e consumidores ainda não migrados."""
    if Path(root).resolve() == ROOT and library is bundle(ROOT)['books']:
        return bundle(ROOT)['indexes']
    source = Path(root) / 'editorial/familias.json'
    raw = source.read_bytes()
    request = {
        'catalog': [[b['id'], b.get('title', b['id'])] for b in catalog],
        'sources': [[b['id'], ''.join(f'{c}\t{v["verse"]}\t{v["text"]}\n'
                    for c, verses in library[b['id']].items() for v in verses)] for b in catalog],
        'families': json.loads(raw), 'family_revision': hashlib.sha256(raw).hexdigest(),
    }
    result = invoke('analyze', value=request)
    for book, chapters in library.items():
        for chapter, verses in chapters.items():
            for row, calculated in zip(verses, result['books'][book][chapter]):
                row['word_start'] = calculated['word_start']
    return result['indexes']


def reading_data(root=ROOT):
    return bundle(ROOT) if Path(root).resolve() == ROOT else invoke('report', Path(root).resolve())


def build_report(root=ROOT):
    return reading_data(root)['report']


def frequency_outputs(root=ROOT):
    data = reading_data(root)
    return {Path(root) / 'data/repeticoes.json': json.dumps(data['report'], ensure_ascii=False, sort_keys=True, separators=(',', ':')) + '\n',
            Path(root) / 'docs/LOG-LEITURAS.md': data['log']}
