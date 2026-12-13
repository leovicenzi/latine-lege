import copy
import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
from urllib.parse import urlsplit, unquote
from test_addendum import Document

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from site_adapter import load_library as load, library_outputs as outputs

class NextAddendumTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.verse=(ROOT/'corpus/vulgate/Genesis.txt').read_text().splitlines()[1].split('\t',2)[2]
        cls.matos=json.loads((ROOT/'editorial/licoes/Genesis-1-2.json').read_text())['translation']
        cls.data,cls.audit=load(ROOT,cls.verse,cls.matos,'genesis-1-2')

    def test_coverage_and_contextual_positions(self):
        self.assertEqual((len(self.data['editions']),len(self.data['comments']),len(self.data['receptions'])),(22,13,3))
        self.assertEqual((len(self.data['sources']),len(self.audit['attempts'])),(37,42))
        self.assertEqual(len({r['language'] for r in self.data['editions']}),9)
        self.assertEqual([r['word'] for r in self.data['words']],list(range(1,19)))
        for number,token in enumerate(self.verse.split(),1):
            self.assertTrue(self.data['words'][number-1]['title'].startswith(token.rstrip(',:.')+' ·'))
        self.assertEqual(len(self.data['exercises']),10)

    def test_witness_differences_are_not_harmonized(self):
        rows={r['id']:r for r in self.data['editions']}
        self.assertEqual(rows['jogo']['quote'],self.verse)
        self.assertEqual(rows['matos']['quote'],self.matos)
        self.assertIn('ténebræ erant',self.verse)
        self.assertNotIn('erant',rows['nova']['quote'])
        for spelling in ['vãa','trévas','cobrião','abysmo','Espirito','Deos','agoas']:
            self.assertIn(spelling,rows['figueiredo']['quote'])
        self.assertIn('1885',rows['figueiredo']['date'])
        self.assertIn('1987',rows['kjv']['date'])
        self.assertIn('2001',rows['wycliffe']['date'])
        self.assertIn('[and the Spirit of God was borne upon the waters]',rows['wycliffe']['quote'])
        self.assertEqual(rows['rvant']['quote'].count('haz'),2)
        self.assertEqual(rows['rv60']['quote'].count('faz'),2)
        self.assertTrue(rows['nabre']['quote'].startswith('and '))
        self.assertTrue(rows['nabre']['quote'].endswith('—'))
        self.assertIn('mighty wind',rows['nabre']['quote'])
        self.assertIn('vento poderoso',rows['gl-digital']['quote'])
        self.assertIn('Şi',rows['ro-ortodoxa']['quote'])
        self.assertIn('Duhul lui Dumnezeu Se purta',rows['ro-ortodoxa']['quote'])

    def test_commentary_layers_and_access_assessments(self):
        rows={r['id']:r for r in self.data['comments']}
        self.assertIn('incubabat',rows['jeronimo']['quote'])
        self.assertIn('superferebatur',rows['beda']['quote'])
        self.assertIn('15D–16A',rows['beda']['locus'])
        self.assertIn('postilla',rows['lira']['locus'])
        self.assertIn('judaica',rows['rashi']['limit'])
        attempts={r['id']:r for r in self.audit['attempts']}
        self.assertEqual(attempts['arc-version']['status'],200)
        self.assertEqual(attempts['arc-version']['assessment'],'descartada para a finalidade pretendida')
        self.assertEqual(attempts['berger121']['assessment'],'obtida, não utilizada como evidência')
        self.assertEqual(attempts['bede16']['assessment'],'consultada e utilizada')
        self.assertEqual(sum(r['assessment']=='consultada e utilizada' for r in attempts.values()),36)
        self.assertEqual(sum(r['assessment']=='obtida, não utilizada como evidência' for r in attempts.values()),5)

    def test_generated_page_links_hidden_answers_and_static_lessons(self):
        path=ROOT/'adendos/genesis-1-2/index.html'
        html=outputs(ROOT,self.verse,self.matos,'genesis-1-2')[path]
        self.assertEqual(path.read_text(),html)
        doc=Document();doc.feed(html)
        self.assertEqual(len(doc.ids),len(set(doc.ids)))
        for link in doc.links+doc.resources:
            parsed=urlsplit(link)
            if parsed.scheme:continue
            if parsed.path:self.assertTrue((path.parent/unquote(parsed.path)).is_file(),link)
            elif parsed.fragment:self.assertIn(unquote(parsed.fragment),doc.ids,link)
        self.assertEqual(html.count('Conferir a comparação · sem pontos'),10)
        self.assertNotIn('<details open',html)
        self.assertNotIn('fetch(',html)
        self.assertTrue(all('?v=' in r for r in doc.resources if 'assets/' in r))
        self.assertIn('adendos/genesis-1-2/index.html', (ROOT/'licoes.html').read_text())
        self.assertIn('../genesis-1-2/index.html',(ROOT/'adendos/genesis-1-1/index.html').read_text())

    def test_rejects_wrong_verse_order_fragment_source_hash_and_slug(self):
        variants=[]
        for mutate in [
            lambda d:d.update(verse=self.verse.replace('ténebræ','tenebrae')),
            lambda d:d['words'].pop(),
            lambda d:d['words'][0].update(word=2),
            lambda d:d['words'][0]['examples'][0].__setitem__(1,'citação inventada'),
            lambda d:d['sources'][0].update(sha256='0'*64),
            lambda d:d['comments'][0].update(sources=['inexistente']),
        ]:
            data=copy.deepcopy(self.data);mutate(data);variants.append(data)
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory)
            (root/'editorial/adendos').mkdir(parents=True)
            (root/'documental/adendos').mkdir(parents=True)
            shutil.copy(ROOT/'documental/adendos/genesis-1-2-consultas.json',root/'documental/adendos')
            for i,data in enumerate(variants):
                with self.subTest(i=i):
                    (root/'editorial/adendos/genesis-1-2.json').write_text(json.dumps(data))
                    with self.assertRaises(ValueError):load(root,self.verse,self.matos,'genesis-1-2')
        with self.assertRaises(ValueError):load(ROOT,self.verse,self.matos,'../../unexpected')

if __name__=='__main__':unittest.main()
