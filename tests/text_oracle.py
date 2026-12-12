"""Oráculos independentes APENAS de testes, não usados na construção do site.

Os cálculos publicados são Haskell; estes auxiliares Python permitem comparar
contagens/grafias/colchetes sem testar uma implementação contra si mesma.
"""
from functools import lru_cache
import re
import unicodedata


def normalize(text):
    text = unicodedata.normalize('NFD', text.lower())
    return ''.join(c for c in text if unicodedata.category(c) != 'Mn').replace('æ', 'ae').replace('œ', 'oe')


def words(text):
    return re.findall(r'[^\W\d_]+', normalize(text))


@lru_cache(maxsize=None)
def exact_word(surface):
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


def read_verse(root, reading):
    matches = []
    for line in (root / 'corpus/vulgate' / (reading['book'] + '.txt')).read_text().splitlines():
        if line.strip():
            chapter, verse, text = line.split('\t', 2)
            if (int(chapter), int(verse)) == (reading['chapter'], reading['verse']):
                matches.append(text)
    if len(matches) != 1:
        raise ValueError(f'Referência ausente ou duplicada: {reading["reference"]}')
    return matches[0]


def bracket_flags(surfaces):
    depth, result = 0, []
    for surface in surfaces:
        inside = False
        for char in surface:
            if char == '[':
                depth += 1
            elif char == ']':
                depth -= 1
                if depth < 0:
                    raise ValueError('Colchetes desequilibrados no corpus')
            elif char.isalpha() and depth:
                inside = True
        result.append(inside)
    if depth:
        raise ValueError('Trecho entre colchetes atravessa versículos; exige revisão')
    return result
