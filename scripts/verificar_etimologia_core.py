#!/usr/bin/env python3
"""Confere bytes e posições do dossiê; sem duplicar a lógica de domínio Haskell.

A construção do leitor não depende de GHC. Este verificador usa só a biblioteca
padrão Python. A validação de entidades, alegações e consultas cabe ao core/.
"""
import hashlib
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
DATA = Path('documental/etymology/genesis-1-1.json')
EXPECTED = ['In', 'princípio', 'creávit', 'Deus', 'cælum,', 'et', 'terram.']


def verify(root=ROOT):
    root = Path(root).resolve()
    data = json.loads((root / DATA).read_text(encoding='utf-8'))
    manifest = [item['path'] for item in data['snapshot']['files']]
    if len(set(manifest)) != len(manifest) or 'corpus/vulgate/Genesis.txt' not in manifest:
        raise ValueError('Manifesto precisa declarar Genesis.txt uma única vez')
    for item in data['snapshot']['files']:
        rel = Path(item['path'])
        path = (root / rel).resolve()
        if rel.is_absolute() or not path.is_relative_to(root):
            raise ValueError('Caminho fora do projeto no manifesto')
        # Snapshot paths are historical public routes, not current source locations.
        # Resolve declared moves through the distribution contract, never a data/ fallback.
        distribution = root / 'editorial/distribuicao.json'
        if distribution.is_file():
            resources = json.loads(distribution.read_text(encoding='utf-8'))['resources']
            source = next((r['source'] for r in resources if r['target'] == item['path']), None)
            if source is not None:
                path = (root / source).resolve()
                if not path.is_relative_to(root):
                    raise ValueError('Caminho fora do projeto na distribuição')
        if hashlib.sha256(path.read_bytes()).hexdigest() != item['sha256']:
            raise ValueError('Bytes do corpus/insumo diferentes do snapshot: ' + str(rel))
    addressed = [o for o in data['occurrences'] if o['address'] is not None]
    seen = set()
    selected = []
    for occurrence in addressed:
        a = occurrence['address']
        if not re.fullmatch(r'[A-Za-z0-9_-]+', a['book']):
            raise ValueError('Nome de livro inválido')
        if any(type(a[k]) is not int or a[k] < 1 for k in ['chapter', 'verse', 'word']):
            raise ValueError('Posições devem ser inteiros positivos, 1-based')
        key = (a['book'], a['chapter'], a['verse'], a['word'])
        if key in seen:
            raise ValueError('Endereço local duplicado')
        seen.add(key)
        path = root / 'corpus/vulgate' / (a['book'] + '.txt')
        rows = [row.split('\t', 2) for row in path.read_text(encoding='utf-8').splitlines()]
        verse = next((t for c, v, t in rows if (int(c), int(v)) == (a['chapter'], a['verse'])), None)
        if verse is None or a['word'] > len(verse.split()):
            raise ValueError('Endereço não existe no corpus')
        if occurrence['surface'] != verse.split()[a['word'] - 1] or occurrence['context'] != verse:
            raise ValueError('Grafia/contexto não corresponde ao corpus: ' + str(key))
        if (a['book'], a['chapter'], a['verse']) != ('Genesis', 1, 1):
            raise ValueError('Este dossiê só seleciona posições locais de Gn1,1')
        selected.append((a['word'], occurrence['surface']))
    if sorted(selected) != list(enumerate(EXPECTED, 1)):
        raise ValueError('Dossiê precisa preservar as sete posições de Gn1,1')
    if sorted(d['genesisWord'] for d in data['dossiers']) != list(range(1, 8)):
        raise ValueError('São necessários sete dossiês posicionais, sem duplicatas')
    return {'snapshot': data['snapshot']['id'], 'corpusPositionsVerified': len(selected),
            'selectedOccurrences': len(data['occurrences']),
            'limitation': 'Integridade de bytes/posições, não certificação filológica ou primeira ocorrência.'}


if __name__ == '__main__':
    try:
        print(json.dumps(verify(), ensure_ascii=False, indent=2))
    except (OSError, ValueError, KeyError, TypeError) as error:
        raise SystemExit('Dossiê inconsistente: ' + str(error)) from error
