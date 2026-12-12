"""Normalização, anotações e geração reproduzível do registro de leitura."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import haskell_build as freq
from legacy_text import words


class FrequencyTests(unittest.TestCase):
    def setUp(self):
        self.report = freq.build_report()

    def test_normalization_before_tokenization(self):
        samples = ['Cæ\u0301lum, ténebræ; œ\u0301!', '1\t2\tTerra.', 'Dixítque ejus uva', 'judex', 'iudex']
        actual = freq.invoke('unicode', value=samples)
        self.assertEqual([x['words'] for x in actual], [words(s) for s in samples])
        self.assertEqual(actual[0]['words'], ['caelum', 'tenebrae', 'oe'])
        self.assertEqual(actual[1]['words'], ['terra'])
        self.assertEqual(actual[2]['words'], ['dixitque', 'ejus', 'uva'])
        self.assertNotEqual(actual[3]['words'], actual[4]['words'])

    def test_totals_and_counts(self):
        self.assertEqual(self.report['totals'], {
            'verses': 7, 'tokens': 91, 'distinct_forms': 59, 'distinct_lemmas': 40,
            'distinct_bases': 32, 'tokens_with_base': 62,
        })
        forms = {r['key']: r['count'] for r in self.report['forms']}
        lemmas = {r['key']: r['count'] for r in self.report['lemmas']}
        bases = {r['key']: r['count'] for r in self.report['bases']}
        self.assertEqual((forms['et'], forms['super'], forms['terra'], forms['terram']), (12, 3, 1, 1))
        self.assertEqual((lemmas['terra'], lemmas['deus'], lemmas['sum']), (2, 6, 8))
        self.assertEqual((bases['terr-'], bases['de-'], bases['era-']), (2, 6, 4))
        self.assertEqual(sum(forms.values()), 91)
        self.assertEqual(sum(lemmas.values()), 91)
        self.assertEqual(sum(bases.values()), 62)
        self.assertEqual((forms['lux'], lemmas['lux'], bases['lux-']), (2, 5, 2))
        self.assertEqual((forms['lucem'], bases['luc-'], lemmas['tenebrae']), (3, 3, 3))
        self.assertEqual((lemmas['quod'], bases['es-']), (1, 4))
        self.assertEqual(lemmas['qui'], 2)
        self.assertEqual((lemmas['fio'], lemmas['facio']), (2, 4))
        self.assertNotIn('que', forms)
        for ranking in ('forms', 'lemmas', 'bases'):
            self.assertEqual(self.report[ranking], sorted(self.report[ranking], key=lambda r: (-r['count'], r['key'])))
        self.assertEqual({r['rank'] for r in self.report['lemmas'] if r['count'] == 2}, {12})

    def test_reencounters_and_internal_repetition(self):
        occurrences = self.report['occurrences']
        terra = occurrences[7]
        self.assertEqual(terra['surface'], 'Terra')
        self.assertEqual(terra['previous_in_reading'], {'form': 0, 'lemma': 1, 'base': 1})
        self.assertEqual(terra['previous_in_prior_verses'], {'form': 0, 'lemma': 1, 'base': 1})
        erant = next(o for o in occurrences if o['surface'] == 'erant')
        self.assertEqual(erant['previous_in_reading'], {'form': 0, 'lemma': 1, 'base': 1})
        self.assertEqual(erant['previous_in_prior_verses'], {'form': 0, 'lemma': 0, 'base': 0})
        supers = [o for o in occurrences if o['surface'] == 'super']
        self.assertEqual(supers[1]['previous_in_reading']['form'], 1)
        self.assertEqual(supers[1]['previous_in_prior_verses']['form'], 0)
        self.assertIsNone(supers[1]['base'])
        progression = self.report['progression']
        self.assertEqual([p['cumulative_tokens'] for p in progression], [7, 25, 33, 45, 58, 71, 91])
        self.assertEqual(progression[1]['repeated_forms_from_prior_verses'], ['et'])
        self.assertEqual(progression[1]['repeated_lemmas_from_prior_verses'], ['deus', 'et', 'terra'])
        self.assertEqual(progression[2]['repeated_forms_from_prior_verses'], ['deus', 'et'])
        self.assertEqual(progression[2]['repeated_lemmas_from_prior_verses'], ['deus', 'et', 'sum'])
        est = next(o for o in occurrences if o['surface'] == 'est')
        self.assertEqual(est['previous_in_prior_verses'], {'form': 0, 'lemma': 2, 'base': 0})
        self.assertEqual(est['base'], 'es-')
        light = [o for o in occurrences if o['form'] == 'lux']
        self.assertEqual(light[1]['previous_in_reading']['form'], 1)
        self.assertEqual(light[1]['previous_in_prior_verses']['form'], 0)

    def test_verse_four_reencounters(self):
        progression = self.report['progression'][3]
        self.assertEqual(progression['added_tokens'], 12)
        self.assertEqual(progression['repeated_lemmas_from_prior_verses'], ['deus', 'et', 'lux', 'sum', 'tenebrae'])
        self.assertEqual(progression['repeated_bases_from_prior_verses'], ['de-', 'es-', 'tenebr-'])
        lights = [o for o in self.report['occurrences'] if o['surface'] == 'lucem' and o['reference'] == 'Gn 1,4']
        self.assertEqual(lights[0]['previous_in_reading'], {'form': 0, 'lemma': 2, 'base': 0})
        self.assertEqual(lights[1]['previous_in_reading'], {'form': 1, 'lemma': 3, 'base': 1})
        for light in lights:
            self.assertEqual(light['previous_in_prior_verses'], {'form': 0, 'lemma': 2, 'base': 0})
        darkness = next(o for o in self.report['occurrences'] if o['surface'] == 'ténebris.')
        self.assertEqual(darkness['previous_in_prior_verses'], {'form': 0, 'lemma': 1, 'base': 1})
        esset = next(o for o in self.report['occurrences'] if o['surface'] == 'esset')
        self.assertEqual(esset['previous_in_prior_verses'], {'form': 0, 'lemma': 3, 'base': 1})

    def test_verse_five_naming_and_reencounters(self):
        progression = self.report['progression'][4]
        self.assertEqual(progression['added_tokens'], 13)
        self.assertEqual(progression['repeated_forms_from_prior_verses'], ['est', 'et', 'lucem'])
        self.assertEqual(progression['repeated_lemmas_from_prior_verses'], ['et', 'facio', 'lux', 'sum', 'tenebrae'])
        self.assertEqual(progression['repeated_bases_from_prior_verses'], ['es-', 'fact-', 'luc-', 'tenebr-'])
        occurrences = [o for o in self.report['occurrences'] if o['reference'] == 'Gn 1,5']
        day = next(o for o in occurrences if o['surface'] == 'dies')
        self.assertEqual(day['previous_in_reading'], {'form': 0, 'lemma': 1, 'base': 1})
        self.assertEqual(day['previous_in_prior_verses'], {'form': 0, 'lemma': 0, 'base': 0})
        made = next(o for o in occurrences if o['surface'] == 'factúmque')
        self.assertEqual(made['previous_in_prior_verses'], {'form': 0, 'lemma': 1, 'base': 1})
        darkness = next(o for o in occurrences if o['surface'] == 'ténebras')
        self.assertEqual(darkness['previous_in_prior_verses'], {'form': 0, 'lemma': 2, 'base': 2})
        one = next(o for o in occurrences if o['surface'] == 'unus.')
        self.assertEqual(one['lemma'], 'unus')

    def test_verse_seven_contextual_reencounters(self):
        rows = [o for o in self.report['occurrences'] if o['reference']=='Gn 1,7']
        self.assertEqual(len(rows),20)
        by_surface = {o['surface']:o for o in rows}
        self.assertEqual(by_surface['fecit']['lemma'],'facio')
        self.assertEqual(by_surface['fecit']['previous_in_prior_verses'],{'form':0,'lemma':2,'base':0})
        self.assertEqual(by_surface['fecit']['base'],'fec-')
        self.assertEqual(by_surface['factum']['lemma'],'facio')
        self.assertEqual(by_surface['factum']['base'],'fact-')
        self.assertEqual(by_surface['divisítque']['previous_in_prior_verses'],{'form':0,'lemma':2,'base':1})
        self.assertEqual(by_surface['divisítque']['lemma'],'divido')
        relatives = [o for o in rows if o['surface']=='quæ']
        self.assertEqual([o['lemma'] for o in relatives],['qui','qui'])
        self.assertEqual([o['previous_in_reading']['lemma'] for o in relatives],[0,1])
        self.assertTrue(all(o['previous_in_prior_verses']['lemma']==0 for o in relatives))
        self.assertEqual(by_surface['his,']['lemma'],'hic')
        self.assertEqual(by_surface['firmaménto,']['previous_in_reading'],{'form':0,'lemma':2,'base':2})
        self.assertEqual(by_surface['firmaménto,']['previous_in_prior_verses'],{'form':0,'lemma':1,'base':1})
        self.assertEqual(sum(o['lemma']=='et' for o in rows),2) # A enclítica não cria um terceiro et.
        self.assertEqual(sum(o['lemma']=='sum' for o in rows),3)
        self.assertEqual(self.report['progression'][-1]['added_tokens'],20)

    def test_generated_files_are_current_and_deterministic(self):
        first = freq.frequency_outputs()
        self.assertEqual(first, freq.frequency_outputs())
        for path, expected in first.items():
            with self.subTest(path=path):
                self.assertEqual(path.read_text(), expected)
        self.assertEqual(json.loads((ROOT / 'data/repeticoes.json').read_text()), self.report)

    def test_cli_check_does_not_write(self):
        paths = list(freq.frequency_outputs())
        before = {p: (p.read_bytes(), p.stat().st_mtime_ns) for p in paths}
        subprocess.run([freq.binary(), 'report', str(ROOT)], check=True, capture_output=True)
        after = {p: (p.read_bytes(), p.stat().st_mtime_ns) for p in paths}
        self.assertEqual(before, after)

    def test_rejects_duplicate_verses_and_mismatched_tokens(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'corpus/vulgate').mkdir(parents=True)
            (root / 'editorial').mkdir()
            shutil.copyfile(ROOT / 'corpus/vulgate/Genesis.txt', root / 'corpus/vulgate/Genesis.txt')
            original = json.loads((ROOT / 'editorial/leituras.json').read_text())
            original['verses'].append(original['verses'][0])
            path = root / 'editorial/leituras.json'
            path.write_text(json.dumps(original))
            with self.assertRaisesRegex(ValueError, 'Duplicate annotated verse'):
                freq.build_report(root)
            original['verses'].pop()
            original['verses'][1]['tokens'][0]['surface'] = 'terram'
            path.write_text(json.dumps(original))
            with self.assertRaisesRegex(ValueError, 'surfaces|correspond|Anotação'):
                freq.build_report(root)

    def test_verse_six_reencounters(self):
        occurrences = [o for o in self.report['occurrences'] if o['reference'] == 'Gn 1,6']
        water = [o for o in occurrences if o['lemma'] == 'aqua']
        self.assertEqual([o['surface'] for o in water], ['aquárum:', 'aquas', 'aquis.'])
        self.assertEqual([o['previous_in_reading']['lemma'] for o in water], [1, 2, 3])
        self.assertTrue(all(o['previous_in_prior_verses']['lemma'] == 1 for o in water))
        divider = next(o for o in occurrences if o['surface'] == 'dívidat')
        self.assertEqual(divider['previous_in_prior_verses'], {'form': 0, 'lemma': 1, 'base': 0})
        self.assertEqual(next(o for o in occurrences if o['surface'] == 'ab')['lemma'], 'a')
        self.assertEqual(next(o for o in occurrences if o['surface'] == 'Dixit')['lemma'], 'dico')


if __name__ == '__main__':
    unittest.main()
