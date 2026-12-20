"""Conteúdo, corpus e construção offline. Não certifica a análise linguística."""
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
import subprocess
import unittest
from urllib.parse import urlsplit, parse_qs

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import site_adapter as construir
from text_oracle import read_verse


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.stack, self.ids, self.duplicates, self.links, self.resources = [], {}, [], [], []
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        node = {'tag':tag, 'attrs':attrs, 'text':'', 'children':[]}
        if self.stack:
            self.stack[-1]['children'].append(node)
        if 'id' in attrs:
            if attrs['id'] in self.ids:
                self.duplicates.append(attrs['id'])
            self.ids[attrs['id']] = node
        if tag == 'a':
            self.links.append(attrs.get('href', ''))
        if tag in ('script','link','img','iframe'):
            self.resources.append(attrs.get('src') or attrs.get('href'))
        if tag not in ('meta','link','br','hr','img','input','source','wbr'):
            self.stack.append(node)

    def handle_endtag(self, tag):
        if self.stack and self.stack[-1]['tag'] == tag:
            self.stack.pop()

    def handle_data(self, data):
        for node in self.stack:
            node['text'] += data


class ContentTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = (ROOT / 'index.html').read_text()
        cls.page = Page(cls.html)
        cls.boot = json.loads(cls.page.ids['bootstrap']['text'])
        cls.lessons = construir.lessons()
        cls.generated = construir.generate()
        cls.fallback = Page((ROOT / 'licoes.html').read_text())

    def test_exact_corpus_and_word_alignment(self):
        annotations = json.loads((ROOT / 'editorial/leituras.json').read_text())['verses']
        self.assertEqual(len(self.lessons), 7)
        for reading in annotations:
            key = f"{reading['book']}:{reading['chapter']}:{reading['verse']}"
            text = read_verse(ROOT, reading)
            self.assertEqual([w['surface'] for w in self.lessons[key]['words']], text.split())
            node = self.fallback.ids[key.replace(':','-')]
            quote = next(n for n in node['children'] if n['tag'] == 'blockquote')
            self.assertEqual(quote['text'], text)
        self.assertEqual(sum(len(l['words']) for l in self.lessons.values()), 91)

    def test_reference_quotes_preserved(self):
        expected = [
            'No principio criou Deus o céu e a terra.',
            'A terra, porém, estava informe e vazia, e as trevas cobriam a face do abismo, e o Espírito de Deus movia-Se sobre as águas.',
            'E Deus disse: Exista a luz. E a luz existiu.',
            'E Deus viu que a luz era boa, e separou a luz das trevas.',
            'Chamou à luz dia. e às trevas noite. E fez-se tarde e manhã, (e foi) o primeiro dia.',
            'Disse também Deus: Faça-se o firmamento no meio das águas, e separe umas águas das outras águas.',
            'E fez Deus o firmamento, e separou as águas que estavam por baixo, das águas que estavam por cima do firmamento. E assim se fez.',
        ]
        for verse, text in enumerate(expected, 1):
            self.assertEqual(self.lessons[f'Genesis:1:{verse}']['translation'], text)
        self.assertFalse((ROOT / 'corpus/matos-soares').exists())

    def test_original_reviews_and_notes_preserved(self):
        reviews = [q for lesson in self.lessons.values() for q in lesson['reviews']]
        self.assertEqual(len(reviews), 23)
        self.assertEqual(len({q['id'] for q in reviews}), 23)
        self.assertEqual({f'gn-1-7-q{n}' for n in range(20,24)}, {q['id'] for q in self.lessons['Genesis:1:7']['reviews']})
        self.assertIn('gn-1-1-q1', {q['id'] for q in reviews})
        self.assertIn('gn-1-5-q16', {q['id'] for q in reviews})
        for lesson in self.lessons.values():
            self.assertTrue(lesson['notes_html'])
            for fragment in lesson['notes_html']:
                self.assertTrue(fragment.startswith(('<details', '<p')))
        self.assertNotIn(' open', (ROOT / 'licoes.html').read_text())

    def test_corpus_integrity(self):
        manifest = json.loads((ROOT / 'docs/corpus-manifest.json').read_text())
        self.assertEqual(len(manifest['files']), 73)
        self.assertEqual({p.relative_to(ROOT).as_posix() for p in ROOT.glob('corpus/*/*.txt')}, {f['path'] for f in manifest['files']})
        for entry in manifest['files']:
            data = (ROOT / entry['path']).read_bytes()
            self.assertEqual((len(data), hashlib.sha256(data).hexdigest()), (entry['bytes'], entry['sha256']))

    def test_generated_files_current(self):
        for path, text in self.generated.items():
            with self.subTest(path=path):
                self.assertEqual(path.read_text(), text)
        self.assertEqual(self.boot['report'], json.loads((ROOT / 'data/repeticoes.json').read_text()))

    def test_all_books_available_without_server(self):
        catalog = self.boot['catalog']
        self.assertEqual(len(catalog), 73)
        self.assertEqual(catalog[0]['id'], 'Genesis')
        self.assertEqual(catalog[-1]['id'], 'Apocalypsis')
        for meta in catalog:
            data = (ROOT / meta['file']).read_text()
            chapters = json.loads(data.split('] = ', 1)[1].removesuffix(';\n'))
            self.assertEqual(sorted(chapters, key=int), meta['chapters'])
            self.assertEqual({k:len(v) for k,v in chapters.items()}, meta['verse_counts'])
            regenerated = [f'{c}\t{v["verse"]}\t{v["text"]}' for c in meta['chapters'] for v in chapters[c]]
            original = [line for line in (ROOT / 'corpus/vulgate' / (meta['id'] + '.txt')).read_text().splitlines() if line.strip()]
            self.assertEqual(regenerated, original)
        global_data = (ROOT / 'assets/corpus-frequency.js').read_text()
        frequency = json.loads(global_data.removeprefix('window.LatineLegeCorpusFrequency = ').removesuffix(';\n'))
        self.assertEqual(frequency['books'], 73)
        self.assertEqual(sum(n for _,n in frequency['forms']), frequency['tokens'])
        self.assertEqual(dict(frequency['forms'])['et'], 51038)

    def test_builder_check_does_not_write(self):
        before = {p:p.stat().st_mtime_ns for p in self.generated}
        result = subprocess.run([sys.executable, str(ROOT / 'scripts/construir.py'), '--check'], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(before, {p:p.stat().st_mtime_ns for p in self.generated})

    def test_html_and_offline_resources(self):
        self.assertFalse(self.page.stack)
        self.assertFalse(self.page.duplicates)
        self.assertFalse(self.fallback.duplicates)
        for page in (self.page, self.fallback):
            for resource in page.resources:
                if resource:
                    self.assertFalse(resource.startswith(('http:', 'https:', '//')))
                    self.assertTrue((ROOT / urlsplit(resource).path).is_file(), resource)
            for link in page.links:
                if link.startswith('#'):
                    self.assertIn(link[1:], page.ids)
                elif link and not link.startswith(('http:', 'https:')):
                    self.assertTrue((ROOT / urlsplit(link).path).is_file(), link)
        self.assertNotIn('Texto, autoria e limites', self.html)
        self.assertEqual(self.page.ids['frequency-scope']['tag'], 'select')
        self.assertIn('licoes.html', self.html)

    def test_asset_urls_are_versioned_by_content(self):
        for page in (self.page, self.fallback):
            for resource in filter(None, page.resources):
                url = urlsplit(resource)
                digest = hashlib.sha256((ROOT / url.path).read_bytes()).hexdigest()
                self.assertEqual(parse_qs(url.query), {'v':[digest]}, resource)
        source = urlsplit(self.boot['indexes']['src'])
        self.assertEqual(source.path, 'assets/indices-data.js')
        self.assertEqual(parse_qs(source.query), {'v':[hashlib.sha256((ROOT / source.path).read_bytes()).hexdigest()]})
        self.assertEqual(self.boot['indexes']['schema_version'],2)

    def test_theme_and_four_views(self):
        self.assertIn('prefers-color-scheme:dark', (ROOT / 'assets/style.css').read_text())
        for name in ('reader','review','explore','statistics'):
            self.assertEqual(self.page.ids['view-'+name]['attrs']['role'], 'tabpanel')
        self.assertNotIn('hidden', self.page.ids['view-reader']['attrs'])
        self.assertIn('hidden', self.page.ids['view-review']['attrs'])
        self.assertIn('hidden', self.page.ids['view-explore']['attrs'])
        self.assertIn('hidden', self.page.ids['view-statistics']['attrs'])
        options = [n for n in self.page.ids['theme-select']['children'] if n['tag'] == 'option']
        self.assertEqual([n['attrs']['value'] for n in options], ['system','light','dark'])
        self.assertIn('selected', options[0]['attrs'])

    def test_skills(self):
        paths = list(ROOT.glob('.pi/skills/*/SKILL.md'))
        names = {path.parent.name for path in paths}
        self.assertTrue({
            'etimologia-latim-contextual', 'familias-etimologicas-versiculo',
            'licao-contextual', 'traducao-isotopica',
        }.issubset(names))
        family = ROOT / '.pi/skills/familias-etimologicas-versiculo/references'
        for reference in ('protocolo.md', 'inanis.md'):
            self.assertTrue((family / reference).is_file())
        for path in paths:
            text = path.read_text()
            self.assertTrue(text.startswith('---\n'))
            self.assertRegex(text, rf'(?m)^name: {re.escape(path.parent.name)}$')
            self.assertRegex(text, r'(?m)^description: .+$')


if __name__ == '__main__':
    unittest.main()
