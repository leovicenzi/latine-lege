"""Test-only JSON adapters for Haskell reader/library diagnostics.

No rendering, morphological calculation, chronology or validation duplicated.
Production builds do not import Python; legacy fixture assertions stay active.
"""
from functools import lru_cache
import json
from pathlib import Path
import shutil
from build_adapter import ROOT, bundle, corpus, invoke


def _publication(root=ROOT):
    value = bundle(root)['publication']
    if value is None:
        raise ValueError('Projeto parcial: sem composição do leitor/bibliotecas')
    return value


def lessons(root=ROOT):
    return _publication(root)['lessons']


@lru_cache(maxsize=4)
def generate(root=ROOT):
    return {Path(root) / path: text for path, text in invoke('artifacts', Path(root).resolve()).items()}


def document_path(root, name):
    namespace = 'documental' if name.endswith(('-fontes', '-consultas')) else 'editorial'
    return Path(root) / namespace / 'adendos' / (name + '.json')


def copy_documents(root, pattern='*.json'):
    for namespace in ('editorial', 'documental'):
        target = Path(root) / namespace / 'adendos'
        target.mkdir(parents=True, exist_ok=True)
        for path in (ROOT / namespace / 'adendos').glob(pattern):
            shutil.copyfile(path, target / path.name)


def _read(root, name):
    return json.loads(document_path(root, name).read_text())


def _documents(root, names):
    return [_read(root, name) for name in names]


def load_library(root, verse, matos, slug='genesis-1-1'):
    if slug not in ('genesis-1-1', 'genesis-1-2', 'genesis-1-3'):
        raise ValueError('Biblioteca desconhecida')
    if Path(root).resolve() == ROOT:
        result = _publication()['libraries'][slug]
        data = result['data']
        quote = next(row['quote'] for row in data['editions'] if row['id'] == 'matos')
        if data['verse'] == verse and quote == matos:
            return data, result['audit']
    expansion = _documents(root, ['genesis-1-1-medieval', 'genesis-1-1-medieval-fontes',
                                 'genesis-1-1-medieval-consultas']) if slug == 'genesis-1-1' else None
    result = invoke('library', value=dict(slug=slug, verse=verse, matos=matos,
                    data=_read(root, slug), audit=_read(root, slug+'-consultas'), expansion=expansion))
    return result['data'], result['audit']


def library_outputs(root, verse, matos, slug='genesis-1-1', flexions=None):
    load_library(root, verse, matos, slug)
    if Path(root).resolve() != ROOT:
        raise ValueError('Renderização integrada exige projeto completo; fixtures usam diagnóstico puro')
    if flexions is not None:
        actual = bundle()['materials']['flexions']
        if json.dumps(flexions, sort_keys=True) != json.dumps(actual, sort_keys=True):
            raise ValueError('Usar apenas inventário flexional recém-calculado')
    return {Path(root) / f'adendos/{slug}/index.html': _publication()['libraries'][slug]['html']}


def _etymology(root, slug, verse):
    if Path(root).resolve() == ROOT:
        result = _publication()['libraries'][slug]['etymology']
        if result['data']['verses'][slug]['verse'] == verse:
            return result
    extension = _documents(root, ['genesis-1-3-etimologias', 'genesis-1-3-etimologias-fontes',
                                 'genesis-1-3-etimologias-consultas']) if slug == 'genesis-1-3' else None
    data, sources, audit = _documents(root, ['genesis-etimologias', 'genesis-etimologias-fontes',
                                            'genesis-etimologias-consultas'])
    return invoke('etymology', value=dict(slug=slug, verse=verse, data=data, sources=sources,
                                         audit=audit, extension=extension))


def load_etymology(root, slug, verse):
    result = _etymology(root, slug, verse)
    return tuple(result[key] for key in ('data', 'entries', 'sources', 'audit'))


def render_etymology(root, slug, verse):
    return _etymology(root, slug, verse)['html']
