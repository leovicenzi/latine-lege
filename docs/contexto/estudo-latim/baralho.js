'use strict';

const { words: recent } = require('./vocabulario-4-5-8');
const { etymologies } = require('./etimologias');

// Transcrição manual da foto, conferida com Gn 1–4. Vescendum aparece duas vezes
// no caderno e tem um único cartão. I/j e ae/æ seguem a grafia do texto latino.
// Glosas são explicações próprias; a tradução integral é de Matos Soares.
const rows = [
  ['inanis', 'inánis', '1:2', 'Terra autem erat inánis et vácua', 'vazia, sem conteúdo', 'Inane conserva a ideia de vazio, sem substância. Na cena, a terra ainda está vazia.'],
  ['ferebatur', 'ferebátur', '1:2', 'Spíritus Dei ferebátur super aquas', 'movia-se, pairava sobre as águas', 'Da família de ferre, “levar, carregar”. Nesta cena, leia o movimento sobre as águas; não “foi carregado” como uma ação pontual.'],
  ['divisit', 'divísit', '1:4', 'divísit lucem a ténebris', 'separou a luz das trevas', 'Dividir e divisão ajudam a reconhecer divísit: aqui, “separou”.'],
  ['tenebris', 'ténebris', '1:4', 'divísit lucem a ténebris', 'trevas; a ténebris = das trevas', 'Tenebroso preserva a família de tenebrae. Leia a ténebris em conjunto.'],
  ['appellavitque', 'Appellavítque', '1:5', 'Appellavítque lucem Diem', 'e chamou à luz “Dia”', 'Appellavit + -que: “chamou” + “e”. Apelar e apelação são parentes, embora aqui o sentido seja dar um nome.'],
  ['mane', 'mane', '1:5', 'factúmque est véspere et mane', 'manhã', 'Associe o par: véspere et mane, tarde e manhã.'],
  ['vespere', 'véspere', '1:5', 'factúmque est véspere et mane', 'tarde, entardecer', 'Vespertino preserva a ideia do fim do dia. Não é “tarde” no sentido de atraso.'],
  ['quoque', 'quoque', '1:6', 'Dixit quoque Deus', 'também', 'Dixit quoque Deus: “Deus disse também”. Guarde a expressão.'],
  ['ita', 'ita', '1:7', 'Et factum est ita', 'assim', 'A fórmula se repete: “E assim se fez”.'],
  ['firmamentum', 'firmaméntum', '1:6', 'Fiat firmaméntum in médio aquárum', 'firmamento, abóbada celeste', 'Firmamento conserva a palavra. A família de firmus, “firme”, ajuda a reconhecer sua formação; aqui designa o firmamento.'],
  ['maria', 'Mária', '1:10', 'congregationésque aquárum appellávit Mária', 'mares', 'Mare é “mar”; maria, “mares”. Aqui não é o nome próprio Maria.'],
  ['virentem', 'viréntem', '1:11', 'Gérminet terra herbam viréntem', 'verde, viçosa', 'Virente, em português, também significa verdejante. Herbam viréntem: vegetação verde, viçosa.'],
  ['lignum', 'lignum', '1:11', 'lignum pomíferum fáciens fructum', 'árvore, nesta passagem', 'Lenha e lenhoso pertencem à família de lignum. A palavra pode designar madeira, mas aqui produz fruto: trata-se de uma árvore.'],
  ['pomiferum', 'pomíferum', '1:11', 'lignum pomíferum fáciens fructum', 'que dá frutos, frutífero', 'Pomi- vem de pomum, “fruto”; -ferum se liga a ferre, “trazer, produzir”. Pomar e pomífero conservam essa família; não é apenas maçã.'],
  ['jumenta', 'juménta', '1:24', 'juménta, et reptília, et béstias terræ', 'animais domésticos, gado', 'Jumento é parente, mas o latim jumenta tem aqui sentido mais amplo que o animal chamado jumento em português.'],
  ['praesit', 'præsit', '1:26', 'et præsit píscibus maris', 'presida, governe', 'Prae- sugere “à frente”; præsit vem de praeesse, “estar à frente, presidir”. A ideia ajuda a lembrar o governo sobre os animais.'],
  ['subjicite', 'subjícite', '1:28', 'et repléte terram, et subjícite eam', 'sujeitai-a, submetei-a', 'Sub- indica “sob”; a base se liga a jacere, “lançar, pôr”. Sujeitar é da mesma família. Aqui não significa enviar.'],
  ['dedi', 'dedi', '1:29', 'Ecce dedi vobis omnem herbam', 'dei', 'Dedi vem de dare, “dar”. Vobis informa a quem: “vos dei”.'],
  ['escam', 'escam', '1:29', 'ut sint vobis in escam', 'alimento, comida', 'In escam: “para alimento”. Isca vem da mesma família: alimento usado para atrair.'],
  ['cunctis', 'cunctis', '1:30', 'et cunctis animántibus terræ', 'a todos', 'Cunctis animántibus terræ: “a todos os seres vivos da terra”.'],
  ['volucri', 'vólucri', '1:30', 'omníque vólucri cæli', 'ave; omni volucri = a toda ave', 'Relaciona-se a volare, “voar”. Volátil ajuda a lembrar a ideia de voar; aqui é uma ave.'],
  ['vescendum', 'vescéndum', '2:9', 'et ad vescéndum suáve', 'para comer', 'Leia ad vescéndum em conjunto. Vem de vesci, “alimentar-se, comer”. A mesma expressão aparece em 1,30.'],
  ['valde', 'valde', '1:31', 'et erant valde bona', 'muito', 'Valde bona: “muito boas”. Valde intensifica o que é dito.'],
  ['ornatus', 'ornátus', '2:1', 'et omnis ornátus eórum', 'ornato, conjunto de adornos', 'Ornato e ornamentar conservam a família. Aqui é “todo o seu ornato”, não alguém “adornado”.'],
  ['patrarat', 'patrárat', '2:2', 'ab univérso ópere quod patrárat', 'tinha realizado, concluído', 'Patrárat é uma forma abreviada de patraverat, de patrare, “realizar”. Trata-se da obra que Deus tinha realizado.'],
  ['virgultum', 'virgúltum', '2:5', 'et omne virgúltum agri', 'arbusto', 'Virgulto também existe em português: rebento, pequeno arbusto. Aqui é um arbusto do campo.'],
  ['agri', 'agri', '2:5', 'et omne virgúltum agri', 'do campo', 'Ager é “campo”; agri liga o arbusto ao campo. Agrícola preserva agr-. Aqui não se deve traduzir isoladamente como “campos”.'],
  ['oriretur', 'orirétur', '2:5', 'virgúltum agri ántequam orirétur in terra', 'surgisse, brotasse', 'Oriri significa “surgir, nascer”. Oriente se liga a essa família, pelo nascer do sol. Aqui o arbusto ainda não tinha brotado.'],
  ['operaretur', 'operarétur', '2:5', 'homo non erat qui operarétur terram', 'cultivasse, trabalhasse', 'Operar pertence à mesma família. Com terram, é trabalhar a terra, cultivá-la; não “funcionaria”.'],
  ['fons', 'fons', '2:6', 'sed fons ascendébat e terra', 'fonte, nascente', 'Fonte preserva a família de fons. Não significa primavera. Matos Soares verte a passagem por “vapor”; a glosa da palavra latina é fonte/nascente.'],
  ['limo', 'limo', '2:7', 'de limo terræ', 'barro, lodo; de limo = do barro', 'Limo existe em português com a ideia de lodo. De limo terræ: “do barro da terra”.'],
  ['spiraculum', 'spiráculum', '2:7', 'spiráculum vitæ', 'sopro de vida', 'Spir- liga-se a spirare, “soprar, respirar”. Respirar e inspiração são parentes. Aqui não se trata de um equipamento de ventilação.'],
  ['voluptatis', 'voluptátis', '2:8', 'paradísum voluptátis', 'de delícia, de prazer', 'Volúpia preserva essa família. Paradísum voluptátis: “paraíso de delícia”; voluptatis não é o nome Éden.'],
  ['posuit', 'pósuit', '2:8', 'in quo pósuit hóminem quem formáverat', 'pôs, colocou', 'Pósuit vem de ponere, “pôr”. A cena é colocar o homem no jardim.'],
  ['visu', 'visu', '2:9', 'omne lignum pulchrum visu', 'à vista, de se ver', 'Visão e visual ajudam a lembrar a família de videre, “ver”. Pulchrum visu: “belo à vista”.'],
  ['etiam', 'étiam', '2:9', 'lignum étiam vitæ', 'também', 'Outro modo de dizer “também”, como quoque em muitas passagens.'],
  ['illius', 'illíus', '2:12', 'et aurum terræ illíus óptimum est', 'daquela, desse lugar', 'Terræ illíus: “daquela terra”. Aqui illius acompanha a terra; não basta uma tradução fixa por “disso”.'],
  ['invenitur', 'invenítur', '2:12', 'ibi invenítur bdéllium', 'é encontrado, encontra-se', 'Invenire é “encontrar”. Invenção é da mesma família, embora aqui se fale de algo encontrado naquele lugar.'],
  ['bdellium', 'bdéllium', '2:12', 'ibi invenítur bdéllium', 'bdélio, uma resina aromática', 'Bdélio é a forma portuguesa do nome tradicional dessa resina; a identificação do material bíblico é discutida.'],
  ['onychinus', 'onýchinus', '2:12', 'et lapis onýchinus', 'de ônix', 'Lapis onýchinus: “pedra de ônix”. Ônix ajuda a reconhecer onych-.'],
  ['lapis', 'lapis', '2:12', 'et lapis onýchinus', 'pedra', 'Lápide e lapidar preservam a família de lapis. Aqui é uma pedra de ônix.'],
  ['tulit', 'Tulit', '2:15', 'Tulit ergo Dóminus Deus hóminem', 'tomou, levou', 'Tulit pertence ao verbo ferre, embora a forma pareça diferente. Aqui o Senhor toma o homem e o coloca no jardim.'],
  ['praecepitque', 'præcepítque', '2:16', 'præcepítque ei, dicens', 'e ordenou-lhe, deu-lhe este preceito', 'Praecepit + -que: “ordenou” + “e”. Preceito é um parente que ajuda a lembrar a ordem dada.'],
  ['humo', 'humo', '2:19', 'Formátis ígitur Dóminus Deus de humo', 'solo, terra; de humo = da terra', 'Húmus preserva a palavra humus, “terra, solo”. Aqui se descreve a matéria da qual os animais foram formados.'],
  ['soporem', 'sopórem', '2:21', 'Immísit ergo Dóminus Deus sopórem in Adam', 'sono profundo', 'Sopor e soporífero são parentes: este último significa “que produz sono”.'],
  ['ob', 'ob', '2:24', 'Quam ob rem relínquet homo patrem suum', 'por causa de; quam ob rem = por isso', 'Guarde quam ob rem como uma expressão: “por essa razão”, “por isso”. Ob participa da ligação de causa.'],
  ['rem', 'rem', '2:24', 'Quam ob rem relínquet homo patrem suum', 'coisa, assunto; aqui, razão', 'Rem vem de res, “coisa, assunto”. Em quam ob rem, o conjunto significa “por essa razão”.'],
  ['adhaerebit', 'adhærébit', '2:24', 'et adhærébit uxóri suæ', 'se unirá, se ligará', 'Ad- indica aproximação; haerere é “estar ligado, preso”. Aderir e aderência são parentes. Aqui o homem se unirá à sua mulher.'],
  ['scilicet', 'scílicet', '2:25', 'Adam scílicet et uxor ejus', 'isto é, a saber', 'Introduz uma explicação de quem são os dois: “isto é, Adão e sua mulher”.'],
  ['callidior', 'callídior', '3:1', 'serpens erat callídior cunctis animántibus terræ', 'mais astuta', 'Callidus é “astuto”; callidior acrescenta a comparação, “mais astuto”. A serpente é comparada aos outros animais.'],
  ['dii', 'dii', '3:5', 'et éritis sicut dii', 'deuses', 'Compare Deus, “Deus”, com dii, “deuses”. Aqui: “sereis como deuses”.'],
  ['consuerunt', 'consuérunt', '3:7', 'consuérunt fólia ficus', 'coseram, costuraram', 'Consuere é “coser junto”. A base su- aparece também na família de sutura: unir por pontos.'],
  ['folia', 'fólia', '3:7', 'consuérunt fólia ficus', 'folhas', 'Folha vem dessa família latina. Folhagem e foliar ajudam a lembrar.'],
  ['ficus', 'ficus', '3:7', 'consuérunt fólia ficus', 'de figueira', 'Fólia ficus: “folhas de figueira”. Figo é da mesma família.'],
  ['perizomata', 'perizómata', '3:7', 'et fecérunt sibi perizómata', 'cintas, coberturas para a cintura', 'Palavra de origem grega: peri- indica “ao redor”, e a outra parte se liga a cingir. Aqui, coberturas feitas com folhas.'],
  ['auram', 'auram', '3:8', 'ad auram post merídiem', 'brisa', 'Aura conservou em português, entre outros sentidos, o de brisa. Na passagem: à brisa depois do meio-dia.'],
  ['decepit', 'decépit', '3:13', 'Serpens decépit me', 'enganou', 'Decepção pertence à mesma família, embora seu uso moderno costume destacar o desapontamento. Aqui: “a serpente me enganou”.'],
  ['gradieris', 'gradiéris', '3:14', 'super pectus tuum gradiéris', 'andarás; aqui, rastejarás', 'Gradi liga-se a dar passos; grau e graduação são parentes de gradus, “passo”. Com super pectus tuum, o movimento é sobre o peito, rastejando.'],
  ['conteret', 'cónteret', '3:15', 'ipsa cónteret caput tuum', 'esmagará, pisará', 'Conterere significa “triturar, esmagar”. Aqui, não é “conter”: é esmagar a cabeça.'],
  ['insidiaberis', 'insidiáberis', '3:15', 'et tu insidiáberis calcáneo ejus', 'armarás uma emboscada, espreitarás', 'Insídia e insidioso preservam a família de insidiae, “emboscadas”. Tu é quem arma a emboscada, não quem a sofre.'],
  ['aerumnas', 'ærúmnas', '3:16', 'Multiplicábo ærúmnas tuas', 'sofrimentos, penas, trabalhos penosos', '“Problemas” é uma aproximação ampla; aqui se anunciam sofrimentos à mulher.'],
  ['spinas', 'Spinas', '3:18', 'Spinas et tríbulos germinábit tibi', 'espinhos', 'Espinho é um parente próximo da palavra latina spina.'],
  ['tribulos', 'tríbulos', '3:18', 'Spinas et tríbulos germinábit tibi', 'abrolhos, plantas espinhosas', 'Tríbulo também existe em português como nome de planta espinhosa. Aqui não é apenas uma qualidade, “espinhoso”, mas algo que a terra produz.'],
  ['vultus', 'vultus', '3:19', 'In sudóre vultus tui', 'do teu rosto, do teu semblante', 'Vultus tui liga o suor ao rosto: “no suor do teu rosto”. A mesma palavra reaparece em 4,5, no semblante abatido de Caim.'],
  ['pulvis', 'pulvis', '3:19', 'quia pulvis es', 'pó', 'Pulverizar conserva a família: reduzir a pó. Pulvis es: “és pó”.'],
  ['sumptus', 'sumptus', '3:19', 'in terram de qua sumptus es', 'tomado, retirado; sumptus es = foste tomado', 'Vem de sumere, “tomar”. Aqui não é o outro sumptus, que pode significar despesa ou custo: o homem foi tomado da terra.'],
  ['pelliceas', 'pellíceas', '3:21', 'túnicas pellíceas', 'de pele', 'Pellis é “pele”. Película também pertence a essa família. A roupa está em túnicas; pelliceas diz de que são feitas.'],
  ['induit', 'índuit', '3:21', 'et índuit eos', 'vestiu-os', 'Induere significa “vestir”. Indumentária é um parente. Aqui se narra “vestiu”, não simplesmente “usa”.'],
  ['quasi', 'quasi', '3:22', 'Ecce Adam quasi unus ex nobis factus est', 'como, como se', 'Quase vem dessa palavra, mas aqui quasi introduz uma comparação: “como um de nós”, não “por pouco”.'],
  ['forte', 'forte', '3:22', 'nunc ergo ne forte mittat manum suam', 'por acaso; ne forte = para que não suceda que', 'Aqui forte não significa “forte” no sentido de vigoroso. Leia ne forte junto: a possibilidade que se quer evitar.'],
  ['emisit', 'emísit', '3:23', 'Et emísit eum Dóminus Deus de paradíso voluptátis', 'mandou para fora, lançou fora', 'E- indica “para fora”; misit pertence a mittere, “enviar”. Emitir e emissão são parentes.'],
  ['ejecitque', 'Ejecítque', '3:24', 'Ejecítque Adam', 'e expulsou Adão', 'Ejecit + -que: “expulsou” + “e”. E- e a base de jacere trazem a ideia de lançar para fora; ejeção é da mesma família.'],
  ['flammeum', 'flámmeum', '3:24', 'et flámmeum gládium', 'flamejante, de fogo', 'Flamma é “chama”; flamejante preserva claramente a família. Aqui descreve a espada.'],
  ['gladium', 'gládium', '3:24', 'et flámmeum gládium', 'espada', 'Gládio é uma espada; gladiador é um parente formado a partir de gladius.'],
  ['versatilem', 'versátilem', '3:24', 'et flámmeum gládium, atque versátilem', 'que se volta, que gira', 'Versátil conserva a palavra, mas o sentido moderno de “adaptável” não é a melhor tradução aqui. A espada se move, volta-se. Matos Soares usa “brandindo uma espada de fogo”.'],
  ['peperit', 'péperit', '4:1', 'quæ concépit et péperit Cain', 'deu à luz', 'Vem de parere, “dar à luz”, da família de parir. Aqui é Eva quem deu à luz Caim.'],
  ['rursumque', 'Rursúmque', '4:2', 'Rursúmque péperit fratrem ejus Abel', 'e novamente', 'Rursum, “novamente”, + -que, “e”. A frase continua a narrativa do nascimento dos filhos.'],
  ['gregis', 'gregis', '4:4', 'Abel quoque óbtulit de primogénitis gregis sui', 'do rebanho', 'Grex é “rebanho”; gregis significa aqui “do rebanho”. Gregário e congregar preservam essa família da reunião em grupo.'],
  ['adipibus', 'adípibus', '4:4', 'et de adípibus eórum', 'das gorduras deles', 'Adeps é “gordura”; adiposo preserva adip-. Aqui não é “gordo”, mas a gordura oferecida.'],
  ['respexit', 'respéxit', '4:4', 'et respéxit Dóminus ad Abel, et ad múnera ejus', 'olhou favoravelmente, acolheu', 'Re- + base de specere, “olhar”. Espectador e espetáculo pertencem a essa família. Aqui não é simplesmente “olhou para trás”: o olhar é de acolhimento.'],
];

const cards = rows.map(([id, form, reference, quote, meaning, note]) => ({
  id, form, ref: reference.split(':').map(Number), quote, meaning, note,
}));
for (const [id, word] of Object.entries(recent)) {
  cards.push({
    id, form: word.form, ref: word.ref, quote: word.anchor, meaning: word.meaning,
    note: `${word.parts} ${word.portuguese} ${word.context}`,
  });
}

// Enriquecer o conteúdo sem alterar identidades, citações ou histórico de revisão.
for (const card of cards) {
  if (!Object.hasOwn(etymologies, card.id)) continue;
  card.etymology = etymologies[card.id];
  card.note = card.etymology.summary;
}

module.exports = { DECK_ID: 'genesis-caderno-v1', cards };
