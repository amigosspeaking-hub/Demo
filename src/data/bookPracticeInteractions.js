import { additionalWorkbookInteractions, additionalWorkbookPages } from './bookPracticeAdditional.js';

const field = (id, prompt, accepted, extra = {}) => ({ id, prompt, type: 'text', accepted: Array.isArray(accepted) ? accepted : [accepted], ...extra });
const choice = (id, prompt, accepted, options, extra = {}) => ({ id, prompt, type: 'select', accepted: Array.isArray(accepted) ? accepted : [accepted], options, ...extra });
const manual = (id, prompt, extra = {}) => ({ id, prompt, type: 'textarea', manual: true, ...extra });
const values = list => list.map(value => ({ value, label: value }));
const spanish = options => options.map(([value, label]) => ({ value, label: `${value} · ${label}` }));
const blank = id => ({ field: id });

const workplaceOptions = spanish([
  ['en un hotel', 'فندق'], ['en una tienda', 'متجر'], ['en un restaurante', 'مطعم'],
  ['en un hospital', 'مستشفى'], ['en un laboratorio', 'معمل'], ['en una escuela de idiomas', 'مدرسة لغات'],
]);
const greetingOptions = [
  { value: 'greet', label: 'SALUDAR · تحية' },
  { value: 'farewell', label: 'DESPEDIRSE · وداع' },
];
const people = [
  ['Claudia Llosa', 'مخرجة سينمائية', 'بيروفية'],
  ['Antonio Banderas', 'ممثل', 'إسباني'],
  ['Rafael Nadal', 'لاعب تنس', 'إسباني'],
  ['Gustavo Alfredo Santaolalla', 'موسيقي / مؤلف', 'أرجنتيني'],
  ['Carlos Pacheco', 'رسام قصص مصوّرة', 'إسباني'],
  ['Sara Baras', 'راقصة فلامنكو', 'إسبانية'],
];
const classificationOptions = [
  { value: 'prof-m', label: 'مهنة · مذكر' }, { value: 'prof-f', label: 'مهنة · مؤنث' },
  { value: 'prof-both', label: 'مهنة · نفس الصيغة' }, { value: 'nat-m', label: 'جنسية · مذكر' },
  { value: 'nat-f', label: 'جنسية · مؤنث' }, { value: 'nat-both', label: 'جنسية · نفس الصيغة' },
];
const genderForms = ['él', 'ella'];
const letterExamples = { A: 'amigo', B: 'Barcelona', C: 'casa', D: 'día', E: 'estudiante', F: 'familia', G: 'gracias', H: 'hola', I: 'isla', J: 'jueves', K: 'kilo', L: 'libro', M: 'Madrid', N: 'nombre', O: 'ocho', P: 'profesor', Q: 'queso', R: 'restaurante', S: 'sábado', T: 'teléfono', U: 'universidad', V: 'Valencia', W: 'web', Y: 'yo', Z: 'zapato' };
const peopleSpanish = [
  ['directora de cine', 'peruana'], ['actor', 'español'], ['tenista', 'español'],
  ['músico y compositor', 'argentino'], ['dibujante de cómics', 'español'], ['bailaora de flamenco', 'española'],
];
const translationExamples = [
  ['¿Cómo te llamas?', 'اسمك إيه؟'], ['soy de', 'أنا من'], ['la profesión', 'المهنة'], ['la nacionalidad', 'الجنسية'],
  ['tener … años', 'عمره … سنة'], ['trabajar de', 'يعمل بوظيفة'], ['trabajar en', 'يعمل في'],
  ['el correo electrónico', 'البريد الإلكتروني'], ['el móvil', 'الموبايل'], ['¿De dónde eres?', 'إنت منين؟'],
];
const phraseOptions = values(['Soy', 'Soy de', 'Tengo', 'Trabajo en un', 'Trabajo en una', 'Trabajo de']);
const verbOptions = values(['hablar', 'comentar', 'escribir', 'marcar', 'mirar', 'observar', 'escuchar', 'oír']);
const professionIconImages = {
  a: { src: '/images/book-practice/a11-p144-activity15-a-football.webp', alt: 'رسم كرة قدم، ويرتبط بمهنة لاعب كرة القدم.' },
  b: { src: '/images/book-practice/a11-p144-activity15-b-police-car.webp', alt: 'رسم سيارة شرطة، ويرتبط بمهنة الشرطي.' },
  c: { src: '/images/book-practice/a11-p144-activity15-c-microphone.webp', alt: 'رسم ميكروفون، ويرتبط بمهنة المغني.' },
  d: { src: '/images/book-practice/a11-p144-activity15-d-saw.webp', alt: 'رسم منشار نجارة، ويرتبط بمهنة النجار.' },
  e: { src: '/images/book-practice/a11-p144-activity15-e-chef-hat.webp', alt: 'رسم قبعة طاهٍ، ويرتبط بمهنة الطباخ.' },
  f: { src: '/images/book-practice/a11-p144-activity15-f-wrench.webp', alt: 'رسم مفتاح ربط، ويرتبط بمهنة الميكانيكي.' },
  g: { src: '/images/book-practice/a11-p144-activity15-g-laptop.webp', alt: 'رسم حاسوب محمول، ويرتبط بمهنة مختص الحاسوب.' },
  h: { src: '/images/book-practice/a11-p144-activity15-h-stethoscope.webp', alt: 'رسم سماعة طبيب، ويرتبط بمهنة الطبيب.' },
  i: { src: '/images/book-practice/a11-p144-activity15-i-trowel.webp', alt: 'رسم مجرفة بناء، ويرتبط بمهنة البنّاء.' },
  j: { src: '/images/book-practice/a11-p144-activity15-j-rake.webp', alt: 'رسم مشط زراعة، ويرتبط بمهنة البستاني.' },
};
const activity26IconImages = [
  { src: '/images/book-practice/a11-p147-activity26-speech-bubble.webp', alt: 'أيقونة فقاعة كلام ترمز إلى التحدث والتعليق.' },
  { src: '/images/book-practice/a11-p147-activity26-pencil.webp', alt: 'أيقونة قلم ترمز إلى الكتابة والتأشير.' },
  { src: '/images/book-practice/a11-p147-activity26-eye.webp', alt: 'أيقونة عين ترمز إلى النظر والملاحظة.' },
  { src: '/images/book-practice/a11-p147-activity26-ear.webp', alt: 'أيقونة أذن ترمز إلى الاستماع والسماع.' },
];

const unitOneInteractions = {
  1: {
    layout: 'letters', showStimulus: false,
    fields: [...'ABCDEFGHIJKLMNOPQRSTUVWYZ'].map(letter => field(letter, letter, [], { validator: 'starts-with', expected: letter, placeholder: 'كلمة بالإسباني', modelAnswer: letterExamples[letter], manual: false })),
  },
  2: {
    layout: 'matching', showStimulus: false,
    fields: [
      ['adios', '¡Adiós!', 'farewell'], ['buenos-dias', 'Buenos días', 'greet'], ['hasta-manana', '¡Hasta mañana!', 'farewell'],
      ['que-tal', '¿Qué tal?', 'greet'], ['buenas-tardes', 'Buenas tardes', 'greet'], ['hasta-lunes', '¡Hasta el lunes!', 'farewell'],
      ['buenas-noches', 'Buenas noches', ['greet', 'farewell']], ['hasta-luego', '¡Hasta luego!', 'farewell'], ['hola', '¡Hola!', 'greet'],
      ['como-estas', '¿Cómo estás?', 'greet'], ['como-andas', '¿Cómo andas?', 'greet'],
    ].map(([id, prompt, correct]) => choice(id, prompt, correct, greetingOptions)),
  },
  3: {
    layout: 'matching', showStimulus: false,
    fields: [
      ['profesor', 'a · un/a profesor/a', 'en una escuela de idiomas'], ['enfermero', 'b · un/a enfermero/a', 'en un hospital'],
      ['camarero', 'c · un/a camarero/a', ['en un restaurante', 'en un hotel']], ['dependiente', 'd · un/a dependiente/a', 'en una tienda'],
      ['cientifico', 'e · un/a científico/a', ['en un laboratorio', 'en un hospital']], ['recepcionista', 'f · un/a recepcionista', ['en un hotel', 'en un hospital']],
    ].map(([id, prompt, accepted]) => choice(id, prompt, accepted, workplaceOptions)),
  },
  4: {
    layout: 'radio-grid', showStimulus: false,
    image: { src: '/images/book-practice/a11-exercise4-portraits.webp', alt: 'صورة رجل وصورة امرأة، وهما الصورتان المرتبطتان باختيار Él أو Ella.' },
    fields: [
      ['a', 'a · Soy Julia.', ['ella']], ['b', 'b · Tengo 42 años.', ['él', 'ella']],
      ['c', 'c · Soy informática.', ['ella']], ['d', 'd · Soy español.', ['él']],
      ['e', 'e · Me llamo Marcos.', ['él']], ['f', 'f · Soy española.', ['ella']],
      ['g', 'g · Tengo 26 años.', ['él', 'ella']], ['h', 'h · Soy profesor de francés.', ['él']],
    ].map(([id, prompt, accepted]) => choice(id, prompt, accepted, spanish([['él', 'هو'], ['ella', 'هي']]), { type: 'radio' })),
  },
  5: {
    layout: 'open-fields', note: 'إجابة شخصية؛ لا يوجد حل واحد صحيح. اكتب خمس جمل عن أشخاص تعرفهم، ثم قارنها بالنموذج بعد التصحيح.',
    fields: ['a', 'b', 'c', 'd', 'e'].map((id, index) => manual(id, `${id} · الجملة ${index + 1}`, { placeholder: 'الاسم + المهنة + مكان العمل…', rows: 2, modelAnswer: ['Mi hermana es profesora y trabaja en una escuela.', 'Mi tío es médico y trabaja en un hospital.', 'Mi amiga es camarera y trabaja en un restaurante.', 'Mi vecino es científico y trabaja en un laboratorio.', 'Mi prima es recepcionista y trabaja en un hotel.'][index] })),
  },
  6: {
    layout: 'open-fields', note: 'كمّل الحوار ببياناتك أو ببيانات شخصية خيالية؛ الإجابات متعددة ولا تُصحّح آليًا.',
    image: { src: '/images/book-practice/a11-p142-activity6-hotel-reception.webp', alt: 'رسمة موظف استقبال وضيف فندق من صفحة النشاط.' },
    fields: [manual('name', '— Su nombre, por favor', { placeholder: 'Me llamo…', modelAnswer: 'Me llamo Federica.' }), manual('nationality', '— ¿Nacionalidad?', { placeholder: 'Soy…', modelAnswer: 'Soy italiana.' }), manual('profession', '— ¿Profesión?', { placeholder: 'Soy…', modelAnswer: 'Soy profesora de italiano.' })],
  },
  7: {
    layout: 'matching', showStimulus: false,
    fields: [
      ['a', 'a · ¿Cómo te llamas?', '5'], ['b', 'b · ¿Cuántos años tienes?', '3'], ['c', 'c · ¿En qué trabajas?', '1'],
      ['d', 'd · ¿Eres española?', '4'], ['e', 'e · ¿Tienes correo electrónico?', '2'], ['f', 'f · ¿Tienes móvil?', '7'], ['g', 'g · ¿Dónde trabajas?', '6'],
    ].map(([id, prompt, correct]) => choice(id, prompt, correct, [
      { value: '1', label: '1 · Soy profesora de italiano' }, { value: '2', label: '2 · Sí, federica25@aula.it' },
      { value: '3', label: '3 · 25' }, { value: '4', label: '4 · No, soy italiana' }, { value: '5', label: '5 · Federica' },
      { value: '6', label: '6 · En una escuela de idiomas' }, { value: '7', label: '7 · Sí, es el 657890345' },
    ], { modelAnswer: correct })),
  },
  8: {
    layout: 'open-fields', note: 'جاوب عن بياناتك أنت. الإجابات الشخصية لا تُقاس بمثال Federica؛ راجع النموذج للتأكد من تركيب الجملة فقط.',
    fields: [
      ['name', '¿Cómo te llamas?', 'Me llamo…'], ['age', '¿Cuántos años tienes?', 'Tengo … años'], ['job', '¿En qué trabajas?', 'Soy…'],
      ['nationality', '¿Eres española?', 'Sí, soy… / No, soy…'], ['email', '¿Tienes correo electrónico?', 'Sí, mi correo es…'],
      ['mobile', '¿Tienes móvil?', 'Sí, mi número es…'], ['workplace', '¿Dónde trabajas?', 'Trabajo en…'],
    ].map(([id, prompt, placeholder]) => manual(id, prompt, { placeholder, modelAnswer: ({ name: 'Me llamo Federica.', age: 'Tengo 25 años.', job: 'Soy profesora de italiano.', nationality: 'No, soy italiana.', email: 'Sí, mi correo es federica25@aula.it.', mobile: 'Sí, mi número es el 657890345.', workplace: 'Trabajo en una escuela de idiomas.' })[id] })),
  },
  9: {
    layout: 'sentence-lines', showStimulus: false,
    fields: [
      field('a', 'a', ['a que'], { modelAnswer: 'a qué' }), field('b', 'b', ['como'], { modelAnswer: 'cómo' }), field('c', 'c', ['cuantos'], { modelAnswer: 'cuántos' }),
      field('d', 'd', ['de donde'], { modelAnswer: 'de dónde' }), field('e', 'e', ['donde'], { modelAnswer: 'dónde' }), field('f', 'f', ['tienes'], { modelAnswer: 'tienes' }), field('g', 'g', ['eres'], { modelAnswer: 'eres' }),
    ],
    lines: [
      { label: 'a', parts: ['¿', blank('a'), ' te dedicas? · Soy estudiante.'] }, { label: 'b', parts: ['¿', blank('b'), ' te llamas? · Alberto.'] },
      { label: 'c', parts: ['¿', blank('c'), ' años tienes? · 25.'] }, { label: 'd', parts: ['¿', blank('d'), ' eres? · Soy holandés.'] },
      { label: 'e', parts: ['¿', blank('e'), ' trabajas? · Soy enfermero en un hospital infantil.'] },
      { label: 'f', parts: ['¿', blank('f'), ' móvil? · Sí, es el 678907348.'] }, { label: 'g', parts: ['¿', blank('g'), ' mexicano? · No, soy español.'] },
    ],
  },
  10: {
    layout: 'sentence-lines', showStimulus: false,
    fields: [
      ['a', 'Gabriel', 'briel', 'Ga'], ['b', 'Guevara', 'vara', 'Gue'], ['c', 'Guinea', 'nea', 'Gui'], ['d', 'Gómez', 'mez', 'Gó'],
      ['e', 'Guatemala', 'temala', 'Gua'], ['f', 'Japón', 'pón', 'Ja'], ['g', 'Argentina', 'tina', 'gen'], ['h', 'Ginebra', 'nebra', 'Gi'],
      ['i', 'José', 'sé', 'Jo'], ['j', 'Julio', 'lio', 'Ju'],
    ].map(([id, answer, suffix, missing]) => field(id, `${id} · اكتب المقطع الناقص`, missing, { suffix, modelAnswer: answer })),
    lines: [
      { label: 'a', parts: [blank('a')] }, { label: 'b', parts: [blank('b')] }, { label: 'c', parts: [blank('c')] }, { label: 'd', parts: [blank('d')] },
      { label: 'e', parts: [blank('e')] }, { label: 'f', parts: [blank('f')] }, { label: 'g', parts: ['Ar', blank('g')] },
      { label: 'h', parts: [blank('h')] }, { label: 'i', parts: [blank('i')] }, { label: 'j', parts: [blank('j')] },
    ],
  },
  11: {
    layout: 'repeat-list', showStimulus: false, note: 'المطلوب تسمع الكلمة وتكررها بصوتك؛ التعليمات هنا للتتبّع الذاتي فقط. المتصفح لا يسجّل صوتك.',
    fields: ['francés', 'Paco', 'queso', 'científica', 'trece', 'cocinero', 'arquitectura', 'Argentina', 'jamón', 'lengua', 'marroquí'].map((word, index) => ({ id: `word-${index + 1}`, prompt: word, type: 'checkbox', manual: true, modelAnswer: 'اسمع الكلمة وكرّرها بصوت مسموع.' })),
  },
  12: {
    layout: 'sentence-lines', showStimulus: false,
    fields: [
      ['a', 'a · siete × siete', ['49', 'cuarenta y nueve']], ['b', 'b · diez − dos', ['8', 'ocho']],
      ['c', 'c · veinte − ___ = tres', ['17', 'diecisiete']], ['d', 'd · treinta + cinco', ['35', 'treinta y cinco']],
      ['e', 'e · nueve × diez', ['90', 'noventa']], ['f', 'f · seis × ___ = treinta', ['5', 'cinco']],
      ['g', 'g · quince + cuarenta', ['55', 'cincuenta y cinco']], ['h', 'h · dieciséis + seis', ['22', 'veintidós']],
    ].map(([id, prompt, accepted]) => field(id, prompt, accepted)),
    lines: [
      { label: 'a', parts: ['Siete × siete = ', blank('a')] }, { label: 'b', parts: ['Diez − dos = ', blank('b')] },
      { label: 'c', parts: ['Veinte − ', blank('c'), ' = tres'] }, { label: 'd', parts: ['Treinta + cinco = ', blank('d')] },
      { label: 'e', parts: ['Nueve × diez = ', blank('e')] }, { label: 'f', parts: ['Seis × ', blank('f'), ' = treinta'] },
      { label: 'g', parts: ['Quince + cuarenta = ', blank('g')] }, { label: 'h', parts: ['Dieciséis + seis = ', blank('h')] },
    ],
  },
  13: {
    layout: 'sequence-list', showStimulus: false,
    fields: [
      ['a', 'tres · seis · nueve · …', ['doce quince dieciocho', '12 15 18']], ['b', 'doce · catorce · dieciséis · …', ['dieciocho veinte veintidós', '18 20 22']],
      ['c', 'treinta · cuarenta · cincuenta · …', ['sesenta setenta ochenta', '60 70 80']],
      ['d', 'veinte · treinta y cinco · cincuenta · …', ['sesenta y cinco ochenta noventa y cinco', '65 80 95']],
      ['e', 'noventa y dos · ochenta y dos · setenta y dos · …', ['sesenta y dos cincuenta y dos cuarenta y dos', '62 52 42']],
    ].map(([id, prompt, accepted]) => field(id, prompt, accepted, { placeholder: 'اكتب الأعداد الثلاثة بالترتيب…' })),
  },
  14: {
    layout: 'radio-grid', showStimulus: false,
    fields: [
      ['a', 'a', '15', '50'], ['b', 'b', '35', '53'], ['c', 'c', '18', '38'], ['d', 'd', '66', '76'],
      ['e', 'e', '99', '49'], ['f', 'f', '48', '58'], ['g', 'g', '21', '11'], ['h', 'h', '19', '90'],
    ].map(([id, prompt, correct, other]) => choice(id, prompt, correct, values([correct, other]), { type: 'radio' })),
  },
  15: {
    layout: 'icon-matching-grid', showStimulus: false,
    fields: [
      ['a', 'a · كرة قدم', 'futbolista'], ['b', 'b · سيارة شرطة', 'policía'], ['c', 'c · ميكروفون', 'cantante'],
      ['d', 'd · منشار', 'carpintero/a'], ['e', 'e · قبعة طاهٍ', 'cocinero/a'], ['f', 'f · مفتاح ربط', 'mecánico/a'],
      ['g', 'g · حاسوب', 'informático/a'], ['h', 'h · سماعة طبيب', 'médico/a'], ['i', 'i · مجرفة بناء', 'albañil'], ['j', 'j · مشط زراعة', 'jardinero/a'],
    ].map(([id, prompt, correct]) => choice(id, prompt, correct, spanish([
      ['policía', 'شرطي/ة'], ['jardinero/a', 'بستاني/ة'], ['carpintero/a', 'نجّار/ة'], ['albañil', 'بنّاء'], ['médico/a', 'طبيب/ة'],
      ['cocinero/a', 'طباخ/ة'], ['cantante', 'مغنٍ/مغنية'], ['futbolista', 'لاعب/ة كرة'], ['mecánico/a', 'ميكانيكي/ة'], ['informático/a', 'مختص/ة حاسوب'],
    ]), { image: professionIconImages[id] })),
  },
  16: {
    layout: 'word-classes', showStimulus: false,
    fields: [
      ['profesor', 'prof-m'], ['profesora', 'prof-f'], ['secretario', 'prof-m'], ['secretaria', 'prof-f'],
      ['portugués', 'nat-m'], ['portuguesa', 'nat-f'], ['sueco', 'nat-m'], ['sueca', 'nat-f'], ['estudiante', 'prof-both'],
      ['alemán', 'nat-m'], ['alemana', 'nat-f'], ['brasileño', 'nat-m'], ['brasileña', 'nat-f'], ['argentino', 'nat-m'], ['argentina', 'nat-f'],
      ['italiano', 'nat-m'], ['italiana', 'nat-f'], ['cocinero', 'prof-m'], ['cocinera', 'prof-f'], ['traductor', 'prof-m'],
      ['traductora', 'prof-f'], ['periodista', 'prof-both'], ['camarero', 'prof-m'], ['camarera', 'prof-f'], ['belga', 'nat-both'],
      ['japonés', 'nat-m'], ['japonesa', 'nat-f'], ['estadounidense', 'nat-both'], ['futbolista', 'prof-both'], ['fotógrafo', 'prof-m'], ['fotógrafa', 'prof-f'],
    ].map(([word, category], index) => choice(`word-${index + 1}`, word, category, classificationOptions)),
  },
  17: {
    layout: 'verb-table', showStimulus: false,
    fields: [
      field('ser-yo', 'ser · yo', 'soy'), field('ser-tu', 'ser · tú', 'eres'), field('ser-third', 'ser · él/ella/usted', 'es'),
      field('tener-tu', 'tener · tú', 'tienes'), field('tener-nosotros', 'tener · nosotros/nosotras', 'tenemos'), field('tener-they', 'tener · ellos/ellas/ustedes', 'tienen'),
      field('llamarse-yo', 'llamarse · yo', 'me llamo'), field('llamarse-tu', 'llamarse · tú', 'te llamas'),
      field('llamarse-vosotros', 'llamarse · vosotros/vosotras', 'os llamáis'), field('llamarse-they', 'llamarse · ellos/ellas/ustedes', 'se llaman'),
    ],
    table: {
      columns: ['الضمير', 'SER', 'TENER', 'LLAMARSE'],
      rows: [
        { label: 'yo', cells: [blank('ser-yo'), 'tengo', blank('llamarse-yo')] },
        { label: 'tú', cells: [blank('ser-tu'), blank('tener-tu'), blank('llamarse-tu')] },
        { label: 'él/ella/usted', cells: [blank('ser-third'), 'tiene', 'se llama'] },
        { label: 'nosotros/nosotras', cells: ['somos', blank('tener-nosotros'), 'nos llamamos'] },
        { label: 'vosotros/vosotras', cells: ['sois', 'tenéis', blank('llamarse-vosotros')] },
        { label: 'ellos/ellas/ustedes', cells: ['son', blank('tener-they'), blank('llamarse-they')] },
      ],
    },
  },
  18: {
    layout: 'sentence-lines', showStimulus: false,
    fields: [
      ['a1', 'a · Hola, ___ Maia', 'me llamo'], ['a2', 'a · ___ de Estados Unidos', 'soy'], ['a3', 'a · Yo ___ Dörte', 'soy'], ['a4', 'a · ___ alemanas', 'somos'],
      ['b', 'b · Laurie, ¿___ móvil?', 'tienes'], ['c1', 'c · Armin y yo ___ 25 años', 'tenemos'], ['c2', 'c · Yo ___ 30', 'tengo'],
      ['d1', 'd · ¿Vosotros de dónde ___?', 'sois'], ['d2', 'd · ___ franceses', 'somos'], ['d3', 'd · Yo ___ de París', 'soy'], ['d4', 'd · Ella ___ de Lyon', 'es'],
      ['e1', 'e · ¿Cómo ___?', 'te llamas'], ['e2', 'e · ___ Federico', 'me llamo'], ['f', 'f · ¿Qué edad ___ Lea?', 'tiene'],
    ].map(([id, prompt, correct]) => field(id, prompt, correct)),
    lines: [
      { label: 'a', parts: ['Hola, ', blank('a1'), ' Maia. ', blank('a2'), ' de Estados Unidos.'] },
      { label: 'a', parts: ['Hola, Maia, un placer. Yo ', blank('a3'), ' Dörte y ella, Svenja. ', blank('a4'), ' alemanas.'] },
      { label: 'b', parts: ['Laurie, ¿', blank('b'), ' móvil? — Sí, es el 654987321.'] },
      { label: 'c', parts: ['Armin y yo ', blank('c1'), ' 25 años. ¿Y tú? — Yo ', blank('c2'), ' 30.'] },
      { label: 'd', parts: ['¿Vosotros de dónde ', blank('d1'), '? — ', blank('d2'), ' franceses. Yo ', blank('d3'), ' de París y ella ', blank('d4'), ' de Lyon.'] },
      { label: 'e', parts: ['¿Cómo ', blank('e1'), '? — ', blank('e2'), ' Federico. ¿Y tú?'] },
      { label: 'f', parts: ['¿Qué edad ', blank('f'), ' Lea? — 41 años.'] },
    ],
  },
  19: {
    layout: 'open-fields', showStimulus: false,
    image: { src: '/images/book-practice/a11-p145-activity19-id-card-redacted.webp', alt: 'قصاصة من بطاقة المثال تُظهر الاسم والجنسية وتاريخ الميلاد؛ رُقما الوثيقة والتوقيع والصورة خارج الإطار.' },
    fields: [
      field('name', '¿Cómo se llama?', ['Miguel Moreno Rodríguez', 'Miguel Moreno Rodriguez']),
      field('nationality', '¿De qué nacionalidad es?', 'español'),
      field('birth-date', '¿Cuál es su fecha de nacimiento?', ['25 de enero de 1964', '25 enero 1964', '25/01/1964', '1964-01-25'], { modelAnswer: '25 de enero de 1964' }),
      field('sex', '¿Qué sexo aparece en el documento?', ['hombre', 'masculino'], { modelAnswer: 'hombre' }),
    ],
  },
  20: {
    layout: 'open-fields', showStimulus: false, note: 'La ficha del libro toma 2014 como referencia (50 años). Si preguntas por su edad actual, calcúlala desde la fecha de nacimiento: depende del año.',
    fields: [
      field('name', 'a · ¿Cómo se llama esta persona?', ['Miguel Moreno Rodríguez', 'Miguel Moreno Rodriguez'], { modelAnswer: 'Miguel Moreno Rodríguez' }),
      field('origin', 'b · ¿De dónde es?', ['es de españa', 'español', 'de españa'], { modelAnswer: 'Es de España; es español.' }),
      field('age', 'c · ¿Qué edad tiene?', ['50'], { validator: 'age-from-date', birthDate: '1964-01-25', bookYear: 2014, placeholder: 'Escribe la edad según la fecha de referencia…', modelAnswer: 'Tenía 50 años en 2014.' }),
    ],
  },
  21: {
    layout: 'open-fields',
    fields: [
      ['tu-origin', 'TÚ · Soy austríaco, de Salzburgo', ['de donde eres', 'cual es tu nacionalidad']],
      ['tu-age', 'TÚ · 35 años', ['cuantos anos tienes']], ['tu-job', 'TÚ · Soy pintor y escultor', ['a que te dedicas', 'en que trabajas']],
      ['tu-email', 'TÚ · Sí, es oliver2345@yahoo.es', ['tienes correo electronico']], ['tu-mobile', 'TÚ · Sí, es el 616331977', ['tienes movil']],
      ['usted-origin', 'USTED · Soy austríaco, de Salzburgo', ['de donde es', 'cual es su nacionalidad']],
      ['usted-age', 'USTED · 35 años', ['cuantos anos tiene']], ['usted-job', 'USTED · Soy pintor y escultor', ['a que se dedica', 'en que trabaja']],
      ['usted-email', 'USTED · Sí, es oliver2345@yahoo.es', ['tiene correo electronico']], ['usted-mobile', 'USTED · Sí, es el 616331977', ['tiene movil']],
    ].map(([id, prompt, accepted]) => field(id, prompt, accepted, { placeholder: 'اكتب السؤال المناسب بالإسباني…', modelAnswer: ({
      'tu-origin': '¿De dónde eres? / ¿Cuál es tu nacionalidad?', 'tu-age': '¿Cuántos años tienes?', 'tu-job': '¿A qué te dedicas? / ¿En qué trabajas?',
      'tu-email': '¿Tienes correo electrónico?', 'tu-mobile': '¿Tienes móvil?', 'usted-origin': '¿De dónde es? / ¿Cuál es su nacionalidad?',
      'usted-age': '¿Cuántos años tiene?', 'usted-job': '¿A qué se dedica? / ¿En qué trabaja?', 'usted-email': '¿Tiene correo electrónico?', 'usted-mobile': '¿Tiene móvil?',
    })[id] })),
  },
  22: {
    layout: 'sentence-lines', showStimulus: false,
    fields: [
      ['a', 'a · ___ Francia', 'Soy de'], ['b', 'b · ___ laboratorio', 'Trabajo en un'], ['c', 'c · ___ cocinera', 'Trabajo de'], ['d', 'd · ___ España', 'Soy de'],
      ['e', 'e · ___ brasileña', 'Soy'], ['f', 'f · ___ japonés', 'Soy'], ['g', 'g · ___ Roma', 'Soy de'], ['h', 'h · ___ Gabriel', 'Soy'],
      ['i', 'i · ___ profesor', 'Trabajo de'], ['j', 'j · ___ escuela', 'Trabajo en una'], ['k', 'k · ___ 23 años', 'Tengo'], ['l', 'l · ___ Daniela', 'Soy'],
    ].map(([id, prompt, accepted]) => choice(id, prompt, accepted, phraseOptions)),
    lines: [
      ...[['a', 'Francia'], ['b', 'laboratorio'], ['c', 'cocinera'], ['d', 'España'], ['e', 'brasileña'], ['f', 'japonés'], ['g', 'Roma'], ['h', 'Gabriel'], ['i', 'profesor'], ['j', 'escuela'], ['k', '23 años'], ['l', 'Daniela']].map(([id, tail]) => ({ label: id, parts: [blank(id), ` ${tail}.`] })),
    ],
  },
  23: {
    layout: 'open-fields', showStimulus: false, note: 'اكتب كلمتين على الأقل لكل كلمة. دي إجابات شخصية مفتوحة، فهتراجعها بنفسك مع الأمثلة بعد التصحيح.',
    fields: ['amor', 'casa', 'escuela', 'trabajo', 'viaje', 'playa', 'aeropuerto'].map((word, index) => manual(`word-${index + 1}`, `${String.fromCharCode(97 + index)} · ${word}`, { placeholder: 'اكتب كلمتين مرتبطتين…', modelAnswer: ['cariño, pareja', 'familia, habitación', 'profesor, estudiante', 'oficina, jefe', 'avión, vacaciones', 'mar, sol', 'avión, maleta'][index] })),
  },
  24: {
    layout: 'people-research', showStimulus: false, note: 'ابحث عن الشخصيات، ثم اكتب المهنة والجنسية. لأنها مهمة بحثية وإجاباتها ممكن تختلف، راجعها مع النموذج بدل التصحيح الآلي.',
    fields: people.flatMap(([name], index) => [manual(`${name}-job`, `${name} · Profesión`, { placeholder: 'اكتب المهنة بالإسباني…', modelAnswer: peopleSpanish[index][0] }), manual(`${name}-nationality`, `${name} · Nacionalidad`, { placeholder: 'اكتب الجنسية بالإسباني…', modelAnswer: peopleSpanish[index][1] })]),
  },
  25: {
    layout: 'open-fields', note: 'اكتب عن 3 أشخاص مهمين بالنسبة لك. الإجابات شخصية، ولن أضعها صح أو غلط آليًا.',
    fields: ['a', 'b', 'c'].map((id, index) => manual(id, `الشخص ${index + 1}`, { placeholder: 'الاسم، العمر، الجنسية، والمهنة…', rows: 3, modelAnswer: ['Mi mejor amiga se llama Sara. Tiene 25 años, es egipcia y es profesora.', 'Mi hermano se llama Omar. Tiene 30 años, es egipcio y es médico.', 'Mi profesora de español se llama Ana. Tiene 40 años, es española y es profesora.'][index] })),
  },
  26: {
    layout: 'verb-pairs', showStimulus: false, icons: activity26IconImages,
    fields: [
      ['speech-one', 'فقاعة كلام · الفعل الأول', 'hablar'], ['speech-two', 'فقاعة كلام · الفعل الثاني', 'comentar'],
      ['pencil-one', 'قلم · الفعل الأول', 'escribir'], ['pencil-two', 'قلم · الفعل الثاني', 'marcar'],
      ['eye-one', 'عين · الفعل الأول', 'mirar'], ['eye-two', 'عين · الفعل الثاني', 'observar'],
      ['ear-one', 'أذن · الفعل الأول', 'escuchar'], ['ear-two', 'أذن · الفعل الثاني', 'oír'],
    ].map(([id, prompt, correct]) => choice(id, prompt, correct, verbOptions)),
  },
  27: {
    layout: 'translation-pairs', note: 'اختار عشر كلمات من الوحدة واكتب ترجمتك أنت. النشاط مفتوح: راجع المعنى والقواعد، وليس هناك ترجمة وحيدة لكل اختيار.',
    fields: Array.from({ length: 10 }, (_, index) => ({
      id: `word-${index + 1}`, prompt: `الكلمة ${index + 1}`, type: 'pair', manual: true,
      parts: [manual(`es-${index + 1}`, 'Español', { placeholder: 'كلمة أو تعبير…', modelAnswer: translationExamples[index][0] }), manual(`ar-${index + 1}`, 'ترجمتك', { placeholder: 'اكتب معناها…', modelAnswer: translationExamples[index][1] })],
    })),
  },
  28: {
    layout: 'open-fields', showStimulus: false, note: 'صنّف الكلمات العشر التي كتبتها في النشاط 27. ده نشاط لغوي شخصي، لذلك لا يُحسب ضمن الصح والغلط الآلي.',
    fields: [manual('similar-arabic', 'PALABRAS PARECIDAS AL ÁRABE', { placeholder: 'الكلمات المتشابهة مع العربية…', rows: 3, modelAnswer: 'el móvil / موبايل' }), manual('different-arabic', 'PALABRAS DIFERENTES', { placeholder: 'الكلمات المختلفة عن العربية…', rows: 3, modelAnswer: 'llamarse, tener … años, trabajar de' }), manual('similar-other', 'PARECIDAS A OTRA LENGUA', { placeholder: 'الكلمات التي تشبه لغة أخرى تعرفها…', rows: 3, modelAnswer: 'la profesión / profession, la nacionalidad / nationality, electrónico / electronic' })],
  },
};

export const bookPracticeInteractions = { ...unitOneInteractions, ...additionalWorkbookInteractions };

const unitOnePages = [
  { page: 141, title: 'Nosotros y nosotras', left: [1, 2], right: [3, 4] },
  { page: 142, title: 'Más ejercicios', left: [5, 6], right: [7, 8] },
  { page: 143, title: 'Nosotros y nosotras', left: [9, 10, 11], right: [12, 13, 14] },
  { page: 144, title: 'Más ejercicios', left: [15], right: [16] },
  { page: 145, title: 'Nosotros y nosotras', left: [17, 18], right: [19, 20] },
  { page: 146, title: 'Más ejercicios', left: [21], right: [22, 23] },
  { page: 147, title: 'Nosotros y nosotras', left: [24, 25], right: [26, 27, 28] },
].map(page => ({ ...page, unitNumber: 1 }));

export const bookPracticePages = [...unitOnePages, ...additionalWorkbookPages];

export function workbookAnswerKey(activityNumber, fieldId) {
  return `${activityNumber}:${fieldId}`;
}

export function normalizeWorkbookAnswer(value) {
  return String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es')
    .replace(/[¿?¡!.,;:()[\]{}·—–→/×]/gu, ' ').replace(/\s+/gu, ' ').trim();
}

function ageAt(date, referenceDate) {
  const [birthYear, birthMonth, birthDay] = date.split('-').map(Number);
  const year = referenceDate.getFullYear();
  return year - birthYear - (referenceDate.getMonth() + 1 < birthMonth || (referenceDate.getMonth() + 1 === birthMonth && referenceDate.getDate() < birthDay) ? 1 : 0);
}

export function checkWorkbookAnswer(fieldConfig, value) {
  if (fieldConfig.validator === 'starts-with') {
    const initialLetter = String(value ?? '').normalize('NFC').toLocaleUpperCase('es').match(/\p{L}/u)?.[0];
    const first = initialLetter === 'Ñ' ? 'Ñ' : initialLetter?.normalize('NFD').replace(/\p{M}/gu, '');
    return first === fieldConfig.expected;
  }
  if (fieldConfig.validator === 'age-from-date') {
    const answer = normalizeWorkbookAnswer(value);
    const currentAge = ageAt(fieldConfig.birthDate, new Date());
    const bookAge = ageAt(fieldConfig.birthDate, new Date(fieldConfig.bookYear, 11, 31));
    return answer === String(currentAge) || answer === String(bookAge);
  }
  if (!Array.isArray(fieldConfig.accepted) || fieldConfig.accepted.length === 0) return null;
  const normalized = normalizeWorkbookAnswer(value);
  return fieldConfig.accepted.some(answer => normalizeWorkbookAnswer(answer) === normalized);
}

export function scoreWorkbookPage(page, answers) {
  const fieldResults = {};
  let correct = 0;
  let incorrect = 0;
  let unanswered = 0;
  let openActivities = 0;
  const activities = [...page.left, ...page.right];
  for (const activityNumber of activities) {
    const config = bookPracticeInteractions[activityNumber];
    const fields = (config?.fields || []).flatMap(item => item.type === 'pair' ? item.parts : [item]);
    if (fields.some(item => item.manual)) openActivities += 1;
    for (const item of fields) {
      if (item.manual) continue;
      const key = workbookAnswerKey(activityNumber, item.id);
      const response = answers[key];
      if (response === undefined || response === null || String(response).trim() === '') {
        fieldResults[key] = 'unanswered';
        unanswered += 1;
      } else if (checkWorkbookAnswer(item, response)) {
        fieldResults[key] = 'correct';
        correct += 1;
      } else {
        fieldResults[key] = 'incorrect';
        incorrect += 1;
      }
    }
  }
  return { page: page.page, fieldResults, correct, incorrect, unanswered, openActivities, total: correct + incorrect + unanswered };
}
