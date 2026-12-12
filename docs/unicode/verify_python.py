#!/usr/bin/env python3
"""Development-only differential check; no Python in the Haskell runtime.
Usage: verify_python.py /path/to/UnicodeProbe [--sweep]
A Unicode 13 oracle is accepted only with the documented Unicode-version
changes: previously unassigned characters and U+1734 Mn -> Mc.
The complete UAX15 NFD check is separate (UnicodeTest).
"""
import ast
from collections import Counter
from pathlib import Path
import random
import re
import subprocess
import sys
import tempfile
import unicodedata as u

ROOT = Path(__file__).resolve().parents[2]
probe = sys.argv[1]
sweep = '--sweep' in sys.argv[2:]
counts = Counter()
version_deltas = Counter()
errors = []
rows = 0

def points(s):
    return list(map(ord, s))

def check(line):
    global rows
    ns, lower, nfd, norm, words = ast.literal_eval(line)
    s = ''.join(map(chr, ns))
    normalized = ''.join(c for c in u.normalize('NFD', s.lower()) if u.category(c) != 'Mn').replace('æ', 'ae').replace('œ', 'oe')
    expected = [points(s.lower()), points(u.normalize('NFD', s)), points(normalized), [points(w) for w in re.findall(r'[^\W\d_]+', normalized)]]
    for label, actual, want in zip(['lower', 'NFD', 'normalize', 'words'], [lower, nfd, norm, words], expected):
        if actual != want:
            counts[label] += 1
            if u.unidata_version == '13.0.0' and len(ns) == 1 and u.category(s) == 'Cn':
                version_deltas['unassigned_in_13_' + label] += 1
            elif u.unidata_version == '13.0.0' and ns == [0x1734] and label == 'normalize' and actual == ns and want == []:
                version_deltas['U+1734_Mn_to_Mc'] += 1
            else:
                if len(errors) < 20:
                    errors.append((ns, label, actual, want))
    rows += 1

if sweep:
    p = subprocess.Popen([probe, '--sweep'], stdout=subprocess.PIPE, text=True)
    for line in p.stdout:
        check(line)
    assert p.wait() == 0
    assert rows == 0x110000 - 0x800
else:
    # Stable Unicode13 alphabet, rich in overlapping Cased/Case_Ignorable and
    # canonical classes; language-specific conditions must not be applied.
    alphabet = list("AΣσςZßİI'’: \u0345\u0301\u0315\u0327\u200d\u093e\u20dd\U0001d165\U0001d16dⅫ²٣æœÁÅﬁ\u0378")
    rng = random.Random(150000)
    cases = [''.join(rng.choices(alphabet, k=rng.randrange(0, 45))) for _ in range(20000)]
    corpus_rows = 0
    for path in sorted((ROOT / 'corpus/vulgate').glob('*.txt')):
        for line in path.read_text().splitlines():
            fields = line.split('\t')
            if len(fields) == 3:
                cases.append(fields[2])
                corpus_rows += 1
    assert corpus_rows == 35809, corpus_rows
    with tempfile.TemporaryFile(mode='w+') as source:
        for s in cases:
            source.write(str(points(s)) + '\n')
        source.seek(0)
        p = subprocess.Popen([probe], stdin=source, stdout=subprocess.PIPE, text=True)
        for line in p.stdout:
            check(line)
        assert p.wait() == 0
    assert rows == len(cases)
    print('corpus verses:', corpus_rows, '; random contextual strings:', len(cases) - corpus_rows)
print('Python:', sys.version.replace('\n', ' '), '; Unicode:', u.unidata_version)
print('rows:', rows, '; mismatches:', dict(counts))
print('reviewed version deltas:', dict(version_deltas))
assert not errors, errors
print('PASS (version differences explicitly separated; not a claim of Python15 execution)')
