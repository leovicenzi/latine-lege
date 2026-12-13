"""Integração do dossiê real; CLI Haskell opcional aqui, obrigatória no workflow próprio."""
import copy
import importlib.util
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'documental/etymology/genesis-1-1.json'
spec = importlib.util.spec_from_file_location('verify_etymology_core', ROOT / 'scripts/verificar_etimologia_core.py')
verify_module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(verify_module)


class EtymologyDossierTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(DATA.read_text())

    def test_seven_original_positions_and_unchanged_corpus(self):
        self.assertEqual(verify_module.verify()['corpusPositionsVerified'], 7)
        self.assertEqual([d['lexeme'] for d in self.data['dossiers']], [
            'la-in', 'la-principium', 'la-creo', 'la-deus', 'la-caelum', 'la-et', 'la-terra'])

    def test_research_population_not_global_census(self):
        self.assertEqual(len(self.data['occurrences']), 27)
        self.assertEqual(len(self.data['evidence']), 100)
        self.assertEqual(len(self.data['sources']), 66)
        self.assertEqual(len(self.data['attestationReports']), 9)
        self.assertNotIn('birthYear', DATA.read_text())
        self.assertFalse(self.data['datings'])  # No material or composition date invented.

    def test_primary_readings_and_reported_dates_stay_separate(self):
        os_ = {o['id']: o for o in self.data['occurrences']}
        self.assertEqual(os_['o-print-creo']['surface'], 'creauit')
        self.assertEqual(os_['o-print-et']['surface'], '&')
        self.assertEqual(os_['o-local-creo']['surface'], 'creávit')
        self.assertEqual(os_['o-terence-credidi']['surface'], 'credidi')
        reports = {r['id']: r for r in self.data['attestationReports']}
        r = reports['report-print-date-in']
        self.assertEqual(r['dateRole'], 'edition_publication')
        self.assertEqual(r['verifiedOccurrence'], 'o-print-in')
        self.assertEqual(r['reportedDate']['value']['year'], 1598)
        self.assertEqual(reports['report-f-fr-principle']['lexeme'], 'fr-principe')
        self.assertEqual(reports['report-f-fr-principle']['reportedDate']['part'], 'late')
        self.assertEqual(reports['report-f-fr-crier']['reportedDate']['type'], 'circa')

    def test_audit_distinguishes_downloads_cache_and_text_derivatives(self):
        a = json.loads((DATA.parent / 'genesis-1-1-consultas.json').read_text())
        self.assertEqual(a['newHttpAttempts'], 92)
        self.assertEqual(a['localReadRecords'], 20)
        self.assertEqual(len(a['records']), 112)
        self.assertEqual(sum(r['modeNormalized'] == 'new_http' for r in a['records']), 92)
        self.assertEqual(a['outcomeCounts'], {'used': 69, 'failed': 20, 'unsuitable': 9,
                                              'examined_unused': 12, 'obtained_unused': 1, 'discovery_only': 1})
        self.assertTrue(all(r.get('httpStatus') in (200, 403, 404) for r in a['records']
                            if r['modeNormalized'] == 'new_http' and r['id'] != 'p-ia-discovery'))
        self.assertNotIn('/Users/', json.dumps(a))
        self.assertNotIn('/Users/', DATA.read_text())
        consultations = {c['id']: c for c in self.data['consultations']}
        self.assertEqual(consultations['read-a-ls-creo']['readState'], 'examined')
        self.assertIsNone(consultations['read-a-ls-creo']['readAt'])
        self.assertIsNone(consultations['p-read-v1598-n36']['readAt'])
        self.assertIsNotNone(consultations['read-b-ls-deus']['readAt'])
        ids = [r['id'] for r in a['records']]
        self.assertEqual(len(ids), len(set(ids)))
        cache = next(r for r in a['records'] if r['id'] == 'a-cache-lat-in')
        self.assertFalse(cache['original_http_hash_independently_verified'])
        self.assertNotEqual(cache['sha256'], cache['original_http_sha256_reported_only'])
        for r in a['records']:
            self.assertNotIn('headers', r)
            self.assertNotIn('body_path', r)
            self.assertNotIn('body', r)

    def copy_snapshot(self, root):
        resources = json.loads((ROOT / 'editorial/distribuicao.json').read_text())
        routes = {r['target']: r['source'] for r in resources['resources']}
        paths = {DATA.relative_to(ROOT), Path('editorial/distribuicao.json')}
        paths.update(Path(routes.get(item['path'], item['path'])) for item in self.data['snapshot']['files'])
        for rel in paths:
            (root / rel).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / rel, root / rel)

    def test_exact_spellings_cannot_be_silently_normalized(self):
        data = copy.deepcopy(self.data)
        o = next(o for o in data['occurrences'] if o['id'] == 'o-local-principium')
        o['surface'] = 'principio'
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.copy_snapshot(root)
            (root / DATA.relative_to(ROOT)).write_text(json.dumps(data))
            with self.assertRaisesRegex(ValueError, 'Grafia/contexto'):
                verify_module.verify(root)

    def test_manifest_cannot_hide_changed_bytes(self):
        data = copy.deepcopy(self.data)
        data['snapshot']['files'][0]['sha256'] = '0' * 64
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.copy_snapshot(root)
            (root / DATA.relative_to(ROOT)).write_text(json.dumps(data))
            with self.assertRaisesRegex(ValueError, 'Bytes'):
                verify_module.verify(root)
            for files in ([], data['snapshot']['files'] * 2):
                data['snapshot']['files'] = files
                (root / DATA.relative_to(ROOT)).write_text(json.dumps(data))
                with self.assertRaisesRegex(ValueError, 'Manifesto'):
                    verify_module.verify(root)


@unittest.skipUnless(os.environ.get('LATINE_LEGE_CORE'), 'CLI conferida em cabal test/CI Haskell; definir LATINE_LEGE_CORE para integração real')
class HaskellRealDatasetTests(unittest.TestCase):
    def run_core(self, command, *args, ok=True):
        p = subprocess.run([os.environ['LATINE_LEGE_CORE'], command, str(DATA), *args], text=True, capture_output=True)
        if ok:
            self.assertEqual(p.returncode, 0, p.stderr)
            return json.loads(p.stdout)
        self.assertNotEqual(p.returncode, 0)
        return p

    def test_validation_export_and_all_dossiers(self):
        self.assertTrue(self.run_core('validate')['valid'])
        self.assertEqual(self.run_core('export'), json.loads(DATA.read_text()))
        for key in ['in', 'principium', 'creo', 'deus', 'caelum', 'et', 'terra']:
            d = self.run_core('dossier', 'la-' + key)
            self.assertEqual(d['lexeme']['id'], 'la-' + key)
            self.assertTrue(d['provenance']['evidence'])

    def test_unknown_lexeme_is_an_error_not_zero(self):
        self.run_core('counts', 'la-nonexistent', ok=False)
        self.run_core('earliest', 'la-nonexistent', ok=False)

    def test_witness_date_not_invented_from_catalogue_or_consultation(self):
        r = self.run_core('earliest', 'la-in', '--axis', 'witness')
        self.assertEqual(r['directOccurrences']['frontier'], [])
        self.assertEqual(len(r['directOccurrences']['undatedOrImprecise']), 3)
        q = self.run_core('earliest', 'la-in', '--axis', 'reported')
        roles = q['reportedEntries']['byDateRole']
        self.assertEqual(len(roles['edition_publication']['frontier']), 1)
        self.assertFalse(roles['work_composition']['frontier'])
        self.assertFalse(roles['witness_production']['frontier'])
        self.assertNotIn('frontier', q['reportedEntries'])

    def test_counts_are_the_selected_27_not_global_lemma_totals(self):
        c = self.run_core('counts')
        self.assertEqual(c['scope']['selectedOccurrenceCount'], 27)
        self.assertEqual(c['occurrencesInFilter'], 27)
        self.assertEqual(sum(x['count'] for x in c['acceptedLexemeCounts']), 27)
        d = self.run_core('counts', 'la-credo')
        self.assertEqual(d['acceptedLexemeCounts'], [{'lexeme': 'la-credo', 'count': 1}])


if __name__ == '__main__':
    unittest.main()
