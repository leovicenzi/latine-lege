import copy
from collections import Counter
import hashlib
import json
from pathlib import Path
import sys
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from material_adapter import build_grammar as build, grammar_outputs as outputs, grammar_html as render, heat, verb_cell

class GrammarTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):cls.data=json.loads((ROOT/'editorial/gramatica-contextual.json').read_text());cls.report=build()
    def test_populations_are_separate(self):
        r=self.report
        self.assertEqual((r['tokens'],r['bracket_tokens'],len(r['books'])),(612431,479,73))
        self.assertEqual((r['reviewed_tokens'],len(r['nouns']),len(r['units']),r['unit_tokens']),(538,170,98,111))
        self.assertIsNone(r['global_case_counts']);self.assertIsNone(r['global_clause_tense_counts']);self.assertIsNone(r['global_verb_lemma_ranking'])
        self.assertEqual(len(r['verbs']),13);self.assertEqual(sum(len(v['forms']) for v in r['verbs']),175)
        self.assertEqual([x['lemma'] for x in r['noun_inventory']],['principium','deus','caelum','terra'])
        self.assertEqual([x['total'] for x in r['noun_inventory']],[70,5177,836,3153])
    def test_case_and_declension_counts_are_contextual(self):
        self.assertEqual(Counter(x['case'] for x in self.report['nouns']),Counter(acc=80,nom=45,abl=13,gen=21,dat=11))
        self.assertEqual(Counter(x['declension'] for x in self.report['nouns']),Counter({'1':47,'2':55,'3':49,'4':3,'5':16}))
        self.assertEqual({x['case'] for x in self.report['examples']},{'dat','voc','loc'})
        self.assertEqual([x['surface'] for x in self.report['examples']],['uxóri','Dómine','domi,'])
    def test_passive_units_are_not_two_verbs_or_false_presents(self):
        units=self.report['units'];self.assertEqual(Counter(x['tense'] for x in units),Counter(perfect=46,imperfect=17,present=33,pluperfect=2))
        composites=[x for x in units if x['span'][1]>x['span'][0]]
        self.assertEqual(len(composites),13);self.assertTrue(all(x['tense']=='perfect' and x['voice']=='passive' for x in composites))
        self.assertEqual([x['surface'] for x in units if x['lemma']=='fio'],['Fiat','Fiat','Fiant'])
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
        self.assertEqual(self.report['editorial_sha256'],hashlib.sha256((ROOT/'editorial/gramatica-contextual.json').read_bytes()).hexdigest())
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

    def test_declared_scope_and_original_seven_verses(self):
        r=self.report;refs=r['reviewed_scope']['refs']
        self.assertEqual(refs,[f'Genesis:1:{i}' for i in range(1,32)])
        self.assertEqual(set(refs),{x['ref'] for x in r['nouns']})
        self.assertEqual(set(refs),{x['ref'] for x in r['units']})
        original=set(refs[:7])
        self.assertEqual(sum(x['ref'] in original for x in r['nouns']),33)
        self.assertEqual(sum(x['ref'] in original for x in r['units']),20)
        # Change only the data-declared recorte: the motor must not assume 1..7 or 1..31.
        d=copy.deepcopy(self.data);d['reviewed_scope']={'label':'Gn 1,1–7','refs':refs[:7]}
        for key in ['nouns','units','pending_nouns','pending_units','exclusions']:
            d[key]=[x for x in d[key] if x['ref'] in original]
        small=build(editorial=d)
        self.assertEqual((small['reviewed_tokens'],len(small['nouns']),len(small['units'])),(91,33,20))
        self.assertIn('Substantivos revistos · Gn 1,1–7',render(small))
        self.invalid(lambda d:d['reviewed_scope']['refs'].pop())
        self.invalid(lambda d:d['reviewed_scope']['refs'].append(d['reviewed_scope']['refs'][0]))
    def test_pending_counts_do_not_duplicate_cases_or_tenses(self):
        r=self.report
        self.assertEqual((len(r['pending_nouns']),len(r['pending_units']),r['reviewed_unit_tokens']),(3,3,114))
        self.assertTrue(all(x['case_options']==['dat','abl'] and 'case' not in x for x in r['pending_nouns']))
        self.assertTrue(all(x['lemma']=='aio' and x['tense_options']==['present','perfect'] and 'tense' not in x for x in r['pending_units']))
        self.invalid(lambda d:d['units'][0].update(lemma='inventado'))
        self.invalid(lambda d:d['units'][0].update(tense_options=['perfect','present']))
        self.invalid(lambda d:d['nouns'][0].update(case_options=['dat','abl']))
        self.invalid(lambda d:d['pending_nouns'][0].pop('case_options'))
        self.invalid(lambda d:d['pending_units'][0].pop('tense_options'))
        self.invalid(lambda d:d['pending_units'][0].update(tense_options=['present']))
        self.invalid(lambda d:d['pending_nouns'][0].update(case_options=['dat','dat']))
        self.invalid(lambda d:d['units'].append(copy.deepcopy(d['pending_units'][0])))
    def test_lexicalized_nouns_deponents_and_nonfinite_exclusions(self):
        r=self.report;units=r['units']
        self.assertEqual(len(r['contextual_lemmas']),29)
        self.assertTrue({'praesum','dominor','multiplico','produco'} <= set(r['contextual_lemmas']))
        self.assertNotIn('dominor',{x['lemma'] for x in r['verbs']})
        self.assertEqual(next(x for x in units if x['lemma']=='dominor')['voice'],'deponent')
        self.assertTrue(all(x['voice']=='passive' for x in units if x['lemma']=='multiplico'))
        self.assertEqual(sum(x['mood']=='imperative' for x in units),8)
        cete=next(x for x in r['nouns'] if x['surface']=='Cete')
        self.assertEqual((cete['case'],cete['number']),('acc','pl'));self.assertIn('grego',cete['note'])
        self.assertTrue({'reptile','volatile','animans','volucris'} <= {x['lemma'] for x in r['nouns']})
        self.assertEqual(sum(len(v) for x in r['exclusions'] for k,v in x.items() if k!='ref'),101)
        self.assertIn([23,'vescéndum.'],next(x for x in r['exclusions'] if x['ref']=='Genesis:1:30')['nonfinite'])
        self.invalid(lambda d:d['exclusions'][0]['adjective'].append([1,'Terra']))
        self.invalid(lambda d:d['lexical_decisions'][0].update(sources=['not-read']))
        self.assertIn('Imper. deponente',render(r))
    def test_override_fingerprint_is_not_presented_as_original_file_bytes(self):
        changed = build(editorial=copy.deepcopy(self.data))
        raw = json.dumps(self.data, ensure_ascii=False, separators=(',', ':'), sort_keys=True).encode('utf-8')
        self.assertEqual(changed['editorial_sha256'], hashlib.sha256(raw).hexdigest())
        self.assertEqual(changed['editorial_base_file_sha256'], self.report['editorial_sha256'])
        self.assertIn('canonical_json_override', changed['editorial_hash_scope'])
        self.assertEqual(changed['nouns'], self.report['nouns'])

    def test_stale_or_forged_flexion_counts_cannot_enter_grammar(self):
        from material_adapter import build_flexions
        forged = copy.deepcopy(build_flexions())
        forged['entries'][1]['count'] += 1
        with self.assertRaisesRegex(ValueError, 'Relatório flexional diverge'):
            build(flexions=forged)

    def test_heat_boundaries_are_exact_across_platforms(self):
        # Log boundaries lie exactly at integer powers: never depend on libm rounding.
        for value,maximum,level in [(1,15,2),(2,8,3),(3,15,3),(7,15,4),(15,15,5)]:
            self.assertEqual(heat(value,maximum),'gm-h'+str(level))

    def test_audit_distinguishes_failures_unused_and_images(self):
        a=json.loads((ROOT/'documental/gramatica-fontes.json').read_text())['attempts']
        self.assertEqual(len(a),24);self.assertEqual(Counter(x['assessment'] for x in a),Counter({'consultada e utilizada':21,'falha de acesso':2,'obtida sem uso':1}))
        extension=[x for x in a if x['id'].startswith('ls-')]
        self.assertEqual(sum(x['consultation_mode'].startswith('releitura local') for x in extension),8)
        self.assertEqual(sum(x['consultation_mode'].startswith('nova obtenção') for x in extension),2)
        for source in extension:
            self.assertGreaterEqual(source['read_at'],source['accessed_at'][:19])
            self.assertRegex(source['extracted_sha256'],r'^[0-9a-f]{64}$')
            self.assertTrue(source['section'])
        self.assertEqual(sum(x['id'].endswith('.jpg') for x in a),2)

if __name__=='__main__':unittest.main()
