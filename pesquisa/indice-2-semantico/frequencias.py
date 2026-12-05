"""Diagnóstico descritivo reproduzível; não ajusta leis de potência nem muda índices."""
from collections import Counter
import hashlib
import json
import math
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]


def head_tail(counts, limit=0.5):
    """Variante exploratória: cabeça > média; aceita divisão se cabeça < limit."""
    current = list(counts)
    classes, steps = [], []
    low = 1
    while current:
        total, size = sum(current), len(current)
        head = [c for c in current if c*size > total]
        tail = [c for c in current if c*size <= total]
        accepted = bool(head) and len(head)/size < limit
        steps.append(dict(types=size, tokens=total, mean=total/size,
                          head_types=len(head), head_fraction=len(head)/size,
                          accepted=accepted))
        if not accepted:
            classes.append(dict(low=low, high=max(current), types=size, tokens=total))
            break
        high = total//size
        classes.append(dict(low=low, high=high, types=len(tail), tokens=sum(tail)))
        current, low = head, high+1
    return dict(limit=limit, classes=classes, steps=steps)


def analyze():
    raw = (ROOT/'assets/indices-data.js').read_bytes()
    data = json.loads(raw.decode().removeprefix('window.LatineLegeIndexes = ').removesuffix(';\n'))
    counts = sorted((len(f[2]) for f in data['forms']), reverse=True)
    total, types = sum(counts), len(counts)
    distribution = [list(pair) for pair in sorted(Counter(counts).items(), reverse=True)]
    coverage = []
    for percent in (50, 80, 90, 95, 99):
        cumulative = 0
        for i, count in enumerate(counts, 1):
            cumulative += count
            if cumulative*100 >= percent*total:
                break
        all_ties = [c for c in counts if c >= count]
        coverage.append(dict(target_percent=percent, minimum_types=i,
                             boundary_frequency=count, all_ties_types=len(all_ties),
                             all_ties_tokens=sum(all_ties)))
    top_count = math.ceil(types/5)
    boundary = counts[top_count-1]
    lower = Counter()
    for spelling, _, positions in data['forms']:
        lower[spelling.lower()] += len(positions)
    return dict(schema=1, index_sha256=hashlib.sha256(raw).hexdigest(),
                unit='Grafias exatas do índice 1; minúsculas apenas na simulação separada.',
                tokens=total, types=types, mean=total/types,
                above_mean_types=sum(c*types > total for c in counts),
                below_mean_types=sum(c*types < total for c in counts),
                distribution=distribution, coverage=coverage,
                top20=dict(types=top_count, tokens=sum(counts[:top_count]),
                           boundary_frequency=boundary,
                           strictly_above_types=sum(c>boundary for c in counts),
                           all_ties_types=sum(c>=boundary for c in counts),
                           strictly_above_tokens=sum(c for c in counts if c>boundary),
                           all_ties_tokens=sum(c for c in counts if c>=boundary)),
                head_tail=head_tail(counts),
                sensitivity=[dict(limit=limit, classes=len(head_tail(counts, limit)['classes']))
                             for limit in (0.3, 0.4, 0.5)],
                lowercase_simulation=dict(types=len(lower), tokens=sum(lower.values()),
                                          mean=sum(lower.values())/len(lower)),
                fitted_models=False)


def integer(value):
    return f'{value:,}'.replace(',', '.')


def decimal(value, digits=2):
    return f'{value:.{digits}f}'.replace('.', ',')


def diagram(report):
    # Um segmento horizontal por frequência; nenhum empate é descartado.
    v, maximum = report['types'], report['distribution'][0][0]
    x = lambda r: 70+770*math.log10(r)/math.log10(v)
    y = lambda f: 290-250*math.log10(f)/math.log10(maximum)
    coords, rank = [], 1
    for count, size in report['distribution']:
        coords.extend([(x(rank), y(count)), (x(rank+size-1), y(count))])
        rank += size
    path = 'M'+' L'.join(f'{a:.2f},{b:.2f}' for a,b in coords)
    svg = ['<figure class="diagram"><svg id="zipf-chart" viewBox="0 0 900 360" role="img" aria-labelledby="zipf-chart-title zipf-chart-desc">',
           '<title id="zipf-chart-title">Frequência versus posição ordinal: diagnóstico log–log</title>',
           '<desc id="zipf-chart-desc">Todas as 51.272 grafias, com patamares de empates. Linha contínua: corpus; tracejada: referência f(1)/r, não ajustada. O patamar final de frequência 1 contém 24.942 grafias. Esta figura não testa a lei de Zipf.</desc>']
    for r in (1,10,100,1000,10000,v):
        svg.append(f'<text class="label" x="{x(r):.2f}" y="315" text-anchor="middle">{integer(r)}</text>')
    for f in (1,10,100,1000,10000):
        svg.append(f'<text class="label" x="60" y="{y(f)+4:.2f}" text-anchor="end">{integer(f)}</text>')
    svg.extend(['<path d="M70,30 V290 H840"/>',
                f'<path d="{path}"/>',
                f'<path stroke-dasharray="8 6" d="M{x(1):.2f},{y(maximum):.2f} L{x(min(v,maximum)):.2f},{y(maximum/min(v,maximum)):.2f}"/>',
                '<text class="label" x="450" y="345" text-anchor="middle">Posição ordinal r · escala logarítmica</text>',
                '<text class="label" x="70" y="18">Ocorrências por grafia · escala logarítmica</text>',
                '</svg><figcaption>Contínua: distribuição observada, incluindo todos os empates. Tracejada: f(1)/r, referência de expoente 1 ancorada na primeira grafia, <strong>não um ajuste</strong>. Escalas logarítmicas nos dois eixos. Ordenação e frequência vêm do mesmo corpus; o gráfico é apenas descritivo.</figcaption></figure>'])
    return ''.join(svg)


def render(report):
    n, v = report['tokens'], report['types']
    top = report['top20']
    parts = [f'<p><strong>Verificação descritiva do 80/20:</strong> as primeiras {integer(top["types"])} grafias (aproximadamente 20% dos tipos) somam {decimal(100*top["tokens"]/n)}% das ocorrências, não 80%. O corte atravessa o empate em {top["boundary_frequency"]} ocorrências: sem dividi-lo, os dois extremos são {integer(top["strictly_above_types"])} grafias / {decimal(100*top["strictly_above_tokens"]/n)}% do texto e {integer(top["all_ties_types"])} grafias / {decimal(100*top["all_ties_tokens"]/n)}%. Não escolher arbitrariamente membros do empate para criar categorias.</p>', diagram(report),
             '<div class="table-scroll" tabindex="0" role="region" aria-label="Cobertura acumulada"><table id="zipf-coverage"><caption>Quantas grafias cobrem uma parcela do texto? Diagnóstico, não classes aprovadas</caption><thead><tr><th>Meta de cobertura</th><th>Mínimo de grafias</th><th>Frequência no corte</th><th>Incluindo todo o empate</th><th>Cobertura obtida</th></tr></thead><tbody>']
    for row in report['coverage']:
        parts.append(f'<tr><th scope="row">{row["target_percent"]}%</th><td>{integer(row["minimum_types"])}</td><td>{integer(row["boundary_frequency"])}</td><td>{integer(row["all_ties_types"])} ({decimal(100*row["all_ties_types"]/v)}% dos tipos)</td><td>{decimal(100*row["all_ties_tokens"]/n)}%</td></tr>')
    parts.append('</tbody></table></div><p class="small">“Mínimo” pode cortar um empate; a proposta de categorias inclui o empate inteiro. Em particular, atingir 99% inclui parte dos hapax, mas preservar a igualdade de frequência leva a 100%. Metas que caem no mesmo empate não devem gerar classes distintas ou dividir artificialmente os hapax. Cobertura é de posições do texto, não de compreensão.</p>')
    parts.append(f'<p>O corte atual pela média já concentra <strong>{decimal(100*(n-report["head_tail"]["classes"][0]["tokens"])/n)}% das ocorrências nas {integer(report["above_mean_types"])} grafias acima da média ({decimal(100*report["above_mean_types"]/v)}% dos tipos)</strong>. É uma concentração observada, não uma imposição de Pareto.</p>')
    parts.append('<h3>Experimento descritivo: médias sucessivas na cabeça</h3><p>A média inicial é 11,94475: 5.217 grafias têm 12 ou mais ocorrências; 46.055 têm 11 ou menos. Recalculando a média apenas acima de cada corte, obtemos as faixas abaixo. São uma <strong>variante exploratória inspirada em head/tail breaks</strong>, não categorias definitivas nem descoberta de leis naturais.</p>')
    parts.append('<div class="table-scroll" tabindex="0" role="region" aria-label="Classes exploratórias por médias sucessivas"><table id="zipf-headtail"><caption>Partição completa, sem romper empates · regra de parada explicitada abaixo</caption><thead><tr><th>Faixa de ocorrências</th><th>Grafias</th><th>Ocorrências somadas</th><th>Parcela do texto</th></tr></thead><tbody>')
    for row in report['head_tail']['classes']:
        parts.append(f'<tr><th scope="row">{integer(row["low"])}–{integer(row["high"])}</th><td>{integer(row["types"])}</td><td>{integer(row["tokens"])}</td><td>{decimal(100*row["tokens"]/n)}%</td></tr>')
    means = [decimal(s['mean'],5) for s in report['head_tail']['steps'] if s['accepted']]
    lower = report['lowercase_simulation']
    parts.append('</tbody></table></div><p>Médias aceitas: '+ ' → '.join(means)+'. Usamos a média sem arredondamento para atribuir grafias. As faixas inteiras começam no piso da média anterior mais 1; alguns números dentro delas não ocorrem no corpus. Percentuais arredondados podem não somar exatamente 100%.</p>')
    parts.append('<p><strong>Parada operacional nossa:</strong> aceitar uma divisão somente quando a cabeça estritamente acima da média é uma minoria (&lt;50% dos tipos do subconjunto). Ao restarem duas grafias, a próxima divisão seria 1/2 e é rejeitada. Isso produz 7 faixas. Exigir cabeça &lt;30% produz 6; &lt;40% também produz 7. A escolha de parada tem efeito e deve ser avaliada, não escondida sob a palavra “natural”. A minoria não é, por si, um teste de cauda pesada.</p>')
    parts.append(f'<p><strong>Dependência do índice:</strong> simulando apenas a conversão para minúsculas, sem remover acentos ou ligaturas, há {integer(lower["types"])} entradas e média {decimal(lower["mean"],5)}. Não é o índice 2 provisório atual, que faz outros agrupamentos. Antes de adotar faixas, comparar os índices gráficos escolhidos; os cortes não são universais.</p><p class="small"><a href="frequencias.json">Resultados completos e distribuição de frequências (JSON)</a> · <a href="frequencias.py">Cálculo reproduzível em Python</a>. Nenhum modelo de Zipf, Pareto ou Mandelbrot foi ajustado.</p>')
    return '\n'.join(parts)
