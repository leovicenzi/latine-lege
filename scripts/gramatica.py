"""Diagnósticos gramaticais: separar grafia integral, inventário parcial e contexto revisto."""
from collections import Counter
from html import escape
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import quote
from frequencia import normalize
from indices import exact_word
from flexoes_genesis import bracket_flags

ROOT = Path(__file__).resolve().parents[1]
EDITORIAL = 'data/gramatica-contextual.json'
REPORT = 'data/gramatica-contagens.json'
TENSES = [('present','Presente'),('imperfect','Imperfeito'),('perfect','Perfeito'),('pluperfect','Mais-que-perfeito'),('future','Futuro'),('future_perfect','Futuro perfeito')]
COLUMNS = [('indicative','active','Ind. ativa'),('indicative','passive','Ind. passiva'),('subjunctive','active','Subj. ativa'),('subjunctive','passive','Subj. passiva'),('imperative','active','Imper. ativa'),('imperative','passive','Imper. passiva'),('imperative','deponent','Imper. deponente')]

def n(value): return f'{value:,}'.replace(',', '.')
def pct(count,total): return f'{100*count/total:.2f}%'.replace('.', ',') if total else '—'
def link(row,prefix=''):
    return prefix+'index.html#'+quote(row['ref'].split(':')[0])+ '/'+row['ref'].split(':')[1]+'/'+row['ref'].split(':')[2]+'/'+str(row.get('word',row.get('span',[1])[0]))
def ref(row):
    b,c,v=row['ref'].split(':');return ('Gn' if b=='Genesis' else b)+f' {c},{v}'
def read_json(path):return json.loads(path.read_text())

def build(root=ROOT, flexions=None, editorial=None):
    data = json.loads(json.dumps(editorial)) if editorial is not None else read_json(root/EDITORIAL)
    if data.get('schema_version') != 1: raise ValueError('Schema gramatical incompatível')
    cases=[r[0] for r in data['cases']];decls=[r['id'] for r in data['declensions']];sigs=[r[0] for r in data['signatures']]
    if cases!=['nom','gen','dat','acc','abl','voc','loc'] or decls!=list('12345'):raise ValueError('Eixos gramaticais inválidos')
    if len(sigs)!=len(set(sigs)):raise ValueError('Assinaturas duplicadas')
    scope=data['reviewed_scope'];scope_refs=scope['refs'];scope_set=set(scope_refs)
    if not scope_refs or len(scope_refs)!=len(scope_set) or not scope.get('label'):raise ValueError('Recorte contextual vazio/duplicado')
    contextual_lemmas=set(data['contextual_lemmas'])
    if len(contextual_lemmas)!=len(data['contextual_lemmas']):raise ValueError('Lema contextual duplicado')
    lexicon={};forms=set()
    for verb in data['verbs']:
        if verb['lemma'] in lexicon or not verb['forms']:raise ValueError('Inventário verbal duplicado/vazio')
        lexicon[verb['lemma']]=verb
        for row in verb['forms']:
            f=row['form']
            if f!=normalize(f) or exact_word(f)!=f or f in forms or row['signature'] not in sigs:raise ValueError('Forma repetida ou assinatura inválida')
            if row['signature']=='ambiguous' and not row.get('note'):raise ValueError('Ambiguidade sem descrição')
            forms.add(f)
    corpus={};suffixes={length:Counter() for length in (1,2,3)};suffix_brackets={length:Counter() for length in (1,2,3)}
    hits={f:dict(count=0,bracket_count=0,spellings=Counter(),first=None) for f in forms}
    tokens=brackets=0;manifest=[];books=read_json(root/'data/catalogo.json')
    if len(books)!=73:raise ValueError('Corpus gramatical exige catálogo integral')
    for book in books:
        path=root/f'corpus/vulgate/{book["id"]}.txt';raw=path.read_bytes();manifest.append(dict(book=book['id'],sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw)))
        for line in raw.decode().splitlines():
            if not line.strip():continue
            ch,ve,text=line.split('\t',2);address=f'{book["id"]}:{ch}:{ve}'
            if address in corpus:raise ValueError('Referência duplicada')
            corpus[address]=text;surfaces=text.split();flags=bracket_flags(surfaces)
            for word,(surface,inside) in enumerate(zip(surfaces,flags),1):
                key=normalize(exact_word(surface));tokens+=1;brackets+=inside
                for length in (1,2,3):
                    ending=key[-length:] if len(key)>=length else '<curtas>'
                    suffixes[length][ending]+=1;suffix_brackets[length][ending]+=inside
                if key in hits:
                    row=hits[key];row['count']+=1;row['bracket_count']+=inside;row['spellings'][surface]+=1
                    if row['first'] is None:row['first']=dict(ref=address,word=word,surface=surface)
    def context(row,unit=False):
        if row['ref'] not in corpus:raise ValueError('Referência gramatical ausente')
        matches=list(re.finditer(r'\S+',corpus[row['ref']]))
        start,end=row['span'] if unit else (row['word'],row['word'])
        if any(type(i)is not int for i in [start,end]) or not 1<=start<=end<=len(matches):raise ValueError('Intervalo gramatical inválido')
        actual=corpus[row['ref']][matches[start-1].start():matches[end-1].end()]
        if actual!=row['surface']:raise ValueError('Forma gramatical diverge do corpus')
        row['text']=corpus[row['ref']]
    if not scope_set <= corpus.keys():raise ValueError('Recorte ausente no corpus')
    seen=set();excluded=set()
    for row in data['exclusions']:
        if row['ref'] not in scope_set:raise ValueError('Exclusão fora do recorte')
        for category,items in row.items():
            if category=='ref':continue
            if category not in data['exclusion_policy']:raise ValueError('Categoria de exclusão inválida')
            for word,surface in items:
                occurrence=dict(ref=row['ref'],word=word,surface=surface);context(occurrence)
                key=(row['ref'],word)
                if key in excluded:raise ValueError('Exclusão duplicada')
                excluded.add(key)
    for decision in data['lexical_decisions']:
        if not decision.get('note') or not decision.get('sources'):raise ValueError('Decisão lexical sem fonte')
    for row,pending in [(x,False) for x in data['nouns']]+[(x,True) for x in data['pending_nouns']]:
        context(row)
        if row['ref'] not in scope_set or row['declension'] not in decls or row['number'] not in ['sg','pl']:raise ValueError('Substantivo fora do recorte/eixos')
        if pending:
            options=row.get('case_options',[])
            if len(options)<2 or len(set(options))!=len(options) or not set(options)<=set(cases) or not row.get('note') or 'case' in row:raise ValueError('Caso pendente sem alternativas/nota')
        elif row.get('case') not in cases or 'case_options' in row:raise ValueError('Caso inválido')
        key=(row['ref'],row['word'])
        if key in seen or key in excluded:raise ValueError('Substantivo contado duas vezes ou excluído')
        seen.add(key)
    occupied=set()
    for row,pending in [(x,False) for x in data['units']]+[(x,True) for x in data['pending_units']]:
        context(row,True)
        if row['ref'] not in scope_set or row['lemma'] not in contextual_lemmas or (row['mood'],row['voice']) not in {(m,v) for m,v,_ in COLUMNS}:raise ValueError('Unidade fora do recorte/eixos')
        if pending:
            options=row.get('tense_options',[])
            if len(options)<2 or len(set(options))!=len(options) or not set(options)<=dict(TENSES).keys() or not row.get('note') or 'tense' in row:raise ValueError('Tempo pendente sem alternativas/nota')
        elif row.get('tense') not in dict(TENSES) or 'tense_options' in row:raise ValueError('Tempo inválido')
        positions={(row['ref'],i) for i in range(row['span'][0],row['span'][1]+1)}
        if positions&occupied or positions&seen or positions&excluded:raise ValueError('Unidades sobrepostas/excluídas')
        occupied.update(positions)
    for row in data['examples']:context(row)
    sources=read_json(root/'data/gramatica-fontes.json')
    for attempt in sources['attempts']:
        if attempt['assessment']=='consultada e utilizada' and (attempt.get('status')!=200 or not re.fullmatch('[0-9a-f]{64}',attempt.get('sha256',''))):raise ValueError('Fonte usada sem evidência de obtenção')
    source_ids={s['id'] for s in sources['attempts'] if s['assessment']=='consultada e utilizada'}
    for decision in data['lexical_decisions']:
        if not set(decision['sources'])<=source_ids:raise ValueError('Decisão lexical com fonte não utilizada')
    for path in sources['reused']:
        if not (root/path).is_file():raise ValueError('Referência local ausente')
    report=dict(schema_version=1,editorial_sha256=hashlib.sha256((root/EDITORIAL).read_bytes()).hexdigest(),sources_sha256=hashlib.sha256((root/'data/gramatica-fontes.json').read_bytes()).hexdigest(),tokens=tokens,bracket_tokens=brackets,books=manifest,scope=data['scope'],limits=data['limits'],cases=data['cases'],declensions=data['declensions'],signatures=data['signatures'],priorities=data['priorities'],nouns=data['nouns'],units=data['units'],examples=data['examples'],reviewed_scope=scope,contextual_lemmas=data['contextual_lemmas'],lexical_decisions=data['lexical_decisions'],exclusion_policy=data['exclusion_policy'],exclusions=data['exclusions'],pending_nouns=data['pending_nouns'],pending_units=data['pending_units'],reviewed_tokens=sum(len(corpus[address].split()) for address in scope_refs),unit_tokens=sum(row['span'][1]-row['span'][0]+1 for row in data['units']),reviewed_unit_tokens=len(occupied),suffixes={},verbs=[],noun_inventory=[])
    for length in (1,2,3):
        report['suffixes'][str(length)]=[dict(ending=f,count=c,bracket_count=suffix_brackets[length][f]) for f,c in sorted(suffixes[length].items(),key=lambda x:(-x[1],x[0]))]
        if sum(suffixes[length].values())!=tokens:raise ValueError('Partição de terminações inconsistente')
    for verb in data['verbs']:
        row=dict(lemma=verb['lemma'],group=verb['group'],infinitive=verb['infinitive'],forms=[],profile={s:None for s in sigs})
        for f in verb['forms']:
            hit=hits[f['form']];row['forms'].append(dict(**f,count=hit['count'],bracket_count=hit['bracket_count'],first=hit['first'],spellings=dict(sorted(hit['spellings'].items()))))
            row['profile'][f['signature']]=(row['profile'][f['signature']] or 0)+hit['count']
        row['total']=sum(f['count'] for f in row['forms']);row['bracket_count']=sum(f['bracket_count'] for f in row['forms']);report['verbs'].append(row)
    report['verbs'].sort(key=lambda x:(-x['total'],x['lemma']))
    if flexions is None:flexions=read_json(root/'data/adendos/genesis-1-1-flexoes-contagens.json')
    report['global_case_counts']=None
    report['global_clause_tense_counts']=None
    report['global_verb_lemma_ranking']=None
    report['reused_flexions_editorial_sha256']=flexions['editorial_sha256']
    for entry in flexions['entries']:
        if entry['id'] in ('deus','terra','caelum','principium'):
            report['noun_inventory'].append(dict(lemma=entry['id'],word=entry['word'],total=entry['count'],forms=[{k:f[k] for k in ('key','label','analysis','count','free_count','enclitic_count','bracket_count')} for f in entry['forms']]))
    report['sources']=[r for r in sources['attempts'] if r['assessment']=='consultada e utilizada']
    return report

def heat(value,maximum):
    if value is None:return 'gm-na'
    if not value:return 'gm-h0'
    # floor(4*log(1+value)/log(1+maximum)) com potências inteiras.
    # Evita diferenças libm macOS/Linux exatamente nos limites das faixas.
    power=(1+value)**4
    level=max(k for k in range(5) if power >= (1+maximum)**k)
    return 'gm-h'+str(1+level)
def count_cell(value,maximum):
    return f'<td class="{heat(value,maximum)}">{n(value) if value is not None else "—"}</td>'
def verb_cell(value,maximum,forms):
    """Formas visíveis; não atribui uma conjugação a células sem inventário."""
    labels=''.join('<span class="gm-cell-form"><span lang="la">'+escape(text)+'</span>'+(' <span class="gm-unattested">(0)</span>' if not attested else '')+'</span>' for text,attested in forms)
    empty='Sem formas inventariadas' if value is None else 'Sem ocorrência na amostra'
    body=f'<div class="gm-cell-forms">{labels}</div>' if labels else f'<span class="gm-cell-empty">{empty}</span>'
    return f'<td class="{heat(value,maximum)} gm-verb-cell"><strong class="gm-cell-count">{n(value) if value is not None else "—"}</strong>{body}</td>'

def example(row,prefix=''):
    return f'<a href="{escape(link(row,prefix))}" target="_blank" rel="noopener"><span lang="la">{escape(row["surface"])}</span> · {escape(ref(row))} ↗</a>'
def legend():return '<p class="gm-legend"><span>Menor</span>'+''.join(f'<i class="gm-h{i}" aria-hidden="true"></i>' for i in range(1,6))+'<span>Maior · log(1+n) por mapa; números exatos nas células.</span></p>'

def render(r,prefix=''):
    e=escape;scope=e(r['reviewed_scope']['label']);moods={'indicative':'indicativo','subjunctive':'subjuntivo','imperative':'imperativo'};voices={'active':'ativa','passive':'passiva (forma)','deponent':'deponente · sentido ativo'};parts=['<section id="grammar-dashboard" class="gm" aria-labelledby="grammar-title"><p class="gm-eyebrow">Laboratório de padrões · decisões para ensinar</p><h2 id="grammar-title">A forma se repete. A relação precisa de contexto.</h2><p class="gm-lead">Nomes e verbos em painéis separados, sem converter automaticamente uma terminação em um caso ou tempo.</p>']
    parts += [f'<div class="gm-kpis"><article><span class="gm-badge">Corpus inteiro</span><strong>{n(r["tokens"])}</strong><span>tokens cotejados · 73 livros</span></article><article><span class="gm-badge gm-sample">Amostra contextual</span><strong>{r["reviewed_tokens"]} tokens</strong><span>{len(r["nouns"])} substantivos · {len(r["units"])} construções decididas; +{len(r["pending_nouns"])} casos / +{len(r["pending_units"])} tempos pendentes</span></article><article><span class="gm-badge gm-pending">Lacuna explícita</span><strong>Sem censo global</strong><span>de casos e tempos em contexto</span></article></div><p class="gm-warning"><strong>Não são três estimativas da mesma coisa.</strong> Grafias: contagem integral. Casos e tempos das construções: apenas revisão de {scope}. Inventário verbal: formas compatíveis em todo o corpus, não lematização completa. Nenhum mapa parcial representa a distribuição gramatical de toda a Bíblia.</p>']
    parts.append(f'<div class="gm-pair"><article class="gm-panel"><span class="gm-badge gm-sample">Substantivos revistos · {scope}</span><h3>Casos × declinações</h3><p>Uma ocorrência por substantivo com caso decidido. Não inclui adjetivos, pronomes ou usos limítrofes; inclui usos substantivos lexicalizados documentados. {len(r["pending_nouns"])} casos pendentes ficam fora deste mapa.</p>')
    counts=Counter((row['case'],row['declension']) for row in r['nouns']);maximum=max(counts.values(),default=1)
    parts.append('<div class="gm-scroll"><table class="gm-heat"><caption>Frequência contextual · '+str(len(r['nouns']))+' substantivos revistos, não corpus inteiro</caption><thead><tr><th scope="col">Caso</th>'+''.join(f'<th scope="col">{i}ª</th>' for i in range(1,6))+'<th scope="col"><abbr title="Total por caso">Σ</abbr></th></tr></thead><tbody>')
    for case,label,_ in r['cases']:parts.append(f'<tr><th scope="row">{e(label)}</th>'+''.join(count_cell(counts[(case,str(i))],maximum) for i in range(1,6))+f'<td class="gm-total">{sum(counts[(case,str(i))] for i in range(1,6))}</td></tr>')
    parts.append('</tbody><tfoot><tr><th scope="row">Total</th>'+''.join(f'<td class="gm-total">{sum(counts[(case,str(i))] for case,_,_ in r["cases"])}</td>' for i in range(1,6))+f'<td class="gm-total">{len(r["nouns"])}</td></tr></tfoot></table></div>'+legend()+'<p class="gm-note">Zero = não encontrado nos substantivos revistos do recorte declarado. Não significa ausência ou raridade na Bíblia.</p><details><summary>Ver cada substantivo e sua leitura</summary><ul class="gm-occurrences">')
    for row in r['nouns']:parts.append(f'<li>{example(row,prefix)} — {e(dict((k,v) for k,v,_ in r["cases"])[row["case"]])}, {row["declension"]}ª, {row["number"]}. {e(row.get("note",""))}</li>')
    parts.append(f'</ul></details></article><article class="gm-panel"><span class="gm-badge gm-sample">Construções revistas · {scope}</span><h3>Tempo × modo e voz</h3><p>O conjunto <span lang="la">facta est</span> conta uma vez como perfeito passivo, não como um presente adicional. {len(r["pending_units"])} construções com tempo pendente ficam fora deste mapa.</p>')
    counts=Counter((row['tense'],row['mood'],row['voice']) for row in r['units']);maximum=max(counts.values(),default=1)
    parts.append('<p class="gm-note" id="gm-context-scroll-hint">As formas ficam inteiras dentro de suas colunas. Se o mapa não couber, deslize a tabela para os lados; pelo teclado, foque a região da tabela e use as setas.</p><div class="gm-scroll" tabindex="0" role="region" aria-label="Mapa de construções verbais, com rolagem horizontal" aria-describedby="gm-context-scroll-hint"><table class="gm-heat gm-context-verbs"><caption>'+str(len(r['units']))+' construções em '+str(r['unit_tokens'])+' tokens verbais · amostra contextual</caption><thead><tr><th scope="col">Tempo</th>'+''.join(f'<th scope="col">{label}</th>' for _,_,label in COLUMNS)+'<th scope="col"><abbr title="Total por tempo">Σ</abbr></th></tr></thead><tbody>')
    for tense,label in TENSES:
        cells=[]
        for mood,voice,_ in COLUMNS:
            forms=list(dict.fromkeys(row['surface'] for row in r['units'] if (row['tense'],row['mood'],row['voice'])==(tense,mood,voice)))
            cells.append(verb_cell(counts[(tense,mood,voice)],maximum,[(form,True) for form in forms]))
        parts.append(f'<tr><th scope="row">{e(label)}</th>'+''.join(cells)+f'<td class="gm-total">{sum(counts[(tense,mood,voice)] for mood,voice,_ in COLUMNS)}</td></tr>')
    parts.append('</tbody><tfoot><tr><th scope="row">Total</th>'+''.join(f'<td class="gm-total">{sum(counts[(tense,mood,voice)] for tense,_ in TENSES)}</td>' for mood,voice,_ in COLUMNS)+f'<td class="gm-total">{len(r["units"])}</td></tr></tfoot></table></div>'+legend()+'<p class="gm-note">As formas conjugadas aparecem dentro das células, sem repetir grafias idênticas; o número continua contando todas as ocorrências da construção. Fiat/Fiant são subjuntivos jussivos, não imperativos morfológicos. Voz indica forma gramatical, não agente ou sentido: multiplicámini tem forma passiva e sentido reflexivo; dominámini é deponente com sentido ativo. Ait permanece pendente fora do mapa temporal. Não extrapole o capítulo para outros gêneros bíblicos.</p><details><summary>Ver as construções completas e conferir</summary><ul class="gm-occurrences">')
    for row in r['units']:parts.append(f'<li>{example(row,prefix)} — {e(row["lemma"])}, {e(dict(TENSES)[row["tense"]])}, '+moods[row['mood']]+', '+voices[row['voice']]+'. '+e(row.get('note',''))+'</li>')
    parts.append('</ul></details></article></div>')
    parts.append('<details class="gm-block"><summary>Decisões lexicais, exclusões e revisão pendente</summary><p>O recorte não é anotação de todas as classes. As pendências contam uma ocorrência/construção cada, mas não entram em dois casos/tempos no mapa.</p><h3>Decisões lexicais e de construção</h3><ul>')
    for row in r['lexical_decisions']:parts.append(f'<li><strong lang="la">{e(row["lemma"])}</strong> — {e(row["note"])} <small>{e(", ".join(row["sources"]))}</small></li>')
    parts.append('</ul><h3>Pendências fora dos mapas decididos</h3><ul>')
    for row in r['pending_nouns']+r['pending_units']:parts.append(f'<li>{example(row,prefix)} — {e(" / ".join(row.get("case_options",row.get("tense_options",[]))))}: {e(row["note"])}</li>')
    parts.append('</ul><h3>Exclusões por posição</h3><ul>')
    for category,note in r['exclusion_policy'].items():parts.append(f'<li>{e(category)}: {e(note)}</li>')
    parts.append('</ul><ul class="gm-occurrences">')
    for row in r['exclusions']:
        for category,items in row.items():
            if category!='ref':
                for word,surface in items:parts.append(f'<li>{example(dict(ref=row["ref"],word=word,surface=surface),prefix)} — posição {word}: {e(category)}</li>')
    parts.append('</ul></details>')
    parts.append('<details class="gm-block"><summary>Guia contextual · sete casos, cinco declinações e padrões que se confundem</summary><h3>Primeiro a relação, depois o nome do caso</h3><div class="gm-scroll"><table><thead><tr><th>Caso</th><th>Relação possível, não tradução automática</th><th>Exemplo revisto</th></tr></thead><tbody>')
    for case,label,description in r['cases']:
        row=next((x for x in r['nouns'] if x['case']==case),None) or next((x for x in r['examples'] if x['case']==case),None)
        parts.append(f'<tr><th scope="row">{e(label)}</th><td>{e(description)}</td><td>{example(row,prefix) if row else "Não inventariado"}'+(' <small>Fora da amostra do mapa</small>' if row in r['examples'] else '')+'</td></tr>')
    parts.append('</tbody></table></div><p>A declinação é uma família de paradigmas, reconhecida pelo genitivo singular, não só pelo nominativo. Adjetivos podem acompanhar paradigmas de 1ª/2ª ou 3ª; pronomes têm particularidades. Não são todos contados neste mapa.</p><div class="gm-scroll"><table><thead><tr><th>Grupo</th><th>Genitivo</th><th>Modelos / contraste</th></tr></thead><tbody>')
    for d in r['declensions']:parts.append(f'<tr><th scope="row">{e(d["label"])}</th><td lang="la">{e(d["genitive"])}</td><td lang="la">{e(d["models"])}</td></tr>')
    parts.append('</tbody></table></div>')
    for number,label in [('singular','Singular'),('plural','Plural')]:
        parts.append(f'<h4>{label} · terminações de referência, não frequências</h4><div class="gm-scroll"><table class="gm-paradigm"><thead><tr><th>Caso</th>'+''.join(f'<th>{i}ª</th>' for i in range(1,6))+'</tr></thead><tbody>')
        for i,(_,name,_) in enumerate(r['cases'][:6]):parts.append(f'<tr><th scope="row">{e(name)}</th>'+''.join(f'<td lang="la">{e(d[number][i])}</td>' for d in r['declensions'])+'</tr>')
        parts.append('</tbody></table></div>')
    parts.append('<p class="gm-note">Resumo de padrões regulares, não todas as variantes gregas/arcaicas. Neutros têm nominativo=acusativo=vocativo; nem todo -a é feminino singular. Dativo e ablativo plurais coincidem. -is e -ibus atravessam grupos. Deus tem vocativo Deus; domus tem flexão mista, com domi locativo. Acentos agudos do corpus não marcam quantidade; os macrons desta tabela marcam. Fontes: Allen &amp; Greenough §§35–39.</p><h4>Mesmo final, relações diferentes</h4><p><span lang="la">Terra</span> pode ser nominativo ou ablativo; <span lang="la">cæli</span>, genitivo singular ou nominativo plural; <span lang="la">spiritus</span> admite vários casos/números. Não repartimos a mesma contagem gráfica pelos casos possíveis.</p></details>')
    parts.append('<details class="gm-block"><summary>Nomes em todo o corpus · quatro inventários já revistos</summary><p>Totais dos inventários de Gn1,1, com variantes e -que declarados, exclusões e colchetes. Não são os quatro nomes mais frequentes da Bíblia nem a distribuição por declinação. Abra o inventário para análises e exemplos.</p><div class="gm-noun-cards">')
    for row in r['noun_inventory']:
        total=row['total'];total=total['count'] if isinstance(total,dict) else total
        parts.append(f'<article><h4 lang="la">{e(row["lemma"])}</h4><strong>{n(total)}</strong><a target="_blank" rel="noopener" href="{prefix}adendos/genesis-1-1/index.html#flexoes-{row["word"]}">Inventário e formas ↗</a></article>')
    parts.append('</div></details>')
    parts.append('<details class="gm-block" open><summary>Verbos em todo o corpus · perfis de um inventário parcial</summary><span class="gm-badge">Corpus inteiro · formas declaradas</span><h3>Reconhecer formas não é desambiguar tempos</h3><p>13 verbos selecionados; sobretudo 3ª pessoa singular/plural. As somas ordenam <strong>somente as formas inventariadas</strong>, não todos os verbos da Bíblia. Tamanhos dos inventários variam; não é comparação balanceada de lemas.</p><p><strong>Est</strong> entra na assinatura morfológica do presente, mas pode auxiliar um passado. <strong>Venit</strong> e <strong>videre</strong> permanecem na coluna ambígua. Nenhuma dessas células é contagem de tempos das orações.</p><label class="gm-control" hidden>Filtrar grupo <select id="gm-verb-group"><option value="all">Todos os inventariados</option><option value="1">1ª / dare</option><option value="2">2ª</option><option value="3">3ª, incluindo -io</option><option value="4">4ª</option><option value="irregular">Irregulares / supletivos</option></select></label><p class="gm-note" id="gm-profile-scroll-hint">Cada coluna acomoda suas formas sem sobrepor a vizinha. Se necessário, deslize a tabela para os lados; pelo teclado, foque a região da tabela e use as setas.</p><div class="gm-scroll" tabindex="0" role="region" aria-label="Inventários verbais, com rolagem horizontal" aria-describedby="gm-profile-scroll-hint"><table class="gm-heat gm-verb-profile"><caption>Grafias compatíveis · não frequência global de tempos sintáticos</caption><thead><tr><th scope="col">Inventário / soma</th>')
    for key,label in r['signatures']:parts.append(f'<th scope="col"><abbr title="{e(label)}">{e({"present":"Pres. ind.","imperfect":"Imperf. ind.","perfect":"Perf. ind.","future":"Fut. ind.","subj_present":"Pres. subj.","subj_imperfect":"Imperf. subj.","ambiguous":"Ambígua"}[key])}</abbr></th>')
    parts.append('</tr></thead><tbody>');maximum=max(v for verb in r['verbs'] for v in verb['profile'].values() if v is not None)
    for verb in r['verbs']:
        group='1' if verb['group'].startswith('1') else '3' if verb['group'].startswith('3') else verb['group']
        cells=[]
        for signature,_ in r['signatures']:
            forms=[(exact_word(f['first']['surface']) if f['count'] else f['form'],bool(f['count'])) for f in verb['forms'] if f['signature']==signature]
            cells.append(verb_cell(verb['profile'][signature],maximum,forms))
        parts.append(f'<tr data-gm-group="{group}"><th scope="row"><span lang="la">{e(verb["lemma"])}</span><small>{e(verb["infinitive"])} · {n(verb["total"])}</small></th>'+''.join(cells)+'</tr>')
    parts.append('</tbody></table></div>'+legend()+'<p class="gm-note">Cada célula mostra as formas conjugadas do inventário; para formas encontradas, a grafia é a do primeiro encontro no corpus (sem pontuação). (0) marca uma forma declarada mas não encontrada. — = nenhuma forma inventariada nessa célula; não significa ausência na Bíblia. Zero = as formas declaradas não foram encontradas. Outros tempos/pessoas/vozes não inventariados não recebem zeros. A coluna ambígua não é somada a um tempo decidido. Inclui somente enclíticos listados explicitamente.</p><details><summary>Auditar as 175 formas: contagem, colchetes, variantes e primeiro encontro</summary><div class="gm-scroll"><table><caption>Inventário gráfico finito e parcial · não análise de cada ocorrência</caption><thead><tr><th>Lema pretendido / forma</th><th>Compatível com</th><th>Total</th><th>Colchetes</th><th>Primeira ocorrência gráfica</th></tr></thead><tbody>')
    for verb in r['verbs']:
        for f in verb['forms']:parts.append(f'<tr><th scope="row">{e(verb["lemma"])} / <span lang="la">{e(f["form"])}</span></th><td>{e(dict(r["signatures"])[f["signature"]])} {e(f.get("note",""))}</td><td>{n(f["count"])}</td><td>{f["bracket_count"]}</td><td>{example(f["first"],prefix) if f["first"] else "Não encontrada"}</td></tr>')
    parts.append('</tbody></table></div></details><details><summary>Conjugações, modos e tempos: o que os finais ajudam a reconhecer?</summary><div class="gm-scroll"><table><thead><tr><th>Grupo</th><th>Infinitivo / exemplo</th><th>Cuidados</th></tr></thead><tbody><tr><th>1ª</th><td lang="la">creāre → creávit</td><td>-āre; -avit aparece em perfeitos regulares, mas não é regra de todos os perfeitos. Dare é particular.</td></tr><tr><th>2ª</th><td lang="la">habēre, vidēre</td><td>Quantidade longa de ē distingue da 3ª; acento de tonicidade não a recupera.</td></tr><tr><th>3ª</th><td lang="la">dicĕre → dixit; dividĕre → divisit</td><td>O perfeito pode mudar a base; não procurar só o infinitivo.</td></tr><tr><th>3ª em -io</th><td lang="la">facio, facĕre → fecit</td><td>Subgrupo da 3ª, não quinta conjugação.</td></tr><tr><th>4ª</th><td lang="la">audīre, venīre</td><td>Venit sem quantidade não decide presente/perfeito.</td></tr><tr><th>Irregulares e supleção</th><td lang="la">sum/esse/fui; fero/ferre/tuli; fio/fieri</td><td>Não agrupar por terminação mecânica. Deponentes são outra particularidade de voz e sentido, não uma quinta conjugação.</td></tr></tbody></table></div><p>Indicativo: presente, imperfeito, futuro, perfeito, mais-que-perfeito e futuro perfeito. Subjuntivo: presente, imperfeito, perfeito e mais-que-perfeito. Imperativo tem formas presentes e futuras; infinitivos e particípios têm suas próprias distinções. Não se iguala modo a tempo.</p><p>-t / -nt ajudam a reconhecer 3ª singular/plural em muitos verbos; -ba- ajuda no imperfeito; -r / -tur / -ntur em formas passivas; -vit / -verunt em certos perfeitos. São pistas de paradigmas, não classificadores universais: -nt pode estar dentro de outra forma e -is também ocorre em nomes. O sistema do perfeito tem terminações próprias. Futuro e subjuntivo também podem coincidir em certos verbos. Tempo latino e tradução portuguesa não têm correspondência única.</p><p>Particípio perfeito + sum integra o perfeito passivo. Futuro ativo em -urus + sum e gerundivo + sum exprimem outras construções. Somar os componentes como verbos independentes apagaria essas diferenças.</p></details></details>')
    parts.append('<details class="gm-block"><summary>Terminações gráficas · partições reais dos 612.431 tokens</summary><span class="gm-badge">Corpus inteiro · não morfologia</span><p>Uma partição por comprimento: cada token entra uma vez. Entre comprimentos, as partições se sobrepõem e não devem ser somadas. Removem-se acentos/caixa e expandem-se ligaturas somente no cotejo, sem mudar texto ou índices. Palavras curtas ficam numa categoria própria. Final escrito inclui -que; esse final não é uma flexão.</p>')
    for length in (1,2,3):
        rows=r['suffixes'][str(length)];top=rows[:12];maximum=top[0]['count'];parts.append(f'<details class="gm-endings"'+(' open' if length==2 else '')+f'><summary>Última{"s" if length>1 else ""} {length} letra{"s" if length>1 else ""} · {len(rows)} finais/categorias</summary><div class="gm-bars" role="img" aria-label="Doze finais gráficos mais frequentes; valores exatos listados">')
        for row in top:
            label=f'&lt;{length} letras' if row['ending']=='<curtas>' else '−'+e(row['ending']);parts.append(f'<div class="gm-bar-row"><span lang="la">{label}</span><div class="gm-track"><i style="width:{100*row["count"]/maximum:.4f}%"></i></div><strong>{n(row["count"])}</strong><small>{pct(row["count"],r["tokens"])}</small></div>')
        parts.append(f'</div><p class="gm-note">Escala linear: maior barra = {n(maximum)}. Outros {len(rows)-len(top)} finais/categorias: {n(sum(row["count"] for row in rows[len(top):]))} tokens. Denominador: {n(r["tokens"])}; mapa completo no JSON.</p><div class="gm-scroll"><table><caption>Valores dos finais mostrados · {length} letra(s)</caption><thead><tr><th>Final</th><th>Tokens</th><th>Colchetes</th><th>% corpus</th></tr></thead><tbody>')
        for row in top:parts.append(f'<tr><th scope="row">{e(row["ending"])}</th><td>{n(row["count"])}</td><td>{row["bracket_count"]}</td><td>{pct(row["count"],r["tokens"])}</td></tr>')
        parts.append('</tbody></table></div></details>')
    parts.append('</details><details class="gm-block"><summary>Por onde começar no jogo? Prioridades editoriais, não um ranking automático</summary><ol class="gm-priorities">')
    for title,contrast,why in r['priorities']:parts.append(f'<li><h3>{e(title)}</h3><p>{e(contrast)}</p><p class="gm-note">{e(why)}</p></li>')
    parts.append('</ol><p>Frequência e proximidade favorecem exemplos úteis, mas não são regras absolutas. Estes mapas não medem dificuldade nem aprendizagem.</p></details><details class="gm-block"><summary>Cobertura, limites, fontes e reprodução</summary><ul>')
    for text in r['limits']:parts.append(f'<li>{e(text)}</li>')
    parts.append(f'</ul><p>{n(r["bracket_tokens"])} tokens do corpus estão entre colchetes. Hashes identificam bytes, não verdade filológica. A revisão desta amostra é editorial; validação filológica externa e estudos humanos continuam pendentes.</p><p><a target="_blank" rel="noopener" href="{prefix}data/gramatica-contagens.json">Contagens e manifestos JSON ↗</a> · <a target="_blank" rel="noopener" href="{prefix}data/gramatica-contextual.json">Anotações e inventários ↗</a> · <a target="_blank" rel="noopener" href="{prefix}docs/GRAMATICA-ESTATISTICAS.md">Método completo ↗</a> · <a target="_blank" rel="noopener" href="{prefix}estatisticas/gramatica/index.html">Painel independente, inclusive sem JavaScript ↗</a></p><p>Allen &amp; Greenough, edição digital Meagan Ayer / Dickinson College Commentaries (2014): definições e paradigmas, não frequências bíblicas. Imagens de tabelas de declinações conferidas visualmente na pesquisa original. Lewis &amp; Short em Alatius sustenta as decisões lexicais: oito releituras locais de bytes previamente obtidos e duas novas obtenções HTTP (aio/volucris), com seções e datas distintas na auditoria. Bibliotecas e inventários locais foram relidos, não recebidos novamente por HTTP.</p><ul>')
    for source in r['sources']:parts.append(f'<li><a target="_blank" rel="noopener" href="{e(source["url"])}">{e(source["id"])}</a></li>')
    parts.append('</ul></details></section>')
    return ''.join(parts)

def outputs(root,report):
    theme="<script>try { const t=localStorage.getItem('latine-lege-theme'); if(t==='light'||t==='dark')document.documentElement.dataset.theme=t; } catch (_) {}</script>"
    assets=''.join(f'<link rel="stylesheet" href="../../assets/{name}?v={hashlib.sha256((root/"assets"/name).read_bytes()).hexdigest()}">' for name in ['style.css','grammar.css'])
    script=f'<script defer src="../../assets/grammar.js?v={hashlib.sha256((root/"assets/grammar.js").read_bytes()).hexdigest()}"></script>'
    page='<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Padrões gramaticais · Latine Lege</title>'+theme+assets+script+'</head><body><main class="gm-standalone"><a href="../../index.html" target="_blank" rel="noopener">Abrir leitor em outra aba ↗</a><h1>Padrões gramaticais da Vulgata</h1>'+render(report,'../../')+'</main></body></html>\n'
    return {root/REPORT:json.dumps(report,ensure_ascii=False,indent=2)+'\n',root/'estatisticas/gramatica/index.html':page}
