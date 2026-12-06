"""Adendo editorial de Gn 1,1: geração estática, sem rede nem inferência."""
from html import escape
import hashlib
import json
from pathlib import Path
from urllib.parse import urlparse

LANGUAGES={'la':'Latim','pt':'Português','es':'Espanhol','fr':'Francês','it':'Italiano','en':'Inglês'}

def load(root,verse,matos):
    data=json.loads((root/'data/adendos/genesis-1-1.json').read_text())
    audit=json.loads((root/'data/adendos/genesis-1-1-consultas.json').read_text())
    if data['schema_version']!=1 or data['verse']!=verse:
        raise ValueError('Adendo não corresponde ao texto de Gn 1,1')
    def unique(rows,label):
        values=[row['id'] for row in rows]
        if len(values)!=len(set(values)) or any(not value or any(c not in 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-' for c in value) for value in values):
            raise ValueError(f'IDs inválidos/duplicados: {label}')
        return {row['id']:row for row in rows}
    sources=unique(data['sources'],'fontes');editions=unique(data['editions'],'edições');comments=unique(data['comments'],'comentários')
    unique(data['exercises'],'exercícios')
    if editions['jogo']['quote']!=verse or editions['matos']['quote']!=matos:
        raise ValueError('Citação local do adendo diverge da lição')
    for source in sources.values():
        if source['status']=='local':
            if source['url']!='../../docs/PROVENIENCIA.md':raise ValueError('Fonte local inesperada')
        elif source['status']!='consultada' or urlparse(source['url']).scheme!='https' or len(source['sha256'])!=64:
            raise ValueError('Fonte sem evidência de consulta')
        for key in ('title','kind','locus','supports'):
            if not source.get(key):raise ValueError('Fonte incompleta')
    cited=set()
    def references(row):
        if not row.get('sources') or not set(row['sources'])<=sources.keys():raise ValueError('Referência de fonte ausente/inválida')
        cited.update(row['sources'])
    for row in data['milestones']+data['editions']+data['words']+data['comments']+data['exercises']:references(row)
    if cited!=sources.keys():raise ValueError('Fonte não utilizada no adendo')
    for edition in editions.values():
        if edition['language'] not in LANGUAGES or not all(edition.get(key) for key in ('name','date','origin','base','quote','note')):
            raise ValueError('Edição sem metadados')
        if len(edition['quote'])>250:raise ValueError('Citação excede o limite breve deste adendo')
    if [word['word'] for word in data['words']]!=list(range(1,8)):raise ValueError('Adendo deve cobrir sete palavras na ordem')
    for word in data['words']:
        if not set(word['comments'])<=comments.keys():raise ValueError('Comentário inexistente')
        for edition,fragment in word['examples']:
            if edition not in editions or not fragment or fragment not in editions[edition]['quote']:
                raise ValueError('Fragmento não corresponde à citação')
    for exercise in data['exercises']:
        if not exercise.get('question') or not exercise.get('answer'):raise ValueError('Exercício incompleto')
    attempts=unique(audit['attempts'],'consultas')
    for source in sources.values():
        if source['status']=='local':continue
        attempt=attempts.get(source['id'])
        if not attempt or attempt['status']!=200 or attempt['assessment']!='consultada e utilizada' or attempt['sha256']!=source['sha256'] or attempt['url']!=source['url']:
            raise ValueError('Fonte não confere com auditoria de acesso')
    return data,audit


def outputs(root,verse,matos):
    data,audit=load(root,verse,matos)
    e=escape
    sources={row['id']:row for row in data['sources']};editions={row['id']:row for row in data['editions']}
    def refs(row):
        return '<p class="ad-refs">Fontes: '+ ' · '.join(f'<a href="#fonte-{e(sid)}">{e(sources[sid]["title"])}</a>' for sid in row['sources'])+'</p>'
    milestones='<ol class="ad-timeline">'+''.join(f'<li><strong>{e(row["date"])}</strong><h3>{e(row["title"])}</h3><p>{e(row["note"])}</p>{refs(row)}</li>' for row in data['milestones'])+'</ol>'
    translations=''.join(f'<details class="ad-edition" id="edicao-{e(row["id"])}"><summary><span class="ad-tag">{LANGUAGES[row["language"]]}</span> {e(row["name"])} · {e(row["date"])}</summary><blockquote lang="{row["language"]}">{e(row["quote"])}</blockquote><dl><dt>Origem da tradição</dt><dd>{e(row["origin"])}</dd><dt>Base / filiação</dt><dd>{e(row["base"])}</dd></dl><p>{e(row["note"])}</p>{refs(row)}</details>' for row in data['editions'])
    words=[]
    for row in data['words']:
        examples='<ul class="ad-comparisons">'+''.join(f'<li><strong lang="{editions[sid]["language"]}">{e(fragment)}</strong><a href="#edicao-{e(sid)}">{LANGUAGES[editions[sid]["language"]]} · {e(editions[sid]["name"])}<small>{e(editions[sid]["date"])}</small></a></li>' for sid,fragment in row['examples'])+'</ul>'
        links=' · '.join(f'<a href="#comentario-{e(cid)}">{e(next(c["author"] for c in data["comments"] if c["id"]==cid))}</a>' for cid in row['comments'])
        words.append(f'<article id="palavra-{row["word"]}" class="ad-word"><h2>{e(row["title"])}</h2><p class="ad-tag">{e(row["role"])}</p><p>{e(row["summary"])}</p><details><summary>Comparar as traduções e aprofundar</summary>{examples}<p>{e(row["changes"])}</p><p class="ad-caution">{e(row["warning"])}</p><p>Comentários relacionados: {links}</p>{refs(row)}</details></article>')
    comments=''.join(f'<details class="ad-comment" id="comentario-{e(row["id"])}"><summary>{e(row["author"])} · {e(row["title"])}</summary><p class="ad-tag">{e(row["kind"])}</p><p><strong>{e(row["work"])}</strong> · {e(row["locus"])} · {e(row["date"])}</p>'+''.join(f'<p>{e(p)}</p>' for p in row['paragraphs'])+f'<p class="ad-caution">{e(row["limit"])}</p><p><strong>Volta à leitura:</strong> {e(row["return_to"])}</p>{refs(row)}</details>' for row in data['comments'])
    exercises=''.join(f'<article class="ad-exercise" id="{e(row["id"])}"><h3>{e(row["question"])}</h3><details><summary>Conferir a comparação · sem pontos</summary><p>{e(row["answer"])}</p>{refs(row)}</details></article>' for row in data['exercises'])
    bibliography=''.join(f'<li id="fonte-{e(row["id"])}"><h3>{e(row["title"])}</h3><p>{e(row["kind"])} · {e(row["locus"])}</p><p>{e(row["supports"])}</p><p><a href="{e(row["url"],quote=True)}">Consultar a fonte</a> · {e("Fonte local" if row["status"]=="local" else "Consultada em "+row["accessed_at"][:10])}</p></li>' for row in data['sources'])
    failures=sum(row['status']!=200 for row in audit['attempts'])
    content={'EDITION_COUNT':str(len(data['editions'])),'TITLE':e(data['title']),'VERSE':e(verse),'SCOPE':e(data['scope']),'METHOD':'<ul>'+''.join(f'<li>{e(p)}</li>' for p in data['method'])+'</ul>','TIMELINE':milestones,'TRANSLATIONS':translations,'WORDS':''.join(words),'COMMENTS':comments,'EXERCISES':exercises,'SOURCES':bibliography,'PENDING':'<ul>'+''.join(f'<li>{e(p)}</li>' for p in data['pending'])+'</ul>','COUNTS':f'{len(data["editions"])} testemunhos de tradução · {len(data["comments"])} comentários · {len(data["sources"])} fontes utilizadas · {len(audit["attempts"])} tentativas de obtenção registradas, {failures} sem HTTP 200'}
    template=(root/'templates/adendo-genesis.html').read_text()
    for marker,value in content.items():template=template.replace('{{'+marker+'}}',value)
    for asset in ['style.css','adendo.css','adendo.js']:
        digest=hashlib.sha256((root/'assets'/asset).read_bytes()).hexdigest()
        template=template.replace('../../assets/'+asset+'"','../../assets/'+asset+'?v='+digest+'"')
    if '{{' in template:raise ValueError('Marcador do adendo não substituído')
    return {root/'adendos/genesis-1-1/index.html':template}
