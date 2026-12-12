"""Contagem reprodutível de inventários flexionais editoriais, não lematização automática."""
from collections import Counter
from html import escape
import hashlib
import json
from urllib.parse import quote

from legacy_text import normalize, exact_word

EDITORIAL='data/adendos/genesis-1-1-flexoes.json'
REPORT='data/adendos/genesis-1-1-flexoes-contagens.json'


def address(row):return (row['book'],row['chapter'],row['verse'],row['word'])


def bracket_flags(surfaces):
    """Marca letras dentro de colchetes sem tirar nem renumerar tokens do original."""
    depth=0;result=[]
    for surface in surfaces:
        inside=False
        for char in surface:
            if char=='[':depth+=1
            elif char==']':
                depth-=1
                if depth<0:raise ValueError('Colchetes desequilibrados no corpus')
            elif char.isalpha() and depth:inside=True
        result.append(inside)
    if depth:raise ValueError('Trecho entre colchetes atravessa versículos; exige revisão')
    return result


def build(root,library=None,catalog=None):
    raw=(root/EDITORIAL).read_bytes();data=json.loads(raw)
    if data.get('schema_version')!=1 or data.get('id')!='genesis-1-1-flexoes':raise ValueError('Esquema flexional incompatível')
    if [r['id'] for r in data['entries']]!=['in','principium','creo','deus','caelum','et','terra'] or [r['word'] for r in data['entries']]!=list(range(1,8)):
        raise ValueError('Inventário não cobre as sete palavras na ordem')
    if not data.get('method'):raise ValueError('Método flexional ausente')
    catalog=catalog or json.loads((root/'data/catalogo.json').read_text())
    books=[r['id'] for r in catalog]
    if len(books)!=len(set(books)) or set(books)!={p.stem for p in (root/'corpus/vulgate').glob('*.txt')}:
        raise ValueError('Catálogo flexional não corresponde ao corpus')
    source_data=json.loads((root/'data/adendos/genesis-etimologias-fontes.json').read_text())
    source_ids={r['id'] for r in source_data['sources']}
    lookup={};exclusions={};by_id={};seen_exclusions=set()
    for entry in data['entries']:
        if not entry.get('title') or not entry.get('paragraphs') or not entry.get('examples') or not entry.get('sources') or not set(entry['sources'])<=source_ids:
            raise ValueError('Análise flexional sem contexto, conteúdo ou fonte')
        rows={r['key']:r for r in entry['forms']}
        if len(rows)!=len(entry['forms']):raise ValueError('Forma repetida; análises sincréticas devem ser reunidas')
        for key,row in rows.items():
            if normalize(key)!=key or exact_word(key)!=key or key in lookup or not row.get('label') or not row.get('analysis'):
                raise ValueError('Forma inválida ou sobreposição de inventários')
            lookup[key]=(entry['id'],key,False)
        for clitic,base in entry['clitics'].items():
            if clitic!=base+'que' or base not in rows or clitic in lookup:
                raise ValueError('Enclítica não declarada ou sobreposta')
            lookup[clitic]=(entry['id'],base,True)
        for group in entry['exclusions']:
            if group['key'] not in rows or not group.get('reason') or not group.get('references'):raise ValueError('Exclusão flexional sem evidência')
            for row in group['references']:
                pos=address(row)
                if pos in exclusions:raise ValueError('Exclusão repetida')
                exclusions[pos]=(entry['id'],group['key'],row['surface'])
        by_id[entry['id']]=dict(entry,forms=[dict(row,count=0,free_count=0,enclitic_count=0,bracket_count=0,outside_brackets=0,excluded_count=0,spellings=[]) for row in entry['forms']])
    counted={};spellings={};contexts={};checks=[]
    for entry in by_id.values():
        for row in entry['forms']:counted[(entry['id'],row['key'])]=row
        for example in entry['examples']:checks.append((entry['id'],example,False))
    reviews=data['context_reviews']['creata']
    if len({address(r) for r in reviews})!=len(reviews):raise ValueError('Revisão contextual duplicada')
    checks.extend(('creo',r,True) for r in reviews)
    checked={};position=0;chapters=set();verses=0;bracket_tokens=0;manifest=[]
    for meta in catalog:
        book=meta['id'];content=(root/'corpus/vulgate'/f'{book}.txt').read_bytes()
        manifest.append(dict(book=book,sha256=hashlib.sha256(content).hexdigest(),bytes=len(content)))
        for line in content.decode('utf-8').splitlines():
            if not line.strip():continue
            ch,v,text=line.split('\t',2);ch=int(ch);v=int(v);chapters.add((book,ch));verses+=1
            surfaces=text.split();flags=bracket_flags(surfaces)
            for word,(surface,bracket) in enumerate(zip(surfaces,flags),1):
                position+=1;bracket_tokens+=bracket;spelling=exact_word(surface);key=normalize(spelling)
                pos=(book,ch,v,word);member=lookup.get(key)
                if pos in exclusions:
                    eid,base,expected=exclusions[pos]
                    if surface!=expected or member!=(eid,base,False):raise ValueError('Exclusão não corresponde à ocorrência do corpus')
                    counted[(eid,base)]['excluded_count']+=1;seen_exclusions.add(pos);member=None
                if member:
                    eid,base,clitic=member;row=counted[(eid,base)]
                    row['count']+=1;row['enclitic_count' if clitic else 'free_count']+=1;row['bracket_count']+=bracket;row['outside_brackets']+=not bracket
                    identity=(eid,base,spelling)
                    if identity not in spellings:
                        item=dict(spelling=spelling,count=0,enclitic=clitic,first=dict(book=book,chapter=ch,verse=v,word=word,surface=surface,position=position))
                        spellings[identity]=item;row['spellings'].append(item)
                    spellings[identity]['count']+=1
                    contexts[pos]=dict(book=book,chapter=ch,verse=v,word=word,surface=surface,text=text,position=position,bracket=bracket,entry=eid,key=base)
    if seen_exclusions!=exclusions.keys():raise ValueError('Exclusão fora do corpus')
    for eid,row,is_review in checks:
        token=contexts.get(address(row))
        if not token or token['entry']!=eid or token['surface']!=row['surface'] or (is_review and token['key']!='creata'):
            raise ValueError('Exemplo ou revisão flexional diverge do corpus')
        checked[address(row)]=token
    if {address(r) for r in reviews}!={pos for pos,r in contexts.items() if r['entry']=='creo' and r['key']=='creata'}:
        raise ValueError('Revisão de creata deve cobrir todas as suas ocorrências')
    if any(r['analysis'] not in ('feminino singular','neutro plural') for r in reviews):raise ValueError('Leitura de creata desconhecida')
    results=[]
    for entry in by_id.values():
        if entry['surface']!=data['verse'].split()[entry['word']-1]:raise ValueError('Palavra de Gn 1,1 alterada')
        entry['examples']=[dict(row,**{k:checked[address(row)][k] for k in ['text','position','bracket']}) for row in entry['examples']]
        for field in ['count','free_count','enclitic_count','bracket_count','outside_brackets','excluded_count']:
            entry[field]=sum(row[field] for row in entry['forms'])
        entry['attested_forms']=sum(row['count']>0 for row in entry['forms'])
        if not entry['count']:raise ValueError('Lema de Gn 1,1 sem ocorrências')
        results.append(entry)
    original=(root/'corpus/vulgate/Genesis.txt').read_text().splitlines()[0].split('\t',2)[2]
    if data['verse']!=original:raise ValueError('Versículo flexional difere do corpus')
    # O parâmetro opcional permite conferir o contexto já carregado pelo gerador principal.
    if library is not None and library['Genesis']['1'][0]['text']!=original:raise ValueError('Biblioteca de outra versão')
    return dict(schema_version=1,id=data['id'],verse=original,method=data['method'],editorial_sha256=hashlib.sha256(raw).hexdigest(),corpus=dict(books=len(books),chapters=len(chapters),verses=verses,tokens=position,bracket_tokens=bracket_tokens,manifest=manifest),entries=results,context_reviews=dict(creata=reviews,creata_counts=dict(Counter(r['analysis'] for r in reviews))),total=sum(e['count'] for e in results))


def n(value):return f'{value:,}'.replace(',','.')


def reader_link(row):return '../../index.html#'+quote(row['book'],safe='')+f'/{row["chapter"]}/{row["verse"]}/{row["word"]}'


def render(report):
    e=escape;cards=[]
    def forms_table(rows):
        lines=[]
        for row in rows:
            exact=' · '.join(f'<span lang="la">{e(s["spelling"])}</span> {n(s["count"])}'+(' (com -que)' if s['enclitic'] else '') for s in row['spellings']) or 'Nenhuma ocorrência atribuída a esta forma.'
            note=f'<p class="muted">{n(row["bracket_count"])} entre colchetes · {n(row["outside_brackets"])} fora deles.</p>' if row['bracket_count'] else ''
            excluded=f'<p class="ad-caution">{n(row["excluded_count"])} tokens homógrafos excluídos por pertencerem a outro lema; veja a auditoria contextual.</p>' if row['excluded_count'] else ''
            links=' · '.join(f'<a target="_blank" rel="noopener" href="{e(reader_link(s["first"]),quote=True)}">{e(s["spelling"])}: primeira ocorrência (nova aba)</a>' for s in row['spellings'])
            lines.append(f'<tr id="flexao-{e(row["key"])}" data-flexion="{e(row["key"])}"><th scope="row"><span lang="la">{e(row["label"])}</span><p>{e(row["analysis"])}</p><details><summary>Grafias, contagem e referências</summary><p>{exact}</p>{note}{excluded}<p>{links}</p></details></th><td>{n(row["free_count"])}</td><td>{n(row["enclitic_count"])}</td><td><strong>{n(row["count"])}</strong></td></tr>')
        return '<div class="ad-flex-table" role="region" aria-label="Contagens de formas flexionais; tabela rolável horizontalmente" tabindex="0"><table><thead><tr><th scope="col">Forma de referência / análise possível</th><th scope="col">Livre</th><th scope="col">Com -que</th><th scope="col">Total</th></tr></thead><tbody>'+''.join(lines)+'</tbody></table></div>'
    for entry in report['entries']:
        observed=[r for r in entry['forms'] if r['count']];zeros=[r for r in entry['forms'] if not r['count']]
        paragraphs=''.join(f'<p>{e(p)}</p>' for p in entry['paragraphs'])
        examples=''.join(f'<li><a href="{e(reader_link(r),quote=True)}" target="_blank" rel="noopener">{e(r["book"])} {r["chapter"]},{r["verse"]} · palavra {r["word"]} (nova aba)</a><blockquote lang="la">{e(r["text"])}</blockquote><p>{e(r["explanation"])}</p></li>' for r in entry['examples'])
        refs='<p class="ad-refs">Fontes de formas e usos: '+' · '.join(f'<a href="#et-fonte-{e(s)}">{e(s)}</a>' for s in entry['sources'])+'</p>'
        empty=f'<details class="ad-flex-zero"><summary>Formas de referência sem ocorrência atribuída neste corpus · {len(zeros)}</summary><p>Zero não é inexistência em latim. As análises indicam possibilidades do paradigma, não usos bíblicos atestados. Perífrases com esse não são contadas como palavras únicas.</p>{forms_table(zeros)}</details>' if zeros else ''
        totals=f'<p class="ad-flex-totals"><strong>{n(entry["count"])} ocorrências</strong> no conjunto das formas de <span lang="la">{e(entry["id"])}</span> · {n(entry["free_count"])} livres + {n(entry["enclitic_count"])} com -que · {entry["attested_forms"]} formas de referência atestadas.</p><p class="muted">No total: {n(entry["bracket_count"])} entre colchetes e {n(entry["outside_brackets"])} fora deles. Caixa e acentos não são flexões adicionais.</p>'
        cards.append(f'<details class="ad-flexion" id="flexoes-{entry["word"]}"><summary>{entry["word"]} · <span lang="la">{e(entry["surface"])}</span> — {e(entry["title"])}</summary>{totals}{paragraphs}{forms_table(observed)}{empty}<details><summary>Comparar as construções no corpus · exemplos comentados</summary><ol>{examples}</ol></details>{refs}<p><a href="#palavra-{entry["word"]}">Voltar à palavra no versículo</a></p></details>')
    overview='<ul>'+''.join(f'<li><a href="#flexoes-{r["word"]}"><span lang="la">{e(r["surface"])}</span></a> → <span lang="la">{e(r["id"])}</span>: <strong>{n(r["count"])}</strong> ocorrências no conjunto das formas'+(' · invariável' if r['id'] in ('in','et') else '')+'</li>' for r in report['entries'])+'</ul>'
    return '<section id="flexoes"><h2>Outras flexões e suas ocorrências na Bíblia</h2><p>O que muda quando a palavra entra em outra construção? Esta análise cobre as sete palavras de Gn 1,1 no <strong>corpus latino local de '+n(report['corpus']['books'])+' livros, '+n(report['corpus']['verses'])+' versículos e '+n(report['corpus']['tokens'])+' tokens</strong>. Não é uma contagem de todas as edições bíblicas, nem uma distribuição automática por caso ou sentido.</p><p class="ad-caution">A transcrição inclui trechos entre colchetes, como notas editoriais, títulos e o prólogo de Eclesiástico. As contagens integrais os conservam; cada ficha informa também a parcela fora deles. Não confundir o recorte gráfico fora de colchetes com uma edição crítica depurada.</p><p><strong>Resumo por lema:</strong> os totais abaixo somam as formas do lema, não apenas a grafia de Gn 1,1. Assim, o total de creo não é a frequência isolada de creávit; cada flexão tem sua linha na ficha.</p>'+overview+'<details><summary>Método: forma, lema, -que, grafia e limites das contagens</summary>'+''.join(f'<p>{e(p)}</p>' for p in report['method'])+'</details><p>As formas de referência usam macrons para quantidade vocálica; as grafias efetivamente contadas, com acentos e ligaturas do corpus, ficam na expansão de cada linha. <strong>Livre + com -que = total</strong>; uma forma com dois casos possíveis é contada apenas uma vez.</p>'+''.join(cards)+'<p><a href="../../data/adendos/genesis-1-1-flexoes.json">Análises, inventário e exclusões por ocorrência</a> · <a href="../../data/adendos/genesis-1-1-flexoes-contagens.json">Contagens geradas, grafias e referências</a> · <a href="../../docs/FLEXOES-GN-1-1.md">Relatório completo e reprodução</a>. Todo o conteúdo desta seção funciona offline, inclusive os exemplos; abrir o leitor em nova aba é opcional.</p></section>'


def markdown(report):
    lines=['# Flexões das sete palavras de Gn 1,1','',f'Contagem do corpus local: **{report["corpus"]["books"]} livros, {n(report["corpus"]["verses"])} versículos, {n(report["corpus"]["tokens"])} tokens**. Não é frequência universal em todas as Bíblias.','']
    lines.extend(f'{i}. {p}' for i,p in enumerate(report['method'],1));lines+=['','## Visão geral','','| Palavra de Gn 1,1 | Livres | Com -que | Total | Entre colchetes | Fora deles |','|---|---:|---:|---:|---:|---:|']
    for entry in report['entries']:lines.append('| '+entry['surface']+' → '+entry['id']+' | '+' | '.join(n(entry[k]) for k in ['free_count','enclitic_count','count','bracket_count','outside_brackets'])+' |')
    for entry in report['entries']:
        lines+=['',f'## {entry["word"]}. {entry["surface"]} — {entry["title"]}','']+[p+'\n' for p in entry['paragraphs']]+['','### Formas atestadas','','| Referência | Análise possível | Livres | Com -que | Total | Grafias exatas e subtotais |','|---|---|---:|---:|---:|---|']
        for row in entry['forms']:
            if row['count']:lines.append('| '+row['label']+' | '+row['analysis']+' | '+' | '.join(n(row[k]) for k in ['free_count','enclitic_count','count'])+' | '+'; '.join(s['spelling']+' '+n(s['count']) for s in row['spellings'])+' |')
        zero=[r for r in entry['forms'] if not r['count']]
        if zero:lines+=['','### Paradigma de referência: formas sem ocorrência atribuída','']+[f'- `{r["label"]}`: **0** — {r["analysis"]}'+(f' ({r["excluded_count"]} homógrafos de outro lema excluídos).' if r['excluded_count'] else '.') for r in zero]
        lines+=['','### Exemplos comentados','']
        for row in entry['examples']:lines +=[f'- **{row["book"]} {row["chapter"]},{row["verse"]}, palavra {row["word"]}**: `{row["surface"]}` — {row["explanation"]}']
        lines+=['','Fontes: '+', '.join(entry['sources'])+' em [bibliografia etimológica auditada](../data/adendos/genesis-etimologias-fontes.json). Releitura das seções de flexão em cache, sem nova obtenção HTTP.']
    lines+=['','## Reprodução e controle','','Edite `data/adendos/genesis-1-1-flexoes.json`. `scripts/flexoes_genesis.py` conta diretamente os arquivos do corpus, valida as exclusões por posição, confere os exemplos e a revisão dos 15 creáta, e gera este relatório e o JSON de contagens. O gerador principal integra a seção somente à biblioteca de Gn 1,1. As famílias provisórias e os IDs dos três índices permanecem inalterados.','','```sh','python3 scripts/construir.py','python3 scripts/construir.py --check','sh scripts/construir_haskell.sh build','sh scripts/construir_haskell.sh check','python3 -m unittest discover -s tests -q','node tests/flexions-browser.cjs','```','','Os hashes de cada livro e da camada editorial acompanham o JSON gerado. Reproduzir as somas não certifica os sentidos nem dispensa revisão filológica. Não houve classificação sintática integral das '+n(report['total'])+' ocorrências selecionadas. A distinção entre contagem gráfica e contagem por caso é essencial, inclusive em Deus, Dei, cæli, terræ e creáta.']
    return '\n'.join(lines)+'\n'


def outputs(root,report):
    return {root/REPORT:json.dumps(report,ensure_ascii=False,indent=2)+'\n',root/'docs/FLEXOES-GN-1-1.md':markdown(report)}
