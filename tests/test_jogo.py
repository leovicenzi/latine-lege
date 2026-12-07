"""Integridade do experimento, não prova de eficácia de aprendizagem."""
import copy
import hashlib
import json
from pathlib import Path
import sys
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from construir_jogo import build_data,outputs,REPORT

class GameTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.editorial=json.loads((ROOT/'data/jogo-contextual.json').read_text());cls.data,cls.report=build_data()
    def test_three_complete_verses_and_fourteen_contextual_tasks(self):
        self.assertEqual([v['ref'] for v in self.data['verses']],['Genesis:1:1','Genesis:1:2','Genesis:1:3'])
        self.assertEqual([sum(s['verse']==n for s in self.data['steps']) for n in (1,2,3)],[4,5,5])
        self.assertEqual(sum(len(v['quote'].split()) for v in self.data['verses']),33)
        self.assertEqual(len({s['id'] for s in self.data['steps']}),14)
        self.assertTrue({'criacao','estado','movimento'}<={s['id'] for s in self.data['steps']})
    def test_every_quote_and_latin_option_is_exact(self):
        for s in self.data['steps']:
            for q in s['quotes']:
                b,c,v=q['ref'].split(':');text=next(line.split('\t',2)[2] for line in (ROOT/f'corpus/vulgate/{b}.txt').read_text().splitlines() if line.split('\t')[:2]==[c,v]);span=q['span']
                self.assertEqual(q['text'],' '.join(text.split()[span[0]-1:span[1]]))
                self.assertTrue(q['reader'].endswith('/'+str(q.get('focus',[span[0]])[0])))
            for o in s['options']:
                if o['language']=='la':
                    q=s['quotes'][o['quote']];b,c,v=q['ref'].split(':');text=next(line.split('\t',2)[2] for line in (ROOT/f'corpus/vulgate/{b}.txt').read_text().splitlines() if line.split('\t')[:2]==[c,v]);self.assertEqual(o['text'],' '.join(text.split()[o['span'][0]-1:o['span'][1]]))
    def test_no_rejected_artificial_quote_and_distinct_lexical_relations(self):
        self.assertFalse(any('creavérunt Deum' in q['text'] for s in self.data['steps'] for q in s['quotes']))
        steps={s['id']:s for s in self.data['steps']}
        self.assertIn('não flexões',next(c for c in self.data['comparisons'] if c['id']=='principium')['reason'])
        self.assertEqual(steps['principio-princeps']['quotes'][1]['ref'],'Genesis:21:22')
        self.assertEqual([q['ref'] for q in steps['creo-credo']['quotes']],['Isaias:65:17','Joannes:9:38'])
        self.assertEqual([q['ref'] for q in steps['deus-dei']['quotes']],['Genesis:1:1','Genesis:1:2'])
        self.assertIn('não agente',steps['ordem-realizacao']['explanation'])
    def test_frequency_counts_closeness_brackets_and_no_suffix_stripping(self):
        self.assertEqual(self.report['tokens'],612431);self.assertEqual(self.report['bracket_tokens'],479)
        groups={g['id']:g for g in self.report['comparisons']};deus={r['form']:r for r in groups['deus']['forms']}
        self.assertEqual([deus[x]['count'] for x in ['deus','dei','deum','deos']],[2098,1473,651,110])
        self.assertEqual(deus['dei']['first_next_graphic']['verse'],2)
        self.assertEqual(deus['deum']['first_next_graphic']['chapter'],4)
        self.assertEqual(deus['deo']['bracket_count'],1)
        terra={r['form']:r for r in groups['terra']['forms']}
        self.assertEqual(terra['terra']['count'],1238) # Three terraque are not stripped and added.
        lux={r['form']:r for r in groups['lux']['forms']};self.assertEqual(lux['lucem']['first_next_graphic']['verse'],4)
        fio={r['form']:r for r in groups['fio']['forms']};self.assertEqual(fio['fiat']['first_next_graphic']['verse'],6);self.assertEqual(fio['fiant']['first_next_graphic']['verse'],14)
        self.assertIn('mesma forma',groups['fio']['reason'])
        self.assertEqual(len(self.report['books']),73)
        for row in self.report['books']:self.assertEqual(hashlib.sha256((ROOT/f'corpus/vulgate/{row["book"]}.txt').read_bytes()).hexdigest(),row['sha256'])
    def test_generated_outputs_and_independence(self):
        before={p:p.read_bytes() for p in [ROOT/'index.html',ROOT/'licoes.html',ROOT/'adendos/genesis-1-3/index.html']}
        generated=outputs();self.assertEqual(len(generated),4)
        for p,text in generated.items():self.assertEqual(p.read_text(),text,p)
        self.assertEqual(json.loads((ROOT/REPORT).read_text()),self.report)
        for p,raw in before.items():self.assertEqual(p.read_bytes(),raw)
        html=generated[ROOT/'jogo/index.html'];self.assertNotIn('indices-data',html);self.assertNotIn('fetch(',html)
        self.assertEqual(html.count('?v='),3)
        static=generated[ROOT/'jogo/comparacoes.html'];self.assertEqual(static.count('<details>'),14);self.assertNotIn('<details open',static)
    def invalid(self,change):
        d=copy.deepcopy(self.editorial);change(d)
        with self.assertRaises(ValueError):build_data(editorial=d)
    def test_rejects_wrong_ref_span_highlight_and_latin_invention(self):
        self.invalid(lambda d:d['steps'][0]['quotes'][0].update(ref='Genesis:999:1'))
        self.invalid(lambda d:d['steps'][0]['quotes'][0].update(span=[0,7]))
        self.invalid(lambda d:d['steps'][0]['quotes'][0].update(focus=[1,8]))
        self.invalid(lambda d:d['steps'][0]['options'][0].update(text='Latim inventado'))
        self.invalid(lambda d:d['steps'][0]['options'][0].update(span=[1,8]))
    def test_rejects_duplicate_answers_missing_complete_phase_or_bad_library(self):
        self.invalid(lambda d:d['steps'][0]['options'][0].update(correct=True))
        self.invalid(lambda d:d['steps'][0].update(id=d['steps'][1]['id']))
        self.invalid(lambda d:d['steps'][4]['quotes'][1].update(span=[14,18]))
        self.invalid(lambda d:d['steps'][0].update(library='../adendos/genesis-1-3/index.html#inventado'))
        self.invalid(lambda d:d['steps'][0].update(comparison='inexistente'))
    def test_sources_are_audited_and_not_counted_as_new_game_experiments(self):
        evidence=json.loads((ROOT/'pesquisa/jogo-contextual/contrastes-fontes.json').read_text());self.assertEqual(len(evidence['sources']),3)
        self.assertEqual(len(evidence['attempts']),3)
        self.assertEqual({s['id'] for s in evidence['sources']},{a['id'] for a in evidence['attempts']})
        self.assertTrue(all(a['assessment']=='consultada e utilizada' for a in evidence['attempts']))
        original=json.loads((ROOT/'pesquisa/jogo-contextual/fontes.json').read_text());self.assertEqual(len(original['sources']),9)

if __name__=='__main__':unittest.main()
