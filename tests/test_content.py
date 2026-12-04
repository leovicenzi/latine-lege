"""Verificações offline; não substituem revisão linguística ou visual."""
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.ids = {}
        self.duplicate_ids = []
        self.tokens = []
        self.links = []
        self.resources = []
        self.reviews = []
        self.lang = None
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        node = {'tag': tag, 'attrs': attrs, 'text': '', 'children': []}
        if self.stack:
            self.stack[-1]['children'].append(node)
        if tag == 'html':
            self.lang = attrs.get('lang')
        if 'id' in attrs:
            if attrs['id'] in self.ids:
                self.duplicate_ids.append(attrs['id'])
            self.ids[attrs['id']] = node
        if 'data-latin' in attrs:
            self.tokens.append(node)
        if tag == 'a':
            self.links.append(attrs.get('href', ''))
        if tag in ('script', 'img', 'iframe', 'audio', 'video', 'source', 'link'):
            self.resources.append(attrs.get('src') or attrs.get('href'))
        if tag == 'details' and 'review' in attrs.get('class', '').split():
            self.reviews.append(node)
        if tag not in ('meta', 'link', 'br', 'hr', 'img', 'input', 'source', 'wbr'):
            self.stack.append(node)

    def handle_endtag(self, tag):
        if self.stack and self.stack[-1]['tag'] == tag:
            self.stack.pop()

    def handle_data(self, data):
        for node in self.stack:
            node['text'] += data


def verse(path, chapter=1, number=1):
    for line in path.read_text().splitlines():
        c, v, text = line.split('\t', 2)
        if (int(c), int(v)) == (chapter, number):
            return text
    raise AssertionError(f'Versículo ausente: {path} {chapter}:{number}')


class ContentTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = (ROOT / 'index.html').read_text()
        cls.page = Page(cls.html)

    def test_exact_quotes(self):
        self.assertEqual(self.page.ids['latin-verse']['text'], verse(ROOT / 'corpus/vulgate/Genesis.txt'))
        # Breve citação de Gn 1,1 conferida no corpus local antes de sua exclusão da publicação.
        self.assertEqual(self.page.ids['portuguese-verse']['text'],
                         'No principio criou Deus o céu e a terra.')
        self.assertEqual(self.page.ids['latin-verse-2']['text'], verse(ROOT / 'corpus/vulgate/Genesis.txt', number=2))
        self.assertEqual(self.page.ids['portuguese-verse-2']['text'],
                         'A terra, porém, estava informe e vazia, e as trevas cobriam a face do abismo, e o Espírito de Deus movia-Se sobre as águas.')
        self.assertEqual(self.page.ids['latin-verse-3']['text'], verse(ROOT / 'corpus/vulgate/Genesis.txt', number=3))
        self.assertEqual(self.page.ids['portuguese-verse-3']['text'],
                         'E Deus disse: Exista a luz. E a luz existiu.')
        self.assertEqual(self.page.ids['latin-verse-4']['text'], verse(ROOT / 'corpus/vulgate/Genesis.txt', number=4))
        self.assertEqual(self.page.ids['portuguese-verse-4']['text'],
                         'E Deus viu que a luz era boa, e separou a luz das trevas.')
        self.assertEqual(self.page.ids['latin-verse-5']['text'], verse(ROOT / 'corpus/vulgate/Genesis.txt', number=5))
        self.assertEqual(self.page.ids['portuguese-verse-5']['text'],
                         'Chamou à luz dia. e às trevas noite. E fez-se tarde e manhã, (e foi) o primeiro dia.')

    def test_word_alignment(self):
        readings = json.loads((ROOT / 'data/leituras.json').read_text())
        def tokens_within(node):
            if 'data-latin' in node['attrs']:
                yield node['text']
            for child in node['children']:
                yield from tokens_within(child)
        for reading in readings['verses']:
            container = self.page.ids[reading['token_container']]
            latin = verse(ROOT / 'corpus/vulgate/Genesis.txt', reading['chapter'], reading['verse'])
            self.assertEqual(list(tokens_within(container)), latin.split())
        self.assertEqual(len(self.page.tokens), 58)
        self.assertTrue(all(n['attrs'].get('lang') == 'la' for n in self.page.tokens))

    def test_corpus_integrity(self):
        manifest = json.loads((ROOT / 'docs/corpus-manifest.json').read_text())
        self.assertEqual(len(manifest['files']), 73)
        self.assertEqual({p.relative_to(ROOT).as_posix() for p in ROOT.glob('corpus/*/*.txt')},
                         {entry['path'] for entry in manifest['files']})
        for entry in manifest['files']:
            with self.subTest(path=entry['path']):
                data = (ROOT / entry['path']).read_bytes()
                self.assertEqual(len(data), entry['bytes'])
                self.assertEqual(hashlib.sha256(data).hexdigest(), entry['sha256'])
        latin = {p.name for p in ROOT.glob('corpus/vulgate/*.txt')}
        self.assertEqual(len(latin), 73)
        self.assertFalse((ROOT / 'corpus/matos-soares').exists())

    def test_review_initially_hidden(self):
        self.assertEqual(len(self.page.reviews), 16)
        self.assertTrue(all('open' not in node['attrs'] for node in self.page.reviews))
        for node in self.page.reviews:
            self.assertEqual(node['children'][0]['tag'], 'summary')
            self.assertTrue(any(child['attrs'].get('class') == 'answer' for child in node['children']))
            self.assertGreater(len(node['text'].strip()), 30)
        self.assertNotIn('open', self.page.ids['matos-soares']['attrs'])
        self.assertNotIn('open', self.page.ids['matos-soares-2']['attrs'])
        self.assertNotIn('open', self.page.ids['matos-soares-3']['attrs'])
        self.assertNotIn('open', self.page.ids['matos-soares-4']['attrs'])
        self.assertNotIn('open', self.page.ids['matos-soares-5']['attrs'])
        self.assertIn('detail.open = false', self.html)
        self.assertEqual(self.page.ids['reset-review']['tag'], 'button')
        self.assertEqual(self.page.ids['review-status']['attrs']['role'], 'status')

    def test_local_links_and_offline_resources(self):
        self.assertTrue(all(not resource for resource in self.page.resources))
        self.assertNotRegex(self.html, r'@import|fetch\(|https?://[^\s"\']+\.(?:js|css)')
        for link in self.page.links:
            if link.startswith('#'):
                self.assertIn(link[1:], self.page.ids)
                continue
            if not link or link.startswith(('https://', 'http://')):
                continue
            self.assertTrue((ROOT / link.split('#')[0]).is_file(), link)

    def test_publication_scope(self):
        self.assertNotIn('Texto, autoria e limites', self.html)
        self.assertNotIn('sources-title', self.page.ids)
        self.assertNotIn('corpus/matos-soares/', self.html)

    def test_html_basics(self):
        self.assertEqual(self.page.lang, 'pt-BR')
        self.assertFalse(self.page.duplicate_ids)
        self.assertEqual(self.page.stack, [])
        self.assertIn('name="viewport"', self.html)
        self.assertNotIn('<script src=', self.html)

    def test_theme_defaults_to_system(self):
        select = self.page.ids['theme-select']
        options = [node for node in select['children'] if node['tag'] == 'option']
        self.assertEqual([n['attrs']['value'] for n in options], ['system', 'light', 'dark'])
        self.assertIn('selected', options[0]['attrs'])
        self.assertIn('@media (prefers-color-scheme: dark)', self.html)
        self.assertIn(':root:not([data-theme])', self.html)
        self.assertIn(':root[data-theme="dark"]', self.html)
        self.assertIn("localStorage.removeItem('latine-lege-theme')", self.html)

    def test_skills(self):
        skills = list(ROOT.glob('.pi/skills/*/SKILL.md'))
        self.assertEqual(len(skills), 3)
        for skill in skills:
            text = skill.read_text()
            self.assertTrue(text.startswith('---\n'))
            self.assertRegex(text, rf'(?m)^name: {re.escape(skill.parent.name)}$')
            self.assertRegex(text, r'(?m)^description: .+$')
            for relative in re.findall(r'`(references/[^`]+\.md)`', text):
                self.assertTrue((skill.parent / relative).is_file(), relative)


if __name__ == '__main__':
    unittest.main()
