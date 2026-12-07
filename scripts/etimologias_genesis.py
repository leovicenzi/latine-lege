"""Camada etimológica editorial compartilhada, sem rede ou inferência em execução."""
from html import escape
import json
from urllib.parse import urlparse

RELATIONS={'herança','empréstimo','empréstimo erudito','empréstimo por intermediário','família próxima','cognato distante','contraste','continuação latina','latinismo de feição culta','herança de derivado latino','família histórica por intermediário','herança e fusão de paradigmas','continuação latina por vias distintas','família por intermediário latino','transmissão latina com intermediário discutido','fonte de empréstimo','transmissão latina','empréstimo em tradição textual','supleção'}
LANGUAGES={'la':'Latim','pt':'Português','es':'Espanhol','it':'Italiano','fr':'Francês','en':'Inglês','grc':'Grego antigo'}

def load(root,slug,verse):
    data=json.loads((root/'data/adendos/genesis-etimologias.json').read_text())
    source_data=json.loads((root/'data/adendos/genesis-etimologias-fontes.json').read_text())
    audit=json.loads((root/'data/adendos/genesis-etimologias-consultas.json').read_text())
    if slug == 'genesis-1-3':
        extension=json.loads((root/'data/adendos/genesis-1-3-etimologias.json').read_text())
        extra_sources=json.loads((root/'data/adendos/genesis-1-3-etimologias-fontes.json').read_text())
        extra_audit=json.loads((root/'data/adendos/genesis-1-3-etimologias-consultas.json').read_text())
        if any(part.get('schema_version')!=1 for part in (extension,extra_sources,extra_audit)):
            raise ValueError('Extensão etimológica incompatível')
        data['entries'].extend(extension['entries'])
        if set(data['verses']) & set(extension['verses']):
            raise ValueError('Versículo etimológico duplicado na extensão')
        data['verses'].update(extension['verses'])
        source_data['sources'].extend(extra_sources['sources'])
        audit['attempts'].extend(extra_audit['attempts'])
    if any(part.get('schema_version')!=1 for part in (data,source_data,audit)):
        raise ValueError('Esquema etimológico incompatível')
    def unique(rows):
        ids=[row['id'] for row in rows]
        if len(set(ids))!=len(ids) or any(not value or any(c not in 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-' for c in value) for value in ids):
            raise ValueError('ID etimológico inválido ou duplicado')
        return {row['id']:row for row in rows}
    entries=unique(data['entries']);sources=unique(source_data['sources']);attempts=unique(audit['attempts'])
    used=set()
    def refs(row):
        values=row.get('sources',[])
        if not values or not set(values)<=sources.keys():raise ValueError('Fonte etimológica ausente')
        used.update(values)
    for entry in entries.values():
        if not entry.get('lemma') or any(not entry.get(k) or not all(isinstance(p,str) and p for p in entry[k]) for k in ('formation','history','warnings')):
            raise ValueError('Análise etimológica incompleta')
        refs(entry)
        if not entry.get('relatives'):raise ValueError('Comparação etimológica ausente')
        for relative in entry['relatives']:
            if relative.get('relation') not in RELATIONS or relative.get('language') not in LANGUAGES or not all(relative.get(k) for k in ('term','via','certainty')):
                raise ValueError('Ligação etimológica sem classificação ou limites')
            refs(relative)
            if not set(relative['sources'])<=set(entry['sources']):raise ValueError('Fonte da ligação ausente na ficha')
    if used!=sources.keys():raise ValueError('Fonte etimológica não utilizada')
    for source in sources.values():
        attempt=attempts.get(source['id'])
        if not all(source.get(k) for k in ('title','kind','supports','accessed_at')) or urlparse(source['url']).scheme!='https' or len(source['sha256'])!=64:
            raise ValueError('Fonte etimológica incompleta')
        if not attempt or attempt.get('status')!=200 or attempt.get('assessment')!='consultada e utilizada' or any(attempt.get(k)!=source[k] for k in ('url','sha256')):
            raise ValueError('Fonte etimológica sem auditoria correspondente')
    seen=set()
    for key,record in data['verses'].items():
        words=record['words'];tokens=record['verse'].split()
        if [w['word'] for w in words]!=list(range(1,len(tokens)+1)) or [w['surface'] for w in words]!=tokens:
            raise ValueError('Cobertura etimológica não preserva cada posição do texto')
        for word in words:
            if word.get('entry') not in entries or not word.get('form') or not word.get('return_to'):
                raise ValueError('Ocorrência etimológica sem lema, forma ou retorno contextual')
            seen.add(word['entry'])
    if seen!=entries.keys():raise ValueError('Lema etimológico sem ocorrência')
    if slug not in data['verses'] or data['verses'][slug]['verse']!=verse:
        raise ValueError('Etimologia não corresponde ao versículo do corpus')
    return data,entries,sources,audit


def render(root,slug,verse):
    data,entries,sources,audit=load(root,slug,verse)
    e=escape
    def refs(row):
        return '<p class="ad-refs">Fontes etimológicas: '+' · '.join(f'<a href="#et-fonte-{e(sid)}">{e(sources[sid]["title"])}</a>' for sid in row['sources'])+'</p>'
    def paragraphs(rows):return ''.join(f'<p>{e(text)}</p>' for text in rows)
    words=data['verses'][slug]['words'];cards=[];selected=set()
    for word in words:
        entry=entries[word['entry']];selected.update(entry['sources'])
        relatives='<ul class="ad-etym-relatives">'+''.join(f'<li><strong lang="{row["language"]}">{e(row["term"])}</strong> · {LANGUAGES[row["language"]]}<p class="ad-tag">{e(row["relation"])}</p><p>{e(row["via"])}</p><p class="muted">{e(row["certainty"])}</p>{refs(row)}</li>' for row in entry['relatives'])+'</ul>'
        back=f'<a href="#palavra-{word["word"]}">Voltar à palavra na leitura contextual</a>'
        # O comentário correto tem IDs diferentes nas duas bibliotecas.
        theological='<p><a href="#comentario-jeronimo">Conferir o argumento de Jerônimo e seus limites</a></p>' if entry['id']=='principium' else ''
        cards.append(f'<details class="ad-etymology" id="etimologia-{word["word"]}"><summary>{word["word"]} · <span lang="la">{e(word["surface"])}</span> — {e(entry["lemma"])}</summary><p class="ad-tag">Forma e contexto · Gn 1,{slug[-1]}, palavra {word["word"]}</p><p>{e(word["form"])}</p><h3>Formação: o que pertence à base e à flexão?</h3>{paragraphs(entry["formation"])}<h3>História da palavra e dos sentidos</h3>{paragraphs(entry["history"])}{theological}<h3>Parentes, transmissão e contrastes</h3>{relatives}<h3>Limites e falsas pistas</h3>'+''.join(f'<p class="ad-caution">{e(p)}</p>' for p in entry['warnings'])+f'<p><strong>Volta ao versículo:</strong> {e(word["return_to"])}</p><p>{back}</p>{refs(entry)}</details>')
    bibliography=''.join(f'<li id="et-fonte-{e(sid)}"><h3>{e(sources[sid]["title"])}</h3><p>{e(sources[sid]["kind"])}</p><p>{e(sources[sid]["supports"])}</p><p><a href="{e(sources[sid]["url"],quote=True)}">Abrir o verbete consultado</a> · {e(sources[sid]["accessed_at"][:10])}</p></li>' for sid in sorted(selected))
    count=len({w['entry'] for w in words})
    return '<section id="etimologia"><h2>Etimologia palavra por palavra</h2><p>Uma história lexical não é uma tradução automática nem uma prova teológica. Cada ficha separa <strong>forma, formação, mudança de sentido, transmissão e incerteza</strong>, e termina voltando à frase.</p>'+f'<p class="muted">{len(words)} posições · {count} lemas · {len(selected)} fontes etimológicas utilizadas nesta página. Auditoria deste conjunto etimológico: {len(audit["attempts"])} tentativas, distinta da contagem de traduções e comentários.</p><details><summary>Como ler as relações e as notações etimológicas</summary>{paragraphs(data["method"])}</details>'+''.join(cards)+'<details class="ad-etym-sources"><summary>Bibliografia etimológica desta página</summary><ol class="ad-sources">'+bibliography+'</ol></details><p><a href="../../data/adendos/genesis-etimologias.json">Análises e ocorrências</a> · <a href="../../data/adendos/genesis-etimologias-fontes.json">Fontes anotadas</a> · <a href="../../data/adendos/genesis-etimologias-consultas.json">Consultas, descartes e falhas</a> · <a href="../../docs/ETIMOLOGIA-GN-1-1-2.md">Método e pesquisa inicial</a> · <a href="../../docs/BIBLIOTECA-GN-1-3.md">Extensão, dados e limites de Gn 1,3</a>. Todo o texto das fichas funciona offline; links externos são opcionais.</p></section>'
