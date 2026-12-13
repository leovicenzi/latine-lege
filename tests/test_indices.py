"""Índices integrais: identidade exata, partições, posições e reencontros."""
from collections import Counter
import json
import hashlib
import tempfile
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from bisect import bisect_right
from build_adapter import build_indexes
from text_oracle import exact_word, normalize


def next_position(positions, current):
    index = bisect_right(positions, current)
    return positions[index] if index < len(positions) else None


class IndexTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        text = (ROOT / 'assets/indices-data.js').read_text()
        cls.data = json.loads(text.removeprefix('window.LatineLegeIndexes = ').removesuffix(';\n'))
        cls.catalog = json.loads((ROOT / 'data/catalogo.json').read_text())

    def test_initial_numbers_and_terra_group(self):
        forms = self.data['forms']
        self.assertEqual([f[0] for f in forms[:8]], ['In','princípio','creávit','Deus','cælum','et','terram','Terra'])
        self.assertEqual([f[1] for f in forms[:8]], [1,2,3,4,5,6,7,7])
        self.assertEqual(forms[3][2][:2], [4,27])
        self.assertEqual(forms[5][2][:3], [6,12,14])

    def test_exact_identity_preserves_case_accents_ligatures_and_unicode(self):
        self.assertEqual(exact_word('“Deus:”'), 'Deus')
        values = ['In', 'in', 'principio', 'princípio', 'cælum', 'caelum', 'á', 'a\u0301']
        self.assertEqual(len(set(map(exact_word, values))), len(values))
        with self.assertRaises(ValueError):
            exact_word('terra-aqua')

    def test_tiny_corpus_reuses_ids_and_does_not_stem_unknown_words(self):
        library = {'Genesis': {'1': [{'verse':1,'text':'In princípio creávit Deus cælum et terram.'}, {'verse':2,'text':'Terra in terra terram Deus: In et et.'}]}}
        data = build_indexes(library, [{'id':'Genesis'}], ROOT)
        self.assertEqual(data['forms'][0][2], [1,13])
        self.assertEqual(data['forms'][3][2], [4,12])
        self.assertEqual(data['groups'][6]['positions'], [7,8,10,11])
        self.assertEqual(data['groups'][0]['status'],'orthographic')
        self.assertEqual(data['groups'][6]['status'],'proposed')
        self.assertEqual(library['Genesis']['1'][1]['word_start'],8)

    def test_full_corpus_positions_reconstruct_exactly(self):
        actual = [None] * self.data['summary']['tokens']
        for fid, (word, gid, positions) in enumerate(self.data['forms'], 1):
            self.assertEqual(positions, sorted(set(positions)))
            self.assertIn(fid, self.data['groups'][gid-1]['forms'])
            for pos in positions:
                self.assertIsNone(actual[pos-1])
                actual[pos-1] = word
        expected, locations = [], []
        for bi, meta in enumerate(self.catalog):
            for line in (ROOT / 'corpus/vulgate' / (meta['id']+'.txt')).read_text().splitlines():
                if not line.strip():
                    continue
                c,v,text = line.split('\t',2)
                tokens = [exact_word(t) for t in text.split()]
                locations.append([len(expected)+1,bi,int(c),int(v),len(tokens)])
                expected.extend(tokens)
        self.assertEqual(actual,expected)
        self.assertEqual(self.data['locations'],locations)
        self.assertEqual(self.data['summary']['normalized_types'],len(set(map(normalize,expected))))

    def test_groups_are_a_partition_and_first_appearance_defines_id(self):
        forms, groups = self.data['forms'], self.data['groups']
        self.assertEqual([f[2][0] for f in forms],sorted(f[2][0] for f in forms))
        self.assertEqual([g['positions'][0] for g in groups],sorted(g['positions'][0] for g in groups))
        self.assertEqual(sorted(fid for g in groups for fid in g['forms']),list(range(1,len(forms)+1)))
        for group in groups:
            positions = sorted(pos for fid in group['forms'] for pos in forms[fid-1][2])
            self.assertEqual(group['positions'],positions)
        self.assertEqual(sum(len(g['positions']) for g in groups),612431)

    def test_summaries_and_frequency_distribution(self):
        s = self.data['summary']
        self.assertEqual((s['tokens'],s['exact_types'],s['normalized_types']),(612431,51272,46316))
        self.assertEqual(sum(b['tokens'] for b in self.data['books']),s['tokens'])
        self.assertEqual(s['group_types'],len(self.data['groups']))
        self.assertEqual(s['exact_hapax'],sum(len(f[2])==1 for f in self.data['forms']))
        self.assertEqual(dict(s['frequency_distribution']),dict(Counter(len(f[2]) for f in self.data['forms'])))
        self.assertEqual(s['proposed_families'],13)
        self.assertLess(s['proposed_tokens'],s['tokens'])
        self.assertGreater(s['pending_groups'],0)

    def test_lowercase_is_only_lowercase_and_never_casefold_or_unicode_normalization(self):
        text = 'CÆLUM cælum caelum CÁLUM cálum calum á a\u0301 ß ss ſ s ẞ Æ æ Œ œ'
        library = {'Genesis': {'1': [{'verse':1, 'text':text}]}}
        data = build_indexes(library, [{'id':'Genesis'}], ROOT)
        labels = [group['label'] for group in data['lowercase_groups']]
        self.assertEqual(labels, ['cælum','caelum','cálum','calum','á','a\u0301','ß','ss','ſ','s','æ','œ'])
        self.assertEqual(data['lowercase_ids'][:3], [1,1,2])
        self.assertEqual(data['lowercase_groups'][0]['forms'], [1,2])
        self.assertEqual(data['summary']['tokens'], 17)

    def test_lowercase_partition_ids_positions_and_real_ligature_example(self):
        forms, groups, ids = self.data['forms'], self.data['lowercase_groups'], self.data['lowercase_ids']
        self.assertEqual(self.data['schema_version'], 2)
        self.assertEqual(len(groups), 46570)
        self.assertEqual(len(ids), len(forms))
        self.assertEqual(sorted(fid for group in groups for fid in group['forms']), list(range(1,len(forms)+1)))
        starts, total = [], 0
        for lid, group in enumerate(groups,1):
            positions = sorted(pos for fid in group['forms'] for pos in forms[fid-1][2])
            starts.append(positions[0]); total += len(positions)
            for fid in group['forms']:
                self.assertEqual(ids[fid-1], lid)
                self.assertEqual(forms[fid-1][0].lower(), group['label'])
        self.assertEqual(starts, sorted(starts))
        self.assertEqual(total, 612431)
        group = next(group for group in groups if group['label']=='cælum')
        self.assertEqual({forms[fid-1][0]:len(forms[fid-1][2]) for fid in group['forms']}, {'cælum':172,'Cælum':8})
        self.assertEqual(self.data['summary']['lowercase_types'],46570)
        for book in self.data['books']:
            lines = (ROOT / 'corpus/vulgate' / (book['book']+'.txt')).read_text().splitlines()
            labels = {exact_word(token).lower() for line in lines if line.strip() for token in line.split('\t',2)[2].split()}
            self.assertEqual(book['lowercase_types'],len(labels))

    def test_mean_occurrences_per_exact_spelling(self):
        counts = [len(form[2]) for form in self.data['forms']]
        tokens, types = sum(counts), len(counts)
        above = [count for count in counts if count*types > tokens]
        below = [count for count in counts if count*types < tokens]
        equal = [count for count in counts if count*types == tokens]
        self.assertAlmostEqual(tokens/types, 11.944745670151349)
        self.assertEqual((len(above), len(below), len(equal)), (5217, 46055, 0))
        self.assertEqual(min(above), 12)
        self.assertEqual(max(below), 11)
        self.assertEqual(len(above)+len(below), types)

    def test_family_rules_reject_conflicts_and_revision_matches_source(self):
        self.assertEqual(self.data['family_revision'], hashlib.sha256((ROOT / 'editorial/familias.json').read_bytes()).hexdigest())
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'editorial').mkdir()
            invalid = [
                [{'key':'a','label':'a','forms':['terra']},{'key':'b','label':'b','forms':['terra']}],
                [{'key':'a','label':'a','forms':['Terra']}],
                [{'key':'a','label':'a','forms':['terra-aqua']}],
                [{'key':'a','label':'a','forms':['terra']},{'key':'a','label':'a','forms':['aqua']}],
            ]
            for families in invalid:
                (root / 'editorial/familias.json').write_text(json.dumps({'families':families}))
                with self.assertRaises(ValueError):
                    build_indexes({'Genesis': {'1': [{'verse': 1, 'text': 'terra'}]}}, [{'id': 'Genesis'}], root)

    def test_next_occurrence_is_strict_and_not_circular(self):
        self.assertEqual(next_position([6,12,14],6),12)
        self.assertEqual(next_position([6,12,14],12),14)
        self.assertIsNone(next_position([6,12,14],14))
        self.assertIsNone(next_position([],1))
        for row in self.data['forms']:
            self.assertIsNone(next_position(row[2],row[2][-1]))


if __name__ == '__main__':
    unittest.main()
