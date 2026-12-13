"""Asserções de integridade e reprodução; não certificação filológica."""
from collections import Counter
from html.parser import HTMLParser
import hashlib
import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from material_adapter import FLEXION_EDITORIAL as EDITORIAL, FLEXION_REPORT as REPORT, build_flexions as build, flexion_markdown as markdown, flexion_html as render
from text_oracle import exact_word, bracket_flags

class Markup(HTMLParser):
    def __init__(self):super().__init__();self.ids=[];self.links=[]
    def handle_starttag(self,tag,attrs):
        values=dict(attrs)
        if 'id' in values:self.ids.append(values['id'])
        if tag=='a' and values.get('href','').startswith('#'):self.links.append(values['href'][1:])

class Flexions(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.report=build(ROOT);cls.entries={e['id']:e for e in cls.report['entries']}
        cls.data=json.loads((ROOT/EDITORIAL).read_text())
    def test_generated_data_and_markdown_reproduce(self):
        self.assertEqual(self.report,json.loads((ROOT/REPORT).read_text()))
        self.assertEqual(markdown(self.report),(ROOT/'docs/FLEXOES-GN-1-1.md').read_text())
        self.assertIn('| Palavra de Gn 1,1 | Livres | Com -que | Total | Entre colchetes | Fora deles |\n|---',markdown(self.report))
    def test_corpus_scope_and_fingerprints(self):
        c=self.report['corpus'];self.assertEqual((c['books'],c['chapters'],c['verses'],c['tokens'],c['bracket_tokens']),(73,1334,35809,612431,479))
        self.assertEqual(len(c['manifest']),73)
        for row in c['manifest']:
            body=(ROOT/f'corpus/vulgate/{row["book"]}.txt').read_bytes()
            self.assertEqual(row['sha256'],hashlib.sha256(body).hexdigest());self.assertEqual(row['bytes'],len(body))
        self.assertEqual(self.report['editorial_sha256'],hashlib.sha256((ROOT/EDITORIAL).read_bytes()).hexdigest())
    def test_all_seven_totals_and_exact_sum_partitions(self):
        expected={'in':(22662,0,24),'principium':(70,0,1),'creo':(89,1,0),'deus':(5177,1,1),'caelum':(836,2,0),'et':(51038,0,34),'terra':(3153,11,0)}
        self.assertEqual(self.report['total'],83025)
        for key,(total,que,bracket) in expected.items():
            e=self.entries[key];self.assertEqual((e['count'],e['enclitic_count'],e['bracket_count']),(total,que,bracket))
            for row in e['forms']:
                self.assertEqual(row['count'],row['free_count']+row['enclitic_count'])
                self.assertEqual(row['count'],row['bracket_count']+row['outside_brackets'])
                self.assertEqual(row['count'],sum(s['count'] for s in row['spellings']))
            self.assertEqual(sum(r['count'] for r in e['forms']),total)
        self.assertEqual(sum(e['attested_forms'] for e in self.entries.values()),40)
    def test_independent_exact_spelling_counter(self):
        counter=Counter()
        for file in (ROOT/'corpus/vulgate').glob('*.txt'):
            for line in file.read_text().splitlines():
                if line.strip():counter.update(exact_word(w) for w in line.split('\t',2)[2].split())
        selected=set()
        for entry in self.entries.values():
            for row in entry['forms']:
                for spelling in row['spellings']:
                    self.assertNotIn(spelling['spelling'],selected);selected.add(spelling['spelling'])
                    self.assertEqual(spelling['count'],counter[spelling['spelling']])
        self.assertEqual(counter['terrǽque'],1)
        self.assertEqual(counter['Creavítque'],1)
        self.assertEqual(counter['creávit'],34);self.assertEqual(counter['Creávit'],3)
    def test_clitics_and_invariants_are_not_new_cases(self):
        def forms(key):return {r['key']:r for r in self.entries[key]['forms']}
        self.assertEqual((forms('creo')['creavit']['free_count'],forms('creo')['creavit']['enclitic_count']),(37,1))
        self.assertEqual((forms('caelum')['caeli']['free_count'],forms('caelum')['caeli']['enclitic_count']),(255,2))
        self.assertEqual((forms('terra')['terrae']['free_count'],forms('terra')['terrae']['enclitic_count']),(677,1))
        self.assertEqual(len(forms('in')),1);self.assertEqual(len(forms('et')),1)
        self.assertEqual(forms('creo')['creo']['count'],3) # Não começa por crea-.
    def test_homographs_and_theoretical_zeros(self):
        for entry,key,excluded in [('principium','principi',15),('creo','creator',6),('creo','creatura',17),('creo','creaturae',18),('creo','creaturam',5)]:
            row=next(r for r in self.entries[entry]['forms'] if r['key']==key)
            self.assertEqual((row['count'],row['excluded_count']),(0,excluded))
        for entry,key in [('principium','principii'),('principium','principiorum'),('principium','principiis'),('creo','creare'),('creo','creavisti'),('creo','creaverunt'),('deus','dee'),('deus','deis')]:
            self.assertEqual(next(r['count'] for r in self.entries[entry]['forms'] if r['key']==key),0)
    def test_creata_context_review_and_bracket_note(self):
        self.assertEqual(self.report['context_reviews']['creata_counts'],{'feminino singular':5,'neutro plural':10})
        example=next(e for e in self.entries['principium']['examples'] if e['book']=='Esther')
        self.assertTrue(example['bracket']);self.assertEqual((example['chapter'],example['verse']),(11,2))
        row=next(r for r in self.entries['principium']['forms'] if r['key']=='principium')
        self.assertEqual((row['count'],row['outside_brackets']),(24,23))
    def test_bracket_parser_preserves_tokens_and_multiple_spans(self):
        self.assertEqual(bracket_flags(['[In','princípio]','Deus','[et]','terra.']),[True,True,False,True,False])
        with self.assertRaises(ValueError):bracket_flags(['In]'])
        with self.assertRaises(ValueError):bracket_flags(['[In'])
    def test_generated_html_and_fragment_integrity(self):
        html=(ROOT/'adendos/genesis-1-1/index.html').read_text();parser=Markup();parser.feed(html)
        self.assertEqual(len(parser.ids),len(set(parser.ids)))
        self.assertTrue(set(parser.links)<=set(parser.ids),set(parser.links)-set(parser.ids))
        self.assertIn(render(self.report),html);self.assertEqual(html.count('class="ad-flexion"'),7)
        self.assertNotIn('class="ad-flexion"',(ROOT/'adendos/genesis-1-2/index.html').read_text())
        for entry in self.entries.values():
            for row in entry['forms']:self.assertIn('id="flexao-'+row['key']+'"',html)
    def invalid(self,change):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder)
            for name in ['corpus','data/adendos','data']:(root/name).mkdir(exist_ok=True,parents=True)
            shutil.copytree(ROOT/'corpus/vulgate', root/'corpus/vulgate')
            (root/'editorial').mkdir()
            for name in ['projeto.json','livros.tsv']:
                shutil.copyfile(ROOT/'editorial'/name,root/'editorial'/name)
            for name in ['data/catalogo.json','data/adendos/genesis-etimologias-fontes.json']:shutil.copyfile(ROOT/name,root/name)
            data=json.loads((ROOT/EDITORIAL).read_text());change(data)
            (root/EDITORIAL).write_text(json.dumps(data,ensure_ascii=False))
            with self.assertRaises(ValueError):build(root)
    def test_rejects_wrong_context_or_missing_review(self):
        self.invalid(lambda d:d['context_reviews']['creata'].pop())
        self.invalid(lambda d:d['entries'][1]['exclusions'][0]['references'][0].update(surface='principi'))
    def test_rejects_duplicate_form_or_fake_clitic(self):
        self.invalid(lambda d:d['entries'][0]['forms'].append(d['entries'][0]['forms'][0]))
        self.invalid(lambda d:d['entries'][4]['clitics'].update(caelique='caelos'))
    def test_rejects_inexact_example(self):
        self.invalid(lambda d:d['entries'][4]['examples'][0].update(surface='caelum'))

if __name__=='__main__':unittest.main()
