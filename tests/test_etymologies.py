"""Integridade editorial das etimologias; não certificação filológica."""
from html.parser import HTMLParser
import json
from pathlib import Path
import sys
import tempfile
import unittest

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from site_adapter import load_etymology as load, render_etymology as render, document_path

class Markup(HTMLParser):
    def __init__(self):super().__init__();self.ids=[];self.links=[]
    def handle_starttag(self,tag,attrs):
        values=dict(attrs)
        if 'id' in values:self.ids.append(values['id'])
        if tag=='a' and values.get('href','').startswith('#'):self.links.append(values['href'][1:])

class Etymologies(unittest.TestCase):
    def setUp(self):
        self.data=json.loads((ROOT/'editorial/adendos/genesis-etimologias.json').read_text())
    def test_every_corpus_position_and_every_lemma(self):
        corpus=(ROOT/'corpus/vulgate/Genesis.txt').read_text().splitlines()
        seen=set()
        for n,count in [(1,7),(2,18)]:
            slug=f'genesis-1-{n}';verse=corpus[n-1].split('\t',2)[2]
            data,entries,sources,audit=load(ROOT,slug,verse)
            rows=data['verses'][slug]['words'];self.assertEqual(len(rows),count)
            self.assertEqual([r['surface'] for r in rows],verse.split());seen.update(r['entry'] for r in rows)
            self.assertEqual(len(sources),91);self.assertEqual(len(audit['attempts']),126)
        self.assertEqual(seen,{r['id'] for r in self.data['entries']});self.assertEqual(len(seen),18)
    def test_repeated_words_have_context_not_new_roots(self):
        rows=self.data['verses']['genesis-1-2']['words']
        self.assertEqual([r['word'] for r in rows if r['entry']=='et'],[5,7,13])
        self.assertEqual([r['word'] for r in rows if r['entry']=='super'],[10,17])
        self.assertEqual([r['word'] for r in rows if r['entry']=='sum'],[3,9])
        self.assertEqual(len({r['return_to'] for r in rows}),18)
    def test_critical_distinctions_remain_explicit(self):
        e={r['id']:r for r in self.data['entries']}
        p=' '.join(e['principium']['history']+e['principium']['formation'])
        for value in ['princeps','capere','BRESITH','BABEN','Magis itaque secundum sensum','João 1,3','não há uma mudança etimológica'.capitalize()]:self.assertIn(value,p)
        self.assertIn('incerta',' '.join(e['inanis']['formation']))
        self.assertIn('controversa',' '.join(e['caelum']['history']))
        self.assertIn('não deve ser ligado a ferre',' '.join(e['fero']['history']))
        self.assertIn('controversa',' '.join(e['abyssus']['history']))
        self.assertIn('outra base',' '.join(e['aqua']['history']))
    def test_generated_pages_have_unique_ids_and_resolved_fragments(self):
        for n in (1,2):
            path=ROOT/f'adendos/genesis-1-{n}/index.html';html=path.read_text();parser=Markup();parser.feed(html)
            self.assertEqual(len(parser.ids),len(set(parser.ids)))
            self.assertTrue(set(parser.links)<=set(parser.ids),set(parser.links)-set(parser.ids))
            self.assertEqual(html.count('class="ad-etymology"'),7 if n==1 else 18)
            self.assertNotIn('{{ETYMOLOGIES}}',html)
            for w in self.data['verses'][f'genesis-1-{n}']['words']:
                self.assertIn(f'id="etimologia-{w["word"]}"',html)
                self.assertIn(f'Etimologia de {w["surface"]}',html)
            fragment=render(ROOT,f'genesis-1-{n}',self.data['verses'][f'genesis-1-{n}']['verse'])
            self.assertIn(fragment,html)
    def test_audit_counts_and_hashes_match_used_sources(self):
        source=json.loads((ROOT/'documental/adendos/genesis-etimologias-fontes.json').read_text())['sources']
        attempts=json.loads((ROOT/'documental/adendos/genesis-etimologias-consultas.json').read_text())['attempts']
        used={r['id'] for r in attempts if r['assessment']=='consultada e utilizada'}
        self.assertEqual({r['id'] for r in source},used)
        self.assertEqual(sum(r['assessment']=='descartada para a finalidade pretendida' for r in attempts),20)
        self.assertEqual(sum(r['assessment']=='obtida, não utilizada como evidência' for r in attempts),4)
        self.assertEqual(sum(r['assessment']=='falha de acesso' for r in attempts),11)
        self.assertFalse(any('priberam' in r['url'] or 'etymonline' in r['url'] for r in source))
        for r in source:self.assertRegex(r['sha256'],r'^[0-9a-f]{64}$')
    def invalid(self,change):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder)
            for name in ['genesis-etimologias','genesis-etimologias-fontes','genesis-etimologias-consultas']:
                obj=json.loads(document_path(ROOT,name).read_text());change(name,obj)
                target=document_path(root,name);target.parent.mkdir(parents=True,exist_ok=True)
                target.write_text(json.dumps(obj))
            with self.assertRaises(ValueError):load(root,'genesis-1-1',self.data['verses']['genesis-1-1']['verse'])
    def test_rejects_position_normalization_or_missing_repeat(self):
        def change(name,d):
            if name=='genesis-etimologias':d['verses']['genesis-1-2']['words'][7]['surface']='tenebrae'
        self.invalid(change)
    def test_rejects_unclassified_relationship(self):
        def change(name,d):
            if name=='genesis-etimologias':d['entries'][0]['relatives'][0]['relation']='parece igual'
        self.invalid(change)
    def test_rejects_http200_without_used_evidence(self):
        def change(name,d):
            if name=='genesis-etimologias-consultas':next(r for r in d['attempts'] if r['assessment']=='consultada e utilizada')['assessment']='obtida, não utilizada como evidência'
        self.invalid(change)
    def test_rejects_hash_mismatch(self):
        def change(name,d):
            if name=='genesis-etimologias-fontes':d['sources'][0]['sha256']='0'*64
        self.invalid(change)

if __name__=='__main__':unittest.main()
