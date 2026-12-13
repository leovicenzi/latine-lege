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
            shutil.copyfile(ROOT / 'data/etymology/genesis-1-1.json', source)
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
        documentary = (ROOT / 'core/src/LatineLege/JSON.hs').read_text()
        self.assertIn('LatineLege.JSON.Value', documentary)


if __name__ == '__main__':
    unittest.main()
