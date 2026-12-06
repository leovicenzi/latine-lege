import copy
from html.parser import HTMLParser
import json
from pathlib import Path
import sys
import tempfile
import unittest
from urllib.parse import urlsplit,unquote

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from adendo_genesis import load,outputs

class Document(HTMLParser):
    def __init__(self):super().__init__();self.ids=[];self.links=[];self.resources=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.append(a['id'])
        if tag=='a' and 'href' in a:self.links.append(a['href'])
        if tag in ('script','link') and ('src' in a or 'href' in a):self.resources.append(a.get('src',a.get('href')))

class AddendumTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.verse=(ROOT/'corpus/vulgate/Genesis.txt').read_text().splitlines()[0].split('\t',2)[2]
        cls.matos=json.loads((ROOT/'data/licoes/Genesis-1-1.json').read_text())['translation']
        cls.data,cls.audit=load(ROOT,cls.verse,cls.matos)

    def test_coverage_and_distinct_dates(self):
        self.assertEqual(len(self.data['editions']),20)
        self.assertEqual(len(self.data['comments']),12)
        self.assertEqual(len(self.data['sources']),57)
        self.assertEqual(len(self.audit['attempts']),114)
        self.assertEqual({r['language'] for r in self.data['editions']},{'la','pt','es','fr','it','en'})
        editions={r['id']:r for r in self.data['editions']}
        self.assertEqual(editions['figueiredo']['quote'],'No principio criou Deos o Ceo, e a Terra.')
        self.assertIn('1885',editions['figueiredo']['date'])
        self.assertIn('1782',editions['figueiredo']['origin'])
        self.assertIn('1987',editions['kjv']['date'])
        self.assertIn('1611',editions['kjv']['origin'])
        self.assertIn('crió',editions['rvant']['quote'])
        self.assertIn('creó',editions['rv60']['quote'])
        self.assertIn('não certificada',editions['rvant']['date'])
        self.assertTrue(all(r['limit'] and r['locus'] and r['sources'] for r in self.data['comments']))

    def test_generation_resources_internal_links_and_hidden_answers(self):
        path=ROOT/'adendos/genesis-1-1/index.html'
        html=outputs(ROOT,self.verse,self.matos)[path]
        self.assertEqual(path.read_text(),html)
        doc=Document();doc.feed(html)
        self.assertEqual(len(doc.ids),len(set(doc.ids)))
        for link in doc.links+doc.resources:
            parsed=urlsplit(link)
            if parsed.scheme:continue
            if parsed.path:self.assertTrue((path.parent/unquote(parsed.path)).is_file(),link)
            elif parsed.fragment:self.assertIn(unquote(parsed.fragment),doc.ids,link)
        self.assertTrue(all('?v=' in link for link in doc.resources if 'assets/' in link))
        self.assertNotIn('fetch(',html)
        self.assertEqual(html.count('Conferir a comparação · sem pontos'),7)
        self.assertNotIn('<details open',html)

    def test_consultation_not_equated_with_successful_http(self):
        rows={row['id']:row for row in self.audit['attempts']}
        for sid in ['diodati','reina1909','criar','ceu-prib']:
            self.assertEqual(rows[sid]['status'],200)
            self.assertEqual(rows[sid]['assessment'],'descartada para a finalidade pretendida')
        self.assertNotIn('create',{row['id'] for row in self.data['sources']})
        self.assertEqual(rows['create']['status'],403)
        self.assertTrue(any(row['status']!=200 for row in rows.values()))

    def test_rejects_unverified_fragment_source_audit_and_quote(self):
        original=copy.deepcopy(self.data);variants=[]
        wrong=copy.deepcopy(original);wrong['words'][0]['examples'][0][1]='Uma tradução inventada';variants.append(wrong)
        wrong=copy.deepcopy(original);wrong['comments'][0]['sources']=['inexistente'];variants.append(wrong)
        wrong=copy.deepcopy(original);wrong['editions'][0]['quote']='In principio…';variants.append(wrong)
        wrong=copy.deepcopy(original);wrong['sources'][0]['sha256']='0'*64;variants.append(wrong)
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);(root/'data/adendos').mkdir(parents=True)
            (root/'data/adendos/genesis-1-1-consultas.json').write_text(json.dumps(self.audit))
            for i,data in enumerate(variants):
                with self.subTest(i=i):
                    (root/'data/adendos/genesis-1-1.json').write_text(json.dumps(data))
                    with self.assertRaises(ValueError):load(root,self.verse,self.matos)

if __name__=='__main__':unittest.main()
