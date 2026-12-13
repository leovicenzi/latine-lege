"""Independent executable/boundary checks; never a documentary content generator."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class DocumentaryBuildTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        configured = os.environ.get('LATINE_LEGE_CORE')
        if configured:
            cls.binary = str(Path(configured).resolve())
        else:
            subprocess.run(['sh', str(ROOT / 'scripts/nucleo_haskell.sh'), 'compile'],
                           check=True, cwd=ROOT)
            cls.binary = str(ROOT / 'core/dist-build/latine-lege-core')

    def invoke(self, *args, check=True):
        return subprocess.run([self.binary, *map(str, args)], capture_output=True,
                              env={**os.environ, 'PATH': '', 'LC_ALL': 'C'},
                              check=check)

    def test_real_dataset_without_path_and_without_input_mutation(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / 'document.json'
            shutil.copyfile(ROOT / 'documental/etymology/genesis-1-1.json', source)
            before = source.read_bytes(), source.stat().st_mtime_ns
            summary = json.loads(self.invoke('summary', source).stdout)
            self.assertEqual(summary['entityCounts']['dossiers'], 7)
            self.assertEqual(summary['entityCounts']['occurrences'], 27)
            self.assertEqual(summary['entityCounts']['datings'], 0)
            for axis in ('witness', 'work', 'reported'):
                response = json.loads(self.invoke('earliest', source, 'la-principium',
                                                 '--axis', axis).stdout)
                self.assertEqual(response['axis'], axis)
                self.assertEqual(response['directOccurrences']['frontier'], [])
            exported = self.invoke('export', source).stdout
            self.assertEqual(json.loads(exported), json.loads(before[0]))
            self.assertEqual((source.read_bytes(), source.stat().st_mtime_ns), before)
            self.assertEqual(sorted(p.name for p in Path(directory).iterdir()), ['document.json'])

    def test_invalid_utf8_and_duplicate_decoded_keys_have_no_json_stdout(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / 'invalid.json'
            for content in (b'{"a":1,"\\u0061":2}', b'{"a":"\xff"}',
                            b'{"a":"\\ud800"}', b'{}{}'):
                source.write_bytes(content)
                response = self.invoke('validate', source, check=False)
                self.assertNotEqual(response.returncode, 0)
                self.assertEqual(response.stdout, b'')
                self.assertTrue(response.stderr)

    def test_components_share_one_parser_without_aeson_imports(self):
        for layer in ('src', 'app', 'test', 'json-src', 'build-src'):
            for path in (ROOT / 'core' / layer).rglob('*.hs'):
                self.assertNotRegex(path.read_text(), r'import\s+(qualified\s+)?Data\.Aeson')
        cabal = (ROOT / 'core/latine-lege-core.cabal').read_text()
        self.assertNotIn('aeson', cabal.lower())
        self.assertIn('latine-lege-core:json', cabal)
        facade = (ROOT / 'core/build-src/LatineLege/Build/JSON.hs').read_text()
        self.assertIn('import LatineLege.JSON.Value', facade)
        self.assertNotIn('data Value', facade)
        primitives = (ROOT / 'core/src/LatineLege/JSON/Primitives.hs').read_text()
        self.assertIn('LatineLege.JSON.Value', primitives)
        documentary = (ROOT / 'core/src/LatineLege/JSON.hs').read_text()
        self.assertIn('LatineLege.Document.Codec', documentary)
        self.assertNotIn('schemaShape', primitives + documentary)

    def compile_probe(self, source):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'Probe.hs'
            path.write_text('module Probe where\n' + source)
            return subprocess.run([
                'ghc', '-fno-code', '-package-env', '-', '-hide-all-packages',
                '-no-user-package-db', '-package', 'base', '-package', 'text',
                '-package', 'bytestring', '-package', 'containers', '-package', 'time',
                '-i' + str(ROOT / 'core/src'), '-i' + str(ROOT / 'core/json-src'),
                '-outputdir', directory, str(path)], capture_output=True, text=True)

    def test_typed_references_cannot_be_coerced_or_assigned_across_entities(self):
        imports = 'import LatineLege.Types\nimport LatineLege.Document\n'
        good = self.compile_probe(imports + 'good :: SourceRecord -> Id Source\ngood = sourceId\n')
        self.assertEqual(good.returncode, 0, good.stderr)
        for body in ('wrong :: SourceRecord -> Id Witness\nwrong = sourceId\n',
                     'wrong :: Id Source -> Id Witness\nwrong = coerce\n'):
            failed = self.compile_probe(imports + 'import Data.Coerce (coerce)\n' + body)
            self.assertNotEqual(failed.returncode, 0)
            self.assertIn('Source', failed.stderr)
            self.assertIn('Witness', failed.stderr)
        update = self.compile_probe(imports +
            'wrong :: Id Source -> Id Source\n'
            'wrong value = value { idText = idText value }\n')
        self.assertNotEqual(update.returncode, 0)
        self.assertRegex(update.stderr, r'record (selector|field)')

    def test_unvalidated_typed_document_cannot_enter_queries(self):
        failed = self.compile_probe(
            'import LatineLege.Document\nimport LatineLege.Query\n'
            'import LatineLege.JSON (Value)\n'
            'wrong :: Document -> Either QueryError Value\nwrong doc = counts doc Nothing\n')
        self.assertNotEqual(failed.returncode, 0)
        self.assertIn('Dataset', failed.stderr)
        self.assertIn('Document', failed.stderr)
        imports = 'import LatineLege.Document\nimport LatineLege.Validation\n'
        read_only = self.compile_probe(imports +
            'readOnly :: Dataset -> Document\nreadOnly = datasetDocument\n')
        self.assertEqual(read_only.returncode, 0, read_only.stderr)
        update = self.compile_probe(imports +
            'forge :: Dataset -> Document -> Dataset\n'
            'forge d doc = d { datasetDocument = doc }\n')
        self.assertNotEqual(update.returncode, 0)
        self.assertRegex(update.stderr, r'record (selector|field)')
        coerce = self.compile_probe(imports + 'import Data.Coerce (coerce)\n' +
            'forge :: Document -> Dataset\nforge = coerce\n')
        self.assertNotEqual(coerce.returncode, 0)
        self.assertIn('Dataset', coerce.stderr)

    def test_domain_and_queries_do_not_store_or_reparse_json_payloads(self):
        domain = (ROOT / 'core/src/LatineLege/Document.hs').read_text()
        self.assertNotRegex(domain, r'import\s+(qualified\s+)?LatineLege\.JSON')
        for name in ('Validation.hs', 'Query.hs'):
            source = (ROOT / 'core/src/LatineLege' / name).read_text()
            code = '\n'.join(line.split('--', 1)[0] for line in source.splitlines())
            self.assertNotRegex(code, r'\b(field|textField|textList|records|parseDate)\b')
            self.assertIn('datasetDocument', source)


if __name__ == '__main__':
    unittest.main()
