#!/usr/bin/env python3
"""Inventaria o protótipo rejeitado; não corrige nem certifica fatos históricos."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
INPUT = ROOT / 'arquivo/atlas/atlas-etimologico.json'
OUT = HERE / 'auditoria-metadados.json'


def inventory():
    data = json.loads(INPUT.read_text())
    sources_path = ROOT / 'arquivo/atlas/atlas-fontes.json'
    bibliography = json.loads(sources_path.read_text())
    records = []
    for family in data['families']:
        for node in family['nodes']:
            key = node['id']
            if node['time_kind'] == 'estado moderno de comparação':
                category = 'comparacao_moderna'
                decision = 'Conservar como comparação lexical, sem ano de surgimento nem gatilho no dial histórico.'
            elif key.endswith('-bible'):
                category = 'marco_editorial_biblico'
                decision = 'Separar ocorrência do corpus, versão textual e trabalho de Jerônimo; retirar 400 como data desta forma.'
            elif key == 'aqua-eau1490':
                category = 'data_reportada_com_marca_de_edicao'
                decision = 'Conservar a notícia do TLFi com a marca [éd.]; identificar o testemunho/edição e o sentido antes de normalizar seu papel temporal.'
            elif key in {'aqua-egua', 'aqua-ewe', 'aqua-eaue', 'abyssus-abisme', 'spiritus-espirit'}:
                category = 'atestacao_reportada_por_dicionario'
                decision = 'Criar alegação de atestação secundária com locus, sentido e expressão temporal da fonte; não certificar manuscrito nem primeira ocorrência absoluta.'
            else:
                category = 'ano_representativo_de_periodo'
                decision = 'Retirar o ponto anual editorial; recuperar período/expressão da fonte ou manter data desconhecida.'
            flags = ['local_representativo_nao_e_local_de_origem', 'faltam_alegacoes_atomicas_com_locus']
            if category == 'comparacao_moderna': flags += ['data_de_comparacao_usada_como_aparecimento']
            if category in {'marco_editorial_biblico','ano_representativo_de_periodo'}: flags += ['ano_editorial_nao_e_data_do_vocabulo']
            if key in {'abyssus-abisme','spiritus-espirit'}: flags += ['inicio_do_seculo_convertido_em_1120']
            if ' / ' in node['term']: flags += ['rotulo_agrega_formas_que_precisam_identidades_separadas']
            if key.endswith('-bible'): flags += ['local_de_trabalho_nao_data_o_testemunho_clementino']
            records.append(dict(id=key, family=family['id'], original_term=node['term'], original_year=node['year'], original_time_kind=node['time_kind'], original_date_label=node['date_label'], original_place=node['place'], sources=node['sources'], review_category=category, flags=flags, disposition=decision))
    relations = []
    for f in data['families']:
        nodes = {n['id']: n for n in f['nodes']}
        for edge in f['edges']:
            flags = ['fontes_sem_locus_por_alegacao', 'datas_dos_nos_nao_datam_a_relacao']
            if f['id'] == 'aqua' and nodes[edge['source']]['place'] == nodes[edge['target']]['place'] == 'fr':
                flags += ['lista_cronologica_de_variantes_nao_prova_derivacao_direta_entre_elas']
            relations.append(dict(**edge, family=f['id'], review_flags=flags, decision='Reavaliar no nível de lexema/forma/sentido; não migrar automaticamente como rota ou evento.'))
    history = []
    for node in data['history']:
        if node['id'] == 'tours813':
            decision = 'Contexto sociolinguístico geral, não atestação de uma das quatro palavras nem nascimento dos romances. Fora da cena lexical por padrão.'
        elif node['id'] == 'oea403':
            decision = 'Separar data da carta e data do episódio; a recepção de Jonas não é evidência da trajetória destas palavras de Gênesis.'
        else:
            decision = 'Modelar como evento biográfico de pessoa, não etapa lexical. Datas/locais exigem alegações próprias.'
        history.append(dict(id=node['id'], original_year=node['year'], original_place=node['place'], original_note=node['note'], sources=node['sources'], disposition=decision))
    counts = dict(Counter(r['review_category'] for r in records))
    return dict(status='prototipo_retirado_nao_migrado', method='Contagens reproduzíveis dos campos existentes + triagem editorial explícita. Não é nova pesquisa de atestações nem certificação das relações.', input_sha256=hashlib.sha256(INPUT.read_bytes()).hexdigest(), summary=dict(families=len(data['families']), lexical_records=len(records), lexical_categories=counts, history_records=len(history), representative_places=len(data['places']), lexical_relations=len(relations), relation_kinds=dict(Counter(r['kind'] for r in relations)), bibliography_sources=len(bibliography['sources']), original_consultation_records=len(bibliography['attempts'])), structural_findings=[
        'year é obrigatório para entidades semanticamente diferentes; time_kind é texto livre.',
        'latestNodes usa year <= year e conserva o registro mais recente por place; time_kind não controla elegibilidade temporal.',
        'O aparecimento de uma observação moderna é tratado como aparecimento histórico.',
        'Substituir rótulos por data e lugar simula desaparecimento de variantes sem evidência.',
        'historyNodes aplica todos os eventos a todas as famílias, sem vínculo de relevância.',
        'A cronologia de atestações não prova cadeia de mudanças nem rota espacial.',
        'IDs de fontes e hashes não substituem locus, papel da data e evidência específica por afirmação.',
        'Testes anteriores preservavam as contagens e os comportamentos errados; não verificavam a inferência histórica comunicada.'
    ], lexical_records=records, relations=relations, history_records=history, not_performed=['Não se datou a origem de água.', 'Não se inspecionaram novos manuscritos/edições antigas.', 'Não se implementou um novo atlas nem migração automática.'])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    text = json.dumps(inventory(), ensure_ascii=False, indent=2) + '\n'
    if args.check:
        if not OUT.exists() or OUT.read_text() != text: raise SystemExit('Inventário da auditoria desatualizado')
        print('Inventário da auditoria conferido; não validação filológica.')
    else:
        OUT.write_text(text)
        print('Inventário gerado sem alterar os dados rejeitados.')


if __name__ == '__main__': main()
