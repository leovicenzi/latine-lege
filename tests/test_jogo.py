"""Integridade editorial e construção do protótipo; não mede aprendizagem."""
import copy
import hashlib
import json
from pathlib import Path
import re
import sys
import unittest
from urllib.parse import urlsplit, parse_qs

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from construir_jogo import build_data, output
from test_content import Page


class GameTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.editorial = json.loads((ROOT / 'data/jogo-contextual.json').read_text())
        cls.data = build_data()
        cls.html = (ROOT / 'jogo/index.html').read_text()

    def test_exact_quotes_and_whole_groups(self):
        scenes = self.data['rounds']
        self.assertEqual([s['quote'] for s in scenes], [
            'In princípio creávit Deus cælum, et terram.',
            'Terra autem erat inánis et vácua,',
            'Spíritus Dei ferebátur super aquas.',
        ])
        self.assertEqual(sum(len(s['pieces']) for s in scenes),11)
        self.assertEqual(scenes[1]['fixed_words'],[2])
        self.assertEqual(scenes[0]['pieces'][-1]['text'],'cælum, et terram.')
        self.assertNotIn('quote',self.editorial['rounds'][0])
        self.assertEqual(self.editorial,json.loads((ROOT / 'data/jogo-contextual.json').read_text()))
        notebook=(ROOT / 'pesquisa/jogo-contextual/cenas.md').read_text()
        for scene in scenes:
            self.assertIn('> '+scene['quote'],notebook)

    def test_rejects_invalid_content(self):
        mutations = [
            lambda d:d.update(schema_version=2),
            lambda d:d['rounds'][0].update(span=[0,7]),
            lambda d:d['rounds'][0].update(span=[1,99]),
            lambda d:d['rounds'][0]['pieces'][0].update(span=[True,2]),
            lambda d:d['rounds'][0]['pieces'][1].update(span=[2,3]),
            lambda d:d['rounds'][0]['pieces'][1].update(id='quando'),
            lambda d:d['rounds'][0]['slots'][0].update(answer='naoexiste'),
            lambda d:d['rounds'][0]['slots'][0].update(answer='acao'),
            lambda d:d['rounds'][0]['slots'][0].update(error=''),
            lambda d:d['rounds'][0]['slots'][0].update(id='invalid-id'),
            lambda d:d['rounds'][0]['slots'][0].update(id=7),
            lambda d:d['rounds'][1].update(bridge=''),
            lambda d:d['rounds'][0].update(hint=''),
            lambda d:d['rounds'][1].update(fixed_words=[]),
            lambda d:d['rounds'][1].update(fixed_words=[1,2]),
            lambda d:d['rounds'][1].update(fixed_words=[2,2]),
            lambda d:d['rounds'][1].update(id='criacao'),
        ]
        for mutation in mutations:
            data=copy.deepcopy(self.editorial);mutation(data)
            with self.subTest(mutation=repr(data)), self.assertRaises(ValueError):
                build_data(editorial=data)

    def test_generation_offline_links_and_asset_versions(self):
        self.assertEqual(output(),self.html)
        page=Page(self.html)
        self.assertEqual(page.duplicates,[])
        self.assertEqual(json.loads(page.ids['game-data']['text']),self.data)
        self.assertNotIn('<details',self.html)
        self.assertNotIn('guided.js',self.html)
        for resource in filter(None,page.resources):
            parsed=urlsplit(resource)
            self.assertFalse(parsed.scheme)
            target=ROOT/'jogo'/parsed.path
            self.assertTrue(target.is_file(),resource)
            if target.suffix in ('.js','.css'):
                self.assertEqual(parse_qs(parsed.query)['v'][0],hashlib.sha256(target.read_bytes()).hexdigest())
        for link in page.links:
            if link.startswith('#'):continue
            self.assertTrue((ROOT/'jogo'/urlsplit(link).path).is_file(),link)
        for asset in ('jogo.js','jogo-model.js'):
            source=(ROOT/'assets'/asset).read_text()
            self.assertNotRegex(source,r'\b(fetch|XMLHttpRequest|WebSocket|indexedDB|sessionStorage)\b')
        self.assertNotIn('localStorage',(ROOT/'assets/jogo-model.js').read_text())
        self.assertNotIn('latine-lege-study',self.html)

    def test_research_audit(self):
        directory=ROOT/'pesquisa/jogo-contextual'
        sources=json.loads((directory/'fontes.json').read_text())['sources']
        attempts=json.loads((directory/'consultas.json').read_text())['attempts']
        by_id={r['id']:r for r in attempts}
        self.assertEqual(len(sources),9)
        self.assertEqual(len(attempts),26)
        self.assertEqual(len(by_id),len(attempts))
        used=set()
        for source in sources:
            for field in ('title','examined','finding','limit','application'):
                self.assertTrue(source[field])
            for id in source['attempts']:
                row=by_id[id];used.add(id)
                self.assertEqual(row['assessment'],'used')
                self.assertEqual(row['source'],source['id'])
                self.assertEqual(row['status'],200)
        self.assertEqual(used,{r['id'] for r in attempts if r['assessment']=='used'})
        for row in attempts:
            self.assertTrue(row['reason'])
            if row['status']==200:
                self.assertRegex(row['sha256'],r'^[0-9a-f]{64}$')
                self.assertGreater(row['bytes'],0)
            if row['assessment']=='failed':self.assertTrue(row['error'])


if __name__=='__main__':
    unittest.main()
