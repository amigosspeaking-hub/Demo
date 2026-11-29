export const STUDY_DECK_SCHEMA = 'amigo-study-deck';
export const STUDY_DECK_VERSION = 1;

const cleanString = (value, max = 400) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const makeKey = value => cleanString(value, 240).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');

function normalizeCustomCard(card, index = 0) {
  if (!card || typeof card !== 'object') return null;
  const spanish = cleanString(card.spanish || card.word || card.term || card.es);
  const arabic = cleanString(card.arabic || card.translation || card.meaning || card.ar);
  if (!spanish || !arabic) return null;
  const id = cleanString(card.id, 120) || `custom-${index}-${makeKey(spanish).replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 48)}`;
  return {
    id,
    spanish,
    arabic,
    example: cleanString(card.example || card.ex),
    exampleTranslation: cleanString(card.exampleTranslation || card.exampleArabic),
    source: 'custom',
    lessonId: null,
    lessonTitle: '',
  };
}

export function buildLevelCards(lessons = []) {
  const cards = [];
  for (const lesson of lessons) {
    for (const word of lesson.words || []) {
      const spanish = cleanString(word.es || word.spanish || word.word);
      const arabic = cleanString(word.ar || word.arabic || word.translation);
      if (!spanish || !arabic) continue;
      cards.push({
        id: `book-${lesson.id}-${makeKey(spanish)}`,
        spanish,
        arabic,
        example: cleanString(word.example || word.ex),
        exampleTranslation: cleanString(word.exampleTranslation || word.exampleArabic),
        source: 'book',
        lessonId: lesson.id,
        lessonTitle: lesson.heading || '',
      });
    }
  }
  const seen = new Set();
  return cards.filter(card => {
    const key = makeKey(card.spanish);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getStudyCards(levelCards = [], savedWords = [], customCards = []) {
  const customs = (Array.isArray(customCards) ? customCards : []).map(normalizeCustomCard).filter(Boolean);
  const known = new Set((Array.isArray(levelCards) ? levelCards : []).map(card => makeKey(card.spanish)));
  const userCards = customs.filter(card => !known.has(makeKey(card.spanish)));
  const customByKey = new Map(customs.map(card => [makeKey(card.spanish), card]));
  const available = [...(Array.isArray(levelCards) ? levelCards : []), ...userCards];
  const savedKeys = new Set((Array.isArray(savedWords) ? savedWords : []).map(item => makeKey(typeof item === 'string' ? item : item?.word || item?.spanish || '')));
  return available.map(card => {
    const custom = customByKey.get(makeKey(card.spanish));
    return custom && card.source !== 'book' ? custom : card;
  }).filter((card, index, all) => card && all.findIndex(candidate => makeKey(candidate.spanish) === makeKey(card.spanish)) === index)
    .map(card => ({ ...card, saved: savedKeys.has(makeKey(card.spanish)) }));
}

export function createCustomCard({ spanish, arabic, example = '', exampleTranslation = '' } = {}, now = Date.now()) {
  const card = normalizeCustomCard({ spanish, arabic, example, exampleTranslation, id: `custom-${now}` });
  if (!card) throw new Error('اكتب الكلمة أو الجملة بالإسباني ومعناها بالعربي.');
  return card;
}

export function serializeStudyDeck({ savedWords = [], customCards = [], cards = [] } = {}) {
  return JSON.stringify({
    schema: STUDY_DECK_SCHEMA,
    version: STUDY_DECK_VERSION,
    exportedAt: new Date().toISOString(),
    savedWords: Array.isArray(savedWords) ? savedWords : [],
    customCards: (Array.isArray(customCards) ? customCards : []).map(normalizeCustomCard).filter(Boolean),
    cards: (Array.isArray(cards) ? cards : []).map(card => ({
      spanish: cleanString(card.spanish),
      arabic: cleanString(card.arabic),
      source: card.source === 'custom' ? 'custom' : 'level',
      lessonTitle: card.source === 'custom' ? '' : cleanString(card.lessonTitle),
      example: cleanString(card.example),
      exampleTranslation: cleanString(card.exampleTranslation),
    })).filter(card => card.spanish && card.arabic),
  }, null, 2);
}

export function parseStudyDeck(input) {
  let parsed = input;
  if (typeof input === 'string') {
    try { parsed = JSON.parse(input); }
    catch { throw new Error('تعذّر قراءة الملف؛ تأكّد أنه ملف JSON صالح.'); }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('ملف الاستيراد غير صالح.');
  if (parsed.schema && parsed.schema !== STUDY_DECK_SCHEMA) throw new Error('الملف لا يبدو نسخة احتياطية لبطاقات Amigo.');
  const customCards = (Array.isArray(parsed.customCards) ? parsed.customCards : []).map(normalizeCustomCard).filter(Boolean);
  const words = Array.isArray(parsed.savedWords) ? parsed.savedWords : Array.isArray(parsed.cards) ? parsed.cards : [];
  const savedWords = words.map(item => {
    if (typeof item === 'string') return cleanString(item, 240);
    if (!item || typeof item !== 'object') return '';
    return cleanString(item.word || item.spanish || item.term || item.es, 240);
  }).filter(Boolean);
  for (const card of customCards) {
    if (!savedWords.some(word => makeKey(word) === makeKey(card.spanish))) savedWords.push(card.spanish);
  }
  return { savedWords: [...new Map(savedWords.map(word => [makeKey(word), word])).values()], customCards };
}

export function mergeStudyData(currentWords = [], currentCustom = [], imported = {}) {
  const savedWords = [...new Map([...currentWords, ...(imported.savedWords || [])]
    .map(item => cleanString(typeof item === 'string' ? item : item?.word || item?.spanish || item?.term, 240))
    .filter(Boolean).map(word => [makeKey(word), word])).values()];
  const customByKey = new Map();
  for (const card of [...currentCustom, ...(imported.customCards || [])]) {
    const normalized = normalizeCustomCard(card, customByKey.size);
    if (normalized && !customByKey.has(makeKey(normalized.spanish))) customByKey.set(makeKey(normalized.spanish), normalized);
  }
  return { savedWords, customCards: [...customByKey.values()] };
}
