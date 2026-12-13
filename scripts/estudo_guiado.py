"""Exemplos editoriais de flexão em contexto; nunca deduz lemas por terminação."""
import json

ROLES = {
    'time': ['◷','Quando?'], 'actor': ['◆','Quem age?'],
    'affected': ['◇','O que recebe a ação?'], 'described': ['◎','O que é descrito?'],
    'relation': ['↔','De quem / de quê?'], 'place': ['⌖','Onde?'],
    'destination': ['➜','Para onde?'], 'link': ['＋','Liga partes'],
    'order': ['▷','Ordem / pedido'], 'event': ['✓','Realização narrada'],
    'state': ['≈','Estado descrito'], 'separation': ['⇆','Separado de quê?'],
    'means': ['⚒','Por meio de quem?'], 'company': ['♧','Com quem?'],
}


def build_guided(library, catalog, prepared, root):
    source = json.loads((root / 'arquivo/jornada/estudo-guiado.json').read_text())
    if source['schema_version'] != 1:
        raise ValueError('Versão de estudo guiado desconhecida')
    units, used = {}, set()
    titles = {book['id']:book['title'] for book in catalog}
    for unit in source['units']:
        lemma = unit['lemma']
        if lemma in units or unit['kind'] not in ('noun','verb','preposition','invariable'):
            raise ValueError('Unidade guiada duplicada ou inválida')
        examples = []
        for example in unit['examples']:
            book, chapter, verse, word = example['at']
            row = next(row for row in library[book][str(chapter)] if row['verse']==verse)
            tokens = row['text'].split()
            if not 1 <= word <= len(tokens) or tokens[word-1] != example['surface']:
                raise ValueError(f'Exemplo guiado não corresponde ao corpus: {example["at"]}')
            start, end = example['span']
            if not 1 <= start <= word <= end <= len(tokens):
                raise ValueError('Trecho guiado não contém a palavra-alvo')
            key = f'{book}:{chapter}:{verse}'
            if key in prepared and prepared[key]['words'][word-1]['lemma'] != lemma:
                raise ValueError('Exemplo guiado contradiz a anotação contextual da lição')
            position = row['word_start']+word-1
            if position in used:
                raise ValueError('Ocorrência guiada duplicada')
            used.add(position)
            role = source['roles'].get(f'{key}:{word}')
            if role not in ROLES:
                raise ValueError('Exemplo guiado sem função contextual revisada')
            question = example['question']
            if len(question['options'])<2 or len(set(question['options']))!=len(question['options']) or not 0<=question['answer']<len(question['options']):
                raise ValueError('Pergunta guiada inválida')
            if not example['analysis'] or not example['pattern'] or not example['technical']:
                raise ValueError('Análise contextual guiada incompleta')
            examples.append({**example,'role':role,'position':position,'reference':f'{titles[book]} {chapter},{verse}',
                             'excerpt':tokens[start-1:end], 'offset':word-start})
        units[lemma] = {**unit,'examples':sorted(examples,key=lambda example:example['position'])}
    stages = source['stages']
    if set(stages) != set(prepared):
        raise ValueError('Cada versículo preparado precisa de um desafio de compreensão')
    for stage in stages.values():
        if len(stage['options'])<2 or not 0<=stage['answer']<len(stage['options']) or not stage['explanation']:
            raise ValueError('Desafio de versículo inválido')
    return {'schema_version':1,'units':units,'roles':ROLES,'stages':stages,'example_count':len(used),
            'limit':'Amostra editorial de ocorrências reais, não paradigma completo nem busca automática de todas as flexões. Próxima comparação significa a próxima entre os exemplos revisados.'}
