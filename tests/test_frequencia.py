"""Normalização, anotações e geração reproduzível do registro de leitura."""
import importlib.util
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location('frequencia', ROOT / 'scripts/frequencia.py')
freq = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(freq)


class FrequencyTests(unittest.TestCase):
    def setUp(self):
        self.report = freq.build_report()

    def test_normalization_before_tokenization(self):
        self.assertEqual(freq.words('Cæ\u0301lum, ténebræ; œ\u0301!'), ['caelum', 'tenebrae', 'oe'])
        self.assertEqual(freq.words('1\t2\tTerra.'), ['terra'])
        self.assertEqual(freq.words('Dixítque ejus uva'), ['dixitque', 'ejus', 'uva'])
        self.assertNotEqual(freq.words('judex'), freq.words('iudex'))

    def test_totals_and_counts(self):
        self.assertEqual(self.report['totals'], {
            'verses': 5, 'tokens': 58, 'distinct_forms': 43, 'distinct_lemmas': 33,
            'distinct_bases': 28, 'tokens_with_base': 42,
        })
        forms = {r['key']: r['count'] for r in self.report['forms']}
        lemmas = {r['key']: r['count'] for r in self.report['lemmas']}
        bases = {r['key']: r['count'] for r in self.report['bases']}
        self.assertEqual((forms['et'], forms['super'], forms['terra'], forms['terram']), (9, 2, 1, 1))
        self.assertEqual((lemmas['terra'], lemmas['deus'], lemmas['sum']), (2, 4, 5))
        self.assertEqual((bases['terr-'], bases['de-'], bases['era-']), (2, 4, 2))
        self.assertEqual(sum(forms.values()), 58)
        self.assertEqual(sum(lemmas.values()), 58)
        self.assertEqual(sum(bases.values()), 42)
        self.assertEqual((forms['lux'], lemmas['lux'], bases['lux-']), (2, 5, 2))
        self.assertEqual((forms['lucem'], bases['luc-'], lemmas['tenebrae']), (3, 3, 3))
        self.assertEqual((lemmas['quod'], bases['es-']), (1, 3))
        self.assertNotIn('qui', lemmas)
        self.assertEqual((lemmas['fio'], lemmas['facio']), (1, 2))
        self.assertNotIn('que', forms)
        for ranking in ('forms', 'lemmas', 'bases'):
            self.assertEqual(self.report[ranking], sorted(self.report[ranking], key=lambda r: (-r['count'], r['key'])))
        self.assertEqual({r['rank'] for r in self.report['lemmas'] if r['count'] == 2}, {6})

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
        self.assertEqual([p['cumulative_tokens'] for p in progression], [7, 25, 33, 45, 58])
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

    def test_generated_files_are_current_and_deterministic(self):
        first = freq.outputs()
        self.assertEqual(first, freq.outputs())
        for path, expected in first.items():
            with self.subTest(path=path):
                self.assertEqual(path.read_text(), expected)
        self.assertEqual(json.loads((ROOT / 'data/repeticoes.json').read_text()), self.report)

    def test_cli_check_does_not_write(self):
        paths = list(freq.outputs())
        before = {p: (p.read_bytes(), p.stat().st_mtime_ns) for p in paths}
        subprocess.run([sys.executable, str(ROOT / 'scripts/frequencia.py'), '--check'], check=True, capture_output=True)
        after = {p: (p.read_bytes(), p.stat().st_mtime_ns) for p in paths}
        self.assertEqual(before, after)

    def test_rejects_duplicate_verses_and_mismatched_tokens(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'corpus/vulgate').mkdir(parents=True)
            (root / 'data').mkdir()
            shutil.copyfile(ROOT / 'corpus/vulgate/Genesis.txt', root / 'corpus/vulgate/Genesis.txt')
            original = json.loads((ROOT / 'data/leituras.json').read_text())
            original['verses'].append(original['verses'][0])
            path = root / 'data/leituras.json'
            path.write_text(json.dumps(original))
            with self.assertRaisesRegex(ValueError, 'duas vezes'):
                freq.build_report(root)
            original['verses'].pop()
            original['verses'][1]['tokens'][0]['surface'] = 'terram'
            path.write_text(json.dumps(original))
            with self.assertRaisesRegex(ValueError, 'não corresponde'):
                freq.build_report(root)

    def test_html_rankings_match_report(self):
        html = (ROOT / 'index.html').read_text()
        for category in ('forms', 'lemmas', 'bases'):
            for row in self.report[category]:
                self.assertIn(f'data-ranking="{category}" data-key="{row["key"]}" data-count="{row["count"]}"', html)


if __name__ == '__main__':
    unittest.main()
