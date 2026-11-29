'use strict';

// As divisões são apoios de leitura: nem toda palavra se reduz a uma soma literal.
// “Família” indica parentesco histórico, não necessariamente derivação direta.
const words = {
  respexit: {
    title: 'respéxit · voltou o olhar; aqui, olhou favoravelmente',
    parts: 're- + spex- + -it. Re- pode trazer a ideia de volta; spex- é a forma que a base de specio/specere (“olhar”) assume em respéxit. Aqui, -it acompanha uma ação atribuída a ele: “ele olhou”. Não significa sozinho que uma ação está no passado.',
    portuguese: 'Espectador e espetáculo pertencem à família de spectare, ligada a specere: olhar, observar. Respeito também é parente, por meio de respectus.',
    context: '“Olhar para trás” é um sentido possível de respicere, mas não é a tradução desta cena. Em 4,4, o Senhor olhou favoravelmente para Abel e seus dons; em 4,5, non respéxit nega esse olhar favorável para Caim e seus dons.',
  },
  dominus: {
    title: 'Dóminus / Dómino / Dóminum · Senhor / ao Senhor',
    parts: 'Compare domin-us, domin-o e domin-um: domin- mantém a identidade da palavra, enquanto o final ajuda a mostrar sua relação com as outras. Em ad Dóminum, leia ad junto com a palavra seguinte.',
    portuguese: 'Dominar e domínio preservam domin-. Dominus está historicamente ligado a domus, “casa”: o senhor da casa.',
    context: 'Na oferta de 4,3, Dómino aponta para quem recebe os dons. Em 4,4, Dóminus é quem olha. Em 4,13, ad Dóminum indica a quem Caim fala.',
  },
  iratus: {
    title: 'irátus · irado',
    parts: 'Ira é a palavra latina para “ira”; irátus vem de irasci, “irar-se”. O parentesco está na base ira-, não numa tradução independente de cada letra final.',
    portuguese: 'Ira e irado conservam de modo muito próximo a forma e o sentido.',
    context: 'Irátus es, em 4,6, é “tu estás irado”. A pergunta se dirige a Caim.',
  },
  foribus: {
    title: 'in fóribus · às portas',
    parts: 'Foris é uma porta; fóribus é uma forma usada para falar de portas. Leia in fóribus como uma unidade: “às portas”.',
    portuguese: 'O português fora se liga ao latim foras, “para fora”, da mesma família da porta como limite entre dentro e fora.',
    context: 'Em 4,7, o pecado é apresentado como algo que estará à porta. A imagem ajuda a guardar a expressão inteira.',
  },
  egrediamur: {
    title: 'egrediámur · saiamos',
    parts: 'e- + gredi- + -amur. E- traz a ideia de “para fora”; gredi remete a caminhar, dar passos. Na forma inteira egrediámur, quem fala inclui a si mesmo no convite: “saiamos”.',
    portuguese: 'Egresso é quem saiu de algum lugar ou instituição. Grau e graduação se ligam a gradus, “passo, degrau”, da mesma família de gradi, “caminhar”.',
    context: 'Caim diz a Abel: egrediámur foras, “saiamos para fora”. Egrediámur já contém a ideia de sair; foras a reforça.',
  },
  frater: {
    title: 'frater / fratris / fratrem · irmão em diferentes relações',
    parts: 'Frater reaparece com a base fratr- em fratr-is e fratr-em. Em fratris mei, o conjunto significa “de meu irmão”; em advérsus fratrem suum, significa “contra seu irmão”.',
    portuguese: 'Fraterno e fraternidade preservam a família de frater. São pistas mais visíveis que a palavra portuguesa irmão.',
    context: 'Em 4,9, frater tuus identifica Abel como “teu irmão”. Custos fratris mei pergunta se Caim é o guarda “de meu irmão”.',
  },
  nescio: {
    title: 'néscio · não sei',
    parts: 'ne- + scio. Ne- nega; scio significa “sei”. A palavra inteira já contém o “não”: néscio, “não sei”.',
    portuguese: 'Ciência vem de scientia, ligada a scire, “saber”; ciente pertence à mesma família. Néscio também existe em português, com o sentido de ignorante.',
    context: 'É a resposta de Caim à pergunta sobre Abel: néscio. Não é necessário acrescentar non para negar aqui.',
  },
  vocem: {
    title: 'vox / vocem · voz',
    parts: 'Compare vox com voc-em. A base voc- fica mais visível em vocem; a palavra muda de forma quando muda sua relação com o que é dito.',
    portuguese: 'Voz vem do latim vocem. Vocal e vocálico preservam voc-, que fica menos evidente em voz.',
    context: 'Vocem tuam audívi: “ouvi a tua voz”. Vox ... clamat: “a voz clama”. Na primeira frase, alguém ouve a voz; na segunda, a própria voz é apresentada clamando.',
  },
  sanguinis: {
    title: 'sánguinis / sánguinem · do sangue / o sangue recebido',
    parts: 'sanguin-is / sanguin-em: sanguin- é a parte comum. Em vox sánguinis, temos “a voz do sangue”; em suscépit sánguinem, temos “recebeu o sangue”.',
    portuguese: 'Sangue e sanguíneo vêm dessa família; sanguíneo conserva claramente sanguin-.',
    context: 'Em 4,10, o sangue é de teu irmão: sánguinis fratris tui. Em 4,11, a terra recebeu esse sangue: suscépit sánguinem fratris tui.',
  },
  maledictus: {
    title: 'maledíctus · maldito',
    parts: 'male + dictus. Male significa “mal”; dictus está ligado a dicere, “dizer”, e significa “dito”. O composto maledictus ganhou o sentido de “amaldiçoado”.',
    portuguese: 'Maldito conserva a composição em forma reduzida. Dito, ditado e dizer ajudam a reconhecer a família de dicere.',
    context: 'Maledíctus eris, em 4,11, é “serás maldito”. Não significa apenas que alguém falou de maneira ruim: é uma maldição dirigida a Caim.',
  },
  profugus: {
    title: 'prófugus · fugitivo',
    parts: 'pro- + fug- + -us. Pro- traz a ideia de “para diante”; fug- é a base ligada a fugere, “fugir”. O conjunto descreve quem foge, quem anda como fugitivo.',
    portuguese: 'Fuga, fugir, fugitivo e prófugo preservam essa família de palavras.',
    context: 'Vagus et prófugus reúne duas ideias: andar errante e viver como fugitivo. A expressão volta na fala de Caim em 4,14.',
  },
  esse: {
    title: 'es / eris / ero · estás / serás / serei',
    parts: 'Compare er-is e er-o: nas frases desta leitura, o final distingue “tu serás” de “eu serei”. Es corresponde a “tu és/estás”. São formas de esse, “ser”; não é preciso atribuir um significado separado a cada letra de es.',
    portuguese: 'O português és continua a forma latina es. Era também pertence à família histórica de esse.',
    context: 'Em 4,6, Deus pergunta a Caim por que está irado. Em 4,12, diz o que Caim será; em 4,14, Caim retoma isso falando de si: ero, “eu serei”.',
  },
  iniquitas: {
    title: 'iníquitas · iniquidade, injustiça, culpa',
    parts: 'iniqu- + -itas. Iniquus se formou de in-, que nega, e aequus, “igual, justo”, com mudança na forma da base. -itas forma o nome da qualidade: iníquitas.',
    portuguese: 'Iníquo e iniquidade mantêm essa família. Equidade ajuda a reconhecer o outro lado, aequus: igualdade, justiça. O final latino -itas aparece em muitas palavras portuguesas em -idade.',
    context: 'Iníquitas mea: “minha iniquidade/culpa”. Matos Soares interpreta a fala em termos de castigo. Essa diferença mostra por que o sentido da frase não se obtém apenas somando as partes de cada palavra.',
  },
  ejicis: {
    title: 'éjicis · tu expulsas',
    parts: 'e- + jic- + -is. E- indica “para fora”; jic- é uma forma da base de jacere, “lançar”. Aqui, -is acompanha “tu”: éjicis me, “tu me lanças para fora”, isto é, “tu me expulsas”.',
    portuguese: 'Ejetar e ejeção pertencem à mesma família de lançar para fora; projetar é outro parente, com a ideia de lançar para diante.',
    context: 'Em 4,14, Caim se dirige a Deus: ecce éjicis me hódie, “eis que tu me expulsas hoje”. A origem ilumina a imagem, e a frase indica quem expulsa quem.',
  },
};

const readingWords = {
  5: ['respexit', 'iratus'],
  6: ['iratus', 'esse'],
  7: ['foribus'],
  8: ['egrediamur', 'frater'],
  9: ['frater', 'nescio'],
  10: ['vocem', 'sanguinis'],
  11: ['maledictus', 'sanguinis'],
  12: ['profugus', 'esse'],
  13: ['dominus', 'iniquitas'],
  14: ['ejicis', 'profugus'],
};

const questionWords = {
  revisao: ['respexit', 'dominus'],
  frater: ['frater'],
  vox: ['vocem'],
  dominum: ['dominus'],
  esse: ['esse'],
  transferencia: ['sanguinis', 'frater'],
};

function wordNotes(step) {
  const ids = step.type === 'reading' ? readingWords[step.ref[1]]
    : step.type === 'question' ? questionWords[step.question.id] : [];
  return (ids || []).map(id => words[id]);
}

module.exports = { words, wordNotes };
