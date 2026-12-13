"""Source/distribution separation: independent file/hash/executable checks."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

from build_adapter import binary

ROOT = Path(__file__).resolve().parents[1]
CALCULATED_DATA = {
    'data/catalogo.json', 'data/estatisticas-indices.json', 'data/repeticoes.json',
    'data/gramatica-contagens.json', 'data/adendos/genesis-1-1-flexoes-contagens.json',
}


class SourceLayerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.binary = str(Path(binary()).resolve())
        (ROOT / 'dist').mkdir(exist_ok=True)
        cls.tmp = tempfile.TemporaryDirectory(prefix='source-layer-tests-', dir=ROOT / 'dist')
        cls.base = Path(cls.tmp.name)
        cls.output = cls.base / 'generated'
        cls.resources = json.loads((ROOT / 'editorial/distribuicao.json').read_text())['resources']
        subprocess.run([cls.binary, 'build', str(ROOT), str(cls.output)], check=True,
                       capture_output=True)
        cls.manifest = json.loads((cls.output / 'manifest.json').read_text())

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def command(self, *args, ok=True):
        result = subprocess.run([self.binary, *map(str, args)], capture_output=True,
                                env={**os.environ, 'PATH': '', 'LC_ALL': 'C'})
        self.assertEqual(result.returncode == 0, ok, result.stderr.decode())
        return result

    def source_project(self, name):
        root = self.base / name
        paths = {entry['path'] for entry in self.manifest['inputs']}
        for reference in self.manifest['reference_checks']:
            paths.add(reference.get('resolved_source', reference['path']))
        self.assertFalse(any(path.startswith('data/') for path in paths))
        for relative in paths:
            target = root / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(ROOT / relative, target)
        return root

    @staticmethod
    def snapshot(paths):
        return {str(path): (hashlib.sha256(path.read_bytes()).hexdigest(),
                            path.stat().st_mtime_ns) for path in paths}

    def test_only_calculated_files_remain_tracked_under_data(self):
        tracked = subprocess.check_output(['git', 'ls-files', 'data/'], cwd=ROOT).decode().splitlines()
        self.assertEqual(set(tracked), CALCULATED_DATA)
        inputs = [entry['path'] for entry in self.manifest['inputs']]
        self.assertFalse(any(path.startswith(('data/', 'arquivo/atlas/')) for path in inputs))
        self.assertEqual({entry['source'] for entry in self.resources if entry['source'].startswith('arquivo/')},
                         {'arquivo/jornada/estudo-guiado.json'})
        for old in ('data/atlas-etimologico.json', 'data/atlas-fontes.json', 'data/cartografia'):
            self.assertFalse((ROOT / old).exists(), old)

    def test_all_existing_public_resources_are_exact_byte_copies(self):
        self.assertEqual(len(self.resources), 22)
        self.assertEqual(len({entry['target'] for entry in self.resources}), 22)
        copies = {entry['target']: entry for entry in self.manifest['resource_copies']}
        outputs = {entry['path']: entry for entry in self.manifest['outputs']}
        self.assertEqual(set(copies), {entry['target'] for entry in self.resources})
        for entry in self.resources:
            source, target = entry['source'], entry['target']
            self.assertTrue(target.startswith('data/'))
            self.assertNotIn(target, CALCULATED_DATA)
            original = (ROOT / source).read_bytes()
            self.assertEqual((self.output / target).read_bytes(), original, target)
            digest = hashlib.sha256(original).hexdigest()
            self.assertEqual(copies[target]['source'], source)
            self.assertEqual(copies[target]['sha256'], digest)
            self.assertEqual(outputs[target]['sha256'], digest)
            self.assertEqual(outputs[target]['role'], 'copied_resource')
            self.assertEqual(copies[target]['verification'], 'exact_bytes; not_a_new_consultation')
        self.assertFalse(any('atlas' in path or path.startswith(('editorial/', 'documental/', 'arquivo/'))
                             for path in outputs))

    def test_source_only_build_resolves_historical_references_without_public_mirrors(self):
        root = self.source_project('source-only')
        audit_path = root / 'documental/gramatica-fontes.json'
        audit = json.loads(audit_path.read_text())
        old_reference = 'data/adendos/genesis-1-1-flexoes.json'
        audit['reused'].append(old_reference)
        audit_path.write_text(json.dumps(audit, ensure_ascii=False))
        self.assertFalse((root / 'data').exists())
        source_files = [path for path in root.rglob('*') if path.is_file()]
        before = self.snapshot(source_files)
        self.command('build', root, 'dist/result')
        self.assertFalse((root / 'data').exists(), 'build must not create root mirrors to read them back')
        self.assertEqual(self.snapshot(source_files), before)
        manifest = json.loads((root / 'dist/result/manifest.json').read_text())
        record = next(item for item in manifest['reference_checks'] if item['path'] == old_reference)
        self.assertEqual(record['resolved_source'], 'editorial/adendos/genesis-1-1-flexoes.json')
        self.assertEqual(record['verification'], 'existence_only; bytes_not_used_for_calculation')
        self.assertNotIn('sha256', record)
        for entry in self.resources:
            self.assertEqual((root / 'dist/result' / entry['target']).read_bytes(),
                             (root / entry['source']).read_bytes())

    def test_resource_bootstrap_does_not_hide_stale_calculated_outputs(self):
        root = self.source_project('bootstrap')
        (root / 'index.html').write_bytes(b'stale reader sentinel')
        (root / 'data').mkdir()
        calculated = root / 'data/gramatica-contagens.json'
        calculated.write_bytes(b'stale calculated sentinel')
        protected = [root / 'index.html', calculated]
        sources = [root / entry['source'] for entry in self.resources]
        before = self.snapshot(protected + sources)
        self.command('resources', root)
        self.assertEqual(self.snapshot(protected + sources), before)
        for entry in self.resources:
            self.assertEqual((root / entry['target']).read_bytes(), (root / entry['source']).read_bytes())
        self.command('sync-check', root, ok=False)

    def test_publication_without_distribution_cannot_authorize_root_sync(self):
        root = self.source_project('missing-distribution')
        config_path = root / 'editorial/projeto.json'
        config = json.loads(config_path.read_text())
        del config['distribution']
        config_path.write_text(json.dumps(config, ensure_ascii=False))
        result = self.command('sync', root, ok=False)
        self.assertIn(b'complete distribution configuration', result.stderr)
        self.assertTrue(result.stderr.decode('utf-8').startswith('Falha na construção Haskell: '))
        self.assertFalse((root / 'data').exists())
        self.assertFalse((root / 'index.html').exists())

    def test_canonical_source_layers_cover_configuration_readings_lessons_and_corpus(self):
        paths = ['editorial/projeto.json', 'editorial/livros.tsv', 'editorial/leituras.json',
                 'editorial/licoes/Genesis-1-1.json', 'editorial/licoes',
                 'corpus/vulgate/Genesis.txt', 'corpus/vulgate', 'assets/style.css']
        for index, relative in enumerate(paths):
            with self.subTest(source=relative):
                root = self.source_project('canonical-source-' + str(index))
                source = root / relative
                (root / 'data').mkdir()
                mirror = root / 'data/stale-input'
                source.rename(mirror)
                source.symlink_to(mirror, target_is_directory=mirror.is_dir())
                result = self.command('build', root, 'dist/result', ok=False)
                self.assertIn(b'source layer', result.stderr)
                self.assertEqual(list((root / 'data').iterdir()), [mirror])
                self.assertFalse((root / 'dist/result').exists())

    def test_public_mirror_alias_cannot_become_a_source_before_first_write(self):
        root = self.source_project('aliased-source')
        source = root / 'documental/gramatica-fontes.json'
        (root / 'data').mkdir()
        mirror = root / 'data/stale-mirror.json'
        source.rename(mirror)
        source.symlink_to(mirror)
        result = self.command('resources', root, ok=False)
        self.assertIn(b'alias', result.stderr)
        self.assertEqual(list((root / 'data').iterdir()), [mirror])
        self.assertFalse((root / 'index.html').exists())


if __name__ == '__main__':
    unittest.main()
