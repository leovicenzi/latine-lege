'use strict';

// Pesquisa manual. Fontes são páginas efetivamente consultadas; referências a
// De Vaan/Kroonen nos verbetes são evidência secundária, não consulta aos livros.
const wik = (term, evidence, section = '') => ({
  title: `Wiktionary — ${term}`,
  url: `https://en.wiktionary.org/wiki/${encodeURIComponent(term)}${section ? `#${section}` : ''}`,
  evidence,
});
const prib = (term, evidence) => ({
  title: `Priberam — ${term}`,
  url: `https://dicionario.priberam.org/${encodeURIComponent(term)}`,
  evidence,
});

const etymologies = {
  ferebatur: {
    summary: 'Ferebátur pertence a ferre, “levar, carregar”. No versículo, o Espírito de Deus movia-se sobre as águas. O inglês bear, “carregar, suportar”, é um parente distante da base fer-; não veio do latim. Não confunda com bear, “urso”. A mesma ideia de trazer aparece em pomíferum, “que traz frutos”.',
    details: [
      'Família latina: ferre está por trás de fer- em ferebátur e do elemento -fer em pomíferum. A ideia de carregar explica a ponte, mas o contexto decide entre levar, produzir, mover-se ou outros sentidos.',
      'Cognato distante — inglês bear, “carregar/suportar”: a fonte relaciona o ramo germânico e o latino à raiz reconstruída *bher-, “levar”. É ancestral comum, não empréstimo. O substantivo bear, “urso”, tem outra história.',
      'Túlit também pertence ao verbo ferre, mas sua base histórica é diferente: veio do conjunto de formas ligado a tollere. Portanto, tul- não deve ser explicado como uma transformação regular de fer-.',
    ],
    sources: [wik('fero', 'Formas de ferre, bases históricas diferentes e cognatos; cita De Vaan.', 'Latin'), wik('bear', 'Etimologia do verbo carregar, separada da palavra para urso.', 'English')],
  },
  tulit: {
    summary: 'Túlit é “tomou, levou”. Pertence ao mesmo verbo de ferebátur, ferre, embora não conserve fer-. A família juntou bases de origens diferentes: tul- se liga historicamente a tollere, “levantar”. Não é uma palavra inteiramente nova nem uma transformação previsível de fer-.',
    details: [
      'O mesmo verbo latino usa fer- em algumas formas e tul- ou lat- em outras. A história da língua reuniu essas bases; por isso não seria correto inventar uma regra de troca de letras entre ferebátur e túlit.',
      'Parente distante e raro — inglês thole, “suportar, sofrer”: a etimologia liga esse verbo antigo à mesma raiz reconstruída *telh₂- da base de tulit. Não confundir com os outros thole, como o nome de uma peça de barco.',
      'Volte à cena: Tulit ... hóminem, “tomou o homem”. Em Gn 2,15, o Senhor o toma e o coloca no jardim. A lembrança principal continua sendo a ação, não a raiz reconstruída.',
    ],
    sources: [wik('fero', 'Origem da base tuli- no paradigma de tollo; cognato thole; referência a De Vaan.', 'Latin'), wik('thole', 'Verbo raro/antigo sofrer ou suportar e sua origem; distingue homônimos.', 'English')],
  },
  pomiferum: {
    summary: 'Pomíferum combina pomum, “fruto”, com o elemento de ferre, “trazer/produzir”: frutífero. O francês pomme, “maçã”, é um descendente cujo sentido se especializou. Pomada também é parente, por meio do francês pommade e do italiano pomata. Isso não transforma a árvore de Gn 1,11 numa macieira.',
    details: [
      'Formação: pomi- remete a pomum, fruto de árvore; -ferum exprime trazer/produzir. Lignum pomíferum é uma árvore que dá frutos, não necessariamente maçãs.',
      'Herança — francês pomme: vem pelo francês antigo pome do latim poma. O nome genérico dos frutos se especializou no de maçã. Italiano pomo também conserva a família.',
      'Empréstimos — português pomada e inglês pomade chegaram por francês pommade, ligado ao italiano pomata e a pomo. A fonte inglesa registra a associação de preparados antigos com maçãs. A palavra moderna pode designar produtos sem maçã.',
    ],
    sources: [wik('pomifer', 'Composição pomum + -fer, frutífero.', 'Latin'), wik('pomum', 'Significado de fruto e descendentes.', 'Latin'), wik('pomme', 'Percurso de poma ao francês pomme, maçã.', 'French'), prib('pomada', 'Origem no francês pommade e no italiano pomata.'), wik('pomade', 'Percurso por pomata/pomo e uso de maçãs em preparados antigos.', 'English')],
  },
  jumenta: {
    summary: 'Juménta designa animais de carga ou grandes animais domésticos, não apenas jumentos. A família mudou de alcance: português jumento; francês jument, “égua”; italiano giumento, animal de carga. O inglês também registrou jument, hoje obsoleto, para animal de carga.',
    details: [
      'A palavra latina inclui animais como cavalos, bois, mulas e asnos. Em Gn 1,24, a tradução por animais domésticos é mais adequada que restringir a cena a jumentos.',
      'Descendentes: francês jument tornou-se o nome de uma égua; italiano giumento conserva o sentido de animal de carga. As histórias mostram que parentes próximos não precisam designar exatamente o mesmo animal.',
      'Inglês jument é um empréstimo hoje obsoleto, registrado já no inglês médio. Isso não equivale a classificá-lo como palavra do período histórico chamado Inglês Antigo.',
      'A origem remota de iumentum é discutida: o verbete propõe, com ressalva, uma formação relacionada a atrelar. Não usamos essa hipótese como tradução da palavra bíblica.',
    ],
    sources: [wik('iumentum', 'Amplitude do sentido latino, descendentes e incerteza da reconstrução.', 'Latin'), wik('jument', 'Égua em francês; animal de carga no inglês obsoleto.', 'French')],
  },
  praesit: {
    summary: 'Præsit reúne prae-, “à frente”, e sit, “que esteja”: que esteja à frente, presida. Presidir e inglês preside evocam uma imagem próxima, mas vêm de prae- + sedere, “sentar-se à frente”, não de esse. Aqui: que o homem governe os peixes do mar.',
    details: [
      'Leia prae + sit: sit pertence a esse, ser/estar. A ideia física de estar à frente passou à de dirigir. O sinal æ reúne ae.',
      'Contraste de formação: praeesse é estar à frente; praesidere combina prae- com sedere, “sentar-se”: sentar-se à frente. Presidir/presidente e inglês preside pertencem ao segundo conjunto. Compartilham o prefixo e uma imagem de direção, não a mesma base final.',
      'Em Gn 1,26, et præsit não afirma simplesmente “ele já governa”: acompanha o projeto de criar o homem e expressa “que ele presida”.',
    ],
    sources: [wik('praesum', 'Composição prae- + sum e formas de praeesse.', 'Latin'), wik('preside', 'Transmissão pelo francês e composição latina com sedere.', 'English')],
  },
  escam: {
    summary: 'In escam significa “para alimento”. O português isca e o italiano esca, usado para isca, descendem dessa família. O espanhol yesca, material para acender fogo, também vem de esca: uma mudança de sentido, não outra comida. Não confunda escam com a família de vescéndum apenas porque ambas falam de comer.',
    details: [
      'O latim esca pode designar alimento e engodo. Português isca conserva a ligação com alimento que atrai; o italiano esca também designa uma isca.',
      'Espanhol yesca vem do latim esca pelo espanhol antigo e significa material facilmente inflamável. A imagem de “alimento para o fogo” ajuda a memorizar a mudança, mas não substitui a documentação histórica.',
      'Famílias diferentes: esca é relacionada à raiz de edere, comer. Vesci também significa comer, mas tem outra origem. Sinônimos não são automaticamente parentes.',
    ],
    sources: [wik('esca', 'Sentidos latino/italiano e origem ligada a edere.', 'Latin'), prib('isca', 'Origem em esca: alimento, pasto, engodo.'), wik('yesca', 'Origem latina e sentido espanhol de material para acender fogo.', 'Spanish')],
  },
  vescendum: {
    summary: 'Ad vescéndum = para comer. Português raro vesco significa “comestível” e ajuda a lembrar a família. Um parente distante é o inglês antigo wist, “alimento/refeição”, não o outro wist ligado a saber. A possível relação de biscato com vescus é incerta; biscoito tem outra origem, bis coctus, “duas vezes cozido”.',
    details: [
      'Família próxima: vescéndum pertence a vesci/vescor, comer. O adjetivo latino vescus é associado a essa família; em português, vesco é registrado como próprio para comer. O valor “para comer” vem de ad vescéndum em conjunto.',
      'Cognato distante: a análise etimológica relaciona vesci ao ramo germânico que produziu o inglês antigo wist, alimento/banquete. Trata-se de ancestral comum reconstruído, não de empréstimo do latim. A referência especializada aparece citada nos verbetes consultados, não foi lida diretamente.',
      'Hipótese: Priberam dá biscato como talvez vindo de vescus. Não transforme esse “talvez” em certeza. Biscoito é explicado por bis + coctus; a semelhança não demonstra parentesco com biscato.',
      'Falsa pista: francês vesce, ervilhaca, vem de vicia. Também não agrupe automaticamente vesci com edere/comedere: significar comer não basta para ter a mesma origem.',
    ],
    sources: [wik('vescor', 'Origem e relação germânica; cita De Vaan.', 'Latin'), wik('vescus', 'Relação do adjetivo com vescor.', 'Latin'), prib('vesco', 'Existência da palavra e sentido comestível.'), wik('wist', 'Inglês antigo: alimento/refeição; separação dos homônimos.', 'Old_English'), { title: 'Bosworth–Toller — wist', url: 'https://bosworthtoller.com/36068', evidence: 'Atestação independente dos sentidos alimento, provisões e refeição; não prova, por si só, o parentesco latino.' }, wik('Reconstruction:Proto-Germanic/wistiz', 'Família germânica de alimentação; cita Kroonen.'), prib('biscato', 'Origem marcada como talvez.'), prib('biscoito', 'Composição bis + coctus.'), wik('vesce', 'Origem em vicia, não em vesci.', 'French')],
  },
  scilicet: {
    summary: 'Scílicet resulta da união de scire, “saber”, e licet, “é permitido”. A expressão se tornou “a saber, isto é”. Em Adam scílicet et uxor ejus, ela esclarece quem são os dois: Adão e sua mulher. O inglês também tomou scilicet emprestado, em uso formal ou jurídico.',
    details: [
      'Composição histórica: scire + licet, literalmente algo como “é permitido saber”. Não é preciso traduzir essas partes uma a uma na frase: a expressão funciona como “a saber”.',
      'Ligação formal — inglês scilicet: é um empréstimo latino, usado para explicitar ou especificar algo, não um cognato herdado do ramo germânico. A grafia pode aparecer abreviada em textos eruditos.',
      'Retorno ao texto: a expressão não acrescenta outra personagem. Adam scílicet et uxor ejus identifica o par que acaba de ser mencionado.',
    ],
    sources: [wik('scilicet', 'Composição scire + licet, uso explicativo e empréstimo inglês.', 'Latin')],
  },
  consuerunt: {
    summary: 'Consuérunt = coseram, costuraram. Con- traz a ideia de juntar; suere é costurar. Sutura pertence à mesma família latina. Inglês sew é um parente distante, herdado do ramo germânico, não uma palavra recebida do latim. A cena fica concreta: uniram folhas com pontos.',
    details: [
      'Família latina: consuere combina con- e suere. A base aparece também em sutura, nome da costura ou união. Não se trata de cozer comida: coser é costurar.',
      'Cognato distante — inglês sew: as fontes relacionam suere e o inglês antigo siwian, ancestral de sew, à mesma família indo-europeia. O verbete latino cita De Vaan e ressalva detalhes da evolução dos sons.',
      'A ligação com sew ajuda a reconhecer a ação, mas não autoriza chamar sutura de origem da palavra inglesa: os ramos históricos são diferentes.',
    ],
    sources: [wik('consuo', 'Composição con- + suo e sentido costurar junto.', 'Latin'), wik('suo', 'Cognato sew, raiz reconstruída e referência a De Vaan.', 'Latin'), wik('sew', 'Percurso germânico e cognato latino suo.', 'English'), prib('sutura', 'Sentido de costura e união de partes.')],
  },
  gregis: {
    summary: 'Gregis sui = do seu rebanho. Grex está na família de gregário e de egrégio: alguém que se destaca “fora do rebanho”. Há uma surpresa no inglês egregious: hoje costuma significar extraordinariamente ruim ou flagrante, enquanto egrégio continua elogioso em português.',
    details: [
      'Família latina: grex, rebanho, aparece com a base greg- em gregis. Egregius combina a ideia de sair do rebanho com a de ser distinto, excepcional.',
      'Mudança de sentido: português egrégio significa ilustre, notável; inglês egregious, vindo de egregius, costuma destacar algo notavelmente mau. A origem comum não torna as palavras equivalentes em qualquer contexto.',
      'A pré-história de grex tem propostas divergentes nos estudos citados. Não é necessário escolher uma raiz remota para usar a ligação segura entre grex, gregis e egregius.',
    ],
    sources: [wik('grex', 'Sentido de rebanho, derivados e discussão da origem remota.', 'Latin'), prib('egrégio', 'Sentido elogioso e origem em egregius.'), wik('egregious', 'Formação a partir de grex e predomínio moderno do sentido negativo.', 'English')],
  },
  humo: {
    summary: 'De humo = da terra, do solo. Húmus preserva a palavra latina. Humilde e inglês/francês humble se ligam a humilis, “baixo”, relacionado a humus: a imagem é estar próximo do chão. Em Gn 2,19, porém, humo continua sendo o solo, não uma qualidade moral.',
    details: [
      'Família próxima: humus designa terra/solo; humilis, baixo ou próximo do chão, desenvolveu sentidos sociais e morais. O inglês humble chegou pelo francês, não diretamente do latim.',
      'Parentesco remoto: a análise de humus também o relaciona a homo, ser humano, na antiga família de palavras para terra. Isso ilumina a associação linguística entre ser humano e terra, mas não é uma prova histórica ou teológica sobre o versículo.',
      'Não confundir com hummus, a pasta de grão-de-bico: essa palavra, embora apareça também escrita humus em algumas línguas, tem origem árabe.',
    ],
    sources: [wik('humus', 'Origem do termo latino, relação com homo e distinção do alimento de origem árabe.', 'Latin'), wik('humble', 'Humilis/humus e transmissão pelo francês.', 'English')],
  },
  decepit: {
    summary: 'Serpens decépit me = a serpente me enganou. Decipere combina de- com a família de capere, “tomar, capturar”. Inglês deceive conserva bem o sentido de enganar; português decepção costuma destacar o desapontamento. A origem próxima não torna os sentidos modernos iguais.',
    details: [
      'Formação: decipere pertence à família de de- + capere. Em decépit, a base aparece como cep-. A ideia de apanhar ou enredar ajuda a lembrar o engano, mas não é uma tradução literal de cada pedaço.',
      'Empréstimo — inglês deceive: veio pelo anglo-normando deceivre e pelo inglês médio, a partir do verbo latino. A cadeia permite reconhecer o mesmo sentido de enganar apesar da mudança de forma.',
      'Compare os usos: “enganou-me” é a ação narrada em Gn 3,13; “decepcionou-me” pode sugerir apenas frustração em português e não é a melhor pista para esta passagem.',
    ],
    sources: [wik('decipio', 'Composição de- + capio e sentido enganar.', 'Latin'), wik('deceive', 'Percurso pelo anglo-normando e inglês médio.', 'English'), prib('decepção', 'Origem em deceptio e sentidos modernos de desilusão/desapontamento.')],
  },
  invenitur: {
    summary: 'Ibi invenítur bdéllium = ali se encontra bdélio. Invenire liga in- a venire, “vir”: chegar a algo, encontrá-lo. Inglês invent veio dessa família pelo francês. A descoberta pode virar invenção, mas aqui não se está inventando bdélio: ele é encontrado naquele lugar.',
    details: [
      'Formação: in- + venire, vir. O composto ganhou os sentidos de encontrar, descobrir. Não force o sentido de cada prefixo a valer do mesmo modo em todos os compostos.',
      'Empréstimo — inglês invent: a fonte o faz passar pelo francês antigo inventer e pela família latina inventus/invenire. O contraste entre encontrar e criar algo novo torna a mudança de sentido memorável.',
      'No versículo, ibi fixa o lugar: “ali”. A forma invenítur apresenta o bdélio como aquilo que se encontra, não como alguém que procura.',
    ],
    sources: [wik('invenio', 'Composição com venio e sentidos encontrar/descobrir.', 'Latin'), wik('invent', 'Percurso francês/latino e ligação com invenire.', 'English')],
  },
  perizomata: {
    summary: 'Perizómata são coberturas para a cintura. A palavra veio do grego: peri-, “ao redor”, e a família de cingir. Italiano perizoma ainda nomeia uma peça íntima. Zona também remonta a uma palavra grega para cinto/faixa: uma ponte para visualizar algo que envolve o corpo.',
    details: [
      'Empréstimo grego no latim: perizoma vem de perízōma, formado com peri-, ao redor, e a base relacionada a zōnnymi, cingir. Em Gn 3,7, perizómata são as coberturas feitas com folhas.',
      'Italiano perizoma: a Treccani registra tanto a peça antiga em torno dos quadris quanto o uso moderno para uma peça íntima pequena. A sobrevivência é próxima e concreta, não apenas uma palavra reconstruída.',
      'Família grega: zōnē significa cinto/faixa e está na origem de zona, francês zone e inglês zone. A ponte é a ideia de faixa que envolve ou delimita; não a ideia moderna de uma área qualquer aplicada diretamente à roupa bíblica.',
    ],
    sources: [wik('perizoma', 'Entrada do termo grego no latim.', 'Latin'), wik('περίζωμα', 'Composição peri- + zoma.', 'Ancient_Greek'), { title: 'Treccani — perizoma', url: 'https://www.treccani.it/vocabolario/perizoma/', evidence: 'Etimologia grega/latina e sentidos italiano antigo e moderno.' }, wik('zone', 'Origem em zona/zōnē, cinto, e transmissão ao francês e inglês.', 'English')],
  },
  visu: {
    summary: 'Pulchrum visu = belo à vista. Visu pertence à família de videre, “ver”, como visão. Inglês wit, entendimento ou sagacidade, é um parente distante: a mesma família antiga relaciona ver e saber. Não significa que wit veio da palavra latina nem que visu deva ser traduzido por “sabedoria”.',
    details: [
      'Família latina: videre, ver, apresenta a base vis- em formas como visum e visu. Em Gn 2,9, visu indica o aspecto sob o qual a árvore é bela: ao ser vista.',
      'Cognato distante — inglês wit: a etimologia remonta pelo inglês antigo a uma família germânica de saber, relacionada à raiz reconstruída *weyd-, ver/saber. A fonte lista videō como cognato; não é empréstimo latino.',
      'Armadilha: o inglês arcaico wist, ligado a saber, é dessa família. Não o confunda com o substantivo do inglês antigo wist, alimento, usado como ponte para vescéndum.',
    ],
    sources: [wik('video', 'Família de videre, base vis- e origem remota; cita De Vaan.', 'Latin'), wik('wit', 'Raiz compartilhada de ver/saber e cognato videō.', 'English'), wik('wist', 'Distinção entre a forma de saber e o substantivo antigo alimento.')],
  },
  oriretur: {
    summary: 'Orirétur = surgisse, brotasse. O verbo oriri também serve para o nascer do sol: daí oriens e a família de Oriente. Inglês orient e francês orient preservam essa história. Aqui, quem surge é o arbusto: ántequam orirétur, antes que brotasse.',
    details: [
      'Oriri pode significar levantar-se, nascer, surgir. O sentido comum aos usos é aparecer ou começar a existir: tanto uma planta quanto o sol podem “nascer”.',
      'A família de oriens, o que nasce, passou a nomear a direção do nascer do sol. Inglês orient chegou pelo francês ou diretamente do latim; a fonte registra essas possibilidades, sem forçar um único percurso.',
      'Orientar é outro desenvolvimento dessa família de direção. A ligação ajuda a lembrar orirétur, mas o arbusto de Gn 2,5 não está “se orientando”: ainda não tinha brotado.',
    ],
    sources: [wik('orior', 'Sentidos de surgir/nascer e formação latina.', 'Latin'), wik('orient', 'Ligação com oriens/orior e vias de transmissão.', 'English')],
  },
  pelliceas: {
    summary: 'Túnicas pellíceas = túnicas de pele. Pellis é “pele”; pellicula, uma pele pequena ou fina, deu película. Compare francês pellicule e espanhol película: da película material ao filme. O cartão fala de roupa de pele, não de cinema, mas a ligação ajuda a reconhecer pell-.',
    details: [
      'Família latina: pellis, pele, e pellicula, pele pequena/fina. A passagem do material fino ao suporte fotográfico e ao filme aproxima palavras que hoje parecem distantes da roupa bíblica.',
      'Parentes modernos: português película, francês pellicule e espanhol película pertencem à família de pellicula. Inglês pellicule é um empréstimo raro/técnico para uma película fina.',
      'Cognato distante: inglês antigo fell, pele/couro, é relacionado a pellis no verbete latino. Aqui se trata de pele, não do fell que significa “caiu”. A hipótese sobre inglês pelt é menos segura na fonte e não é necessária à pista principal.',
    ],
    sources: [wik('pellis', 'Família e cognato do inglês antigo fell; distingue hipótese sobre pelt.', 'Latin'), prib('película', 'Pellicula, pele pequena, e usos modernos.'), wik('pellicule', 'Empréstimos francês/inglês e relação com espanhol película.'), wik('película', 'Empréstimo espanhol de pellicula e sentido de filme.', 'Spanish')],
  },
  onychinus: {
    summary: 'Lapis onýchinus = pedra de ônix. Onych- se liga ao grego ónux, que também significa “unha”. A mesma base aparece no termo médico onicofagia, hábito de roer unhas. A conexão é histórica; não traduzimos a pedra bíblica como uma unha.',
    details: [
      'A palavra grega ónux está por trás do latim onyx e da família de onýchinus. O percurso do inglês onyx também passa pelo latim e por formas francesas antigas.',
      'Composição de outra palavra: inglês onychophagia e português onicofagia usam a base onych-, unha, com um elemento ligado a comer. O termo médico oferece uma pista concreta para reconhecer onych-.',
      'Não conclua a identificação mineralógica exata de uma pedra bíblica apenas pela etimologia do nome. No seu trecho, o conjunto lapis onýchinus é apresentado como pedra de ônix.',
    ],
    sources: [wik('onyx', 'Origem grega e sentido de unha; percurso latino/inglês.'), wik('onychophagia', 'Composição onycho- + -phagia e sentido roer unhas.', 'English'), prib('onicofagia', 'Composição onico- + -fagia; hábito de roer unhas.')],
  },
  respexit: {
    summary: 'Respéxit = olhou favoravelmente nesta passagem. A base liga-se a specere, “olhar”, com re-, “de volta”. A família passou do olhar à consideração: português respeito, francês respect e inglês respect. Não traduza Gn 4,4 simplesmente como “olhou para trás”: o Senhor acolheu Abel e seus dons.',
    details: [
      'Formação: respicere pertence à família de re- + specere. Respexit é a forma encontrada na narrativa; respectus pertence à mesma família, mas não é a palavra que aparece nesse versículo.',
      'Mudança de sentido: olhar para alguém ou levá-lo em consideração ajuda a entender como a família produziu palavras para respeito. Inglês respect veio pelo francês, a partir do latim respectus.',
      'Comparação que já está na leitura: 4,4 traz respéxit; 4,5 traz non respéxit. É o olhar favorável e sua negação, não a posição física da cabeça.',
    ],
    sources: [wik('respect', 'Cadeia respectus/respicere/specere e transmissão francesa/inglesa.', 'English')],
  },
};

module.exports = { etymologies };
