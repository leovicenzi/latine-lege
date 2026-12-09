import copy
from collections import Counter
import hashlib
import json
from pathlib import Path
import sys
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from gramatica import build,outputs,render,heat,verb_cell

class GrammarTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):cls.data=json.loads((ROOT/'data/gramatica-contextual.json').read_text());cls.report=build()
    def test_populations_are_separate(self):
        r=self.report
        self.assertEqual((r['tokens'],r['bracket_tokens'],len(r['books'])),(612431,479,73))
        self.assertEqual((r['reviewed_tokens'],len(r['nouns']),len(r['units']),r['unit_tokens']),(91,33,20,23))
        self.assertIsNone(r['global_case_counts']);self.assertIsNone(r['global_clause_tense_counts']);self.assertIsNone(r['global_verb_lemma_ranking'])
        self.assertEqual(len(r['verbs']),13);self.assertEqual(sum(len(v['forms']) for v in r['verbs']),175)
        self.assertEqual([x['lemma'] for x in r['noun_inventory']],['principium','deus','caelum','terra'])
        self.assertEqual([x['total'] for x in r['noun_inventory']],[70,5177,836,3153])
    def test_case_and_declension_counts_are_contextual(self):
        self.assertEqual(Counter(x['case'] for x in self.report['nouns']),Counter(acc=14,nom=12,abl=4,gen=3))
        self.assertEqual(Counter(x['declension'] for x in self.report['nouns']),Counter({'1':10,'2':13,'3':6,'4':1,'5':3}))
        self.assertEqual({x['case'] for x in self.report['examples']},{'dat','voc','loc'})
        self.assertEqual([x['surface'] for x in self.report['examples']],['uxóri','Dómine','domi,'])
    def test_passive_units_are_not_two_verbs_or_false_presents(self):
        units=self.report['units'];self.assertEqual(Counter(x['tense'] for x in units),Counter(perfect=11,imperfect=6,present=3))
        composites=[x for x in units if x['span'][1]>x['span'][0]]
        self.assertEqual(len(composites),3);self.assertTrue(all(x['tense']=='perfect' and x['voice']=='passive' for x in composites))
        self.assertEqual([x['surface'] for x in units if x['lemma']=='fio'],['Fiat','Fiat'])
        self.assertTrue(all(x['mood']=='subjunctive' for x in units if x['lemma']=='fio'))
    def test_suffixes_are_partitions_not_grammatical_assignments(self):
        for length,rows in self.report['suffixes'].items():
            self.assertEqual(sum(x['count'] for x in rows),612431)
            self.assertEqual(sum(x['bracket_count'] for x in rows),479)
            self.assertEqual(len(rows),len({x['ending'] for x in rows}))
            self.assertEqual(rows,sorted(rows,key=lambda x:(-x['count'],x['ending'])))
        self.assertEqual(self.report['suffixes']['2'][0]['ending'],'et')
        self.assertEqual(self.report['suffixes']['2'][0]['count'],57521)
    def test_ambiguous_forms_and_missing_inventory_not_zero(self):
        vs={v['lemma']:v for v in self.report['verbs']}
        for verb,form in [('venio','venit'),('video','videre')]:
            row=next(f for f in vs[verb]['forms'] if f['form']==form)
            self.assertEqual(row['signature'],'ambiguous');self.assertTrue(row['note']);self.assertGreater(row['count'],0)
            self.assertEqual(row['count'],vs[verb]['profile']['ambiguous'])
        self.assertIsNone(vs['fio']['profile']['perfect'])
        for v in vs.values():self.assertEqual(v['total'],sum(x or 0 for x in v['profile'].values()))
        self.assertEqual(next(f for f in vs['dico']['forms'] if f['form']=='dixitque')['count'],445)
    def test_all_book_hashes_and_editorial_hash(self):
        for book in self.report['books']:self.assertEqual(book['sha256'],hashlib.sha256((ROOT/f'corpus/vulgate/{book["book"]}.txt').read_bytes()).hexdigest())
        self.assertEqual(self.report['editorial_sha256'],hashlib.sha256((ROOT/'data/gramatica-contextual.json').read_bytes()).hexdigest())
    def invalid(self,fn):
        d=copy.deepcopy(self.data);fn(d)
        with self.assertRaises(ValueError):build(editorial=d)
    def test_rejects_bad_forms_and_duplicate_context(self):
        self.invalid(lambda d:d['nouns'].append(copy.deepcopy(d['nouns'][0])))
        self.invalid(lambda d:d['nouns'][0].update(surface='principio'))
        self.invalid(lambda d:d['nouns'][0].update(case='inventado'))
        self.invalid(lambda d:d['units'].append(copy.deepcopy(d['units'][0])))
        self.invalid(lambda d:d['units'][0].update(span=[3,4]))
        self.invalid(lambda d:d['verbs'][0]['forms'].append(copy.deepcopy(d['verbs'][0]['forms'][0])))
    def test_outputs_are_current_and_not_reader_rewrites(self):
        for path,text in outputs(ROOT,self.report).items():self.assertEqual(path.read_text(),text,path)
        self.assertEqual(json.loads((ROOT/'data/gramatica-contagens.json').read_text()),self.report)
        text=render(self.report);self.assertIn('não corpus inteiro',text);self.assertIn('não frequência global de tempos',text)
        self.assertIn('gm-na',text);self.assertNotIn('fetch(',text)
        self.assertEqual(heat(None,100),'gm-na');self.assertEqual(heat(0,100),'gm-h0');self.assertEqual(heat(100,100),'gm-h5')
    def test_verbs_show_conjugated_forms_without_changing_counts(self):
        html=render(self.report)
        self.assertIn('gm-context-verbs',html)
        for unit in self.report['units']:self.assertIn('lang="la">'+unit['surface']+'</span>',html)
        self.assertIn('Sem formas inventariadas',verb_cell(None,10,[]))
        self.assertIn('(0)',verb_cell(0,10,[('creabant',False)]))
        self.assertNotIn('(0)',verb_cell(3,10,[('creo',True)]))

    def test_heat_boundaries_are_exact_across_platforms(self):
        # Log boundaries lie exactly at integer powers: never depend on libm rounding.
        for value,maximum,level in [(1,15,2),(2,8,3),(3,15,3),(7,15,4),(15,15,5)]:
            self.assertEqual(heat(value,maximum),'gm-h'+str(level))

    def test_audit_distinguishes_failures_unused_and_images(self):
        a=json.loads((ROOT/'data/gramatica-fontes.json').read_text())['attempts']
        self.assertEqual(len(a),14);self.assertEqual(Counter(x['assessment'] for x in a),Counter({'consultada e utilizada':11,'falha de acesso':2,'obtida sem uso':1}))
        self.assertEqual(sum(x['id'].endswith('.jpg') for x in a),2)

if __name__=='__main__':unittest.main()
