"""Integridade de Gn1,3; não certificação filológica ou de aprendizagem."""
import copy
import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
from urllib.parse import urlsplit,unquote
from test_addendum import Document
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from site_adapter import load_library as load, library_outputs as outputs, load_etymology as etym_load

class ThirdLibrary(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.verse=(ROOT/'corpus/vulgate/Genesis.txt').read_text().splitlines()[2].split('\t',2)[2]
        cls.matos=json.loads((ROOT/'editorial/licoes/Genesis-1-3.json').read_text())['translation']
        cls.data,cls.audit=load(ROOT,cls.verse,cls.matos,'genesis-1-3')
    def test_coverage_and_preserved_texts(self):
        self.assertEqual(self.verse,'Dixítque Deus: Fiat lux. Et facta est lux.')
        self.assertEqual([w['word'] for w in self.data['words']],list(range(1,9)))
        self.assertEqual([len(self.data[k]) for k in ['editions','comments','receptions','exercises','sources']],[22,13,3,10,36])
        self.assertEqual(len({e['language'] for e in self.data['editions']}),9)
        ed={e['id']:e for e in self.data['editions']}
        self.assertEqual(ed['matos']['quote'],self.matos)
        self.assertEqual(ed['figueiredo']['quote'],'E disse Deos: Faça-se a luz; e foi feita a luz.')
        self.assertIn('fué',ed['rvant']['quote']);self.assertIn('fue',ed['rv60']['quote'])
        self.assertIn('—Que',ed['ca-bci']['quote']);self.assertIn('Şi',ed['ro-ortodoxa']['quote'])
        self.assertIn('fatta è',ed['volgare']['quote'])
    def test_new_acquisitions_not_conflated_with_cache_rereading(self):
        rows=self.audit['attempts'];self.assertEqual(len(rows),36)
        self.assertEqual(sum('acquisition' in r for r in rows),22)
        self.assertEqual(sum('acquisition' not in r for r in rows),14)
        self.assertTrue(all(r['status']==200 for r in rows))
        rashi=next(r for r in rows if r['id']=='rashi')
        self.assertEqual(rashi['assessment'],'descartada para a finalidade pretendida')
        self.assertNotIn('rashi',{s['id'] for s in self.data['sources']})
        self.assertIn('ramban',{s['id'] for s in self.data['sources']})
    def test_attribution_and_historical_limits(self):
        comments={r['id']:r for r in self.data['comments']}
        self.assertIn('§33',comments['ambrosio']['locus'])
        self.assertIn('16C',comments['beda']['locus'])
        self.assertIn('differentia',comments['lira']['locus'])
        self.assertIn('Chavel',comments['ramban']['limit'])
        self.assertIn('não original grego colacionado',comments['basilio']['limit'])
        self.assertTrue(all(r['limit'] and r['sources'] and r['return_to'] for r in comments.values()))
    def test_etymological_extension_composes_without_changing_base(self):
        base=json.loads((ROOT/'data/adendos/genesis-etimologias.json').read_text())
        data,entries,sources,audit=etym_load(ROOT,'genesis-1-3',self.verse)
        self.assertEqual(data['entries'][:18],base['entries'])
        self.assertEqual(len(entries),22);self.assertEqual(len(sources),108);self.assertEqual(len(audit['attempts']),143)
        words=data['verses']['genesis-1-3']['words']
        self.assertEqual([w['surface'] for w in words],self.verse.split())
        self.assertEqual([w['entry'] for w in words],['dico','deus','fio','lux','et','facio','sum','lux'])
        for slug in ['genesis-1-1','genesis-1-2']:
            d,e,s,a=etym_load(ROOT,slug,base['verses'][slug]['verse'])
            self.assertEqual(len(e),18);self.assertEqual(len(s),91);self.assertEqual(len(a['attempts']),126)
        self.assertIn('supletivo',' '.join(entries['fio']['formation']))
        self.assertIn('luminaria',' '.join(entries['lux']['history']))
    def test_generated_links_unique_ids_and_hidden_answers(self):
        path=ROOT/'adendos/genesis-1-3/index.html';html=outputs(ROOT,self.verse,self.matos,'genesis-1-3')[path]
        self.assertEqual(path.read_text(),html)
        doc=Document();doc.feed(html);self.assertEqual(len(doc.ids),len(set(doc.ids)))
        for link in doc.links+doc.resources:
            u=urlsplit(link)
            if u.scheme:continue
            if u.path:self.assertTrue((path.parent/unquote(u.path)).is_file(),link)
            elif u.fragment:self.assertIn(unquote(u.fragment),doc.ids,link)
        self.assertEqual(html.count('class="ad-etymology"'),8)
        self.assertEqual(html.count('Conferir a comparação · sem pontos'),10)
        self.assertNotIn('<details open',html)
        self.assertIn('14 novas obtenções',html);self.assertIn('22 releituras',html)
    def test_rejects_wrong_quote_fragment_or_source(self):
        for mutation in ['verse','fragment','audit']:
            with self.subTest(mutation=mutation),tempfile.TemporaryDirectory() as folder:
                root=Path(folder);target=root/'data/adendos';target.mkdir(parents=True)
                for path in (ROOT/'data/adendos').glob('genesis-1-3*.json'):shutil.copy(path,target/path.name)
                data=copy.deepcopy(self.data);audit=copy.deepcopy(self.audit)
                if mutation=='verse':data['verse']='Dixitque Deus: Fiat lux.'
                elif mutation=='fragment':data['words'][0]['examples'][0][1]='texto inventado'
                else:audit['attempts'][0]['sha256']='0'*64
                (target/'genesis-1-3.json').write_text(json.dumps(data));(target/'genesis-1-3-consultas.json').write_text(json.dumps(audit))
                with self.assertRaises(ValueError):load(root,self.verse,self.matos,'genesis-1-3')
    def test_rejects_extension_position_or_hash_changes(self):
        for mutation in ['surface','hash','duplicate']:
            with self.subTest(mutation=mutation),tempfile.TemporaryDirectory() as folder:
                root=Path(folder);target=root/'data/adendos';target.mkdir(parents=True)
                for path in (ROOT/'data/adendos').glob('*.json'):shutil.copy(path,target/path.name)
                path=target/('genesis-1-3-etimologias-fontes.json' if mutation=='hash' else 'genesis-1-3-etimologias.json')
                obj=json.loads(path.read_text())
                if mutation=='surface':obj['verses']['genesis-1-3']['words'][0]['surface']='Dixitque'
                elif mutation=='hash':obj['sources'][0]['sha256']='0'*64
                else:obj['entries'][0]['id']='sum'
                path.write_text(json.dumps(obj))
                with self.assertRaises(ValueError):etym_load(root,'genesis-1-3',self.verse)

if __name__=='__main__':unittest.main()
