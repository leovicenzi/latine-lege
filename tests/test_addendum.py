import copy
from html.parser import HTMLParser
import json
import shutil
from pathlib import Path
import sys
import tempfile
import unittest
from urllib.parse import urlsplit,unquote

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from site_adapter import load_library as load, library_outputs as outputs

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
        cls.matos=json.loads((ROOT/'editorial/licoes/Genesis-1-1.json').read_text())['translation']
        cls.data,cls.audit=load(ROOT,cls.verse,cls.matos)

    def test_coverage_and_distinct_dates(self):
        self.assertEqual(len(self.data['editions']),25)
        self.assertEqual(len(self.data['comments']),18)
        self.assertEqual(len(self.data['receptions']),6)
        self.assertEqual(len(self.data['sources']),93)
        self.assertEqual(len(self.audit['attempts']),264)
        self.assertEqual({r['language'] for r in self.data['editions']},{'la','pt','es','fr','it','en','ca','gl','ro'})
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

    def test_original_witnesses_comments_and_sources_are_preserved(self):
        original=json.loads((ROOT/'data/adendos/genesis-1-1.json').read_text())
        for key in ('editions','comments','sources'):
            self.assertEqual(self.data[key][:len(original[key])],original[key])
        for before,after in zip(original['words'],self.data['words']):
            self.assertEqual(after['examples'][:len(before['examples'])],before['examples'])
            self.assertEqual(after['comments'][:len(before['comments'])],before['comments'])

    def test_medieval_evidence_and_categories(self):
        editions={r['id']:r for r in self.data['editions']}
        comments={r['id']:r for r in self.data['comments']}
        receptions={r['id']:r for r in self.data['receptions']}
        self.assertEqual(editions['fr-arsenal5211']['quote'],'Au comencement créa Deu le ciel et la terre.')
        self.assertEqual(editions['fr-arsenal5056']['quote'],'Ou coumancement créa Dieux le ciel et la terre.')
        self.assertIn('1884',editions['fr-arsenal5056']['date'])
        self.assertIn('va crear',editions['ca-bci']['quote'])
        self.assertEqual(editions['gl-digital']['quote'],'No principio creou Deus o ceo e a terra.')
        self.assertEqual(editions['ro-ortodoxa']['quote'],'La început a făcut Dumnezeu cerul şi pământul.')
        self.assertIn('historiæ',comments['beda']['quote'])
        self.assertIn('col. 13',comments['beda']['locus'])
        self.assertTrue({'isidoro','beda','alcuino','glossa','comestor','lira'}<=comments.keys())
        self.assertTrue(all('cantigas' not in r['id'] for r in self.data['editions']))
        self.assertIn('não tradução',receptions['cantigas307']['kind'])
        self.assertIn('pos os céos',receptions['cantigas307']['quote'])
        self.assertIsNone(receptions['portugues-antigo']['quote'])
        self.assertIn('1558',receptions['portugues-antigo']['date'])
        self.assertIsNone(receptions['catala-medieval']['quote'])
        titles=[r['title'] for r in self.data['milestones']]
        self.assertLess(titles.index('São Beda: princípio do tempo e leitura alegórica'),titles.index('Tradição Wycliffe'))
        self.assertLess(titles.index('Bíblia de Bucareste'),titles.index('Publicação do AT da tradição Almeida'))
        self.assertIn('já incluído', ' '.join(self.data['pending']))

    def test_new_audit_separates_metadata_images_and_unsuitable_responses(self):
        rows={r['id']:r for r in self.audit['attempts']}
        for sid in ['med-gloss-genesis','med-pt-lamego-museum','med-pt-cipm-search','med-bede-title-image']:
            self.assertEqual(rows[sid]['status'],200)
            self.assertEqual(rows[sid]['assessment'],'descartada para a finalidade pretendida')
        self.assertEqual(rows['med-ro-palia-diacronia']['assessment'],'obtida, não utilizada como evidência')
        self.assertEqual(rows['med-fr-berger-100-image']['assessment'],'consultada e utilizada')
        self.assertNotEqual(rows['med-ca-corpus']['id'],rows['med-ca-corpus-attempt2']['id'])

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
        original=json.loads((ROOT/'data/adendos/genesis-1-1.json').read_text());variants=[]
        wrong=copy.deepcopy(original);wrong['words'][0]['examples'][0][1]='Uma tradução inventada';variants.append(wrong)
        wrong=copy.deepcopy(original);wrong['comments'][0]['sources']=['inexistente'];variants.append(wrong)
        wrong=copy.deepcopy(original);wrong['editions'][0]['quote']='In principio…';variants.append(wrong)
        wrong=copy.deepcopy(original);wrong['sources'][0]['sha256']='0'*64;variants.append(wrong)
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);(root/'data/adendos').mkdir(parents=True)
            for name in ['genesis-1-1-consultas.json','genesis-1-1-medieval.json','genesis-1-1-medieval-fontes.json','genesis-1-1-medieval-consultas.json']:
                shutil.copy(ROOT/'data/adendos'/name,root/'data/adendos'/name)
            for i,data in enumerate(variants):
                with self.subTest(i=i):
                    (root/'data/adendos/genesis-1-1.json').write_text(json.dumps(data))
                    with self.assertRaises(ValueError):load(root,self.verse,self.matos)

    def test_rejects_invalid_expansion_quote_language_anchor_and_audit(self):
        original=json.loads((ROOT/'data/adendos/genesis-1-1-medieval.json').read_text())
        variants=[]
        wrong=copy.deepcopy(original);wrong['comments'][0]['quote']='x'*251;variants.append(wrong)
        wrong=copy.deepcopy(original);wrong['receptions'][0]['language']='invalid';variants.append(wrong)
        wrong=copy.deepcopy(original);wrong['timeline_insertions'][0]['before']='absent';variants.append(wrong)
        wrong=copy.deepcopy(original);wrong['word_updates'][0]['examples'][0][1]='invenção';variants.append(wrong)
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);(root/'data/adendos').mkdir(parents=True)
            for path in (ROOT/'data/adendos').glob('*.json'):
                shutil.copy(path,root/'data/adendos'/path.name)
            for i,data in enumerate(variants):
                with self.subTest(i=i):
                    (root/'data/adendos/genesis-1-1-medieval.json').write_text(json.dumps(data))
                    with self.assertRaises(ValueError):load(root,self.verse,self.matos)
            (root/'data/adendos/genesis-1-1-medieval.json').write_text(json.dumps(original))
            audit=json.loads((root/'data/adendos/genesis-1-1-medieval-consultas.json').read_text())
            next(r for r in audit['attempts'] if r['id']=='med-bede-page10')['sha256']='0'*64
            (root/'data/adendos/genesis-1-1-medieval-consultas.json').write_text(json.dumps(audit))
            with self.assertRaises(ValueError):load(root,self.verse,self.matos)

if __name__=='__main__':unittest.main()
