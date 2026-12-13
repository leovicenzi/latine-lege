"""Adaptadores somente de testes aos materiais/formatadores Haskell.

Nenhum inventário, contagem, classificação gramatical ou template vive aqui.
Não é dependência da construção nem do site publicado.
"""
import json
from pathlib import Path
from build_adapter import ROOT, bundle, invoke

FLEXION_EDITORIAL = 'editorial/adendos/genesis-1-1-flexoes.json'
FLEXION_REPORT = 'data/adendos/genesis-1-1-flexoes-contagens.json'
GRAMMAR_EDITORIAL = 'editorial/gramatica-contextual.json'
GRAMMAR_REPORT = 'data/gramatica-contagens.json'


def materials(root=ROOT):
    if Path(root).resolve() == ROOT:
        result = bundle(ROOT)['materials']
        if result is None:
            raise ValueError('A construção completa exige analyses em editorial/projeto.json')
        return result
    raise ValueError('Usar os comandos de materiais para projetos independentes')


def build_flexions(root=ROOT, library=None, catalog=None):
    report = materials()['flexions'] if Path(root).resolve() == ROOT else invoke('flexions', root)['report']
    if library is not None and library['Genesis']['1'][0]['text'] != report['verse']:
        raise ValueError('Biblioteca de outra versão')
    if catalog is not None and [x['id'] for x in catalog] != [x['book'] for x in report['corpus']['manifest']]:
        raise ValueError('Catálogo de outra versão/ordem')
    return report


def build_grammar(root=ROOT, flexions=None, editorial=None):
    if flexions is not None and json.dumps(flexions, sort_keys=True) != json.dumps(build_flexions(root), sort_keys=True):
        raise ValueError('Relatório flexional diverge do cálculo atual; não usar contagens antigas ou alteradas')
    if editorial is None and Path(root).resolve() == ROOT:
        return materials()['grammar']
    return invoke('grammar', root, value={'editorial': editorial})['report']


def formatted(kind, report=None, root=ROOT, **kwargs):
    return invoke('render', root, value=dict(kind=kind, **({} if report is None else {'report': report}), **kwargs))


def flexion_html(report):
    data = materials()
    return data['flexion_html'] if report == data['flexions'] else formatted('flexion_html', report)


def flexion_markdown(report):
    data = materials()
    return data['flexion_markdown'] if report == data['flexions'] else formatted('flexion_markdown', report)


def flexion_outputs(root, report):
    return {root / FLEXION_REPORT: json.dumps(report, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + '\n',
            root / 'docs/FLEXOES-GN-1-1.md': flexion_markdown(report)}


def grammar_html(report, prefix=''):
    data = materials()
    return data['grammar_html'] if prefix == '' and report == data['grammar'] else formatted('grammar_html', report, prefix=prefix)


def grammar_outputs(root, report):
    data = materials() if Path(root).resolve() == ROOT else None
    page = data['grammar_page'] if data is not None and report == data['grammar'] else formatted('grammar_page', report, root=root)
    return {root / GRAMMAR_REPORT: json.dumps(report, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + '\n',
            root / 'estatisticas/gramatica/index.html': page}


def heat(value, maximum):
    return formatted('heat', value=value, maximum=maximum)


def verb_cell(value, maximum, forms):
    return formatted('verb_cell', value=value, maximum=maximum, forms=forms)
