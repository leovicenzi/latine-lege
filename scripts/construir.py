#!/usr/bin/env python3
"""Gera leitor, versão estática e livros locais. Sem rede ou dependências.

Depois de editar conteúdo: python3 scripts/construir.py
Verificação sem escrita: python3 scripts/construir.py --check
"""
import argparse
from collections import Counter
from html import escape
import hashlib
import json
from pathlib import Path
import re
import sys

from frequencia import ROOT, build_report, outputs as frequency_outputs, words
from indices import build_indexes
from adendo_genesis import outputs as addendum_outputs
from flexoes_genesis import build as build_flexions, outputs as flexion_outputs
from gramatica import build as build_grammar, render as render_grammar, outputs as grammar_outputs
from atlas import outputs as atlas_outputs

ORDER = ['Genesis','Exodus','Leviticus','Numeri','Deuteronomium','Josue','Judicum','Ruth','Regum 1','Regum 2','Regum 3','Regum 4','Paralipomenon 1','Paralipomenon 2','Esdræ','Nehemiæ','Tobiæ','Judith','Esther','Job','Psalmi','Proverbia','Ecclesiastes','Canticum Canticorum','Sapientia','Ecclesiasticus','Isaias','Jeremias','Lamentationes','Baruch','Ezechiel','Daniel','Osee','Joel','Amos','Abdias','Jonas','Michæa','Nahum','Habacuc','Sophonias','Aggæus','Zacharias','Malachias','Machabæorum 1','Machabæorum 2','Matthæus','Marcus','Lucas','Joannes','Actus Apostolorum','Ad Romanos','Ad Corinthios 1','Ad Corinthios 2','Ad Galatas','Ad Ephesios','Ad Philippenses','Ad Colossenses','Ad Thessalonicenses 1','Ad Thessalonicenses 2','Ad Timotheum 1','Ad Timotheum 2','Ad Titum','Ad Philemonem','Ad Hebræos','Jacobi','Petri 1','Petri 2','Joannis 1','Joannis 2','Joannis 3','Judæ','Apocalypsis']
TITLES = {
    'Genesis':'Gênesis', 'Exodus':'Êxodo', 'Leviticus':'Levítico', 'Numeri':'Números', 'Deuteronomium':'Deuteronômio',
    'Josue':'Josué', 'Judicum':'Juízes', 'Ruth':'Rute', 'Regum 1':'1 Samuel', 'Regum 2':'2 Samuel', 'Regum 3':'1 Reis', 'Regum 4':'2 Reis',
    'Paralipomenon 1':'1 Crônicas', 'Paralipomenon 2':'2 Crônicas', 'Esdræ':'Esdras', 'Nehemiæ':'Neemias', 'Tobiæ':'Tobias', 'Judith':'Judite', 'Esther':'Ester', 'Job':'Jó',
    'Psalmi':'Salmos', 'Proverbia':'Provérbios', 'Ecclesiastes':'Eclesiastes', 'Canticum Canticorum':'Cântico dos Cânticos', 'Sapientia':'Sabedoria', 'Ecclesiasticus':'Eclesiástico',
    'Isaias':'Isaías', 'Jeremias':'Jeremias', 'Lamentationes':'Lamentações', 'Baruch':'Baruc', 'Ezechiel':'Ezequiel', 'Daniel':'Daniel',
    'Osee':'Oseias', 'Joel':'Joel', 'Amos':'Amós', 'Abdias':'Abdias', 'Jonas':'Jonas', 'Michæa':'Miqueias', 'Nahum':'Naum', 'Habacuc':'Habacuc', 'Sophonias':'Sofonias', 'Aggæus':'Ageu', 'Zacharias':'Zacarias', 'Malachias':'Malaquias',
    'Machabæorum 1':'1 Macabeus', 'Machabæorum 2':'2 Macabeus', 'Matthæus':'Mateus', 'Marcus':'Marcos', 'Lucas':'Lucas', 'Joannes':'João', 'Actus Apostolorum':'Atos dos Apóstolos',
    'Ad Romanos':'Romanos', 'Ad Corinthios 1':'1 Coríntios', 'Ad Corinthios 2':'2 Coríntios', 'Ad Galatas':'Gálatas', 'Ad Ephesios':'Efésios', 'Ad Philippenses':'Filipenses', 'Ad Colossenses':'Colossenses',
    'Ad Thessalonicenses 1':'1 Tessalonicenses', 'Ad Thessalonicenses 2':'2 Tessalonicenses', 'Ad Timotheum 1':'1 Timóteo', 'Ad Timotheum 2':'2 Timóteo', 'Ad Titum':'Tito', 'Ad Philemonem':'Filêmon', 'Ad Hebræos':'Hebreus',
    'Jacobi':'Tiago', 'Petri 1':'1 Pedro', 'Petri 2':'2 Pedro', 'Joannis 1':'1 João', 'Joannis 2':'2 João', 'Joannis 3':'3 João', 'Judæ':'Judas', 'Apocalypsis':'Apocalipse',
}


def js_json(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')


def corpus(root=ROOT):
    found = {p.stem for p in (root / 'corpus/vulgate').glob('*.txt')}
    if found != set(ORDER):
        raise ValueError('Catálogo não corresponde aos 73 livros do corpus')
    books, catalog, counts = {}, [], Counter()
    total_verses = 0
    for index, book in enumerate(ORDER, 1):
        chapters = {}
        seen = set()
        for line in (root / 'corpus/vulgate' / (book + '.txt')).read_text().splitlines():
            if not line.strip():
                continue
            chapter, verse, text = line.split('\t', 2)
            chapter, verse = int(chapter), int(verse)
            if (chapter, verse) in seen:
                raise ValueError(f'Referência duplicada: {book} {chapter}:{verse}')
            seen.add((chapter, verse))
            chapters.setdefault(str(chapter), []).append({'verse': verse, 'text': text})
            counts.update(words(text))
            total_verses += 1
        books[book] = chapters
        catalog.append({'id': book, 'title': TITLES.get(book, book), 'file': f'assets/books/{index:03}.js', 'chapters': list(chapters), 'verse_counts': {c: len(v) for c, v in chapters.items()}})
    return books, catalog, {'tokens': sum(counts.values()), 'distinct_forms': len(counts), 'verses': total_verses, 'books': len(books), 'forms': sorted(counts.items(), key=lambda item: (-item[1], item[0]))}


def lessons(root=ROOT):
    annotations = json.loads((root / 'data/leituras.json').read_text())['verses']
    records = {f"{r['book']}:{r['chapter']}:{r['verse']}": r for r in annotations}
    result, ids = {}, set()
    for path in sorted((root / 'data/licoes').glob('*.json')):
        lesson = json.loads(path.read_text())
        key = lesson['id']
        if key not in records or key in result:
            raise ValueError(f'Lição sem anotação ou duplicada: {key}')
        annotation = records[key]
        if [w['surface'] for w in lesson['words']] != [t['surface'] for t in annotation['tokens']]:
            raise ValueError(f'Glosas não correspondem à anotação: {key}')
        for field in ('book', 'chapter', 'verse', 'reference'):
            if lesson[field] != annotation[field]:
                raise ValueError(f'Metadados divergentes: {key} {field}')
        lesson['words'] = [{**w, **a} for w, a in zip(lesson['words'], annotation['tokens'])]
        for card in lesson['reviews']:
            if card['id'] in ids:
                raise ValueError('ID de revisão duplicado')
            ids.add(card['id'])
        result[key] = lesson
    if set(result) != set(records):
        raise ValueError('Há anotação sem lição correspondente')
    return result


def chapter_html(verses):
    lines = []
    for row in verses:
        tokens = row['text'].split()
        buttons = ' '.join(f'<button class="word" data-token="{i}" data-position="{row["word_start"] + i}" type="button">{escape(token)}</button>' for i, token in enumerate(tokens))
        lines.append(f'<p class="verse-line" id="verse-{row["verse"]}" data-verse="{row["verse"]}"><button class="verse-number" data-select-verse="{row["verse"]}" aria-label="Selecionar versículo {row["verse"]}">{row["verse"]}</button> <span class="verse-words">{buttons}</span></p>')
    return '\n'.join(lines)


def support_html(lesson, interactive=True):
    alignment = ''.join(f'<div class="token"><b lang="la">{escape(w["surface"])}</b><span>{escape(w["gloss"])}</span><small>{escape(w["hint"])}</small></div>' for w in lesson['words'])
    first_card = lesson.get('primary_review') or next((card['id'] for card in lesson['reviews']), None)
    review_button = f'<button data-mark-construction="{escape(first_card)}">Revisar esta construção</button>' if first_card and interactive else ''
    addendum = f'<p><a href="adendos/genesis-1-{lesson["verse"]}/index.html" target="_blank" rel="noopener">Biblioteca de Gn 1,{lesson["verse"]} · traduções e santos (nova aba)</a></p>' if lesson['id'] in ('Genesis:1:1','Genesis:1:2','Genesis:1:3') else ''
    return f'''{addendum}<p class="label">Apoio preparado · {escape(lesson['reference'])}</p>
<h3>{escape(lesson['title'])}</h3><p class="novelty">{escape(lesson['novelty'])}</p>
<p>{escape(lesson['intro'])}</p>
<div class="actions">{review_button}</div>
<details><summary>Tradução corrida e alinhamento</summary><p class="label">Leitura própria</p><p class="translation">{escape(lesson['reading'])}</p><div class="tokens">{alignment}</div><p class="muted">As glosas são apoio, não uma tradução automática. Parênteses indicam acréscimos em português.</p></details>
<details><summary>Matos Soares · {escape(lesson['reference'])}</summary><p class="translation">{escape(lesson['translation'])}</p><small>Breve citação de referência, preservada como no corpus local. As explicações são próprias.</small></details>
<details><summary>Quem faz o quê?</summary>{lesson['scene_html']}</details>
<details><summary>Aprofundar e rever construções</summary>{''.join(lesson['notes_html'])}</details>'''


def generate(root=ROOT):
    report = build_report(root)
    library, catalog, global_frequency = corpus(root)
    prepared = lessons(root)
    indexes = build_indexes(library, catalog, root)
    if indexes['summary']['tokens'] != global_frequency['tokens']:
        raise ValueError('As duas tokenizações discordam sobre o total de palavras')
    index_source = 'window.LatineLegeIndexes = ' + js_json(indexes) + ';\n'
    index_url = 'assets/indices-data.js?v=' + hashlib.sha256(index_source.encode('utf-8')).hexdigest()
    boot = {'indexes': {'src': index_url, 'schema_version': indexes['schema_version']}, 'version': 1, 'catalog': catalog, 'lessons': prepared, 'report': report, 'initial': {'book': 'Genesis', 'chapter': 1, 'verse': 1, 'verses': library['Genesis']['1']}}
    options = ''.join(f'<option value="{escape(b["id"], quote=True)}">{escape(b["title"])}</option>' for b in catalog)
    log = '<ol>' + ''.join(f'<li>{escape(p["reference"])}: +{p["added_tokens"]} ocorrências; {p["cumulative_tokens"]} acumuladas no conteúdo preparado.</li>' for p in report['progression']) + '</ol>'
    template = (root / 'templates/index.html').read_text()
    flexions = build_flexions(root, library, catalog)
    grammar = build_grammar(root, flexions)
    replacements = {'GRAMMAR_DASHBOARD': render_grammar(grammar), 'BOOK_OPTIONS': options, 'INITIAL_CHAPTER': chapter_html(boot['initial']['verses']), 'INITIAL_SUPPORT': support_html(prepared['Genesis:1:1']), 'EDITORIAL_LOG': log, 'BOOTSTRAP': js_json(boot)}
    for marker, value in replacements.items():
        template = template.replace('{{' + marker + '}}', value)
    if re.search(r'\{\{[A-Z_]+\}\}', template):
        raise ValueError('Marcador não substituído no template')
    output = frequency_outputs(root)
    output.update(flexion_outputs(root, flexions))
    output.update(grammar_outputs(root, grammar))
    output.update(atlas_outputs(root))
    for number in (1,2,3):
        output.update(addendum_outputs(root, library['Genesis']['1'][number-1]['text'], prepared[f'Genesis:1:{number}']['translation'], f'genesis-1-{number}', flexions=flexions))
    output[root / 'index.html'] = template
    output[root / 'data/catalogo.json'] = json.dumps(catalog, ensure_ascii=False, indent=2) + '\n'
    for meta in catalog:
        output[root / meta['file']] = f'window.LatineLegeBooks = window.LatineLegeBooks || {{}}; window.LatineLegeBooks[{js_json(meta["id"])}] = {js_json(library[meta["id"]])};\n'
    output[root / 'assets/indices-data.js'] = index_source
    output[root / 'data/estatisticas-indices.json'] = json.dumps({key: indexes[key] for key in ('schema_version', 'family_revision', 'summary', 'books')}, ensure_ascii=False, indent=2) + '\n'
    output[root / 'assets/corpus-frequency.js'] = 'window.LatineLegeCorpusFrequency = ' + js_json(global_frequency) + ';\n'
    parts = []
    for key, lesson in prepared.items():
        verse = next(v['text'] for v in library[lesson['book']][str(lesson['chapter'])] if v['verse'] == lesson['verse'])
        cards = ''.join(f'<details class="review"><summary>{card["question_html"]}</summary><p class="answer">{card["answer_html"]}</p></details>' for card in lesson['reviews'])
        parts.append(f'<section id="{escape(key.replace(":", "-"))}"><h2>{escape(lesson["reference"])}</h2><blockquote lang="la">{escape(verse)}</blockquote>{support_html(lesson, interactive=False)}<h3>Recuperação ativa</h3>{cards}</section>')
    theme_script = "<script>try { const t = localStorage.getItem('latine-lege-theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch (_) {}</script>"
    output[root / 'licoes.html'] = '<!doctype html>\n<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Latine Lege · Lições estáticas</title>' + theme_script + '<link rel="stylesheet" href="assets/style.css"></head><body><main class="fallback"><a href="index.html">Voltar ao leitor</a><h1>Lições em formato estático</h1><p>Consulta completa, sem JavaScript. O leitor principal mantém o texto em foco e abre ajuda sob demanda.</p>' + ''.join(parts) + '</main></body></html>\n'
    # URLs estáveis por conteúdo: evita misturar HTML novo e scripts/CSS antigos em cache.
    # A query não muda os arquivos locais e funciona também com file://.
    def version_reference(match):
        asset = match[2]
        revision = hashlib.sha256((root / asset).read_bytes()).hexdigest()
        return match[1] + asset + '?v=' + revision + match[3]
    for name in ('index.html', 'licoes.html'):
        path = root / name
        output[path] = re.sub(r'((?:src|href)=")(assets/[^"?]+\.(?:js|css))(")', version_reference, output[path])
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    stale = []
    for path, text in generate().items():
        if not path.exists() or path.read_text() != text:
            stale.append(str(path.relative_to(ROOT)))
            if not args.check:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(text)
    if args.check and stale:
        print('Arquivos desatualizados: ' + ', '.join(stale), file=sys.stderr)
        return 1
    print('Leitor conferido.' if args.check else 'Leitor, livros locais, lições estáticas e contagens gerados.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
