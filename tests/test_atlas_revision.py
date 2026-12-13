"""Retirada e auditoria do protótipo, não validação de uma nova cronologia."""
import ast
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import textwrap
import unittest

ROOT = Path(__file__).resolve().parents[1]
REVIEW = ROOT / 'pesquisa/atlas-revisao'
spec = importlib.util.spec_from_file_location('atlas_review_inventory', REVIEW / 'auditar.py')
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


class AtlasRevisionTests(unittest.TestCase):
    def test_inventory_is_current_and_preserves_original_records(self):
        actual = audit.inventory()
        self.assertEqual(json.loads((REVIEW / 'auditoria-metadados.json').read_text()), actual)
        self.assertEqual(actual['input_sha256'], hashlib.sha256((ROOT / 'arquivo/atlas/atlas-etimologico.json').read_bytes()).hexdigest())
        self.assertEqual(actual['summary']['lexical_records'], 33)
        self.assertEqual(actual['summary']['lexical_categories'], {
            'comparacao_moderna': 16,
            'marco_editorial_biblico': 4,
            'ano_representativo_de_periodo': 7,
            'atestacao_reportada_por_dicionario': 5,
            'data_reportada_com_marca_de_edicao': 1,
        })
        self.assertEqual(actual['summary']['lexical_relations'], 29)
        self.assertEqual(actual['summary']['history_records'], 5)
        self.assertEqual(actual['status'], 'prototipo_retirado_nao_migrado')

    def test_no_reader_link_or_main_generation(self):
        for name in ['index.html', 'templates/index.html']:
            self.assertNotIn('atlas/index.html', (ROOT / name).read_text())
        tree = ast.parse((ROOT / 'scripts/construir.py').read_text())
        self.assertFalse(any(isinstance(n, ast.ImportFrom) and n.module == 'atlas' for n in ast.walk(tree)))

    def test_pages_excludes_page_assets_and_raw_atlas_data(self):
        workflow = (ROOT / '.github/workflows/pages.yml').read_text()
        block = re.search(r"python3 - <<'PY'\n(.*?)\n          PY", workflow, re.S).group(1)
        tree = ast.parse(textwrap.dedent(block))
        exclude = next(n for n in tree.body if isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id == 'excluded' for t in n.targets))
        excluded = ast.literal_eval(exclude.value)
        self.assertTrue({'atlas.css', 'atlas.js'} <= set(excluded['assets']))
        loop = next(n for n in tree.body if isinstance(n, ast.For) and isinstance(n.target, ast.Name) and n.target.id == 'name')
        copied = set(ast.literal_eval(loop.iter))
        self.assertTrue({'atlas', 'arquivo', 'documental', 'editorial', 'core', 'data'}.isdisjoint(copied))
        resources = json.loads((ROOT / 'editorial/distribuicao.json').read_text())['resources']
        self.assertFalse(any('atlas' in row['target'] or 'cartografia' in row['target'] for row in resources))
        self.assertIn('allowed |= resource_routes', block)
        self.assertIn('relative in allowed', block)
        self.assertNotIn('node tests/atlas-browser.cjs', workflow)

    def test_secondary_news_and_modern_comparison_are_not_origins(self):
        data = json.loads((REVIEW / 'exemplos-parciais.json').read_text())
        water = data['cases'][0]
        self.assertNotIn('year', water['lexeme'])
        self.assertNotIn('birthYear', water['lexeme'])
        self.assertIsNone(water['modern_comparison']['historical_onset'])
        self.assertEqual(water['secondary_report']['date_role'], 'unresolved')
        self.assertFalse(water['secondary_report']['primary_checked'])
        self.assertIsNone(water['secondary_report']['reported_witness'])
        consultations = json.loads((REVIEW / 'consultas.json').read_text())
        self.assertEqual(consultations['new_philological_http_requests'], 0)
        self.assertEqual(len(consultations['cache_rereadings']), 2)


if __name__ == '__main__': unittest.main()
