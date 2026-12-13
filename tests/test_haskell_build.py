"""Migração: Python é oráculo independente de teste, não dependência do novo build."""
import collections
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from text_oracle import exact_word, words, normalize


def payload(path):
    return json.loads(path.read_text(encoding='utf-8').split('] = ', 1)[1].removesuffix(';\n'))


class EditorialLayerTests(unittest.TestCase):
    def test_lessons_are_not_mixed_with_generated_data(self):
        self.assertTrue((ROOT / 'editorial/leituras.json').is_file())
        self.assertEqual(len(list((ROOT / 'editorial/licoes').glob('*.json'))), 7)
        self.assertFalse((ROOT / 'data/licoes').exists())
        self.assertFalse((ROOT / 'data/leituras.json').exists())
        rows = (ROOT / 'editorial/livros.tsv').read_text().splitlines()
        self.assertEqual(len(rows), 73)
        self.assertEqual(rows[0], 'Genesis\tGênesis')

    def test_replaced_generators_are_removed_not_archived(self):
        self.assertFalse((ROOT / 'scripts/indices.py').exists())
        self.assertFalse((ROOT / 'scripts/frequencia.py').exists())
        self.assertFalse((ROOT / 'scripts/flexoes_genesis.py').exists())
        self.assertFalse((ROOT / 'scripts/gramatica.py').exists())
        self.assertFalse((ROOT / 'scripts/legacy_text.py').exists())
        for retired in ['adendo_genesis.py', 'etimologias_genesis.py', 'haskell_build.py', 'material_bridge.py']:
            self.assertFalse((ROOT / 'scripts' / retired).exists(), retired)
        self.assertIn('os.execv', (ROOT / 'scripts/construir.py').read_text())
        for path in (ROOT / 'scripts').glob('*.py'):
            self.assertNotIn('text_oracle', path.read_text())
        self.assertTrue((ROOT / 'docs/unicode/GenerateTables.hs').exists())
        self.assertFalse((ROOT / 'docs/unicode/generate_tables.py').exists())

    def test_boot_build_has_no_package_download_or_python(self):
        script = (ROOT / 'scripts/construir_haskell.sh').read_text()
        self.assertIn('-hide-all-packages', script)
        self.assertIn('-no-user-package-db', script)
        self.assertNotIn('cabal update', script)
        self.assertNotIn('pip install', script)
        for p in (ROOT / 'core/build-src').rglob('*.hs'):
            self.assertNotIn('import Data.Aeson', p.read_text())


@unittest.skipUnless(os.environ.get('LATINE_LEGE_BUILD'), 'Definir LATINE_LEGE_BUILD; obrigatório no CI Haskell estático')
class HaskellBuildTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        (ROOT / 'dist').mkdir(exist_ok=True)
        cls.tmp = tempfile.TemporaryDirectory(prefix='haskell-tests-', dir=ROOT / 'dist')
        cls.out = Path(cls.tmp.name) / 'generated'
        cls.binary = os.environ['LATINE_LEGE_BUILD']
        p = subprocess.run([cls.binary, 'build', str(ROOT), str(cls.out)], capture_output=True, text=True)
        if p.returncode:
            raise AssertionError(p.stderr)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def command(self, *args, ok=True):
        p = subprocess.run([self.binary, *map(str, args)], capture_output=True, text=True)
        self.assertEqual(p.returncode == 0, ok, p.stderr)
        return p

    def test_all_book_payloads_and_catalogue_match_legacy(self):
        self.assertEqual(json.loads((self.out / 'data/catalogo.json').read_text()),
                         json.loads((ROOT / 'data/catalogo.json').read_text()))
        for p in sorted((ROOT / 'assets/books').glob('*.js')):
            self.assertEqual(payload(self.out / 'assets/books' / p.name), payload(p), p.name)
        self.command('verify-legacy', ROOT)

    def test_static_lessons_are_byte_identical(self):
        self.assertEqual((self.out / 'licoes.html').read_bytes(), (ROOT / 'licoes.html').read_bytes())

    def test_every_exact_frequency_and_first_address(self):
        report = json.loads((self.out / 'calculados/frequencias-exatas.json').read_text())
        counts, first = collections.Counter(), {}
        position = 0
        for line in (ROOT / 'editorial/livros.tsv').read_text().splitlines():
            book = line.split('\t')[0]
            for row in (ROOT / 'corpus/vulgate' / (book + '.txt')).read_text().splitlines():
                c, v, text = row.split('\t', 2)
                for word, surface in enumerate(text.split(), 1):
                    position += 1
                    form = exact_word(surface)
                    counts[form] += 1
                    first.setdefault(form, dict(book=book, chapter=int(c), verse=int(v), word=word, surface=surface, **{'global': position}))
        self.assertEqual(report['tokens'], 612431)
        self.assertEqual(report['exact_types'], 51272)
        self.assertEqual(report['bracketed_tokens'], 479)
        self.assertEqual(report['exact_hapax'], 24942)
        self.assertEqual({r['form']: r['count'] for r in report['forms']}, dict(counts))
        self.assertEqual({r['form']: r['first'] for r in report['forms']}, first)

    def test_every_normalized_frequency_matches_independent_python(self):
        counter = collections.Counter()
        for p in (ROOT / 'corpus/vulgate').glob('*.txt'):
            for line in p.read_text().splitlines():
                if line.strip():
                    counter.update(words(line.split('\t', 2)[2]))
        actual = json.loads((self.out / 'assets/corpus-frequency.js').read_text().split(' = ', 1)[1].removesuffix(';\n'))
        self.assertEqual(actual['tokens'], 612431)
        self.assertEqual(actual['distinct_forms'], 46316)
        self.assertEqual(actual['forms'], [list(x) for x in sorted(counter.items(), key=lambda x: (-x[1], x[0]))])

    def test_unicode_json_cli_is_utf8_even_with_c_locale(self):
        samples = ['İ', 'ΟΣ', 'ΟΣΑ', 'ß ẞ ſ ss', 'Cæ\u0301lum Œ', 'a\u0301', 'á', 'Ⅻ²٣', 'क\u093e', '<\u2028\u2029']
        result = subprocess.run([self.binary, 'unicode'], input=json.dumps(samples).encode(),
                                env=dict(os.environ, LC_ALL='C'), capture_output=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        actual = json.loads(result.stdout.decode('utf-8'))
        self.assertEqual(actual, [dict(lower=s.lower(), normalized=normalize(s), words=words(s)) for s in samples])
        for raw in [b'\xff', b'["\\ud800"]', b'{"a":1,"\\u0061":2}']:
            bad = subprocess.run([self.binary, 'unicode'], input=raw, capture_output=True)
            self.assertNotEqual(bad.returncode, 0)
            self.assertEqual(bad.stdout, b'')
            self.assertIn(b'Falha na', bad.stderr)

    def test_manifest_identifies_actual_input_and_output_bytes(self):
        m = json.loads((self.out / 'manifest.json').read_text())
        self.assertFalse(m['manifest_self_hash_included'])
        self.assertEqual(m['unicode'], '15.0.0')
        self.assertEqual(m['normalization_policy'], 'default-full-lower+NFD-minus-Mn+ae-oe; v1')
        self.assertEqual(m['source']['kind'], 'digital_transcription')
        self.assertEqual(sum(x['role'] == 'textual_source' for x in m['inputs']), 73)
        self.assertTrue(any(x['role'] == 'editorial' for x in m['inputs']))
        for entries, base in [(m['inputs'], ROOT), (m['outputs'], self.out)]:
            for entry in entries:
                self.assertEqual(hashlib.sha256((base / entry['path']).read_bytes()).hexdigest(), entry['sha256'], entry['path'])
        self.assertFalse(any('atlas' in x['path'] for x in m['outputs']))

    def test_determinism_and_check_have_no_output_writes(self):
        def snapshot():
            return {p.relative_to(self.out): (p.read_bytes(), p.stat().st_mtime_ns)
                    for p in self.out.rglob('*') if p.is_file()}
        before = snapshot()
        self.command('check', ROOT, self.out)
        self.command('build', ROOT, self.out)
        self.assertEqual(snapshot(), before)
        missing = Path(self.tmp.name) / 'missing'
        self.command('check', ROOT, missing, ok=False)
        self.assertFalse(missing.exists())

    def test_materials_are_calculated_and_rendered_by_haskell(self):
        for path in ['data/gramatica-contagens.json', 'data/adendos/genesis-1-1-flexoes-contagens.json']:
            self.assertEqual(json.loads((self.out / path).read_text()), json.loads((ROOT / path).read_text()))
        self.assertEqual((self.out / 'estatisticas/gramatica/index.html').read_bytes(),
                         (ROOT / 'estatisticas/gramatica/index.html').read_bytes())
        self.assertEqual((self.out / 'docs/FLEXOES-GN-1-1.md').read_bytes(), (ROOT / 'docs/FLEXOES-GN-1-1.md').read_bytes())
        manifest = json.loads((self.out / 'manifest.json').read_text())
        checked_refs = manifest['reference_checks']
        self.assertTrue(any(x['path'] == 'docs/FLEXOES-GN-1-1.md' for x in checked_refs))
        self.assertTrue(all(x['verification'] == 'existence_only; bytes_not_used_for_calculation' for x in checked_refs))
        self.assertNotIn('docs/FLEXOES-GN-1-1.md', [x['path'] for x in manifest['inputs']])
        roles = {x['path']: x['role'] for x in manifest['outputs']}
        self.assertEqual(roles['data/gramatica-contagens.json'], 'calculated')
        self.assertEqual(roles['estatisticas/gramatica/index.html'], 'distribution')

    def test_renderer_rejects_unsafe_prefix_and_malformed_reports(self):
        for value in [dict(kind='grammar_html', report={}, prefix='\" onclick=\"bad'),
                      dict(kind='flexion_html', report={}), dict(kind='heat', value=-1, maximum=10)]:
            p = subprocess.run([self.binary, 'render', str(ROOT)], input=json.dumps(value).encode(), capture_output=True)
            self.assertNotEqual(p.returncode, 0)
            self.assertEqual(p.stdout, b'')

    def test_partial_project_makes_no_grammatical_claims(self):
        folder = self.fixture()
        result = self.command('export', folder)
        self.assertIsNone(json.loads(result.stdout)['materials'])
        self.assertIsNone(json.loads(result.stdout)['publication'])
        self.command('sync-check', folder, ok=False)
        self.assertFalse((folder / 'index.html').exists())
        self.assertFalse((folder / 'dist').exists())

    def test_cannot_overwrite_inputs(self):
        self.command('build', ROOT, ROOT / 'editorial', ok=False)
        self.command('build', ROOT, ROOT / 'corpus', ok=False)
        self.command('unknown', ROOT, self.out, ok=False)

    def test_reader_libraries_and_source_dependencies_are_in_the_plan(self):
        manifest = json.loads((self.out / 'manifest.json').read_text())
        inputs = {entry['path'] for entry in manifest['inputs']}
        self.assertEqual(len(inputs), len(manifest['inputs']))
        self.assertIn('templates/index.html', inputs)
        self.assertIn('documental/adendos/genesis-1-1-medieval-consultas.json', inputs)
        self.assertIn('documental/adendos/genesis-1-3-etimologias-fontes.json', inputs)
        self.assertNotIn('assets/indices-data.js', inputs)
        self.assertNotIn('assets/books/001.js', inputs)
        self.assertEqual((self.out / 'index.html').read_bytes(), (ROOT / 'index.html').read_bytes())
        for n in (1, 2, 3):
            path = f'adendos/genesis-1-{n}/index.html'
            self.assertEqual((self.out / path).read_bytes(), (ROOT / path).read_bytes())

    def test_sync_is_closed_to_sources_aliases_and_external_executables(self):
        manifest = json.loads((self.out / 'manifest.json').read_text())
        folder = Path(tempfile.mkdtemp(prefix='complete-', dir=self.tmp.name))
        resources = json.loads((ROOT / 'editorial/distribuicao.json').read_text())['resources']
        sources = {entry['target']: entry['source'] for entry in resources}
        paths = {entry['path'] for entry in manifest['inputs']}
        paths.update(sources.get(entry['path'], entry['path']) for entry in manifest['reference_checks'])
        self.assertFalse(any(path.startswith('data/') for path in paths))
        for path in paths:
            target = folder / path
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(ROOT / path, target)
        def inputs():
            return {path: ((folder / path).read_bytes(), (folder / path).stat().st_mtime_ns) for path in paths}
        before = inputs()
        (folder / 'adendos').symlink_to('corpus/vulgate', target_is_directory=True)
        failure = self.command('sync', folder, ok=False)
        self.assertIn('aliased directory', failure.stderr)
        self.assertFalse((folder / 'index.html').exists())
        self.assertEqual(inputs(), before)
        (folder / 'adendos').unlink()
        result = subprocess.run([self.binary, 'sync', str(folder)], env=dict(os.environ, PATH=''),
                                capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse((folder / 'scripts').exists())
        self.assertEqual((folder / 'index.html').read_bytes(), (self.out / 'index.html').read_bytes())
        self.assertEqual(inputs(), before)
        generated = {p: p.stat().st_mtime_ns for p in folder.rglob('*') if p.is_file()}
        self.command('sync-check', folder)
        self.assertEqual(generated, {p: p.stat().st_mtime_ns for p in generated})
        self.assertEqual(inputs(), before)

    def test_publication_cannot_use_distribution_templates_or_withdrawn_pages(self):
        for mutation, diagnostic in [
            (lambda c: c['publication'].update(reader_template='index.html'), 'templates/'),
            (lambda c: c['publication']['libraries'][0].update(slug='atlas'), 'three existing libraries'),
        ]:
            folder = self.fixture()
            config = json.loads((ROOT / 'editorial/projeto.json').read_text())
            mutation(config)
            (folder / 'editorial/projeto.json').write_text(json.dumps(config))
            result = self.command('build', folder, 'dist/out', ok=False)
            self.assertIn(diagnostic, result.stderr)
            self.assertFalse((folder / 'dist').exists())

    def fixture(self):
        folder = Path(tempfile.mkdtemp(prefix='fixture-', dir=self.tmp.name))
        for d in ['editorial/licoes', 'corpus/vulgate', 'assets', 'data']:
            (folder / d).mkdir(parents=True)
        shutil.copy2(ROOT / 'editorial/familias.json', folder / 'editorial/familias.json')
        for name in ['projeto.json', 'leituras.json']:
            shutil.copy2(ROOT / 'editorial' / name, folder / 'editorial' / name)
        config = json.loads((folder / 'editorial/projeto.json').read_text())
        config.pop('analyses')  # A valid partial project, with no grammatical claims.
        config.pop('publication')  # No full reader/library claims either.
        config.pop('distribution')  # This partial fixture does not stage public resources.
        (folder / 'editorial/projeto.json').write_text(json.dumps(config))
        (folder / 'editorial/livros.tsv').write_text('Genesis\tGênesis\n')
        readings = json.loads((folder / 'editorial/leituras.json').read_text())
        readings['verses'] = readings['verses'][:1]
        (folder / 'editorial/leituras.json').write_text(json.dumps(readings))
        shutil.copy2(ROOT / 'editorial/licoes/Genesis-1-1.json', folder / 'editorial/licoes/Genesis-1-1.json')
        shutil.copy2(ROOT / 'assets/style.css', folder / 'assets/style.css')
        first = (ROOT / 'corpus/vulgate/Genesis.txt').read_text().splitlines()[0]
        (folder / 'corpus/vulgate/Genesis.txt').write_text(first + '\n')
        return folder

    def test_analysis_paths_cannot_consume_generated_outputs(self):
        folder = self.fixture()
        config = json.loads((folder / 'editorial/projeto.json').read_text())
        config['analyses'] = dict(json.loads((ROOT / 'editorial/projeto.json').read_text())['analyses'])
        for path, diagnostic in [
            ('dist/forged-grammar.json', 'Analyses must use editorial/ or documental/'),
            ('data/gramatica-contagens.json', 'Analyses must use editorial/ or documental/'),
            ('data/adendos/genesis-1-1-flexoes-contagens.json', 'Analyses must use editorial/ or documental/'),
            ('data/familias.json', 'Analyses must use editorial/ or documental/'),
            ('arquivo/atlas/atlas-fontes.json', 'Analyses must use editorial/ or documental/'),
        ]:
            with self.subTest(path=path):
                config['analyses']['grammar'] = path
                (folder / 'editorial/projeto.json').write_text(json.dumps(config))
                p = self.command('build', folder, 'dist/out', ok=False)
                self.assertIn(diagnostic, p.stderr)
                self.assertFalse((folder / 'dist').exists())

    def test_analysis_alias_cannot_turn_calculated_report_into_input(self):
        folder = self.fixture()
        config = json.loads((folder / 'editorial/projeto.json').read_text())
        config['analyses'] = dict(json.loads((ROOT / 'editorial/projeto.json').read_text())['analyses'])
        config['analyses']['flexions'] = 'editorial/linked.json'
        (folder / 'editorial/projeto.json').write_text(json.dumps(config))
        (folder / 'data/gramatica-contagens.json').write_text('{}')
        (folder / 'editorial/linked.json').symlink_to('../data/gramatica-contagens.json')
        p = self.command('build', folder, 'dist/out', ok=False)
        self.assertIn('Analyses must use editorial/ or documental/', p.stderr)
        self.assertFalse((folder / 'dist').exists())
        self.assertEqual((folder / 'data/gramatica-contagens.json').read_text(), '{}')

    def test_input_alias_is_rejected_before_directory_enumeration(self):
        folder = self.fixture()
        shutil.rmtree(folder / 'corpus/vulgate')
        (folder / 'corpus/vulgate').symlink_to(ROOT / 'corpus/vulgate', target_is_directory=True)
        p = self.command('build', folder, 'dist/out', ok=False)
        self.assertIn('source layer', p.stderr)
        self.assertFalse((folder / 'dist').exists())

    def test_invalid_overlay_and_invalid_utf8_do_not_emit_partial_output(self):
        folder = self.fixture()
        lesson = folder / 'editorial/licoes/Genesis-1-1.json'
        content = lesson.read_bytes()
        value = json.loads(content)
        value['words'][1]['surface'] = 'principio'
        lesson.write_text(json.dumps(value))
        self.command('build', folder, 'dist/out', ok=False)
        self.assertFalse((folder / 'dist/out').exists())
        lesson.write_bytes(content)
        text = folder / 'corpus/vulgate/Genesis.txt'
        text.write_bytes(text.read_bytes() + b'\xff')
        self.command('build', folder, 'dist/out', ok=False)
        self.assertFalse((folder / 'dist/out').exists())

    def test_output_symlinks_cannot_alias_primary_source(self):
        folder = self.fixture()
        (folder / 'dist').symlink_to(folder / 'corpus', target_is_directory=True)
        self.command('build', folder, 'dist/out', ok=False)
        self.assertFalse((folder / 'corpus/out').exists())
        (folder / 'dist').unlink()
        (folder / 'dist/out/assets/books').mkdir(parents=True)
        (folder / 'dist/out/licoes.html').symlink_to(folder / 'corpus/vulgate/Genesis.txt')
        self.command('build', folder, 'dist/out', ok=False)
        self.assertFalse((folder / 'dist/out/manifest.json').exists())


if __name__ == '__main__':
    unittest.main()
