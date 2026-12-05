"""Índices de primeira aparição, concordância e famílias editoriais propostas.

Não faz stemming ou lematização automática. A numeração segue a ordem do
catálogo, as linhas de versículo e as palavras de cada linha, a partir de 1.
"""
from bisect import bisect_right
from collections import Counter
from functools import lru_cache
import hashlib
import json
import unicodedata

from frequencia import normalize


@lru_cache(maxsize=None)
def exact_word(surface):
    """Retira delimitadores, sem alterar nenhum caractere da palavra."""
    segments, current = [], ''
    for char in surface:
        category = unicodedata.category(char)[0]
        if category == 'L' or (category == 'M' and current):
            current += char
        elif current:
            segments.append(current)
            current = ''
    if current:
        segments.append(current)
    if len(segments) != 1:
        raise ValueError(f'Segmentação exige revisão: {surface!r}')
    return segments[0]


def family_rules(root):
    source = (root / 'data/familias.json').read_bytes()
    data = json.loads(source)
    rules, seen = {}, set()
    for family in data['families']:
        key = family['key']
        if not key or key in seen:
            raise ValueError(f'Família duplicada ou vazia: {key}')
        seen.add(key)
        for form in family['forms']:
            if form != normalize(form) or exact_word(form) != form or form in rules:
                raise ValueError(f'Forma inválida ou duplicada entre famílias: {form}')
            rules[form] = (key, family['label'])
    return rules, hashlib.sha256(source).hexdigest()


def build_indexes(library, catalog, root):
    rules, fingerprint = family_rules(root)
    forms, groups, locations, books = [], [], [], []
    form_ids, group_ids = {}, {}
    position = 1
    for bi, meta in enumerate(catalog):
        book_forms, book_groups, book_tokens = set(), set(), 0
        for chapter, verses in library[meta['id']].items():
            for verse in verses:
                surfaces = verse['text'].split()
                verse['word_start'] = position
                locations.append([position, bi, int(chapter), verse['verse'], len(surfaces)])
                for surface in surfaces:
                    word = exact_word(surface)
                    normalized = normalize(word)
                    family = rules.get(normalized)
                    group_key = 'family:' + family[0] if family else 'form:' + normalized
                    if group_key not in group_ids:
                        group_ids[group_key] = len(groups) + 1
                        groups.append({'key': group_key, 'label': family[1] if family else normalized,
                                       'status': 'proposed' if family else 'orthographic',
                                       'forms': [], 'positions': []})
                    gid = group_ids[group_key]
                    if word not in form_ids:
                        form_ids[word] = len(forms) + 1
                        forms.append([word, gid, []])
                        groups[gid - 1]['forms'].append(form_ids[word])
                    fid = form_ids[word]
                    forms[fid - 1][2].append(position)
                    groups[gid - 1]['positions'].append(position)
                    book_forms.add(fid)
                    book_groups.add(gid)
                    position += 1
                    book_tokens += 1
        books.append({'book': meta['id'], 'tokens': book_tokens, 'exact_types': len(book_forms), 'group_types': len(book_groups)})
    total = position - 1
    proposed = [g for g in groups if g['status'] == 'proposed']
    counts = sorted((len(row[2]) for row in forms), reverse=True)
    histogram = Counter(counts)
    summary = {
        'books': len(books), 'chapters': sum(len(b) for b in library.values()), 'verses': len(locations),
        'tokens': total, 'exact_types': len(forms), 'group_types': len(groups),
        'normalized_types': len({normalize(row[0]) for row in forms}),
        'exact_hapax': histogram[1], 'group_hapax': sum(len(g['positions']) == 1 for g in groups),
        'proposed_families': len(proposed),
        'proposed_tokens': sum(len(g['positions']) for g in proposed),
        'proposed_exact_types': sum(len(g['forms']) for g in proposed),
        'pending_groups': len(groups) - len(proposed),
        'top10_exact_tokens': sum(counts[:10]),
        'frequency_distribution': sorted(histogram.items()),
    }
    return {'schema_version': 1, 'family_revision': fingerprint,
            'forms': forms, 'groups': groups, 'locations': locations, 'summary': summary, 'books': books}


def next_position(positions, current):
    """Posterior estrita: inclui repetições no mesmo versículo; sem retorno circular."""
    index = bisect_right(positions, current)
    return positions[index] if index < len(positions) else None
