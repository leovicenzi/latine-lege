#!/usr/bin/env python3
"""Gera só o experimento, alternativa sem JS e diagnóstico editorial; nunca o leitor."""
import argparse
import copy
import hashlib
from html import escape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import quote as urlquote
from frequencia import normalize
from indices import exact_word
from flexoes_genesis import bracket_flags

ROOT=Path(__file__).resolve().parents[1]
EDITORIAL='data/jogo-contextual.json'
REPORT='data/jogo-contrastes-contagens.json'
ANCHORS={'deus':4,'terra':7,'sum':3,'principium':2,'creo':3,'dico':1,'lux':4,'fio':3}

class IDs(HTMLParser):
    def __init__(self):super().__init__();self.ids=set()
    def handle_starttag(self,tag,attrs):
        values=dict(attrs)
        if 'id' in values:self.ids.add(values['id'])

def address(row):return f'{row["book"]}:{row["chapter"]}:{row["verse"]}'
def reader_link(row):return '../index.html#'+urlquote(row['book'])+f'/{row["chapter"]}/{row["verse"]}/{row["word"]}'
def js(obj):return json.dumps(obj,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
def n(value):return f'{value:,}'.replace(',','.')

def build_data(root=ROOT,editorial=None):
    data=copy.deepcopy(editorial if editorial is not None else json.loads((root/EDITORIAL).read_text()))
    if data.get('schema_version')!=2 or len(data.get('verses',[]))!=3 or not data.get('steps') or not data.get('policy'):
        raise ValueError('O experimento exige schema2 e três versículos')
    if [v['ref'] for v in data['verses']]!=[f'Genesis:1:{i}' for i in (1,2,3)]:raise ValueError('Percurso deve ser Gn1,1–3')
    candidates=set();comparison_ids=set()
    for row in data.get('comparisons',[]):
        if row['id'] in comparison_ids or row['id'] not in ANCHORS or not row.get('reason'):raise ValueError('Comparação sem identidade/justificativa')
        comparison_ids.add(row['id'])
        forms=row['forms']
        if len(forms)!=len(set(forms)) or any(normalize(x)!=x or exact_word(x)!=x for x in forms) or not set(row['selected'])<=set(forms):raise ValueError('Inventário gráfico inválido')
        candidates.update(forms)
    catalog=json.loads((root/'data/catalogo.json').read_text());books=[r['id'] for r in catalog];titles={r['id']:r['title'] for r in catalog}
    if len(books)!=73 or len(set(books))!=73 or set(books)!={p.stem for p in (root/'corpus/vulgate').glob('*.txt')}:raise ValueError('Catálogo não corresponde ao corpus')
    corpus={};positions={};occurrences={form:[] for form in candidates};manifest=[];position=0;brackets=0
    for book in books:
        raw=(root/f'corpus/vulgate/{book}.txt').read_bytes();manifest.append(dict(book=book,sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw)))
        for line in raw.decode().splitlines():
            if not line.strip():continue
            ch,ve,text=line.split('\t',2);ref=f'{book}:{ch}:{ve}'
            if ref in corpus:raise ValueError('Referência de corpus duplicada')
            corpus[ref]=text;surfaces=text.split();flags=bracket_flags(surfaces)
            for word,(surface,bracket) in enumerate(zip(surfaces,flags),1):
                position+=1;brackets+=bracket;positions[(ref,word)]=position
                key=normalize(exact_word(surface))
                if key in candidates:occurrences[key].append(dict(book=book,chapter=int(ch),verse=int(ve),word=word,surface=surface,position=position,bracket=bracket))
    def fragment(ref,span=None):
        if ref not in corpus:raise ValueError('Referência ausente no corpus')
        text=corpus[ref];words=list(re.finditer(r'\S+',text));span=span or [1,len(words)]
        if len(span)!=2 or any(type(i)is not int for i in span) or not 1<=span[0]<=span[1]<=len(words):raise ValueError('Intervalo inválido')
        return text[words[span[0]-1].start():words[span[1]-1].end()],span
    for verse in data['verses']:
        text,span=fragment(verse['ref']);verse['quote']=text
        lesson=json.loads((root/f'data/licoes/Genesis-1-{verse["ref"].split(":")[-1]}.json').read_text())
        if [w['surface'] for w in lesson['words']]!=text.split() or verse['reading']!=lesson['reading']:raise ValueError('Lição e percurso divergentes')
    step_ids=set();seen_verses=[];library_ids={}
    for step in data['steps']:
        if not re.fullmatch(r'[a-z][a-z0-9-]*',step['id']) or step['id'] in step_ids:raise ValueError('ID de desafio inválido/duplicado')
        step_ids.add(step['id'])
        if type(step['verse'])is not int or step['verse'] not in (1,2,3):raise ValueError('Versículo fora do percurso')
        if seen_verses and step['verse']<seen_verses[-1]:raise ValueError('Desafios fora da sequência de leitura')
        first=step['verse'] not in seen_verses;seen_verses.append(step['verse'])
        for key in ('title','prompt','hint','explanation','bridge','library'):
            if not isinstance(step.get(key),str) or not step[key].strip():raise ValueError('Desafio sem orientação/feedback')
        if step.get('comparison') and step['comparison'] not in comparison_ids:raise ValueError('Comparação inexistente')
        if not 1<=len(step.get('quotes',[]))<=2:raise ValueError('Um desafio exige um ou dois trechos')
        for row in step['quotes']:
            row['text'],row['span']=fragment(row['ref'],row.get('span'))
            row['complete']=row['text']==corpus[row['ref']]
            row['words']=row['text'].split()
            book,ch,ve=row['ref'].split(':')
            row['reference']=next((v['reference'] for v in data['verses'] if v['ref']==row['ref']),f'{titles[book]} {ch},{ve}')
            focus=row.get('focus')
            if focus and (len(focus)!=2 or any(type(i)is not int for i in focus) or not row['span'][0]<=focus[0]<=focus[1]<=row['span'][1]):raise ValueError('Destaque fora do trecho')
            book,ch,ve=row['ref'].split(':');row['reader']=reader_link(dict(book=book,chapter=int(ch),verse=int(ve),word=focus[0] if focus else row['span'][0]))
        if first and not any(q['ref']==f'Genesis:1:{step["verse"]}' and q['complete'] for q in step['quotes']):raise ValueError('Cada fase deve apresentar seu versículo completo')
        options=step.get('options',[]);ids=[o['id'] for o in options]
        if not 2<=len(options)<=4 or len(ids)!=len(set(ids)) or any(not re.fullmatch(r'[a-z][a-z0-9-]*',id) for id in ids):raise ValueError('Alternativas inválidas/duplicadas')
        if any(type(o.get('correct'))is not bool or not o.get('feedback') for o in options) or sum(o['correct'] for o in options)!=1:raise ValueError('Exige uma resposta e feedback por alternativa')
        for option in options:
            if 'quote' in option:
                if 'text' in option or type(option['quote'])is not int or not 0<=option['quote']<len(step['quotes']):raise ValueError('Alternativa latina deve vir de trecho identificado')
                source=step['quotes'][option['quote']];option['text'],option['span']=fragment(source['ref'],option['span']);option['language']='la'
                if not source['span'][0]<=option['span'][0]<=option['span'][1]<=source['span'][1]:raise ValueError('Alternativa fora do trecho exibido')
            else:
                if not isinstance(option.get('text'),str) or not option['text']:raise ValueError('Leitura própria ausente')
                option['language']='pt'
        if len({o['text'] for o in options})!=len(options):raise ValueError('Alternativas textuais indistintas')
        if not re.fullmatch(r'\.\./adendos/genesis-1-[123]/index\.html#[a-z0-9-]+',step['library']):raise ValueError('Destino de biblioteca inválido')
        path,hash=step['library'].split('#');path=(root/'jogo'/path).resolve()
        if path not in library_ids:
            doc=IDs();doc.feed(path.read_text());library_ids[path]=doc.ids
        if hash not in library_ids[path]:raise ValueError('Âncora de biblioteca inexistente')
        step['reading']=data['verses'][step['verse']-1]['reading']
    if set(seen_verses)!={1,2,3}:raise ValueError('Percurso incompleto')
    evidence=json.loads((root/'pesquisa/jogo-contextual/contrastes-fontes.json').read_text())
    attempts={r['id']:r for r in evidence['attempts']}
    for row in evidence['sources']:
        a=attempts.get(row['id'])
        if not a or a.get('status')!=200 or a.get('assessment')!='consultada e utilizada' or any(a.get(k)!=row.get(k) for k in ['sha256','url']) or not re.fullmatch(r'[0-9a-f]{64}',row['sha256']):raise ValueError('Fonte de contraste sem auditoria')
    for row in evidence['reused_libraries']:
        if not (root/row['path']).is_file() or not row['supports']:raise ValueError('Biblioteca reutilizada ausente')
    report=dict(schema_version=1,editorial_sha256=hashlib.sha256((root/EDITORIAL).read_bytes()).hexdigest(),method=data['policy'],tokens=position,bracket_tokens=brackets,books=manifest,comparisons=[])
    for row in data['comparisons']:
        anchor=positions.get((row['anchor'],ANCHORS[row['id']]))
        if anchor is None or normalize(exact_word(corpus[row['anchor']].split()[ANCHORS[row['id']]-1]))!=row['forms'][0]:raise ValueError('Âncora analítica inválida')
        result=dict(id=row['id'],anchor=row['anchor'],anchor_word=ANCHORS[row['id']],selected=row['selected'],reason=row['reason'],forms=[])
        for form in row['forms']:
            values=occurrences[form];inside=sum(v['bracket'] for v in values);next_value=next((v for v in values if v['position']>anchor),None)
            result['forms'].append(dict(form=form,count=len(values),bracket_count=inside,outside_brackets=len(values)-inside,first=values[0] if values else None,first_next_graphic=next_value,spellings=sorted({v['surface'] for v in values})))
        report['comparisons'].append(result)
    return data,report

def static_html(data):
    e=escape;parts=[]
    for step in data['steps']:
        quotes=''.join(f'<p>{e(q["reference"])} · '+('versículo completo' if q['complete'] else f'trecho, palavras {q["span"][0]}–{q["span"][1]}')+f'</p><blockquote lang="la">{e(q["text"])}</blockquote>' for q in step['quotes'])
        answer=next(o for o in step['options'] if o['correct'])
        parts.append(f'<article id="{e(step["id"])}"><h2>{e(step["title"])}</h2><p>{e(step["context"])}</p>{quotes}<p><strong>{e(step["prompt"])}</strong></p><ul>'+''.join(f'<li lang="{o["language"]}">{e(o["text"])}</li>' for o in step['options'])+f'</ul><details><summary>Conferir a leitura</summary><p>{e(answer["text"])} — {e(step["explanation"])}</p><p>{e(step["bridge"])}</p><p>Leitura própria: {e(step["reading"])}</p><a target="_blank" rel="noopener" href="{e(step["library"])}">Biblioteca e fontes ↗</a></details></article>')
    return '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Comparações de Gn1,1–3 · sem JavaScript</title><link rel="stylesheet" href="../assets/jogo.css"><body><main class="static-game"><h1>Comparações de Gn1,1–3</h1><p>Alternativa sem JavaScript. Citações exatas; explicações portuguesas próprias. Respostas ocultas até abrir cada comparação. Nenhuma resposta é salva.</p><p><a href="index.html">Voltar ao jogo</a></p>'+''.join(parts)+'</main></body></html>\n'

def markdown(data,report):
    lines=['# Caderno das comparações · Gn1,1–3','',f'{len(data["steps"])} desafios em sequência. Este caderno revela respostas; não é resultado pessoal nem prova de aprendizagem.','', '## Critérios editoriais','']+[f'- {p}' for p in data['policy']]
    for step in data['steps']:
        lines+=['',f'## {step["id"]} · {step["title"]}', '',step['context']]
        for q in step['quotes']:lines += ['',f'{q["reference"]} · '+('versículo completo' if q['complete'] else f'trecho, palavras {q["span"][0]}–{q["span"][1]}'),'',f'> {q["text"]}']
        lines+=['',step['prompt'],'',next(o['text'] for o in step['options'] if o['correct']), '',step['explanation'],'',step['bridge']]
    lines+=['','## Por que esses exemplos?','', 'Diagnóstico de formas livres normalizadas, não censo por lema, caso ou sentido. Inclui colchetes; não remove -que. "Próxima gráfica" não significa próxima ocorrência com a função desejada. Todos os exemplos usados no jogo foram revistos separadamente.','',f'{report["tokens"]} tokens; {report["bracket_tokens"]} dentro de colchetes. O restante não é edição crítica depurada.','']
    for group in report['comparisons']:
        lines += [f'### {group["id"]}', '',group['reason'],'','| Forma | Total | Entre colchetes | Próxima gráfica após a âncora |','|---|---:|---:|---|']
        for row in group['forms']:
            nxt=row['first_next_graphic'];ref=f'{address(nxt)}, palavra {nxt["word"]}' if nxt else 'Não encontrada'
            lines.append(f'| {row["form"]} | {n(row["count"])} | {row["bracket_count"]} | {ref} |')
        lines.append('')
    lines += ['## Fontes e limites','', 'Bibliotecas de Gn1,1–3 e seus registros de acesso/etimologia são reutilizados sem novas requisições. `contrastes-fontes.json` registra separadamente três fontes lexicográficas efetivamente obtidas para credo/crer. A pesquisa de desenho continua em README.md; não houve novo ensaio com pessoas.','']
    return '\n'.join(lines)

def outputs(root=ROOT):
    data,report=build_data(root);html=(root/'templates/jogo-contextual.html').read_text()
    for key,value in {'GAME_DATA':js(data),'FIRST_QUOTE':escape(data['verses'][0]['quote']),'STEP_COUNT':str(len(data['steps']))}.items():html=html.replace('{{'+key+'}}',value)
    if re.search(r'\{\{[A-Z_]+\}\}',html):raise ValueError('Marcador não substituído')
    for asset in ('jogo.css','jogo-model.js','jogo.js'):
        digest=hashlib.sha256((root/'assets'/asset).read_bytes()).hexdigest();html=html.replace(f'../assets/{asset}"',f'../assets/{asset}?v={digest}"')
    return {root/'jogo/index.html':html,root/'jogo/comparacoes.html':static_html(data),root/REPORT:json.dumps(report,ensure_ascii=False,indent=2)+'\n',root/'pesquisa/jogo-contextual/cenas.md':markdown(data,report)}

def output(root=ROOT):return outputs(root)[root/'jogo/index.html']

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--check',action='store_true');args=parser.parse_args()
    for path,text in outputs().items():
        if args.check:
            if not path.is_file() or path.read_text()!=text:raise SystemExit(f'Experimento desatualizado: {path.relative_to(ROOT)}')
        else:path.parent.mkdir(parents=True,exist_ok=True);path.write_text(text)
    print('Experimento e diagnóstico conferidos; leitor independente.' if args.check else 'Gerados jogo, alternativa estática, caderno e diagnóstico; leitor não alterado.')

if __name__=='__main__':main()
