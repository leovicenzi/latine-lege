import copy
import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import atlas


class AtlasTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data, cls.sources = atlas.build(ROOT)
        cls.html = atlas.outputs(ROOT)[ROOT / 'atlas/index.html']

    def test_explicit_scope(self):
        self.assertEqual([f['id'] for f in self.data['families']], ['aqua', 'abyssus', 'spiritus', 'lux'])
        self.assertEqual(sum(len(f['nodes']) for f in self.data['families']), 33)
        self.assertEqual(len(self.data['history']), 5)
        self.assertEqual({n['language'] for n in self.data['families'][0]['nodes'] if n['year'] == 2026}, {'pt','es','it','fr','gl','ca','ro'})

    def test_exact_corpus_and_positions(self):
        for f in self.data['families']:
            c = f['context']
            self.assertEqual(c['quote'].split()[c['word']-1], c['surface'])
            self.assertIn(c['quote'], self.html)
        self.assertEqual(self.data['families'][2]['context']['surface'], 'Spíritus')

    def test_relations_do_not_make_vulgate_the_ancestor(self):
        for f in self.data['families']:
            for r in f['edges']:
                self.assertFalse(r['source'].endswith('-bible'))
                self.assertIn(r['kind'], atlas.KINDS)
            self.assertNotIn('place', f['prehistory'])
            self.assertNotIn('year', f['prehistory'])
        self.assertIn('data da carta, não do episódio', next(n for n in self.data['history'] if n['id']=='oea403')['date_label'])
        self.assertIn('edição', next(n for n in self.data['families'][0]['nodes'] if n['id']=='aqua-eau1490')['time_kind'])

    def test_audit_distinguishes_download_from_reuse(self):
        attempts = self.sources['attempts']
        self.assertEqual(len(self.sources['sources']), 34)
        self.assertEqual(len(attempts), 36)
        self.assertEqual(sum(a['audit_kind']=='nova obtenção HTTP' for a in attempts), 12)
        self.assertEqual(sum(a['assessment']=='releitura utilizada' for a in attempts), 24)
        self.assertEqual({a['id'] for a in attempts if a['assessment']=='obtida sem utilização como evidência'}, {'jerome-vatican2','vulgate-ce'})
        self.assertNotIn('cache_path', json.dumps(self.sources))

    def test_generated_static_offline_alternative(self):
        self.assertEqual((ROOT / 'atlas/index.html').read_text(), self.html)
        self.assertIn('id="atlas-catalogue"', self.html)
        self.assertIn('id="atlas-data" type="application/json"', self.html)
        self.assertNotIn('src="https://', self.html)
        self.assertIn('data/cartografia/README.md', self.html)
        self.assertIn('sem ano histórico zero', (ROOT / 'assets/atlas.js').read_text())
        for f in self.data['families']:
            for n in f['nodes']:
                self.assertIn('id="etapa-'+n['id']+'"', self.html)
        self.assertIn('target="_blank" rel="noopener"', self.html)

    def test_rejects_broken_source_and_inverted_edge(self):
        original = json.loads
        def changed_loads(text, *args, **kwargs):
            d = original(text, *args, **kwargs)
            if isinstance(d, dict) and d.get('title') == self.data['title']:
                d['families'][0]['edges'][0]['sources'] = ['missing-source']
            return d
        with patch.object(atlas.json, 'loads', side_effect=changed_loads):
            with self.assertRaisesRegex(ValueError, 'Fonte ausente'): atlas.build(ROOT)
        d = copy.deepcopy(self.data)
        n = copy.deepcopy(d['families'][0]['nodes'][0]); n['year']=9999
        with self.assertRaisesRegex(ValueError, 'Ano fora'): atlas.validate_node(n, d, set(), lambda _:None)


if __name__ == '__main__': unittest.main()
