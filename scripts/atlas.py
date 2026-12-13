#!/usr/bin/env python3
"""Gera o atlas offline a partir de curadoria explícita, sem inferir rotas ou datas."""
import argparse
import hashlib
import json
import re
from html import escape as e
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EDITORIAL = 'arquivo/atlas/atlas-etimologico.json'
SOURCES = 'arquivo/atlas/atlas-fontes.json'
LAND = 'arquivo/atlas/cartografia/natural-earth-land.geojson'
KINDS = {'heritage': 'Herança / continuidade', 'borrowing': 'Empréstimo',
         'textual': 'Uso no texto bíblico', 'hypothesis': 'Intermediário discutido',
         'transmission': 'Transmissão latina · via não fixada'}


def build(root=ROOT):
    data = json.loads((root / EDITORIAL).read_text())
    sources = json.loads((root / SOURCES).read_text())
    ids = {s['id'] for s in sources['sources']}
    if len(ids) != len(sources['sources']):
        raise ValueError('Fonte duplicada no atlas')
    def refs(item):
        if not item.get('sources') or not set(item['sources']) <= ids:
            raise ValueError('Fonte ausente no atlas')
    all_ids = set()
    for family in data['families']:
        c = family['context']
        lines = (root / 'corpus/vulgate' / (c['book'] + '.txt')).read_text().splitlines()
        quote = next(line.split('\t', 2)[2] for line in lines if line.startswith(f'{c["chapter"]}\t{c["verse"]}\t'))
        if quote != c['quote'] or quote.split()[c['word'] - 1] != c['surface']:
            raise ValueError('Citação contextual do atlas difere do corpus')
        refs(family['prehistory'])
        nodes = {n['id']: n for n in family['nodes']}
        if len(nodes) != len(family['nodes']):
            raise ValueError('Etapa duplicada no atlas')
        for edge in family['edges']:
            refs(edge)
            if edge['kind'] not in KINDS or edge['source'] not in nodes or edge['target'] not in nodes:
                raise ValueError('Relação inválida no atlas')
            if nodes[edge['source']]['year'] > nodes[edge['target']]['year']:
                raise ValueError('Relação cronológica invertida')
        for n in family['nodes']:
            if not set(n.get('label_replaced_by', [])) <= nodes.keys():
                raise ValueError('Substituição de rótulo sem etapa no atlas')
            validate_node(n, data, all_ids, refs)
    for n in data['history']:
        validate_node(n, data, all_ids, refs)
    history = {n['id']: n for n in data['history']}
    for a, b in data['biography_edges']:
        if a not in history or b not in history or history[a]['year'] > history[b]['year']:
            raise ValueError('Biografia inválida no atlas')
    land_bytes = (root / LAND).read_bytes()
    if hashlib.sha256(land_bytes).hexdigest() != next(s['sha256'] for s in sources['sources'] if s['id'] == 'land'):
        raise ValueError('Cartografia difere do corpo auditado')
    for s in sources['sources']:
        if not s['url'].startswith('https://') or not re.fullmatch('[0-9a-f]{64}', s['sha256']):
            raise ValueError('Proveniência incompleta no atlas')
        if not any(a['id'] == s['id'] and a['sha256'] == s['sha256'] and a['assessment'] in ('consultada e utilizada', 'releitura utilizada') for a in sources['attempts']):
            raise ValueError('Fonte sem evidência de uso no atlas')
    return data, sources


def validate_node(n, data, all_ids, refs):
    refs(n)
    if n['id'] in all_ids or n['place'] not in data['places'] or not n['time_kind'] or not n['date_label']:
        raise ValueError('Etapa sem identidade, local ou tipo de data')
    if not data['min_year'] <= n['year'] <= data['as_of']:
        raise ValueError('Ano fora do dial')
    p = data['places'][n['place']]
    west, south, east, north = data['bounds']
    if not west <= p['lon'] <= east or not south <= p['lat'] <= north:
        raise ValueError('Ponto fora do recorte cartográfico')
    all_ids.add(n['id'])


def project(data, lon, lat):
    west, south, east, north = data['bounds']
    return (lon - west) / (east - west) * data['width'], (north - lat) / (north - south) * data['height']


def point(data, node):
    p = data['places'][node['place']]
    return project(data, p['lon'], p['lat'])


def source_links(item):
    return ' · '.join(f'<a href="#fonte-{e(s)}">{e(s)}</a>' for s in item['sources'])


def stage_card(n, data, family=None):
    p = data['places'][n['place']]
    extra = ''
    if family and n['id'].endswith('-bible'):
        c = family['context']
        extra = f'<blockquote lang="la">{e(c["quote"])}</blockquote><p><a href="../index.html#{c["book"]}/{c["chapter"]}/{c["verse"]}/{c["word"]}" target="_blank" rel="noopener">Ler Gn {c["chapter"]},{c["verse"]} · palavra {c["word"]}</a> · <a href="../{e(c["library"])}" target="_blank" rel="noopener">Ficha etimológica no contexto</a></p>'
    return f'<p class="at-eyebrow">{e(n["date_label"])}</p><h2 lang="{e(n["language"])}">{e(n["term"])}</h2><p class="at-place">{e(p["label"])}</p><p>{e(n["note"])}</p><p class="at-evidence"><strong>Tipo de data:</strong> {e(n["time_kind"])}</p>{extra}<p class="at-ref">Evidências: {source_links(n)}</p>'


def land_paths(root, data):
    land = json.loads((root / LAND).read_text())
    paths = []
    w, s, east, north = data['bounds']
    for feature in land['features']:
        rings = feature['geometry']['coordinates']
        pts = [p for ring in rings for p in ring]
        if max(p[0] for p in pts) < w or min(p[0] for p in pts) > east or max(p[1] for p in pts) < s or min(p[1] for p in pts) > north:
            continue
        parts = []
        for ring in rings:
            parts.append('M' + 'L'.join(f'{x:.2f},{y:.2f}' for x, y in (project(data, *p[:2]) for p in ring)) + 'Z')
        paths.append('<path d="' + ''.join(parts) + '"/>')
    return ''.join(paths)


def map_svg(root, data):
    grid = []
    for lon in range(-10, 51, 10):
        x, _ = project(data, lon, 20)
        grid.append(f'<path d="M{x:.2f},0V700"/>')
    for lat in range(20, 71, 10):
        _, y = project(data, 0, lat)
        grid.append(f'<path d="M0,{y:.2f}H1000"/>')
    nodes, edges = [], []
    def marker(n, family, history=False):
        x, y = point(data, n)
        p = data['places'][n['place']]
        dx, dy = p['dx'], p['dy']
        if n['id'] == 'jerome-bethlehem': dx, dy = 20, -30
        term = n['term'] + (' · ' + n['language'] if not history and n['language'] != 'la' else '')
        visible = family == 'aqua' and n['year'] <= data['default_year'] or history and n['year'] <= data['default_year']
        return f'<a href="#etapa-{e(n["id"])}" class="at-node{" at-history-node" if history else ""}" data-node="{e(n["id"])}" data-family="{e(family)}" data-year="{n["year"]}"{(" hidden" if not visible else "")} aria-label="{e(n["term"] + ", " + n["date_label"] + ", " + p["label"], quote=True)}"><title>{e(n["date_label"] + ": " + n["note"])}</title><circle class="at-hit" cx="{x:.2f}" cy="{y:.2f}" r="20"/><circle class="at-dot" cx="{x:.2f}" cy="{y:.2f}" r="{12 if history else 7}"/><path class="at-leader" d="M{x:.2f},{y:.2f}l{dx},{dy}"/><text x="{x+dx:.2f}" y="{y+dy:.2f}" lang="{e(n["language"])}">{e(term)}</text></a>'
    def route(a, b, kind, note, family, year):
        x, y = point(data, a); u, v = point(data, b)
        if abs(x-u) + abs(y-v) < 1: return ''
        # Curvature is graphic layout, not inferred physical route.
        mx, my = (x+u)/2, (y+v)/2 - min(95, abs(x-u)*.18)
        visible = family in ('aqua', 'history') and year <= data['default_year']
        return f'<path class="at-route at-{kind}" data-family="{family}" data-year="{year}" d="M{x:.2f},{y:.2f}Q{mx:.2f},{my:.2f} {u:.2f},{v:.2f}"{(" hidden" if not visible else "")}><title>{e(note)}</title></path>'
    for f in data['families']:
        byid = {n['id']: n for n in f['nodes']}
        for edge in f['edges']:
            edges.append(route(byid[edge['source']], byid[edge['target']], edge['kind'], KINDS[edge['kind']] + ': ' + edge['note'], f['id'], byid[edge['target']]['year']))
        nodes.extend(marker(n, f['id']) for n in f['nodes'])
    history = {n['id']: n for n in data['history']}
    for a, b in data['biography_edges']:
        edges.append(route(history[a], history[b], 'biography', 'Percurso biográfico de Jerônimo, não história desta palavra.', 'history', history[b]['year']))
    nodes = [marker(n, 'history', True) for n in data['history']] + nodes
    return '<svg id="atlas-map" viewBox="0 0 1000 700" role="group" aria-labelledby="atlas-map-title atlas-map-desc" xmlns="http://www.w3.org/2000/svg"><title id="atlas-map-title">Europa, norte da África e Levante: palavras e contextos</title><desc id="atlas-map-desc">Mapa físico simplificado. Pontos de línguas são representativos; linhas indicam relações, não rotas físicas. Cada ponto abre uma ficha; as mesmas informações estão no catálogo textual.</desc><defs><clipPath id="atlas-clip"><rect width="1000" height="700"/></clipPath></defs><g clip-path="url(#atlas-clip)"><rect class="at-sea" width="1000" height="700"/><g class="at-grid" aria-hidden="true">'+''.join(grid)+'</g><g class="at-land" aria-hidden="true">'+land_paths(root, data)+'</g><g class="at-regions" aria-hidden="true"><text x="420" y="130">EUROPA</text><text x="360" y="650">NORTE DA ÁFRICA</text><text x="820" y="410">LEVANTE</text><text x="490" y="470" class="at-ocean-label">Mediterrâneo</text></g><g id="atlas-routes">'+''.join(edges)+'</g><g id="atlas-nodes">'+''.join(nodes)+'</g></g></svg>'


def catalogue(data):
    parts = []
    for f in data['families']:
        pre = f['prehistory']
        stages = ''.join(f'<details id="etapa-{e(n["id"])}"><summary>{e(n["date_label"])} · <span lang="{e(n["language"])}">{e(n["term"])}</span></summary>{stage_card(n, data, f)}<button class="at-show-stage secondary" data-show="{e(n["id"])}" hidden>Mostrar esta etapa no mapa</button></details>' for n in sorted(f['nodes'], key=lambda n: n['year']))
        byid = {n['id']: n for n in f['nodes']}
        relations = ''.join(f'<li><strong>{e(byid[r["source"]]["term"])} → {e(byid[r["target"]]["term"])}</strong> · {e(KINDS[r["kind"]])}. {e(r["note"])} <small>{source_links(r)}</small></li>' for r in f['edges'])
        parts.append(f'<section id="familia-{e(f["id"])}"><h3>{e(f["title"])} · <span lang="la">{e(f["lemma"])}</span></h3><p>{e(f["context"]["reading"])}</p><p><strong>{e(pre["title"])}</strong> · {e(pre["forms"])}</p><p>{e(pre["note"])}</p><p>{source_links(pre)}</p>{stages}<details><summary>Relações e seus limites</summary><ul>{relations}</ul></details></section>')
    history = ''.join(f'<details id="etapa-{e(n["id"])}"><summary>{e(n["date_label"])} · {e(n["term"])}</summary>{stage_card(n, data)}<button class="at-show-stage secondary" data-show="{e(n["id"])}" hidden>Mostrar esta etapa no mapa</button></details>' for n in data['history'])
    return ''.join(parts) + '<section><h3>História do texto e recepção</h3>'+history+'</section>'


def outputs(root=ROOT):
    data, sources = build(root)
    first = data['families'][0]
    bibliography = ''.join(f'<li id="fonte-{e(s["id"])}"><h3>{e(s["title"])}</h3><p>{e(s["kind"])}</p><p>{e(s["supports"])}</p><a href="{e(s["url"], quote=True)}" target="_blank" rel="noopener">Abrir fonte externa</a> · acesso {e(s["accessed_at"][:10])}</li>' for s in sources['sources'])
    fresh = sum(a['audit_kind'] == 'nova obtenção HTTP' for a in sources['attempts'])
    reused = len(sources['attempts']) - fresh
    audit = f'{len(sources["sources"])} fontes usadas · {fresh} novas obtenções HTTP (10 usadas, 2 sem uso) · {reused} releituras de cache com hash verificado. Não são {len(sources["attempts"])} novas requisições.'
    replacements = dict(MAP=map_svg(root, data), FAMILIES=''.join(f'<option value="{f["id"]}">{e(f["title"])} · {e(f["lemma"])}</option>' for f in data['families']), PRESETS=''.join(f'<button type="button" class="secondary" data-preset="{year}">{e(label)}</button>' for year, label in data['presets']), INITIAL_CARD=stage_card(first['nodes'][1], data, first), CATALOGUE=catalogue(data), METHOD=''.join(f'<li>{e(text)}</li>' for text in data['method']), SOURCES=bibliography, AUDIT=audit, DATA=json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c'))
    html = (root / 'templates/atlas.html').read_text()
    for key, value in replacements.items(): html = html.replace('{{'+key+'}}', value)
    if re.search(r'\{\{[A-Z_]+\}\}', html): raise ValueError('Marcador do atlas não substituído')
    def version(m):
        return m[1] + m[2] + '?v=' + hashlib.sha256((root / m[2].removeprefix('../')).read_bytes()).hexdigest() + m[3]
    html = re.sub(r'((?:src|href)=")((?:\.\./assets/)[^"?]+\.(?:js|css))(")', version, html)
    return {root / 'atlas/index.html': html}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    stale = []
    for path, text in outputs().items():
        if not path.exists() or path.read_text() != text:
            stale.append(str(path.relative_to(ROOT)))
            if not args.check:
                path.parent.mkdir(parents=True, exist_ok=True); path.write_text(text)
    if args.check and stale: raise SystemExit('Atlas desatualizado: '+', '.join(stale))


if __name__ == '__main__': main()
