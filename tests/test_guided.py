"""Ocorrências editoriais, funções contextuais e limites do protótipo guiado."""
import copy
import json
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from site_adapter import corpus, lessons
from build_adapter import build_indexes
from estudo_guiado import build_guided, ROLES


class GuidedTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.library,cls.catalog,_=corpus()
        build_indexes(cls.library,cls.catalog,ROOT)
        cls.prepared=lessons()
        cls.data=build_guided(cls.library,cls.catalog,cls.prepared,ROOT)

    def test_examples_are_exact_contextual_occurrences(self):
        examples=[example for unit in self.data['units'].values() for example in unit['examples']]
        self.assertEqual(len(self.data['units']),13)
        self.assertEqual(len(examples),42)
        self.assertEqual(len({e['position'] for e in examples}),42)
        self.assertEqual({e['position'] for e in examples if e['position']<=7},set(range(1,8)))
        for unit in self.data['units'].values():
            self.assertEqual([e['position'] for e in unit['examples']],sorted(e['position'] for e in unit['examples']))
            for example in unit['examples']:
                book,chapter,verse,word=example['at']
                row=next(row for row in self.library[book][str(chapter)] if row['verse']==verse)
                self.assertEqual(example['surface'],row['text'].split()[word-1])
                start,end=example['span']
                self.assertEqual(example['excerpt'],row['text'].split()[start-1:end])
                self.assertEqual(example['excerpt'][example['offset']],example['surface'])
                self.assertEqual(example['position'],row['word_start']+word-1)

    def test_function_not_ending_and_same_spelling_can_change_role(self):
        terra=self.data['units']['terra']['examples']
        self.assertEqual([(e['surface'],e['role']) for e in terra[:2]],[('terram.','affected'),('Terra','described')])
        self.assertEqual([e['position'] for e in terra[:2]],[7,8])
        caelum=self.data['units']['caelum']['examples']
        self.assertEqual(caelum[2]['surface'],'cæli,')
        self.assertEqual(caelum[3]['surface'],'cæli')
        self.assertNotEqual(caelum[2]['pattern'],caelum[3]['pattern'])
        self.assertNotEqual(caelum[2]['role'],caelum[3]['role'])
        self.assertEqual(self.data['units']['in']['kind'],'preposition')
        self.assertEqual(self.data['units']['et']['kind'],'invariable')
        for symbol,label in ROLES.values():
            self.assertTrue(symbol and label)
            self.assertNotRegex(label.lower(),r'dativo|ablativo|vocativo|nominativo|acusativo|genitivo')

    def test_each_prepared_verse_has_comprehension_checkpoint(self):
        self.assertEqual(set(self.data['stages']),set(self.prepared))
        self.assertEqual(len(self.data['stages']),7)
        for stage in self.data['stages'].values():
            self.assertIn(stage['answer'],range(len(stage['options'])))
            self.assertTrue(stage['explanation'])

    def test_rejects_invalid_span_roles_duplicates_answers_and_missing_stages(self):
        original=json.loads((ROOT/'arquivo/jornada/estudo-guiado.json').read_text())
        variants=[]
        wrong=copy.deepcopy(original);wrong['units'][0]['examples'][0]['span']=[2,2];variants.append(wrong)
        wrong=copy.deepcopy(original);wrong['roles']['Genesis:1:1:1']='unknown';variants.append(wrong)
        wrong=copy.deepcopy(original);wrong['units'][0]['examples'].append(copy.deepcopy(wrong['units'][0]['examples'][0]));variants.append(wrong)
        wrong=copy.deepcopy(original);wrong['units'][0]['examples'][0]['question']['answer']=999;variants.append(wrong)
        wrong=copy.deepcopy(original);del wrong['stages']['Genesis:1:1'];variants.append(wrong)
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);(root/'arquivo/jornada').mkdir(parents=True)
            for source in variants:
                with self.subTest(source=variants.index(source)):
                    (root/'arquivo/jornada/estudo-guiado.json').write_text(json.dumps(source))
                    with self.assertRaises(ValueError):
                        build_guided(self.library,self.catalog,self.prepared,root)

    def test_rejects_wrong_surface_or_contextual_lemma(self):
        original=json.loads((ROOT/'arquivo/jornada/estudo-guiado.json').read_text())
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);(root/'arquivo/jornada').mkdir(parents=True)
            wrong=copy.deepcopy(original)
            wrong['units'][0]['examples'][0]['surface']='in'
            (root/'arquivo/jornada/estudo-guiado.json').write_text(json.dumps(wrong))
            with self.assertRaisesRegex(ValueError,'não corresponde'):
                build_guided(self.library,self.catalog,self.prepared,root)
            wrong=copy.deepcopy(original)
            wrong['units'][0]['lemma']='facio'
            (root/'arquivo/jornada/estudo-guiado.json').write_text(json.dumps(wrong))
            with self.assertRaisesRegex(ValueError,'contradiz'):
                build_guided(self.library,self.catalog,self.prepared,root)


if __name__=='__main__':unittest.main()
