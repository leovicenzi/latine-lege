#!/usr/bin/env python3
"""Valida o relatório offline sem rede nem dependências externas."""
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
import sys
import unittest
from urllib.parse import unquote, urlsplit

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
from construir import generate


def load(name):
    return json.loads((HERE / name).read_text(encoding='utf-8'))


class Document(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.ids, self.links, self.resources, self.quotes = [], [], [], []
        self.quote = None
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            self.ids.append(attrs['id'])
        if 'href' in attrs:
            self.links.append(attrs['href'])
            if tag == 'link':
                self.resources.append(attrs['href'])
        if 'src' in attrs:
            self.resources.append(attrs['src'])
        if tag == 'blockquote':
            self.quote = ''

    def handle_data(self, data):
        if self.quote is not None:
            self.quote += data

    def handle_endtag(self, tag):
        if tag == 'blockquote':
            self.quotes.append(self.quote.strip())
            self.quote = None


class ResearchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.text = (HERE / 'index.html').read_text(encoding='utf-8')
        cls.doc = Document(cls.text)
        cls.sources = load('fontes.json')['fontes']
        cls.consultations = load('consultas.json')['consultas']
        cls.audit = load('auditoria-corpus.json')
        raw = (ROOT / 'assets/indices-data.js').read_text(encoding='utf-8')
        cls.index = json.loads(raw[raw.index('{'):].strip().removesuffix(';'))

    def test_generated_html_is_current(self):
        self.assertEqual(self.text, generate())
        self.assertNotIn('<!-- BIBLIOGRAFIA -->', self.text)

    def test_ids_and_internal_links(self):
        self.assertEqual(len(self.doc.ids), len(set(self.doc.ids)))
        for href in self.doc.links:
            if href.startswith('#'):
                self.assertIn(href[1:], self.doc.ids, href)
            elif not urlsplit(href).scheme:
                path = (HERE / unquote(urlsplit(href).path)).resolve()
                self.assertTrue(path.is_file(), href)
                self.assertTrue(path.is_relative_to(ROOT), href)

    def test_bibliography_and_consultations(self):
        self.assertEqual(len(self.sources), 39)
        self.assertEqual(len(self.consultations), 90)
        ids = {s['id'] for s in self.sources}
        self.assertEqual(ids, {f'S{i:02}' for i in range(1, 40)})
        self.assertEqual(ids, set(re.findall(r'href="#(S\d+)"', self.text)))
        allowed_urls = set()
        for source in self.sources:
            self.assertTrue(source['escopo_consultado'])
            self.assertTrue(source['limite'])
            for doc in source['documentos']:
                self.assertEqual(doc['status'], 200)
                self.assertRegex(doc['sha256'], r'^[0-9a-f]{64}$')
                allowed_urls.add(doc['url'])
        for href in self.doc.links:
            if urlsplit(href).scheme:
                self.assertIn(href, allowed_urls)
        discarded = [d for d in self.consultations if d['uso'].startswith('descartado:')]
        self.assertEqual({d['key'] for d in discarded}, {'antonyms', 'align_bible', 'biblealignment'})
        cited_keys = {d['key'] for s in self.sources for d in s['documentos']}
        self.assertFalse(cited_keys & {d['key'] for d in discarded})

    def test_offline_and_no_persistence(self):
        self.assertEqual(self.doc.resources, [])
        scripts = re.findall(r'<script>(.*?)</script>', self.text, flags=re.S)
        self.assertEqual(len(scripts), 1)
        for forbidden in ['fetch(', 'XMLHttpRequest', 'WebSocket', 'localStorage', 'sessionStorage', 'indexedDB', 'document.cookie', 'eval(']:
            self.assertNotIn(forbidden, scripts[0])
        self.assertNotRegex(self.text, r'@import|url\(\s*[\'"]?https?://')
        self.assertIn('<html lang="pt-BR">', self.text)
        self.assertIn('<noscript>', self.text)

    def test_snapshot_counts_and_hash(self):
        for key, value in self.audit['summary'].items():
            self.assertEqual(value, self.index['summary'][key], key)
        digest = hashlib.sha256((ROOT / 'assets/indices-data.js').read_bytes()).hexdigest()
        self.assertEqual(digest, self.audit['index_data_sha256'])
        for number in ['612.431', '51.272', '46.259', '24.942', '46.246', '14.113']:
            self.assertIn(number, self.text)

    def test_exact_quotes_positions_and_links(self):
        quotes = {c['citacao'] for c in self.audit['exemplos']}
        self.assertTrue(self.doc.quotes)
        for quote in self.doc.quotes:
            self.assertIn(quote, quotes)
        for case in self.audit['exemplos']:
            path = ROOT / case['arquivo']
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), case['arquivo_sha256'])
            lines = [line.split('\t', 2) for line in path.read_text(encoding='utf-8').splitlines()]
            quote = next(row[2] for row in lines if row[:2] == [str(case['capitulo']), str(case['versiculo'])])
            self.assertEqual(quote, case['citacao'])
            form = self.index['forms'][case['indice_1'] - 1]
            self.assertEqual(form[0], case['palavra'])
            self.assertIn(case['posicao_global'], form[2])
            loc = next(l for l in reversed(self.index['locations']) if l[0] <= case['posicao_global'])
            self.assertEqual(case['posicao_global'] - loc[0] + 1, case['numero_palavra'])
            self.assertEqual(loc[2:4], [case['capitulo'], case['versiculo']])
        # Every reader link in the report must match one of the audited exact targets.
        targets = {c['link_leitor'] for c in self.audit['exemplos']}
        for href in self.doc.links:
            if href.startswith('../../index.html#'):
                self.assertIn(href, targets)

    def test_static_memory_example(self):
        n = self.audit['summary']['tokens']
        self.assertEqual(n * (n - 1) // 2, 187535558665)
        self.assertIn('187.535.558.665', self.text)
        self.assertAlmostEqual(n * 768 * 4 / 2**30, 1.75, places=2)
        self.assertAlmostEqual(n * n * 4 / 2**40, 1.36, places=2)
        self.assertAlmostEqual(n * 32 * 8 / 2**20, 149.52, places=2)

    def test_standard_project_is_unchanged_from_research_base(self):
        diff = subprocess.run(['git', 'diff', '--name-only', self.audit['base_commit'], '--', '.'], cwd=ROOT, check=True, capture_output=True, text=True)
        for path in diff.stdout.splitlines():
            self.assertTrue(path.startswith('pesquisa/indice-2-semantico/'), path)


if __name__ == '__main__':
    unittest.main(verbosity=2)
