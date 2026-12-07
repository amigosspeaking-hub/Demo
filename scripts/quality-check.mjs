#!/usr/bin/env node
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { lessonLibrary } from '../src/data/lessons.js';
import bookActivities from '../src/data/bookActivities.json' with { type: 'json' };
import { courseBookMaterials } from '../src/data/courseMaterials.js';
import { bookPracticeA11 } from '../src/data/bookPracticeA11.js';
import { additionalWorkbookExercises, additionalWorkbookInteractions } from '../src/data/bookPracticeAdditional.js';
import { bookPracticeAudioTranscripts } from '../src/data/bookPracticeAudioTranscripts.js';
import { bookPracticeInteractions, bookPracticePages, checkWorkbookAnswer, scoreWorkbookPage, workbookAnswerKey } from '../src/data/bookPracticeInteractions.js';
import { listeningArabicTranscripts } from '../src/data/listeningArabic.js';
import { listeningAlternativeTranscripts } from '../src/data/listeningAlternativeTranscripts.js';
import { isSpanishText, transcriptSegments } from '../src/data/listeningTranscriptUtils.js';
import { buildListeningItems, transcriptText } from '../src/data/listening.js';
import * as grammarGuides from '../src/data/grammar.js';
import { lessonStories } from '../src/data/stories.js';
import { lessonSentenceBanks as vocabSentenceBanks } from '../src/data/sentences.js';
import { compareSpanishReading } from '../src/data/speechPractice.js';
import { timedTranscriptCues } from '../src/data/timedTranscripts.js';
import { siteAsset, siteImage } from '../src/data/siteAssets.js';
import { rebaseReaderAssetPaths } from './fix-pages-reader-assets.mjs';
import { grammarVisuals } from '../src/data/grammarVisuals.js';
import { buildVocabularyExamples, findRelatedVocabularyExample, spanishPhraseOccurs } from '../src/data/vocabularyUtils.js';
import { shuffleMatchColumn } from '../src/data/arcadeEngine.js';
import { drawUniqueQuestions, uniqueQuestionPool } from '../src/data/examQuestions.js';
import { buildLevelCards } from '../src/data/studyDeck.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let checks = 0;
function check(condition, message) {
  checks += 1;
  assert.ok(condition, message);
}
check(siteAsset('/materials/test.mp3') === '/materials/test.mp3' && siteAsset('https://example.com/file') === 'https://example.com/file', 'Site asset helper must preserve root development paths and external URLs');
check(siteImage('/images/grammar/test.webp') === '/images/grammar/test.webp?v=local' && siteImage('/images/grammar/test.webp?size=small#top') === '/images/grammar/test.webp?size=small&v=local#top', 'Image URLs must preserve query/fragments and include a build-specific cache key');
check(rebaseReaderAssetPaths('<img src="/materials/books/A1.1/pages/p010.webp"><script>new Audio(\'/materials/books/A1.1/audio/a.mp3\')</script>', '/Demo') === '<img src="/Demo/materials/books/A1.1/pages/p010.webp"><script>new Audio(\'/Demo/materials/books/A1.1/audio/a.mp3\')</script>' && rebaseReaderAssetPaths('src="/Demo/materials/books/p.webp"', '/Demo') === 'src="/Demo/materials/books/p.webp"', 'Standalone book readers must rebase root-relative images/audio once, and only once, for GitHub Pages');
check(rebaseReaderAssetPaths("if (location.search.indexOf('v=' + IA_BUILD) < 0){ location.replace(location.pathname + '?v=' + IA_BUILD + (location.hash || '')); }", '/Demo') === "if (!new URLSearchParams(location.search).has('v')){ const params = new URLSearchParams(location.search); params.set('v', IA_BUILD); location.replace(location.pathname + '?' + params.toString() + (location.hash || '')); }", 'Standalone reader cache redirects must preserve lesson filters and must not discard the app-level build version');

const items = buildListeningItems(lessonLibrary);
const itemIds = new Set(items.map((item) => item.id));
check(items.length === 20, `Expected 20 local lesson examples; found ${items.length}`);
check(itemIds.size === items.length, 'Listening example IDs must be unique');
check(items.filter((item) => item.level === 'A1').length === 10, 'Expected 10 A1 examples');
check(items.filter((item) => item.level === 'A2').length === 10, 'Expected 10 A2 examples');
const originalAudioTracks = Object.values(bookActivities.stages || {}).flatMap((stage) => stage.listen?.tracks || []);
check(Object.keys(listeningArabicTranscripts).length === originalAudioTracks.length, 'Every imported listening audio track must have a complete Arabic transcript');
for (const original of originalAudioTracks) {
  const { file } = original;
  const arabic = listeningArabicTranscripts[file];
  check(Boolean(arabic), `${file}: complete Arabic transcript must be present`);
  const sourceSegments = transcriptSegments(original.es, file);
  const translatedSegments = arabic.split('\n');
  check(translatedSegments.length === sourceSegments.length, `${file}: every Spanish spoken turn / phrase must have one opposite Arabic translation`);
  check(translatedSegments.every((line) => line.trim()), `${file}: Arabic transcript must not contain missing/blank lines`);
  check(translatedSegments.every((line) => /[\u0600-\u06ff]/u.test(line)), `${file}: every translated turn must contain Arabic, not a section number or untranslated Spanish-only placeholder`);
}
check(Object.keys(listeningArabicTranscripts).every((file) => originalAudioTracks.some((track) => track.file === file)), 'Arabic transcript data must not contain orphaned audio entries');
const a1BookTracks = Object.entries(courseBookMaterials).filter(([lessonId]) => lessonId.startsWith('A1-')).flatMap(([, material]) => material.tracks);
const a1AlternativeFiles = a1BookTracks.filter((track) => track.variant === 'alternativa').map((track) => track.src.split('/').at(-1));
const originalTracksByFile = new Map(originalAudioTracks.map((track) => [track.file, track]));
check(a1BookTracks.length === 42 && a1AlternativeFiles.length === 10, 'The full A1 book listening scope must include all 42 tracks, including the 10 alternatives');
check(new Set(a1AlternativeFiles).size === a1AlternativeFiles.length && Object.keys(listeningAlternativeTranscripts).length === a1AlternativeFiles.length && a1AlternativeFiles.every((file) => listeningAlternativeTranscripts[file]), 'Every A1 alternative must have exactly one transcript record, with no duplicate or orphan alternatives');
check(Object.keys(listeningAlternativeTranscripts).every((file) => /^auint_plus_1_/u.test(file) && a1AlternativeFiles.includes(file)), 'Alternative transcript data must remain limited to documented A1 tracks');
for (const track of a1BookTracks) {
  const file = track.src.split('/').at(-1);
  const source = originalTracksByFile.get(file) || (listeningAlternativeTranscripts[file] ? { file, ...listeningAlternativeTranscripts[file] } : null);
  const arabic = listeningArabicTranscripts[file] || listeningAlternativeTranscripts[file]?.translation || '';
  check(Boolean(source?.es && arabic), `${file}: A1 source transcript and Arabic translation must both be available`);
  const sourceSegments = transcriptSegments(source?.es || '', file);
  const translatedSegments = arabic.split('\n').filter(Boolean);
  check(sourceSegments.length > 0 && translatedSegments.length === sourceSegments.length, `${file}: every A1 spoken turn / phrase must have one aligned Arabic translation`);
  check(translatedSegments.every((line) => /[\u0600-\u06ff]/u.test(line)), `${file}: every A1 translated segment must contain Arabic`);
  const audioNumber = Number(file.match(/auint_plus_1_(\d+)/u)?.[1]);
  const readerStage = audioNumber <= 12 ? 'A1.1' : audioNumber <= 21 ? 'A1.2' : 'A1.3';
  const readerHtml = await readFile(path.join(root, 'public/materials/readers', readerStage, 'index.html'), 'utf8');
  const readerTable = readerHtml.match(/const TRD = (\{[\s\S]*?\});\n/u);
  check(Boolean(readerTable), `${readerStage}: local reader must expose its verified transcript table`);
  const readerTranscripts = JSON.parse(readerTable[1]);
  check(readerTranscripts[file]?.es === source.es, `${file}: imported Spanish text must exactly match its local reader source`);
}
const a11File = 'auint_plus_1_11.mp3';
const a11Cues = timedTranscriptCues[a11File] || [];
const a11SpanishLines = transcriptSegments(originalAudioTracks.find((track) => track.file === a11File)?.es || '', a11File);
const a11ArabicLines = listeningArabicTranscripts[a11File]?.split('\n') || [];
const firstA11Cue = a11Cues[0];
check(firstA11Cue?.start === 11.1 && firstA11Cue?.end === 12.72, 'A1.1 unit 3 first question must use the audio-derived 11.10–12.72 second cue');
check(a11Cues.length >= 40 && a11Cues.at(-1)?.end === 150.64, 'A1.1 unit 3 timed captions must cover every remaining spoken section through the end of the recording');
check(a11Cues.every((cue, index) => cue.start < cue.end && cue.end <= 152.87 && (!index || a11Cues[index - 1].start <= cue.start) && a11SpanishLines[cue.lineIndex]?.includes(cue.es) && a11ArabicLines[cue.lineIndex]?.includes(cue.ar)), 'Every timed cue must be chronological, within the source audio, and matched in both transcript languages');

for (const item of items) {
  const lesson = lessonLibrary[item.id];
  check(Boolean(lesson), `Missing source lesson for ${item.id}`);
  check(item.spanish === lesson.example.trim(), `${item.id}: Spanish text must match local lesson content`);
  check(item.arabic === lesson.translation.trim(), `${item.id}: Arabic translation must match local lesson content`);
  check(transcriptText(item, 'ar') === lesson.translation.trim(), `${item.id}: Arabic tab must render the full translation only`);
  check(transcriptText(item, 'es') === lesson.example.trim(), `${item.id}: Spanish tab must render the full example only`);
  check(/[\u0600-\u06ff]/u.test(item.arabic), `${item.id}: Arabic translation must contain Arabic text`);
  check(/[A-Za-zÀ-ÿ]/u.test(item.spanish), `${item.id}: Spanish example must contain Spanish text`);
  check(!/(?:\b(?:actividad|unidad|unit|activity)\b|النشاط|الوحدة)/iu.test(item.arabic), `${item.id}: activity/unit labels must not be embedded in Arabic translation`);
  check(!/^A\d(?:\.\d)?\s*[·—-]/u.test(item.title), `${item.id}: title must not carry a level/unit prefix`);
  for (const word of lesson.words) {
    check(Boolean(word.es?.trim()), `${item.id}: Spanish vocabulary entry must not be empty`);
    check(Boolean(word.ar?.trim()), `${item.id}: Arabic vocabulary entry must not be empty`);
    check(Boolean(word.say?.trim()), `${item.id}: pronunciation hint must not be empty`);
  }
}

const localDataSource = await readFile(path.join(root, 'src/data/lessons.js'), 'utf8');
check(!/drive\.google\.com|transcripts_v17/i.test(localDataSource), 'Local translation source must not link to the Drive Spanish transcript');
const appSource = await readFile(path.join(root, 'src/App.jsx'), 'utf8');
const bookPracticeComponent = await readFile(path.join(root, 'src/components/BookPracticePage.jsx'), 'utf8');
const bookPracticeStyles = await readFile(path.join(root, 'src/components/book-practice.css'), 'utf8');
const bookAudioPlayerSource = await readFile(path.join(root, 'src/components/BookAudioPlayer.jsx'), 'utf8');
check(bookPracticeA11.length === 81 && bookPracticeA11.every((item, index) => item.number === index + 1 && item.page >= 141 && item.page <= 161 && item.instruction && item.answer?.length) && [1, 2, 3].every(unit => bookPracticeA11.filter(item => item.unitNumber === unit).length === [0, 28, 28, 25][unit]), 'A1.1 units 1–3 must contain all 81 sourced exercises from pages 141–161, with answers or documented self-review examples');
const bookPage154Activity26 = bookPracticeA11.find(item => item.unitNumber === 2 && item.activityNumber === 26 && item.page === 154);
check(Boolean(bookPage154Activity26 && additionalWorkbookInteractions[54]?.layout === 'because-para-columns' && additionalWorkbookInteractions[54]?.columns.left.join('|') === 'Quiero aprender español|Quiero vivir con una familia española|Quiero visitar el Museo del Prado|Quiero ir al cine|Quiero ir a Cuba|Quiero ir a conciertos' && additionalWorkbookInteractions[54]?.columns.right.join('|') === 'ver películas españolas|quiero ver los cuadros de Goya|hablar con mis amigos de México|practicar español en casa|quiero conocer grupos españoles|visitar La Habana' && additionalWorkbookInteractions[54]?.fields.length === 6 && additionalWorkbookInteractions[54]?.fields.every(field => field.manual) && bookPracticeComponent.includes('config.columns.left.map') && bookPracticeComponent.includes('config.columns.right.map')), 'Page 154 activity 26 must keep its six Spanish starts and six finishes in two book-like columns and provide six separate self-review sentence fields');
check(additionalWorkbookInteractions[37]?.layout === 'column-matching' && additionalWorkbookInteractions[37]?.columns.left.length === 7 && additionalWorkbookInteractions[37]?.columns.right.length === 7 && additionalWorkbookInteractions[37]?.fields.length === 7 && additionalWorkbookInteractions[34]?.layout === 'column-writing' && additionalWorkbookInteractions[34]?.columns.left.join('|') === 'ver|escuchar|leer|escribir|practicar|hacer' && additionalWorkbookInteractions[34]?.columns.right.length === 13 && additionalWorkbookInteractions[34]?.fields.length === 1 && bookPracticeComponent.includes('workbook-match-columns') && bookPracticeComponent.includes('workbook-reason-columns') && bookPracticeComponent.includes('workbook-column-writing-answer'), 'Page 149 activity 6, page 150 activity 9 and page 154 activity 26 must show source word banks in separate columns instead of run-on strings');
check(bookPracticeA11.every(item => Array.isArray(item.content) ? item.content.length > 0 : typeof item.content === 'string' && item.content.trim().length > 0) && bookPracticeComponent.includes('const contentLines = Array.isArray(item.content) ? item.content : item.content ? [item.content] : [];'), 'Exercise stimulus must safely render non-empty multi-line arrays and single-string word banks from the book');
const workbookAudioItems = bookPracticeA11.filter(item => item.audio);
check(workbookAudioItems.length === 3 && workbookAudioItems.every(item => existsSync(path.join(root, 'public/materials/books', item.audioStage || 'A1.1', 'audio', item.audio))), 'Workbook listening tasks must use the original bundled Pista 32–34 recordings');
check(workbookAudioItems.every(item => bookPracticeAudioTranscripts[item.audio]?.spanish.length === bookPracticeAudioTranscripts[item.audio]?.arabic.length && bookPracticeAudioTranscripts[item.audio]?.spanish.length > 0) && bookPracticeComponent.includes("panelTypes={['transcript']}") && bookPracticeComponent.includes("activePanel === 'transcript'") && bookAudioPlayerSource.includes("transcript: { label: 'التفريغ والترجمة'") && bookAudioPlayerSource.includes('onPanelChange(activePanel === type ? null : type)'), 'Every exercise audio must expose its aligned Spanish/Arabic transcript from a dedicated button in the shared media player');
const configuredExerciseImages = [...Object.values(bookPracticeInteractions), ...Object.values(additionalWorkbookInteractions)].flatMap(config => [config.image?.src, ...(config.fields || []).flatMap(field => [field.image?.src]), ...(config.icons || []).map(icon => icon?.src)]).filter(Boolean);
check(configuredExerciseImages.length >= 80 && configuredExerciseImages.every(src => existsSync(path.join(root, 'public', src.replace(/^\//u, '')))), 'Every exercise image and icon referenced by an activity must resolve to a bundled local asset so media appears with its exercise');
check(Boolean(bookPracticeInteractions[4].image?.src && existsSync(path.join(root, 'public', bookPracticeInteractions[4].image.src.replace(/^\//u, '')))), 'Exercise 4 must include its own cropped, local portrait image rather than relying only on the full-page scan');
check(workbookAudioItems.length === 3 && workbookAudioItems.every(item => {
  const transcript = bookPracticeAudioTranscripts[item.audio];
  return Boolean(transcript && transcript.spanish.length && transcript.spanish.length === transcript.arabic.length && transcript.arabic.every(line => /[\u0600-\u06ff]/u.test(line)));
}), 'Each of the three workbook recordings must have a complete, line-aligned Spanish transcript and Arabic translation');
check(Object.keys(bookPracticeAudioTranscripts).every(file => workbookAudioItems.some(item => item.audio === file)), 'Workbook audio transcript data must not contain recordings disconnected from an exercise');
const a11Reader = await readFile(path.join(root, 'public/materials/readers/A1.1/index.html'), 'utf8');
const a11TranscriptData = a11Reader.match(/const TRD = (\{[\s\S]*?\});\n/u);
check(Boolean(a11TranscriptData), 'A1.1 reader must expose its original source-record transcript table');
const sourceWorkbookTranscripts = JSON.parse(a11TranscriptData[1]);
for (const item of workbookAudioItems) {
  const original = sourceWorkbookTranscripts[item.audio];
  check(Boolean(original), `${item.audio}: an original source transcript must exist in the A1.1 reader`);
  const sourceLines = original.es.split(/\r?\n/u).map(line => line.trim()).filter(Boolean);
  check(JSON.stringify(bookPracticeAudioTranscripts[item.audio].spanish) === JSON.stringify(sourceLines), `${item.audio}: displayed Spanish transcript must exactly match the original reader transcript`);
}
const configuredActivities = Object.keys(bookPracticeInteractions).map(Number).sort((a, b) => a - b);
check(JSON.stringify(configuredActivities) === JSON.stringify(Array.from({ length: 81 }, (_, index) => index + 1)), 'Every one of the 81 workbook activities must have a configured interactive input/answer mode');
const pageActivityOrder = bookPracticePages.flatMap(page => [...page.left, ...page.right]).sort((a, b) => a - b);
check(bookPracticePages.map(page => page.page).join(',') === Array.from({ length: 21 }, (_, index) => index + 141).join(',') && JSON.stringify(pageActivityOrder) === JSON.stringify(configuredActivities) && bookPracticePages.every(page => existsSync(path.join(root, `public/materials/books/A1.1/pages/p${page.page}.webp`))), 'The interactive workbook must cover every printed page 141–161 exactly once, without missing or duplicated activities or source scans');
check(configuredActivities.every(number => bookPracticeInteractions[number].fields.length > 0 && bookPracticeInteractions[number].fields.every(field => field.manual || field.accepted?.length || field.validator || field.type === 'pair')), 'Each workbook field must be intentionally auto-graded or explicitly marked for self-review');
const workbookImageRefs = new Set();
for (const config of Object.values(bookPracticeInteractions)) {
  if (config.image?.src) workbookImageRefs.add(config.image.src);
  for (const field of config.fields || []) {
    if (field.image?.src) workbookImageRefs.add(field.image.src);
    for (const part of field.parts || []) if (part.image?.src) workbookImageRefs.add(part.image.src);
  }
  for (const icon of config.icons || []) if (icon.src) workbookImageRefs.add(icon.src);
}
const workbookImageFiles = (await readdir(path.join(root, 'public/images/book-practice'))).filter(file => file.endsWith('.webp')).sort();
const workbookImageSources = [...workbookImageRefs].map(src => src.slice(1)).sort();
check(workbookImageFiles.length === 45 && workbookImageSources.length === 45 && workbookImageFiles.every((file, index) => workbookImageSources[index] === `images/book-practice/${file}`), 'All 45 extracted visual assets for pages 141–161 must be used by exactly one workbook interaction; no visual should remain unattached');
for (const src of workbookImageRefs) {
  const file = await readFile(path.join(root, 'public', src.slice(1)));
  check(file.length > 1000 && file.toString('ascii', 0, 4) === 'RIFF' && file.toString('ascii', 8, 12) === 'WEBP', `${src}: every interactive crop/icon must be a valid local WebP image`);
}
const page148ImageMatch = bookPracticeInteractions[29];
check(page148ImageMatch.layout === 'image-matching-grid' && page148ImageMatch.fields.length === 7 && page148ImageMatch.fields.every(field => field.image?.src && field.type === 'select' && field.options.length === 7) && page148ImageMatch.fields.map(field => field.accepted[0]).join(',') === 'literatura,cine,música,naturaleza,comida,ciudades,arte' && bookPracticeA11.find(item => item.number === 29).answer[0].includes('6 los pueblos y las ciudades') && bookPracticeA11.find(item => item.number === 29).instruction.includes('Busca información en internet si lo necesitas') && bookPracticeComponent.includes('config.layout === \'image-matching-grid\'') && bookPracticeStyles.includes('.workbook-image-matching-grid'), 'Page 148 activity 1 must reproduce the internet-research prompt, all seven images and the full printed “los pueblos y las ciudades” category');
check(bookPracticeInteractions[30].fields.map(field => field.id).join(',') === 'ir-de,ir-a,ir-al,salir-a,salir-de,salir-con' && bookPracticeInteractions[30].fields.map(field => field.modelAnswer).join(' · ') === 'ir de excursión · ir a la playa · ir al cine · salir a cenar · salir de noche · salir con amigos/as' && bookPracticeInteractions[31].fields[3].modelAnswer.startsWith('salir a cenar') && bookPracticeInteractions[31].fields[4].modelAnswer.startsWith('salir de noche'), 'Page 148 activities 2–3 must preserve the printed salir-a before salir-de order, its expressions and matching translation examples');
check(bookPracticeComponent.includes('field.image?.kind') && bookPracticeComponent.includes('config.icons?.[index]') && bookPracticeStyles.includes('.workbook-field-image-photo{width:100%;height:150px;object-fit:contain') && bookPracticeStyles.includes('.workbook-icon-matching-grid') && bookPracticeStyles.includes('.workbook-image-matching-grid'), 'Book crops and activity icons must render with responsive, non-cropping image styles and dedicated image-matching layouts');
check(Boolean(bookPracticeInteractions[6].image?.src) && bookPracticeInteractions[15].layout === 'icon-matching-grid' && bookPracticeInteractions[15].fields.length === 10 && bookPracticeInteractions[15].fields.every(field => field.image?.src) && bookPracticeInteractions[19].image?.src && bookPracticeInteractions[19].layout === 'open-fields' && bookPracticeInteractions[26].icons?.length === 4, 'Unit 1 picture activities must show the hotel reception, all ten profession symbols, the redacted sample identity card and all four action icons in their corresponding exercises');
check(bookPracticeInteractions[50].layout === 'image-matching-grid' && bookPracticeInteractions[50].fields.length === 6 && bookPracticeInteractions[50].fields.every(field => field.image?.src && field.manual && field.type === 'textarea') && bookPracticeInteractions[63].image?.src && bookPracticeInteractions[65].image?.src && bookPracticeInteractions[69].image?.src && bookPracticeInteractions[73].image?.src && bookPracticeInteractions[76].fields.every(field => field.image?.src) && bookPracticeInteractions[81].image?.src, 'Unit 2–3 picture activities must present the people/photos, map, travel header, pyramids, weather map, all seasons and the original conversation in context');
check(bookPracticeInteractions[76].fields.map(field => field.image.src.split('-').at(-1)).join(',') === 'winter.webp,summer.webp,spring.webp,autumn.webp', 'Page 160 seasonal illustrations must match the correct winter/summer/spring/autumn fields');
for (const number of configuredActivities) {
  const config = bookPracticeInteractions[number];
  const fields = config.fields.flatMap(field => field.type === 'pair' ? field.parts : [field]);
  const fieldIds = fields.map(field => field.id);
  check(new Set(fieldIds).size === fieldIds.length, `Activity ${number}: interactive field IDs must be unique`);
  check(fields.every(field => field.manual || field.validator || (['select', 'radio'].includes(field.type) && field.options?.length && field.accepted.every(answer => field.options.some(option => option.value === answer))) || (field.accepted?.length > 0)), `Activity ${number}: every objective field needs a valid grading rule and selectable answers must contain all accepted values`);
  check(fields.every(field => field.modelAnswer || field.validator || field.accepted?.length) && fields.every(field => !field.manual || field.modelAnswer), `Activity ${number}: every question must have an inline model answer or an objective answer rule, including open-ended fields`);
  const references = config.layout === 'sentence-lines' ? config.lines.flatMap(line => line.parts.filter(part => typeof part !== 'string').map(part => part.field))
    : config.layout === 'verb-table' ? config.table.rows.flatMap(row => row.cells.filter(cell => typeof cell !== 'string').map(cell => cell.field)) : [];
  check(references.every(id => fieldIds.includes(id)) && new Set(references).size === references.length, `Activity ${number}: each embedded blank must refer to exactly one configured input`);
  for (const field of fields.filter(field => !field.manual)) {
    const answers = field.accepted?.length ? field.accepted : field.validator === 'starts-with' ? [`${field.expected}palabra`] : [];
    check(answers.length > 0 && answers.every(answer => checkWorkbookAnswer(field, answer)), `Activity ${number}, field ${field.id}: every configured accepted answer must pass the actual grader`);
  }
}
for (const page of bookPracticePages) {
  const answers = Object.fromEntries([...page.left, ...page.right].flatMap(number => bookPracticeInteractions[number].fields.flatMap(field => field.type === 'pair' ? field.parts : [field]).filter(field => !field.manual).map(field => [workbookAnswerKey(number, field.id), field.validator === 'starts-with' ? `${field.expected}palabra` : field.validator === 'age-from-date' ? String(new Date().getFullYear() - Number(field.birthDate.slice(0, 4)) - (new Date().getMonth() + 1 < Number(field.birthDate.slice(5, 7)) || (new Date().getMonth() + 1 === Number(field.birthDate.slice(5, 7)) && new Date().getDate() < Number(field.birthDate.slice(8, 10))) ? 1 : 0)) : field.accepted[0]])));
  const result = scoreWorkbookPage(page, answers);
  check(result.correct === result.total && result.incorrect === 0 && result.unanswered === 0, `Page ${page.page}: a complete set of valid configured answers must score entirely correct with no missing objective fields`);
}
check(bookPracticeInteractions[33].fields.find(field => field.id === 'a').modelAnswer === 'al' && bookPracticeInteractions[33].fields.find(field => field.id === 'c1').modelAnswer === 'a' && bookPracticeInteractions[33].fields.find(field => field.id === 'c2').modelAnswer === 'a' && bookPracticeInteractions[33].fields.find(field => field.id === 'd').modelAnswer === 'Ø' && bookPracticeInteractions[41].fields.find(field => field.id === 'd2').modelAnswer === 'la' && !bookPracticeInteractions[41].fields.find(field => field.id === 'd2').hideInlineModel && bookPracticeInteractions[41].fields.find(field => field.id === 'd3').modelAnswer === 'el' && bookPracticeInteractions[48].fields.every(field => field.modelAnswer === field.accepted[0]) && !bookPracticeInteractions[48].lines.flatMap(line => line.parts).join('').includes('en la actualidad') && bookPracticeInteractions[68].fields.find(field => field.id === 'a-question').modelAnswer === '¿Qué es la bachata?' && bookPracticeComponent.includes('!field.hideInlineModel') && bookPracticeStyles.includes('.workbook-field.is-incorrect .workbook-radio-option:has(input:checked)') && bookPracticeComponent.includes('<BilingualCopy text={answer}/>') && bookPracticeComponent.includes('disabled={revealInPlace}') && bookPracticeComponent.includes('inlineControlSize.current'), 'Inline answer reveals must fill only their blanks, preserve every article/preposition key in context, prevent repeated full sentences, and keep one bilingual answer direction');
check(checkWorkbookAnswer(bookPracticeInteractions[1].fields[0], 'amigo') && !checkWorkbookAnswer(bookPracticeInteractions[1].fields[0], 'casa'), 'Open vocabulary prompts must be graded by the requested starting letter rather than a fixed answer key');
const page141Scores = scoreWorkbookPage(bookPracticePages[0], {
  [workbookAnswerKey(1, 'A')]: 'amigo', [workbookAnswerKey(1, 'B')]: 'casa', [workbookAnswerKey(2, 'adios')]: 'farewell',
});
check(page141Scores.correct === 2 && page141Scores.incorrect === 1 && page141Scores.unanswered === page141Scores.total - 3, 'End-of-page scoring must separate correct, incorrect and unanswered fields');
const page142Scores = scoreWorkbookPage(bookPracticePages[1], { [workbookAnswerKey(5, 'a')]: 'Mi amiga es profesora.' });
check(page142Scores.openActivities === 3 && page142Scores.total === 7, 'Personal writing exercises must stay outside automatic scoring while objective matching is graded');
const page147Scores = scoreWorkbookPage(bookPracticePages[6], {});
check(page147Scores.openActivities === 4 && page147Scores.total === 8 && page147Scores.unanswered === 8, 'Nested translation pairs and other manual activities must stay open-review and outside objective score totals');
const page148 = bookPracticePages.find(page => page.page === 148);
const page148Answers = Object.fromEntries(bookPracticeInteractions[29].fields.map(field => [workbookAnswerKey(29, field.id), field.accepted[0]]));
const page148Scores = scoreWorkbookPage(page148, page148Answers);
check(page148Scores.correct === 7 && page148Scores.total === 7 && page148Scores.openActivities === 3, 'Unit 2 image matching is auto-graded while example hunting and translations stay self-review activities');
const page155 = bookPracticePages.find(page => page.page === 155);
const page155Answers = Object.fromEntries([60, 61].flatMap(activity => bookPracticeInteractions[activity].fields.map(field => [workbookAnswerKey(activity, field.id), field.accepted[0]])));
const page155Scores = scoreWorkbookPage(page155, page155Answers);
check(page155Scores.correct === 24 && page155Scores.total === 24 && page155Scores.openActivities === 4, 'Unit 3 ser/estar and all three columns of the page 155 matching exercise, including each es/está verb, are auto-graded while personal/research activities remain outside the objective score');
check(bookPracticeA11.find(item => item.number === 61).content[1] === 'es · está' && bookPracticeInteractions[61].fields.filter(field => field.id.startsWith('verb-')).length === 6 && bookPracticeInteractions[61].fields.filter(field => field.id.startsWith('verb-')).map(field => field.accepted[0]).join(',') === 'está,está,es,es,está,es' && bookPracticeInteractions[61].fields.some(field => field.id === 'place-mexico' && field.accepted[0] === 'en América del Norte'), 'Page 155 activity 5 must reproduce all three original columns and require an explicit es/está choice for every sentence rather than hiding the verbs inside model answers');
check(bookPracticeComponent.includes("line.label ? ' has-label' : ' no-label'") && bookPracticeStyles.includes('.workbook-sentence-row.no-label>p{grid-column:1/-1}'), 'Sentence rows without printed letter labels must span the full exercise width instead of placing the Spanish sentence in the narrow label column');
check(bookPracticeA11.find(item => item.number === 46).content[0].startsWith('COMER · (yo) como') && bookPracticeA11.find(item => item.number === 46).content[0].includes('(vosotros/vosotras) coméis') && bookPracticeInteractions[46].table.columns.join(',') === 'SUJETO,LEER,APRENDER', 'Page 152 activity 18 must show the complete COMER reference paradigm as well as the full answer tables for LEER and APRENDER');
check(bookPracticeInteractions[49].fields.every(field => field.image?.src) && bookPracticeInteractions[51].fields.every(field => field.image?.src), 'Pages 153–154 reason-writing exercises must retain all original photo/illustration clues for Greta, Carl and Daniel, Fabio, Alina, and the six learners');
const activity68 = bookPracticeA11.find(item => item.number === 68);
const activity68Fields = bookPracticeInteractions[68].fields;
check(activity68.page === 158 && activity68.content[0].match(/[a-f] ___/gu)?.length === 6 && activity68.answer[0].split(' · ').length === 6 && activity68Fields.length === 12 && activity68Fields.filter(field => field.id.endsWith('-question')).length === 6 && activity68Fields.filter(field => field.id.endsWith('-research')).length === 6 && activity68Fields.filter(field => field.id.endsWith('-question')).every(field => field.prompt.includes('___') && !field.manual) && activity68Fields.filter(field => field.id.endsWith('-research')).every(field => field.manual), 'Page 158 activity 12 must contain exactly six blank question words plus six open research answers, with no unrelated Bolivia activity 11 prompts or answer leakage');
const mapSentences = bookPracticeInteractions[63].fields.map(field => field.modelAnswer);
check(bookPracticeInteractions[63].fields[5].modelAnswer.includes('Valparaíso') && mapSentences.every(sentence => /(?<!\p{L})(?:hay|es|son|está|están)(?!\p{L})/iu.test(sentence)) && bookPracticeInteractions[50].fields[0].modelAnswer === 'escuchar música en español' && bookPracticeInteractions[51].fields[0].modelAnswer === 'Sophie escucha música en español.', 'Page 156 map models must preserve Spanish diacritics, follow the requested hay/ser/estar verbs, and the Sophie example on pages 153–154 must remain faithful to the printed workbook');
check(bookPracticeInteractions[18].fields.find(field => field.id === 'a3').accepted.join(',') === 'soy' && bookPracticeInteractions[10].fields.map(field => field.accepted.join(',')).join('|') === 'Ga|Gue|Gui|Gó|Gua|Ja|gen|Gi|Jo|Ju', 'Page 145 must accept the printed ser form “Yo soy Dörte”, and page 143 missing-syllable fields must not accept whole words that duplicate their visible endings');
check(bookPracticeInteractions[19].fields.find(field => field.id === 'nationality').accepted.join(',') === 'español' && !bookPracticeInteractions[20].fields.find(field => field.id === 'origin').accepted.includes('española'), 'The DNI refers to Miguel, so its nationality and origin fields must not accept grammatically gender-mismatched feminine forms');
check(bookPracticeInteractions[3].fields.find(field => field.id === 'recepcionista').accepted.includes('en un hotel') && bookPracticeInteractions[3].fields.find(field => field.id === 'recepcionista').accepted.includes('en un hospital') && bookPracticeA11.find(item => item.number === 3).answer.join(' ').includes('también en un hospital'), 'Page 141 allows multiple work locations; receptionist must accept both hotel and hospital, as the source location bank permits');
check(bookPracticeA11.find(item => item.number === 35).content[0].includes('Valencia (donde se llama valenciano)') && bookPracticeA11.find(item => item.number === 35).content[0].includes('proceden del latín'), 'Page 149 official-language prompt must preserve the Valencia/valenciano note and explain the Romance-language clue present in the scan');
const activity57 = additionalWorkbookExercises.find(item => item.number === 57);
const activity57Climate = bookPracticeInteractions[57].fields.find(field => field.id === 'climate').modelAnswer;
const activity57Population = bookPracticeInteractions[57].fields.find(field => field.id === 'population').modelAnswer;
const activity57Founding = bookPracticeInteractions[57].fields.find(field => field.id === 'founded').modelAnswer;
check(activity57Climate.toLocaleLowerCase('es').includes('clima oceánico') && !activity57Climate.includes('Fuente:') && activity57.note.includes('santiagoturismo.com/clima') && activity57Population === 'Aproximadamente 97 000 habitantes.' && !activity57Founding.includes('p. 44'), 'Page 155 Santiago model fields must contain clean Spanish answers while Arabic guidance carries the source and explains the lack of an exact founding year');
const p159Comparison = bookPracticeA11.find(item => item.number === 70);
const p159WeatherVerbs = bookPracticeA11.find(item => item.number === 71);
const notesAreNotDuplicated = [5, 8, 25, 27, 28, 30, 31, 57, 59].every(number => Boolean(bookPracticeA11.find(item => item.number === number)?.note) && !bookPracticeInteractions[number].note);
check(notesAreNotDuplicated, 'Open-ended, source-based and research activities must show one concise guidance note, not duplicate note boxes before and after the learner fields');
const activity34Models = bookPracticeInteractions[34].fields[0].modelAnswer.split(';');
check(activity34Models.length >= 10 && activity34Models.some(model => model.includes('hacer un intercambio')) && activity34Models.some(model => model.includes('practicar la pronunciación')), 'Page 149 language-learning combinations must provide several complete model pairings from the word bank, not an abruptly truncated sample');
const exchangeAd56 = bookPracticeA11.find(item => item.number === 56);
const exchangeAd56Model = bookPracticeInteractions[56].fields[0].modelAnswer;
check(exchangeAd56Model === exchangeAd56.answer[0] && ['soy estudiante', 'Hablo árabe e inglés', 'estudio español', 'intercambio', '¡Hasta pronto!'].every(part => exchangeAd56Model.includes(part)), 'Page 154 exchange ad model must cover every requested point, including profession, languages, reason, exchange activity, and farewell');
const climateModel75 = bookPracticeInteractions[75].fields[0].modelAnswer;
check(climateModel75 === bookPracticeA11.find(item => item.number === 75).answer[0] && climateModel75.includes('En invierno hace menos calor.'), 'Page 160 climate model and printed answer must agree and cover the winter season as well as summer');
check(bookPracticeInteractions[64].fields[0].modelAnswer === bookPracticeA11.find(item => item.number === 64).answer[0].split(' · ')[0], 'Page 157 Peru model and printed answer must use the same complete example sentence');
check(!p159Comparison.note && !p159WeatherVerbs.note, 'Remove the two non-instructional learner-facing notes from exercises 70 and 71 on page 159');
check(p159Comparison.editorialNote?.includes('الناطقين الأصليين') && p159Comparison.editorialNote.includes('الإنجليزية') && p159Comparison.editorialNote.includes('القوقاز') && p159Comparison.editorialNote.includes('النيل') && p159Comparison.editorialNote.includes('طريقة القياس'), 'Keep the previously reviewed comparison caveats as internal editorial context, not as an unrelated learner-facing note');
check(['Carcross', 'Nordkapp', 'Everest', 'Mauna Kea', 'Kilimanjaro', 'طوكيو الإدارية'].every(term => bookPracticeA11.find(item => item.number === 69).note.includes(term)) && ['الناطقين الأصليين', 'الإنجليزية', 'القوقاز', 'النيل', 'طريقة القياس'].every(term => p159Comparison.editorialNote.includes(term)), 'Keep the reviewed claims and comparison criteria available internally without reintroducing learner-facing notes on page 159');
check(['greet', 'farewell'].every(value => bookPracticeInteractions[2].fields.find(field => field.id === 'buenas-noches').accepted.includes(value)) && bookPracticeA11.find(item => item.number === 2).note.includes('يُقبل التصنيفان') && bookPracticeInteractions[36].fields[4].accepted.includes('lengua portuguesa') && !bookPracticeInteractions[36].fields[4].accepted.includes('portuguesa'), 'Ambiguous Buenas noches usage must allow greeting and farewell, and the Brazil language answer must accept only grammatically complete Portuguese forms');
const mapExercise = bookPracticeA11.find(item => item.number === 63);
check(mapExercise.answer[0].split(' · ')[11] === bookPracticeInteractions[63].fields[11].modelAnswer && mapExercise.answer[0].split(' · ')[11] === 'En Venezuela hay petróleo.', 'The printed map answer record and interactive model must both use the requested hay/ser/estar construction for Venezuelan petroleum');
const whyQuestions = bookPracticeA11.find(item => item.number === 53).answer[0].split(' · ');
check(whyQuestions[1] === '¿Por qué quieres trabajar en España?' && bookPracticeInteractions[53].fields.find(field => field.id === 'España').modelAnswer === whyQuestions[1], 'Page 154 question b must ask why the learner wants to work in Spain, matching its printed answer “Porque quiero trabajar en España” in both visible and interactive models');
const personalIntroductions = bookPracticeA11.find(item => item.number === 25);
const personalIntroductionFields = bookPracticeInteractions[25].fields;
check(personalIntroductions.answer.filter(answer => /se llama/u.test(answer)).length === 3 && personalIntroductionFields.length === 3 && personalIntroductionFields.every(field => /se llama .+ Tiene \d+ años, es [\p{L}]+ y es [\p{L}]+\./u.test(field.modelAnswer)) && personalIntroductionFields.every(field => personalIntroductions.answer.join(' ').includes(field.modelAnswer)), 'Page 147 activity 25 must provide three aligned examples, each including a name, age, nationality and profession as requested');
const weatherTranslation = bookPracticeA11.find(item => item.number === 72);
const weatherTranslationAnswer = weatherTranslation.answer.join(' ');
const weatherTranslationField = bookPracticeInteractions[72].fields[0];
check(['hace calor', 'hace frío', 'hay nubes', 'está nublado', 'clima tropical', 'clima templado', 'hace viento', 'clima seco', 'clima húmedo', 'clima cálido'].every(term => weatherTranslationAnswer.includes(term) && weatherTranslationField.modelAnswer.includes(term)) && weatherTranslation.instruction.includes('¿Qué similitudes y diferencias hay con el español?') && weatherTranslationAnswer.includes('الجو حار') && weatherTranslationAnswer.includes('مناخ استوائي') && weatherTranslationAnswer.includes('مناخ معتدل') && weatherTranslationAnswer.includes('مناخ جاف') && weatherTranslationAnswer.includes('مناخ رطب') && weatherTranslationAnswer.includes('مناخ دافئ') && weatherTranslationAnswer.includes('لا يقابل كل تعبير فعل إسباني'), 'Page 159 activity 16 must model translations for all ten expressions from activity 15 and address its question about equivalent verbs');
const vocabularySelection = bookPracticeA11.find(item => item.number === 27).answer.join(' ');
const similarityAnswer = bookPracticeA11.find(item => item.number === 28).answer.join(' ');
check(['el móvil', 'la profesión', 'la nacionalidad', 'tener … años', 'trabajar de', 'correo electrónico'].every(term => vocabularySelection.includes(term) && similarityAnswer.includes(term)) && bookPracticeInteractions[28].fields.some(field => field.modelAnswer.includes('el móvil')) && bookPracticeInteractions[28].fields.some(field => field.modelAnswer.includes('la profesión') && field.modelAnswer.includes('la nacionalidad')) && !similarityAnswer.includes('el teléfono') && !similarityAnswer.includes('importante / important') && !similarityAnswer.includes('música / music'), 'Page 147 activity 28 examples must classify vocabulary actually included in the preceding activity 27 selection, without introducing unrelated words');
check(bookPracticeComponent.includes('function ExercisePicker(') && bookPracticeComponent.includes('className="book-exercise-choice-grid"') && bookPracticeComponent.includes('bookPracticePages.filter(page => page.unitNumber === unit.number)') && bookPracticeStyles.includes('.workbook-person-row>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;direction:ltr') && bookPracticeComponent.includes('className="workbook-letter-grid" lang="es" dir="ltr"') && bookPracticeComponent.includes('fields.slice(0, 13)') && bookPracticeComponent.includes('fields.slice(13)') && bookPracticeStyles.includes('.workbook-letter-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))') && bookPracticeStyles.includes('.book-workbook .workbook-letter-cell{direction:ltr}') && bookPracticeInteractions[1].fields.map(field => field.id).join('') === 'ABCDEFGHIJKLMNOPQRSTUVWYZ' && bookPracticeInteractions[1].fields.length === 25 && bookPracticeInteractions[1].fields.every(field => checkWorkbookAnswer(field, field.modelAnswer)) && !bookPracticeInteractions[1].fields.some(field => field.id === 'X' || field.id === 'Ñ') && bookPracticeA11.find(item => item.number === 1).note.includes('X وÑ') && checkWorkbookAnswer(bookPracticeInteractions[1].fields.find(field => field.id === 'A'), 'árbol'), 'Page 141 must preserve exactly its printed 25 letters and source order, with X and Ñ noted as omissions rather than added as extra activities');
const pronunciationItem = bookPracticeA11.find(item => item.number === 11);
check(pronunciationItem.instruction.includes('Puedes grabarte con el móvil.') && pronunciationItem.answer[1].includes('c وqu وg وj') && !pronunciationItem.answer[1].includes('وz'), 'Page 143 activity 11 must retain the source option to record on a mobile and identify only the bolded Spanish sound groups c, qu, g and j');
const climateCloze = bookPracticeA11.find(item => item.number === 74);
const southernZonesField = bookPracticeInteractions[74].fields.find(field => field.id === 'h');
check(climateCloze.content[0].includes('En la zona mediterránea') && climateCloze.content[0].includes('En el interior, las temperaturas son más extremas') && climateCloze.content[0].includes('durante todo el año') && bookPracticeInteractions[74].lines.flatMap(line => line.parts).filter(part => typeof part === 'string').join(' ').includes('las temperaturas son suaves') && bookPracticeInteractions[74].lines.flatMap(line => line.parts).filter(part => typeof part === 'string').join(' ').includes('durante todo el año') && climateCloze.answer[0].split(' · ')[7] === 'muchas' && southernZonesField.accepted.join(',') === 'muchas' && southernZonesField.modelAnswer === 'muchas' && bookPracticeInteractions[74].fields.every(field => field.modelAnswer === field.accepted[0]), 'Page 160 climate cloze must reproduce the complete source passage and reveal only the correct in-blank molto form, including muchas in gap h');
const adjectiveClasses = bookPracticeA11.find(item => item.number === 78).answer.join(' ');
check(bookPracticeInteractions[78].fields.every(field => adjectiveClasses.includes(field.modelAnswer)) && !bookPracticeInteractions[78].fields.find(field => field.id === 'comida').modelAnswer.includes('preciosa') && !bookPracticeInteractions[78].fields.find(field => field.id === 'comida').modelAnswer.includes('bonita'), 'Page 160 adjective examples must match the visible model and use natural food collocations rather than awkward literal adjective pairings');
const travelBlogExample = bookPracticeA11.find(item => item.number === 65).answer.join(' ');
check(['La gente es', 'La comida es', 'Hace sol', 'el clima es', 'Dicen que es muy', 'Además, allí hay', 'Después vamos a'].every(fragment => travelBlogExample.includes(fragment)) && bookPracticeInteractions[65].fields[0].modelAnswer === travelBlogExample, 'Page 157 travel-blog model must exemplify every major prompt in both the source record and the learner-facing answer instead of skipping several blanks');
const chatModels = bookPracticeInteractions[81].fields;
const chatExercise = bookPracticeA11.find(item => item.number === 81);
check(chatModels.find(field => field.id === 'reply-2').modelAnswer.includes('Albufera') && !chatModels.find(field => field.id === 'reply-2').modelAnswer.includes('Valencia') && chatModels.find(field => field.id === 'reply-3').modelAnswer === 'Está en Valencia.' && chatExercise.answer[0].split(' · ')[1] === chatModels.find(field => field.id === 'reply-2').modelAnswer && chatExercise.answer[0].split(' · ')[2] === chatModels.find(field => field.id === 'reply-3').modelAnswer, 'Page 161 chat model must answer the natural-park question first, reserve the location for the following ¿Dónde está? prompt, and keep learner-facing/source answers aligned');
check(appSource.includes("id: 'book-practice', label: 'تدريبات الكتاب'") && appSource.includes("active === 'book-practice'") && appSource.includes('return <BookPracticePage/>') && bookPracticeComponent.includes('import React, { useEffect, useLayoutEffect, useMemo, useRef, useState }') && bookPracticeComponent.includes('if (!selectedUnit) return') && bookPracticeComponent.includes('function ExercisePicker(') && bookPracticeComponent.includes('selectedExerciseNumber') && bookPracticeComponent.includes('scoreWorkbookPage({ page: item.page, left: [item.number], right: [] }, answers)') && bookPracticeComponent.includes('className="book-workbook-page single-exercise"') && bookPracticeComponent.includes('className="book-workbook-columns single-column"') && bookPracticeComponent.includes('aria-expanded={shownSolution}') && bookPracticeComponent.includes('onToggleSolution={toggleSolution}') && bookPracticeComponent.includes('workbook-transcript') && bookPracticeComponent.includes('config.image.src') && bookPracticeComponent.includes('className="workbook-question-toolbar"') && bookPracticeComponent.includes('workbook-model-feedback') && bookPracticeComponent.includes('import BookAudioPlayer') && bookPracticeComponent.includes("panelTypes={['transcript']}") && bookAudioPlayerSource.includes('panelActions[type]') && bookPracticeStyles.includes('.workbook-radio-option.model-answer') && bookPracticeStyles.includes('.book-exercise-choice-grid{') && !bookPracticeComponent.includes('item.answer.map') && !bookPracticeComponent.includes('workbook-show-page-answers') && !bookPracticeComponent.includes('onTogglePageSolutions'), 'The workbook must offer a separate chooser for every exercise, open a single spacious question at a time, preserve original media and individual solutions, and avoid duplicate page-wide answer controls');
check(bookPracticeComponent.includes('className="workbook-source-page-toggle"') && bookPracticeComponent.includes('aria-expanded={sourcePageOpen}') && bookPracticeComponent.includes('aria-controls={sourcePageId}') && bookPracticeComponent.includes('setSourcePageOpen(open => !open)') && bookPracticeComponent.includes('className="workbook-source-page"') && bookPracticeComponent.includes('alt={`الصفحة الأصلية ${item.page} من كتاب Aula internacional Plus 1`}') && bookPracticeStyles.includes('.workbook-source-page img{display:block;width:min(100%,900px);max-height:78vh;object-fit:contain'), 'Every exercise must have an accessible in-place button that reveals its matching full original book page');
check(bookPracticeComponent.includes('className="workbook-model-label">الإجابة النموذجية:') && bookPracticeComponent.includes('function ArabicCopy({ text })') && bookPracticeComponent.includes('function BilingualCopy({ text })') && bookPracticeComponent.includes('<BilingualCopy text={answer}/>') && bookPracticeComponent.includes('is-spanish-answer') && bookPracticeStyles.includes('.workbook-model-copy.is-spanish-answer') && bookPracticeComponent.includes('disabled={revealInPlace}') && bookPracticeComponent.includes('const stableInlineStyle = inline && (revealInPlace || Boolean(outcome))') && bookPracticeComponent.includes('!field.manual && !field.hideInlineModel') && bookPracticeComponent.includes('{showModelAnswer && modelAnswer && field.manual && <ModelFeedback answer={modelAnswer} inline/>}') && bookPracticeComponent.includes(`{showModelAnswer && modelAnswer && (field.manual || field.type === 'checkbox') && <ModelFeedback answer={modelAnswer}/>`) && bookPracticeComponent.includes('<span className="sr-only" id={feedbackId}>') && !bookPracticeComponent.includes('<span className="workbook-inline-feedback" id={feedbackId}>'), 'Arabic labels and punctuation must be isolated RTL, Spanish/Arabic runs in mixed model answers must keep their own direction, manual written answers must remain editable with the model directly underneath, while auto-checked blanks keep their in-place solutions without duplicate feedback boxes');
const page159TranslationModel = bookPracticeInteractions[72].fields[0].modelAnswer;
check(page159TranslationModel.split(';').length >= 10 && page159TranslationModel.includes('ملاحظة:') && bookPracticeComponent.includes('const pairs = parsed.filter(segment => segment.bilingualPair);') && bookPracticeComponent.includes('workbook-model-pair-list') && bookPracticeComponent.includes('workbook-model-line') && bookPracticeStyles.includes('.workbook-model-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)'), 'Long bilingual model answers must be displayed as separate lines or aligned Spanish/Arabic pairs, with explanatory notes separated clearly');
check(bookPracticeComponent.includes('function clearExerciseGrading(item)') && bookPracticeComponent.includes('activeResult ? clearExerciseGrading(activeExercise) : gradeExercise(activeExercise)'), 'After seeing compact graded answers, learners must be able to restore their preserved inputs and revise before grading again');
check(bookPracticeComponent.includes("const workbookProgressStorageKey = 'hola-book-practice-progress-v1'") && bookPracticeComponent.includes('function readWorkbookProgress()') && bookPracticeComponent.includes('window.localStorage.getItem(workbookProgressStorageKey)') && bookPracticeComponent.includes('window.localStorage.setItem(workbookProgressStorageKey') && bookPracticeComponent.includes('selectedExerciseNumber,') && bookPracticeComponent.includes('shownSolutions: [...shownSolutions]') && bookPracticeComponent.includes('reviewed: [...reviewed]') && bookPracticeComponent.includes('workbook-save-status'), 'Workbook answers, scores, reviewed status and resume position must be saved locally and restored after reload');
check(bookPracticeComponent.includes('const hasMistakes = result.incorrect > 0 || result.unanswered > 0') && bookPracticeComponent.includes('className="workbook-grade-review"') && bookPracticeComponent.includes('عرض الإجابات الصحيحة ومراجعة الأخطاء') && bookPracticeComponent.includes("scrollIntoView({ behavior: 'smooth', block: 'center' })"), 'A compact review action must reveal model answers and take learners directly to the first wrong or unanswered field');
check(bookPracticeComponent.includes('const displayedAnswer = input;') && !bookPracticeComponent.includes('showScoredAnswer') && bookPracticeComponent.includes('activeResult ? <ExerciseResult result={activeResult} item={activeExercise} shownSolution={shownSolutions.has(activeExercise.number)}') && !bookPracticeComponent.includes('{activeResult && <ExerciseResult') && bookPracticeStyles.includes('.workbook-page-action-note{display:flex;align-items:center;gap:6px;height:38px') && bookPracticeStyles.includes('.workbook-inline-field.is-incorrect .workbook-select') && bookPracticeStyles.includes('.workbook-inline-field.is-correct .workbook-select') && bookPracticeStyles.includes('.workbook-radio-row .workbook-field.is-correct,.workbook-radio-row .workbook-field.is-incorrect,.workbook-radio-row .workbook-field.is-unanswered,.workbook-verb-pair .workbook-field.is-correct,.workbook-verb-pair .workbook-field.is-incorrect,.workbook-verb-pair .workbook-field.is-unanswered{border:0}'), 'Grading must keep learner controls and row dimensions in place, including borderless radio-grid cells, mark the same fields, and show the score in a fixed-height feedback slot instead of inserting a second panel');
check(bookPracticeComponent.includes('function normalizeInlineSpanishLists(text)') && bookPracticeComponent.includes('const arabicRunPattern =') && bookPracticeComponent.includes('runs.sort((left, right) => left.start - right.start);') && bookPracticeComponent.includes('<bdi key={`${segment.dir}-${index}`} lang={segment.lang} dir={segment.dir}>') && bookPracticeComponent.includes(String.raw`return String(text ?? '').replace(/(?<=[\p{Script=Latin}\d])[ \t]+و[ \t]*(?=[\p{Script=Latin}\d])/gu, ' · ');`) && bookPracticeComponent.includes('if (isSpanishText(value)) return <bdi lang="es" dir="ltr">{value}</bdi>;') && bookPracticeStyles.includes('.workbook-field.is-correct,.workbook-image-matching-grid>.workbook-field.is-correct') && bookPracticeStyles.includes('.workbook-field.is-incorrect,.workbook-image-matching-grid>.workbook-field.is-incorrect') && bookPracticeStyles.includes('.workbook-grade-feedback.has-errors') && bookPracticeStyles.includes('box-shadow:0 0 0 2px #c13a3630'), 'Mixed Arabic–Spanish content must isolate complete Spanish runs in LTR order, render standalone Spanish notes LTR, and show high-contrast green/red outcome states without changing the measured boxes');
check(bookPracticeStyles.includes('.book-workbook [lang="es"]:not(.workbook-letter){direction:ltr;text-align:left') && bookPracticeStyles.includes('.workbook-matching-list>.workbook-field{direction:ltr}') && ['.workbook-radio-list{', '.workbook-repeat-grid{', '.workbook-word-cloud{', '.workbook-verb-pairs{', '.workbook-translation-grid{'].every(selector => bookPracticeStyles.includes(selector) && bookPracticeStyles.slice(bookPracticeStyles.indexOf(selector), bookPracticeStyles.indexOf('}', bookPracticeStyles.indexOf(selector))).includes('direction:ltr')) && bookPracticeStyles.includes('.workbook-page-actions{position:static') && bookPracticeStyles.includes('.workbook-source-page-toggle') && bookPracticeStyles.includes('.workbook-exercise-image img{display:block;width:100%;height:auto') && bookPracticeComponent.includes('single-exercise-actions') && bookPracticeComponent.includes("const selectDirection = selectedOption && isSpanishText(selectedOption.label) ? 'ltr' : 'rtl';"), 'Spanish must remain left-aligned in Arabic RTL pages, multi-column exercise grids must preserve source left-to-right order, Arabic select placeholders stay RTL, and mobile actions remain in document flow');
check(bookPracticeComponent.includes('className="workbook-table-wrap" lang="es" dir="ltr"') && bookPracticeComponent.includes('className="workbook-answer-table" lang="es" dir="ltr"') && bookPracticeStyles.includes('.workbook-answer-table{width:100%;min-width:440px;border-collapse:collapse;background:#fff;direction:ltr') && bookPracticeInteractions[60].table.columns.join(',') === 'SUJETO,SER,ESTAR', 'Spanish verb tables must render physical column order left-to-right as SUJETO, SER, ESTAR regardless of the Arabic RTL page container');
check(bookPracticeComponent.includes("<span>{String(displayNumber).padStart(2, '0')}</span>") && bookPracticeComponent.includes('setReviewed(current => { const next = new Set(current); next.delete(activityNumber); return next; });'), 'Exercise solution-control badges must use the book activity number, and editing an answer must clear stale manual-review status');
check(appSource.includes('function TranscriptCueText(') && appSource.includes('aria-current={active ? \'true\' : undefined}') && appSource.includes('onSeek?.(cue.start)'), 'Timed transcript captions must expose an accessible active state and seek to the cue start');
check(appSource.includes('onTimeChange={setTranscriptTime}') && appSource.includes('onSeekReady={registerSeek}') && bookAudioPlayerSource.includes('onTimeChange?.(time)') && bookAudioPlayerSource.includes('onSeekReady(seekTo)'), 'The original player and transcript must share live playback time and seek controls');
check(!/اسألي|تسألي|اتكلمي|وصّفي|اطلبي|تطلبي|مستعدة|فاهمة/u.test(JSON.stringify(lessonLibrary)), 'Lesson objectives and prompts must address the learner in masculine wording');
const wordsPageSource = appSource.slice(appSource.indexOf('function WordsPage('), appSource.indexOf('function ProgressPage('));
const stylesSource = await readFile(path.join(root, 'src/styles.css'), 'utf8');
const readabilityStyles = await readFile(path.join(root, 'src/components/readability.css'), 'utf8');
check(stylesSource.includes('.transcript-cue.is-active') && stylesSource.includes('.transcript-cue:focus-visible'), 'Timed transcript cues must visibly highlight and remain keyboard-focusable');
check(readabilityStyles.includes('.page-content.page-content-listening { padding-inline: 0; }') && readabilityStyles.includes('.page-content-listening .spanish-sound-page { gap: 12px; padding: 0; border-radius: 0; background: none; }') && readabilityStyles.includes('.page-content-listening .book-listening-library .listening-station {'), 'The final readability layer must not reintroduce gutters or inset card frames on the full-bleed mobile listening page');
check(appSource.includes('<header className="transcript-panel-heading"><span lang="es" dir="ltr">TRANSCRIPCIÓN</span><b lang="ar" dir="rtl">التفريغ والترجمة</b></header>') && readabilityStyles.includes('.page-content-listening .transcript-panel-heading>span') && readabilityStyles.includes('.page-content-listening .transcript-panel-heading>b'), 'Bilingual transcript heading must separate Spanish/Arabic direction and style on mobile');
check(wordsPageSource.includes('<bdi lang="es" dir="ltr">{word.es}</bdi>') && wordsPageSource.includes('<bdi lang="es" dir="ltr">{word.example}</bdi>'), 'Vocabulary and verified example text must be isolated as Spanish LTR, including inverted question punctuation');
check(wordsPageSource.includes('lang="ar" dir="rtl"') && wordsPageSource.includes('word.lesson.replace') && wordsPageSource.includes('<bdi lang="es" dir="ltr">{word.lesson.replace'), 'Arabic meanings and mixed-language lesson labels must each declare their own reading direction');
check(wordsPageSource.includes('aria-pressed={isSaved}') && wordsPageSource.includes('aria-live="polite"') && wordsPageSource.includes('aria-label="ابحث في الكلمات والمعاني والأمثلة المرتبطة"'), 'Vocabulary save state, search results, and search control must be screen-reader accessible');
check(wordsPageSource.includes('const searchableText = normalize') && wordsPageSource.includes('word.ar} ${word.lesson} ${word.example} ${word.exampleArabic}') && wordsPageSource.includes("setQuery(''); setFilter('الكل')") && !wordsPageSource.includes('word.say'), 'New dictionary search must cover visible vocabulary and only its related example, with a reset path');
check(wordsPageSource.includes('findRelatedVocabularyExample(word, examples)') && wordsPageSource.includes('className="vocab-grid"') && wordsPageSource.includes('vocab-card${isSaved ?') && !wordsPageSource.includes('pronunciation-line') && !wordsPageSource.includes('word.say'), 'The redesigned vocabulary grid must omit the removed pronunciation fallback and show only matched examples');
check(stylesSource.includes('.vocab-grid{') && stylesSource.includes('.vocab-word-line h3{') && stylesSource.includes('text-align:left') && stylesSource.includes('overflow-wrap:anywhere') && stylesSource.includes('@media(max-width:380px)'), 'The new vocabulary workspace must keep Spanish left-aligned, wrap mixed text, and fit narrow phones');
let vocabularyCount = 0;
let linkedExampleCount = 0;
for (const [lessonId, lesson] of Object.entries(lessonLibrary)) {
  const examples = buildVocabularyExamples(lesson, grammarGuides.grammarGuides[lessonId], lessonStories[lessonId], vocabSentenceBanks[lessonId]);
  for (const word of lesson.words) {
    vocabularyCount += 1;
    check(Boolean(word.es?.trim() && word.ar?.trim() && word.say?.trim()), `${lessonId}: vocabulary entries must retain sourced Spanish, Arabic, and pronunciation data`);
    if (word.es.includes('¿')) check(word.es.trim().endsWith('?'), `${lessonId}: Spanish questions must keep the closing question mark after the inverted opener`);
    const related = findRelatedVocabularyExample(word, examples);
    check(related === null || spanishPhraseOccurs(related.es, word.es), `${lessonId}: a displayed example must contain its vocabulary headword or phrase`);
    if (related) linkedExampleCount += 1;
  }
}
check(vocabularyCount === 60, `Expected 60 locally sourced vocabulary records; found ${vocabularyCount}`);
check(linkedExampleCount === 43, `Expected 43 existing word-matched examples and no invented examples; found ${linkedExampleCount}`);
const porque = lessonLibrary['A1-2'].words.find(word => word.es === 'porque');
const porqueExamples = buildVocabularyExamples(lessonLibrary['A1-2'], grammarGuides.grammarGuides['A1-2'], lessonStories['A1-2'], vocabSentenceBanks['A1-2']);
check(findRelatedVocabularyExample(porque, porqueExamples) === null && !spanishPhraseOccurs(lessonLibrary['A1-2'].example, porque.es), 'The unrelated “para viajar” lesson example must never appear under “porque”');
check(findRelatedVocabularyExample(lessonLibrary['A1-2'].words[0], porqueExamples)?.es === lessonLibrary['A1-2'].example, 'The lesson example must remain attached to “Quiero aprender”, which it actually uses');
check(!spanishPhraseOccurs('Hay una farmacia en mi barrio.', '¿Hay una farmacia?'), 'A statement must not be treated as a sourced example of a vocabulary question');
check(!spanishPhraseOccurs('?¿Hay una farmacia', '¿Hay una farmacia?'), 'A malformed/reversed question-mark sequence must not qualify as a Spanish question example');
const listeningSource = appSource.slice(appSource.indexOf('function ListeningPage('), appSource.indexOf('function SpeakingPage('));
check(listeningSource.includes('<BookListeningLibrary stage={stage} focusLessonId={focusLessonId}/>'), 'Listening must open the selected lesson recording library');
check(!/SpeechSynthesisUtterance|buildListeningItems\(lessonLibrary\)/.test(listeningSource), 'Listening must not substitute synthesized lesson-library examples for book recordings');
check(appSource.includes('function NativeListeningExercises(') && appSource.includes('track.q.map'), 'Original listening activities must use the questions bundled with each source recording');
const originalListeningQuestionsSource = appSource.slice(appSource.indexOf('function NativeListeningExercises('), appSource.indexOf('function OriginalListeningStation('));
check(originalListeningQuestionsSource.includes('<BidiText>{item.q}</BidiText>') && originalListeningQuestionsSource.includes('<BidiText>{option}</BidiText>') && originalListeningQuestionsSource.includes('<ListeningExplanation text={item.ex}/>'), 'Spanish listening prompts, answer options, and quoted explanations must use isolated language direction rather than inheriting RTL');
check(originalListeningQuestionsSource.includes('buildChoiceDeck([{ correct: item.opts[item.a], options: item.opts }])') && originalListeningQuestionsSource.includes('optionOrders[index].map(option'), 'Source listening choices must be randomized for display while preserving each original correct answer');
const arcadeRunSource = appSource.slice(appSource.indexOf('function GameRun('), appSource.indexOf('function GamesPage('));
const matchFixture = [{ es: 'uno' }, { es: 'dos' }, { es: 'tres' }, { es: 'cuatro' }];
const shuffledMatchFixture = shuffleMatchColumn(matchFixture, () => 0);
check(shuffledMatchFixture.length === matchFixture.length && new Set(shuffledMatchFixture).size === matchFixture.length && shuffledMatchFixture.every((pair, index) => pair !== matchFixture[index]), 'The matching game must shuffle every Arabic choice away from its aligned Spanish answer');
check(arcadeRunSource.includes('shuffleMatchColumn(matchWords)') && arcadeRunSource.includes('matchMeanings.map(pair =>'), 'The matching game must render an independently randomized meaning column');
check(appSource.includes('sourceQuizOptions.map(option') && appSource.includes('buildChoiceDeck([question])[0]'), 'Lesson-modal quiz choices must also appear in a randomized order');
check(appSource.includes('function useDocumentScrollLock()') && appSource.includes("body.style.position = 'fixed'") && appSource.includes('body.style.overflow = \'hidden\'') && appSource.includes("root.style.overflow = 'hidden'") && appSource.includes('window.scrollTo(0, scrollY)') && appSource.includes('createPortal(<div className="modal-backdrop"') && appSource.includes('</section></div>, document.body)') && appSource.includes('function DirectOriginalBookReader({ reader, onClose }) {\n  useDocumentScrollLock();') && appSource.includes('createPortal(<section className="direct-book-reader"'), 'Both lesson dialogs and direct book readers must lock document scrolling and live outside the app shell');
check(appSource.includes('alt={`صفحة ${page.page} من كتاب ${material.book}`} loading="eager" fetchPriority="high"'), 'The selected textbook scan must load eagerly inside an opened lesson modal');
check(arcadeRunSource.includes('buildChoiceDeck(roundBank.filter') && arcadeRunSource.includes('shuffled(item.trim().split(/\\s+/u))'), 'Arcade multiple-choice and sentence-order games must both randomize answer/tile order');
check(appSource.includes('<BidiText>{sourceQuiz.prompt}</BidiText>') && appSource.includes('<BidiText>{item.prompt}</BidiText>') && appSource.includes('<BidiText>{item.correct}</BidiText>'), 'Every original quiz flow must apply the same language-isolated rendering to Spanish prompts and answer choices');
check(!appSource.includes('الإسباني والعربي سطرًا بسطر'), 'Transcript UI must omit the removed redundant heading');
check(appSource.includes('nativeListeningTrackForLesson') && appSource.includes("transcriptSegments(originalTrack?.es || ''") && appSource.includes('arabicTranscriptFor(originalTrack?.file)'), 'Original and alternative recording transcripts must resolve by their documented filename and align to a full Arabic translation');
const nativeTranscriptResolver = appSource.slice(appSource.indexOf('function nativeListeningTrackForLesson('), appSource.indexOf('function BidiText('));
check(nativeTranscriptResolver.includes('listeningAlternativeTranscripts[filename]') && nativeTranscriptResolver.includes('listeningAlternativeTranscripts[file]?.translation') && appSource.includes('hasSummary={Boolean(sourceTrack?.ar)}'), 'Alternative transcript fallback must enable translations without mistaking them for audio summaries');
check(appSource.includes('onClick={() => onSaveWord(current.es)}'), 'Saving a lesson word must update the shared vocabulary list');
check(appSource.includes('<BookAudioPlayer key={track.src} track={track}/>') || appSource.includes('<BookAudioPlayer key={track.src} track={track} activePanel={activePanel}'), 'Listening playback must use the local book audio file');
const audioPlayerSource = bookAudioPlayerSource;
check(audioPlayerSource.includes('player-waveform') && audioPlayerSource.includes('RotateCcw') && audioPlayerSource.includes('player-skip-forward') && audioPlayerSource.includes('ارجع عشر ثوانٍ'), 'Listening player must provide a waveform and recognizable ten-second rewind/forward controls');
check(audioPlayerSource.includes('التفريغ والترجمة') && audioPlayerSource.includes('الملخص بالعربي') && audioPlayerSource.includes('أسئلة الاستماع') && audioPlayerSource.includes('aria-pressed'), 'Listening player must expose separate accessible transcript, summary and exercise buttons');
check(!audioPlayerSource.includes('تسجيل أصلي من مادة المحاضرة'), 'Player must not repeat the removed session caption');
const listeningPlayerStationSource = appSource.slice(appSource.indexOf('function OriginalListeningStation('), appSource.indexOf('function BookLessonMaterials('));
check(listeningPlayerStationSource.includes('listening-track-list') && listeningPlayerStationSource.includes("activePanel === 'transcript'") && listeningPlayerStationSource.includes("activePanel === 'exercises'"), 'Listening station must provide a selectable playlist and separately toggled transcript and exercise views');
const lessonPickerSource = appSource.slice(appSource.indexOf('function SpanishLessonPicker('), appSource.indexOf('function BookListeningLibrary('));
check(lessonPickerSource.includes('role="listbox"') && lessonPickerSource.includes('role="option"') && lessonPickerSource.includes('lang="es" dir="ltr"') && !lessonPickerSource.includes('<select'), 'Lesson selector must be a custom Spanish-direction-safe dropdown, not a mirrored native select');
check(appSource.includes('className="speaking-lesson-picker"') && appSource.includes('className="arcade-lesson-picker"'), 'Speaking and arcade lesson menus must reuse the Spanish-direction-safe picker');
check(lessonLibrary['A1-3'].heading.includes('¿Dónde está Santiago?') && lessonPickerSource.includes('lang="es" dir="ltr"'), 'Spanish question titles must preserve the inverted opening question mark and render left-to-right in lesson menus');
check(!listeningPlayerStationSource.includes('تسجيلات محلية أصلية') && !listeningPlayerStationSource.includes('من صوت الكتاب') && listeningPlayerStationSource.includes('من صوتيات الكتاب') && !appSource.includes('التسجيل من ملفات الكتاب الأصلية. لا يتوفر له تفريغ أو بنك أسئلة رقمي موثّق'), 'Listening station must use the revised source wording and omit the removed availability disclaimer');
check(listeningPlayerStationSource.includes('transcript-paired-rows') && listeningPlayerStationSource.includes('<p lang="es" dir="ltr"><TranscriptCueText') && listeningPlayerStationSource.includes('<p lang="ar" dir="rtl"><TranscriptCueText') && listeningPlayerStationSource.includes('arabicTranscriptLines[index]') && listeningPlayerStationSource.includes('العربية · الترجمة الكاملة') && !listeningPlayerStationSource.includes('transcript-key-pairs'), 'Each Spanish spoken turn must sit beside its full Arabic translation in the same two-cell row');
check(listeningPlayerStationSource.includes('transcriptSegments(sourceTrack?.es') && listeningPlayerStationSource.includes('arabicTranscriptFor(sourceTrack?.file)') && listeningPlayerStationSource.includes('hasLineAlignedTranslation'), 'Full transcript must be normalized, looked up by audio filename, and rendered only when every turn aligns');
check(listeningPlayerStationSource.includes('hasTranscript={Boolean(sourceTrack?.es && arabicTranscriptFor(sourceTrack.file))}'), 'Transcript action must be enabled only when the complete Arabic translation exists');
check(audioPlayerSource.includes('hasSummary') && audioPlayerSource.includes('الملخص بالعربي') && listeningPlayerStationSource.includes("activePanel === 'summary'"), 'Arabic summary must open from its own dedicated player button, separate from the transcript');
check(appSource.includes('src={question.audio}') && appSource.includes('nativeQuestionsForLesson(lesson.id).filter(item => item.listening && item.audio)'), 'Listening game must play an available source-book track and exclude questions without playable audio');
check(appSource.includes('audio: materialTrack?.src || stageAudio') && appSource.includes('siteAsset(`/materials/books/${stageId}/audio/${sourceTrack.file}`)'), 'Listening-game audio must resolve the exact source file under both root and GitHub project-site paths');
check(appSource.includes('nativeQuestionsForLesson(lesson.id).filter(item => item.listening && item.audio)'), 'Listening game question source must stay attached to the original lesson and playable recording');
check(appSource.includes('function nativeQuestionsForLesson(lessonId)') && appSource.includes('original.quiz?.[unit]'), 'Quiz pools must be sourced from each original book unit');
check(appSource.includes('original.listen?.bank') && appSource.includes('item.tunit === unit'), 'Listening questions in quizzes must retain their source unit');
check(appSource.includes('model?.n || 40') && appSource.includes('model?.minutes || 60'), 'Exam timing and length must come from the original exam model metadata');
const examQuestionCount = Object.values(bookActivities.stages || {}).reduce((total, stage) => total + Object.values(stage.quiz || {}).reduce((sum, questions) => sum + questions.length, 0) + (stage.listen?.bank || []).length, 0);
check(examQuestionCount === 276, `Expected 276 original multiple-choice questions; found ${examQuestionCount}`);
const sourceCorrections = bookActivities.stages['A1.1'].quiz.u0;
check(sourceCorrections[7].opts[sourceCorrections[7].a] === 'España' && !/ceta/iu.test(sourceCorrections[7].ex), 'Zaragoza explanation must preserve the correct country answer without the contradicted letter-name claim');
check(sourceCorrections[11].q === '«Chau» es…' && sourceCorrections[11].opts[sourceCorrections[11].a] === 'una despedida' && sourceCorrections[11].ref === 'p. 11', 'Chau question must use the farewell supported by the printed page instead of an unsupported country attribution');
const sevillaQuestion = bookActivities.stages['A1.3'].quiz.u8[10];
check(sevillaQuestion.q === '¿Qué barrios recomienda en Sevilla?' && sevillaQuestion.ref.includes('p. 115') && sevillaQuestion.ref.includes('pista 27'), 'Seville question must use plural wording and cite both its page and audio evidence');
const unit9Questions = bookActivities.stages['A1.3'].quiz.u9;
check(unit9Questions.slice(0, 4).every(question => question.ref === 'p. 132'), 'Saber/poder quiz questions must point to the source exercise on page 132');
check(unit9Questions[5].ref === 'p. 135' && unit9Questions[6].ref === 'p. 135' && unit9Questions[12].ref === 'p. 131' && unit9Questions[13].ref === 'p. 134' && unit9Questions[14].ref === 'p. 135' && unit9Questions[15].ref === 'Pista 32', 'A1.3 unit 9 references must point to the page/audio that actually supports each item');
for (const [stageId, stage] of Object.entries(bookActivities.stages || {})) {
  const trackFiles = new Set((stage.listen?.tracks || []).map(track => track.file));
  for (const [unitId, questions] of Object.entries(stage.quiz || {})) for (const [index, question] of questions.entries()) {
    check(question.opts?.length === 4, `${stageId}/${unitId}/${index + 1}: question must have four options`);
    check(Number.isInteger(question.a) && question.a >= 0 && question.a < question.opts.length, `${stageId}/${unitId}/${index + 1}: answer key must point to an existing option`);
    check(new Set(question.opts).size === question.opts.length, `${stageId}/${unitId}/${index + 1}: options must be unique`);
    check(Boolean(question.q?.trim() && question.ex?.trim() && question.ref?.trim()), `${stageId}/${unitId}/${index + 1}: question, explanation, and source reference are required`);
  }
  for (const [index, question] of (stage.listen?.bank || []).entries()) {
    check(question.opts?.length === 4 && Number.isInteger(question.a) && question.a >= 0 && question.a < question.opts.length, `${stageId}/listen/${index + 1}: listening answer key must be valid`);
    check(trackFiles.has(question.file), `${stageId}/listen/${index + 1}: listening question must point to a real track`);
    check(Boolean(question.q?.trim() && question.ex?.trim() && question.ref?.trim()), `${stageId}/listen/${index + 1}: listening question, explanation, and source reference are required`);
  }
}
const repeatedQuiz = { prompt: '¿El desierto de Atacama está en…?', correct: 'Chile', listening: false };
const repeatedAudio = { prompt: 'El desierto de Atacama está en…', correct: 'Chile', listening: true, audio: '/materials/atacama.mp3' };
const uniqueRepeat = uniqueQuestionPool([repeatedQuiz, repeatedAudio]);
check(uniqueRepeat.length === 1 && uniqueRepeat[0].listening && uniqueRepeat[0].audio, 'Exact repeated prompts must collapse to the audio-backed source version');
check(drawUniqueQuestions([repeatedQuiz, repeatedAudio], 2, () => 0).length === 1, 'A quiz or exam attempt must never draw the same prompt/answer twice');
check(appSource.includes('function drawQuestions(pool, amount) { return drawUniqueQuestions(pool, amount); }') && appSource.includes('تقدر ترجع لأي سؤال من الخريطة، وإجابتك محفوظة تلقائيًا.'), 'Assessment attempts must deduplicate repeated source questions and keep the question-map instructions accurate');
for (const [stageId, unitIds] of [['A1.1', ['u0']], ['A1.3', ['u8', 'u9']]]) {
  const readerSource = await readFile(path.join(root, `public/materials/readers/${stageId}/tabs_data.js`), 'utf8');
  const readerMatch = readerSource.match(/^var XD = (.*);\s*$/s);
  check(Boolean(readerMatch), `${stageId}: synchronized reader question data must remain parseable`);
  const readerData = JSON.parse(readerMatch[1]);
  for (const unitId of unitIds) check(JSON.stringify(readerData.quiz?.[unitId]) === JSON.stringify(bookActivities.stages[stageId].quiz[unitId]), `${stageId}/${unitId}: reader copy must match the corrected exam source`);
}
const fallbackActivitySource = appSource.slice(appSource.indexOf('function OriginalBookActivityFlow('), appSource.indexOf('function GrammarPage('));
check(fallbackActivitySource.includes('لن نعرض صفحات الكتاب هنا') && fallbackActivitySource.includes('assessment-alternatives') && !fallbackActivitySource.includes('<iframe') && !fallbackActivitySource.includes('reader.src'), 'Stages without a verified digital bank must show an honest designed state with routes to other tools, not book pages or invented questions');
const spanishQuestionFields = [];
function collectSpanishQuestions(value, keyPath = '') {
  if (Array.isArray(value)) value.forEach((item, index) => collectSpanishQuestions(item, `${keyPath}/${index}`));
  else if (value && typeof value === 'object') Object.entries(value).forEach(([key, item]) => collectSpanishQuestions(item, `${keyPath}/${key}`));
  else if (typeof value === 'string' && /\/(?:q|es|title)$/u.test(keyPath) && value.includes('?')) spanishQuestionFields.push([keyPath, value]);
}
collectSpanishQuestions(bookActivities);
for (const [keyPath, text] of spanishQuestionFields) {
  check(text.includes('¿'), `${keyPath}: Spanish question mark must open with ¿: ${text.slice(0, 100)}`);
}
check(appSource.includes('function grammarPracticeParts(') && appSource.includes('اكشف الحل') && appSource.includes('grammar-practice-answer'), 'Grammar lessons must include an interactive self-check with a revealable answer');
check(appSource.includes('function GrammarText(') && appSource.includes('grammarInlinePattern') && appSource.includes('hola-grammar-mastery') && appSource.includes('grammar-filter-tabs'), 'Grammar Studio must isolate embedded Spanish and provide searchable, filterable, saved mastery progress');
check(appSource.includes('grammar-lesson-grid') && appSource.includes('grammar-lesson-card') && appSource.includes('openGrammarLesson') && appSource.includes('grammar-detail-back'), 'Grammar must open on selectable lesson cards and provide a clear way back from an individual lesson');
check(appSource.includes('function GrammarVisualExplanation(') && appSource.includes('grammar-visual-example-grid') && appSource.includes('grammarVisuals[lessonId]'), 'Every grammar detail must include a visual rule map with the generated illustration selected for its lesson');
check(appSource.includes('utterance.onboundary') && appSource.includes('function GrammarSpeechText(') && appSource.includes('grammar-speaking-word') && appSource.includes('playGrammarExample'), 'Grammar example playback must highlight the sentence and follow spoken word-boundary timing where the browser exposes it');
for (const [lessonId] of Object.entries(lessonLibrary)) {
  const art = grammarVisuals[lessonId];
  check(Boolean(art?.symbol && art?.label && art?.tone), `${lessonId}: grammar lesson card must have its own visual motif`);
  if (art?.image) check(existsSync(path.join(root, 'public', art.image.slice(1))), `${lessonId}: generated grammar illustration must exist locally`);
}

check(appSource.includes('sentence-of-day-pair') && appSource.includes('className="story-paired-row"') && appSource.includes('<b lang="es" dir="ltr">{current.spanish}</b>') && appSource.includes('<b className="flashcard-arabic" lang="ar" dir="rtl">{current.arabic}</b>') && appSource.includes('<p lang="es" dir="ltr">{sentence.es}</p>') && appSource.includes('<p className="story-line-arabic" lang="ar" dir="rtl">{sentence.ar}</p>'), 'Daily sentences, speaking stories, and level review cards must isolate Spanish LTR and Arabic RTL text');
const directionStyles = await readFile(path.join(root, 'src/styles.css'), 'utf8');
check(directionStyles.includes('.modal-backdrop{position:fixed;inset:0;overscroll-behavior:contain;touch-action:none;') && directionStyles.includes('.lesson-modal{width:min(490px,100%);max-height:min(90vh,760px);max-height:min(90dvh,760px);overflow-y:auto;overscroll-behavior-y:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;') && directionStyles.includes('.lesson-modal-reader .modal-content{min-height:0;overflow:auto;overscroll-behavior-y:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;'), 'Lesson and book-reader content must scroll inside the modal without chaining gestures to the page behind it');
check(directionStyles.includes('.listening-lesson-menu{right:auto;left:0;direction:ltr') && directionStyles.includes('.listening-lesson-menu button{direction:ltr'), 'Spanish lesson menu must open and read from the physical left');
check(directionStyles.includes('[lang="es"],[lang^="es-"]{direction:ltr') && directionStyles.includes('[lang="ar"],[lang^="ar-"]{direction:rtl'), 'Language-tagged Spanish and Arabic text must receive explicit LTR and RTL direction');
check(directionStyles.includes('.grammar-explanation{display:block') && directionStyles.includes('.grammar-explanation-spanish{display:inline-block') && directionStyles.includes('.grammar-explanation-arabic{color:#645255') && directionStyles.includes('.grammar-focus-grid{display:grid') && directionStyles.includes('.grammar-hero{position:relative') && directionStyles.includes('.grammar-guide.is-mastered'), 'Grammar Studio must keep mixed Arabic/Spanish explanations in natural inline flow with isolated language direction');
check(grammarGuides.grammarGuides['A1-0'].explanation.includes('[[¿]]') && grammarGuides.grammarGuides['A1-0'].explanation.includes('[[?]]') && !grammarGuides.grammarGuides['A1-0'].explanation.includes('[[؟]]'), 'Spanish questions must use the inverted opening mark and the Spanish closing question mark, not Arabic punctuation');
check(grammarGuides.grammarGuides['A1-0'].explanation.includes('خد بالك') && !grammarGuides.grammarGuides['A1-0'].explanation.includes('خدي بالك'), 'Grammar explanation should address the learner in masculine Egyptian Arabic as requested');
check(appSource.includes('const spanish = marked || /\\p{Script=Latin}/u.test(content)') && appSource.includes('grammar-explanation-spanish-explicit'), 'Punctuation-only Arabic marks must not be auto-classified as Spanish and marked fill-in phrases must remain direction-isolated');
check(!appSource.includes('شرح مصري واضح، أمثلة إسبانية بصوتها، وتدريب قصير يثبت كل قاعدة') && !appSource.includes('تقدّمك محفوظ تلقائيًا على جهازك'), 'Grammar Studio must omit the removed promotional filler');
check(appSource.includes('function SpeakingPage(') && appSource.includes('storySentences.map') && appSource.includes('اسمع القصة كاملة') && appSource.includes('story-vocabulary'), 'Speaking must provide a complete narrated story, aligned bilingual lines, and unit vocabulary');
check(grammarGuides.grammarGuides['A1-1'].practice.includes('[[Yo ___ de Egipto.]]') && grammarGuides.grammarGuides['A1-1'].practice.includes('[[soy.]]') && grammarGuides.grammarGuides['A1-2'].explanation.includes('[[para + infinitivo]]'), 'Grammar practice must keep each complete Spanish example together and preserve accurate infinitive rules');
check(directionStyles.includes('@media(max-width:650px){') && directionStyles.includes('.grammar-focus-grid{grid-template-columns:minmax(0,1fr);gap:7px;}') && directionStyles.includes('.grammar-example-row{grid-template-columns:20px minmax(0,1fr) minmax(0,1fr) 34px;'), 'Grammar explanations and bilingual examples must reflow into contained, readable layouts on narrow screens');
check(directionStyles.includes('html,body,#root,.app-shell{width:100%;max-width:100%;min-width:0;}') && directionStyles.includes('#root{width:100%;max-width:100%;min-width:0;}') && directionStyles.includes('@media(max-width:760px){.main-area{width:100%;max-width:100%;') && directionStyles.includes('@container grammarGuide (max-width:520px)') && directionStyles.includes('@container grammarVisual (max-width:480px)'), 'Grammar and app layouts must respond to their actual viewport/container width and avoid blank overflow in narrow embedded viewports');
check(directionStyles.includes('.transcript-paired-rows>.transcript-row{min-width:0;display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;align-items:stretch') && directionStyles.includes('.transcript-paired-rows>.transcript-row>p[lang="es"]{grid-column:1') && directionStyles.includes('.transcript-paired-rows>.transcript-row>p[lang="ar"]{grid-column:2'), 'Every Spanish/Arabic transcript pair must occupy left/right cells in one equal-height row');
check(directionStyles.includes('.lesson-modal-reader .book-material-card>details.native-audio-transcript,\n  .lesson-modal:not(.lesson-modal-reader) .book-material-card>details.native-audio-transcript{\n    border:0;') && directionStyles.includes('.transcript-paired-rows>.transcript-row>p{padding:8px 7px;font-size:13px;line-height:1.7;}'), 'Mobile lesson transcript must flatten its nested frame and use compact, full-width bilingual cells');
check(directionStyles.includes('.book-listening-library .listening-station .native-audio-transcript.listening-tool-panel{\n    width:100%;\n    max-width:100%;\n    margin-inline:0;') && directionStyles.includes('padding:0;\n    border:0;\n    border-radius:0;\n    background:transparent;\n    box-shadow:none;') && directionStyles.includes('.book-listening-library .native-audio-transcript.listening-tool-panel .transcript-paired-rows>.transcript-row{grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;'), 'Live mobile transcript must fit its containing width without negative-margin overflow and keep its paired columns');
check(!directionStyles.includes('html,body{overflow-x:hidden}') && !directionStyles.includes('width:calc(100% + 24px)'), 'Mobile layouts must not hide viewport overflow or widen the transcript past the screen and shift content off-canvas');
check(appSource.includes("active === 'listening' ? ' page-content-listening' : ''") && directionStyles.includes('.page-content-listening{width:100%;max-width:none;padding:12px 0 0;}') && directionStyles.includes('.page-content-listening .book-listening-library{width:100%;margin-inline:0;'), 'Listening page must remove the generic mobile gutters and align its main sections to the screen edges');
check(directionStyles.includes('.bidi-isolate[lang="es"],.bidi-isolate[lang^="es-"]{direction:ltr;text-align:left;unicode-bidi:isolate-override') && directionStyles.includes('.native-listening-question h4[lang="es"],.native-listening-options button[lang="es"]{direction:ltr;text-align:left'), 'Spanish prompts and answers must be isolated and physically left-aligned so inverted question marks render in LTR order');
check(appSource.includes('answer-spanish-inline') && directionStyles.includes('.bidi-isolate.answer-spanish-inline[lang="es"]{display:inline!important;width:auto;max-width:none') && directionStyles.includes('unicode-bidi:isolate;color:inherit;'), 'Spanish fragments embedded in Arabic answers must stay transparent, isolated, and inline');
check(appSource.includes('lesson-return-top-button') && directionStyles.includes('.lesson-modal-reader .lesson-reader-topbar{position:sticky') && appSource.includes('onClick={() => setReaderOpen(false)}'), 'The lesson-reader return action must remain visible in the upper toolbar');
check(directionStyles.includes('.native-flashcard-tabs{display:flex;align-items:stretch;flex-wrap:wrap') && directionStyles.includes('.native-flashcard-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))') && directionStyles.includes('.bidi-select-menu>button{min-height:42px;'), 'Review-card controls and dropdown options must reflow and remain readable on narrow screens');
check(directionStyles.includes('.player-study-actions button.selected:hover:not(:disabled){border-color:#a92329;background:#a92329;color:#fff'), 'Selected listening actions must remain legible on hover');
check(directionStyles.includes('.transcript-paired-rows>.transcript-row>p{min-width:0;max-width:100%;height:100%') && directionStyles.includes('.listening-tool-panel{width:100%;min-width:0;max-width:100%;box-sizing:border-box;}') && !directionStyles.includes('.transcript-paired-rows{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:0!important;direction:ltr!important;overflow:hidden'), 'Paired transcript rectangles must wrap inside their available width instead of being clipped horizontally');
check(directionStyles.includes('details.native-audio-transcript{display:block;width:100%;min-width:0') && directionStyles.includes('.lesson-modal:not(.lesson-modal-reader) .modal-content>.book-material-card{width:calc(100% + 30px);margin-inline:-15px') && directionStyles.includes('.lesson-modal:not(.lesson-modal-reader) .book-material-card>details.native-audio-transcript{width:calc(100% + 20px)') && directionStyles.includes('.lesson-modal-reader .modal-content>.book-material-card{width:calc(100% + 16px);margin-inline:-8px'), 'Both lesson and reader modals must expand book material/transcript into their nested side padding on mobile');
check(directionStyles.includes('.game-run-page{width:calc(100% + 28px);margin-inline:-14px') && directionStyles.includes('.arcade-game-board{padding:14px;}') && directionStyles.includes('.live-match-grid{width:100%;max-width:none'), 'The mobile arcade board and matching columns must use the side space rather than remain artificially narrow');
check(directionStyles.includes('.book-audio-controls>button.player-play-button{width:60px;height:60px') && directionStyles.includes('border-radius:50%'), 'The central media-play control must remain circular and prominent despite generic audio button rules');
const listeningStationSource = appSource.slice(appSource.indexOf('function OriginalListeningStation('), appSource.indexOf('function BookLessonMaterials('));
check(listeningStationSource.includes('<BookAudioPlayer') && listeningStationSource.includes('<NativeListeningExercises') && !listeningStationSource.includes('book-page-preview') && !listeningStationSource.includes('.pages'), 'Listening station must offer original audio and exercises without embedding textbook pages');
check(!listeningSource.includes('BookLessonMaterials') && !listeningSource.includes('book-page-preview') && !listeningSource.includes('listening-hero-tags'), 'Listening page must stay independent of book scans and avoid the removed decorative tag chips');
check(appSource.includes('onClick={() => restart(lessonId, modelKey, false, questionMode)}'), 'A completed attempt must offer a new attempt while preserving its selected quiz mode');
check(appSource.includes('function ExamStartPanel(') && appSource.includes('const [started, setStarted] = useState(false)') && appSource.includes('onStart={() => restart(lessonId, modelKey, true)}') && appSource.includes('exam && !started && !finished'), 'Exam must show model, time, question count, and rules before an explicit start; its timer must not run in setup');
check(appSource.includes('exam-model-grid') && appSource.includes('role="radiogroup" aria-label="اختيار نموذج الامتحان"') && appSource.includes('اختبارات المرحلة') && appSource.includes('اختبارات الوحدات') && appSource.includes('onSelectModel={setModelKey}'), 'Exam setup must present accessible, selectable original full-stage and unit exam cards');
check(appSource.includes('function ExamQuestionMap(') && appSource.includes('exam-question-number-grid') && appSource.includes('exam-question-map-legend') && appSource.includes('onGoTo={jumpToExamQuestion}') && appSource.includes('responses[questionIndex] === question.correct'), 'Exam must provide a colored, navigable question map and calculate score from the latest saved answers');
check(appSource.includes('{!exam && item.listening && item.audio && !audioPlayed && <small className="flow-audio-hint">') && appSource.includes('اسمع التسجيل كاملًا قبل ما تجاوب.'), 'The full-audio instruction must remain in practice but stay hidden during exams');
check(appSource.includes('function QuizLaunchPanel(') && appSource.includes('function nativeQuestionCountsForLesson(') && appSource.includes('const [questions, setQuestions] = useState([])') && appSource.includes("!exam && !started && !finished ? <QuizLaunchPanel"), 'Quiz must show an animated source-backed unit and test picker before drawing or displaying questions');
check(appSource.includes('quiz-unit-list') && appSource.includes('quizCount') && appSource.includes('listeningCount') && appSource.includes("onStart(unit.lesson.id, 'quiz')") && appSource.includes("onStart(unit.lesson.id, 'listening')") && appSource.includes('سؤال موثّق من الكتاب'), 'Quiz catalog must offer separate exercise and listening banks with counts derived from original sources');
check(appSource.includes('quiz-exit-button') && appSource.includes('role="alertdialog"') && appSource.includes('ألغِ الكويز وارجع للاختبارات') && appSource.includes('ألغِ الامتحان وارجع للإعدادات') && appSource.includes('function returnToAssessmentSetup()'), 'Active quizzes and exams must offer a safe cancel/back action to their matching setup without keeping the attempt active');
check(appSource.includes('answer !== null && !exam') && appSource.includes("exam-selected") && appSource.includes('exam-review-list') && appSource.includes('تخطَّ السؤال'), 'Exam must hide immediate answer feedback, support unanswered questions, and provide a post-submission review');
check(appSource.includes('game-answer-copy') && directionStyles.includes('.game-answer-grid button>.game-answer-copy{width:auto;height:auto;min-width:0;min-height:0;display:block;flex:1'), 'Mixed Arabic/Spanish game answers must wrap as one coherent answer instead of splitting into flex fragments');
check(appSource.includes('function textDirectionFromContent(') && appSource.includes('role="listbox"') && appSource.includes('role="option"') && appSource.includes('handleOptionKeyDown(event, index)') && appSource.includes('dir={optionDirection}') && (appSource.match(/<select(?:\s|>)/gu) || []).length === 0, 'Every app dropdown must use the styled, keyboard-accessible bilingual picker instead of browser-native option menus');
check(directionStyles.includes('.bidi-select-menu{position:fixed;') && directionStyles.includes('.bidi-select-menu>button[aria-selected="true"]{font-weight:800;}') && directionStyles.includes('max-height:min(280px,52vh)'), 'Dropdown popups must have consistent visual states, bounded scrolling, and mobile sizing');
check(!appSource.includes('window.location.reload()'), 'Game flow must return to the arcade without reloading the entire app');
check(appSource.includes('window.SpeechRecognition || window.webkitSpeechRecognition'), 'Speaking UI must use the browser microphone recognition API');
check(appSource.includes('compareSpanishReading(fullStoryText, spoken)') && appSource.includes('recognition.continuous = true') && appSource.includes('إنهاء القراءة'), 'Speaking practice must record and compare the entire unit story, not only one sample sentence');
check(appSource.includes('اسمع نموذج القصة كاملة') && appSource.includes('story-word-comparison') && appSource.includes('تحليل دقيق لمخارج الحروف'), 'Story reading must offer a full spoken model, visible word-level corrections, and an honest ASR accuracy note');
const exactReading = compareSpanishReading('El niño estudia español todos los días.', 'El niño estudia español todos los días.');
check(exactReading.exact && exactReading.accuracy === 100 && exactReading.verdict === 'excellent', 'Speech evaluator must recognize a fully correct complete reading');
const accentReading = compareSpanishReading('El café está aquí.', 'El cafe esta aqui.');
check(accentReading.exact && accentReading.accuracy === 100, 'Speech evaluator must tolerate accent marks omitted by automatic transcription');
const missedReading = compareSpanishReading('Omar vive en Giza y estudia español.', 'Omar vive y estudia español.');
check(missedReading.words.some(word => word.type === 'missing' && word.expected === 'en') && missedReading.accuracy < 100, 'Speech evaluator must point out words missed in a long reading');
const substitutedReading = compareSpanishReading('Me gusta leer en casa.', 'Me encanta leer en casa.');
check(substitutedReading.words.some(word => word.type === 'wrong' && word.expected === 'gusta' && word.heard === 'encanta'), 'Speech evaluator must show the expected and recognized word for a substitution');
const extraReading = compareSpanishReading('Me gusta el café.', 'Me gusta mucho el café.');
check(extraReading.words.some(word => word.type === 'extra' && word.heard === 'mucho'), 'Speech evaluator must show extra recognized words');
check(appSource.includes('const gameCatalog = [') && appSource.includes('function GameRun('), 'Arcade must offer separate playable game modes');
check(appSource.includes("id: 'match'") && appSource.includes("id: 'quiz'") && appSource.includes("id: 'listen'") && appSource.includes("id: 'storyListen'") && appSource.includes("id: 'order'"), 'Arcade must expose distinct vocabulary, quiz, original-audio, story-audio, and sentence-building games');
check(appSource.includes('const arcadeModes = [') && appSource.includes("id: 'practice'") && appSource.includes("id: 'challenge'") && appSource.includes("id: 'sprint'") && appSource.includes("hola-arcade-records"), 'Arcade must provide practice/challenge/sprint systems and persistent per-game records');
check(appSource.includes('matchBankForLesson') && appSource.includes('storyListeningBank') && appSource.includes('orderBankForLesson') && appSource.includes('grammarQuestions') && appSource.includes('storyQuestions'), 'Every arcade mode must draw from a separate lesson-specific bank');
check(appSource.includes('const seenSpanish = new Set()') && appSource.includes('const seenArabic = new Set()'), 'Vocabulary matching must not pair duplicate Spanish or Arabic labels');
check(appSource.includes('اختار معنى المثال: ${es}') && appSource.includes('arcadeRoundLimit(game.id, mode)') && appSource.includes('shuffled(bank).slice(0, roundCount)'), 'Quiz prompts must present actual Spanish grammar examples and cap shuffled rounds to the available lesson bank');
check(appSource.includes('function GamePromptText(') && appSource.includes('<GamePromptText text={option}/>') && appSource.includes('<GamePromptText text={feedback.detail}/>'), 'Mixed Arabic and Spanish game prompts, answers, and feedback must isolate each language direction');
const homeSource = appSource.slice(appSource.indexOf('function HomePage('), appSource.indexOf('function PathPage('));
check(homeSource.includes('find(lesson => !completedLessons.includes(lesson.id))'), 'Home primary action must continue the next unfinished lesson in the selected stage');
check(homeSource.includes('courseBookMaterials[nextLesson?.id]?.pages?.[0]'), 'Home feature area must use a real local textbook scan');
check(homeSource.includes('home-lesson-list') && homeSource.includes('completedCount} من {courseLessons.length}'), 'Home must show the selected stage lessons and a compact, accurate progress summary');
check(!homeSource.includes('daily-card') && !homeSource.includes('word-feature') && !homeSource.includes('grammar-card'), 'Home must not duplicate the challenge, word-of-day, and grammar panels');
check(appSource.includes('function LessonCard(') && appSource.includes('lesson-card-cover') && appSource.includes('material?.tracks?.length'), 'Lesson cards must include book previews and locally mapped audio metadata');
check(appSource.includes('const mobileNavItems = [') && appSource.includes("{ id: 'games', label: 'الألعاب'"), 'Mobile navigation must keep a small set of primary destinations');
check(appSource.includes('<span>المزيد</span>') && appSource.includes('aria-expanded={mobileMenuOpen}'), 'Secondary sections must remain accessible through the expandable More menu');
check(!homeSource.includes('addXp(') && !homeSource.includes('gracias'), 'Home must not award repeatable XP or show unrelated fixed-level content');
check(homeSource.includes('sentenceOfTheDay(selectedStage)') && homeSource.includes('sentence-of-day-card'), 'Home must show a daily sentence card');
check(appSource.includes('function sentenceOfTheDay(') && appSource.includes('bookActivities.stages') && appSource.includes('Date.UTC'), 'Daily sentence must rotate by local calendar day using original book content');
const flashcardsSource = appSource.slice(appSource.indexOf('function FlashcardsPage('), appSource.indexOf('function App('));
const allLevelCards = buildLevelCards(Object.entries(lessonLibrary).filter(([id]) => id.startsWith('A1-')).map(([id, lesson]) => ({ id, ...lesson })));
check(flashcardsSource.includes('const lessons = levelLessons(stage)') && flashcardsSource.includes('const levelCards = buildLevelCards(lessons)') && flashcardsSource.includes('getStudyCards(levelCards, savedWords, customCards)'), 'Review cards must use the entire selected CEFR level and merge saved/custom cards into the same deck');
check(allLevelCards.length === Object.entries(lessonLibrary).filter(([id]) => id.startsWith('A1-')).reduce((total, [, lesson]) => total + lesson.words.length, 0), 'Full-level review deck must contain vocabulary from every A1 lesson');
check(flashcardsSource.includes("current.source === 'custom' ? 'إضافة شخصية'") && flashcardsSource.includes('source === \'custom\' ? \'بطاقة أضفتها بنفسك\''), 'Personal flashcards must not be represented as book-sourced content');
check(flashcardsSource.includes('onAddCustomCard') && flashcardsSource.includes('serializeStudyDeck') && flashcardsSource.includes('onImportFile') && flashcardsSource.includes('accept=".json,application/json"'), 'Review cards must support personal additions and JSON backup export/import');
check(appSource.includes('recordActiveSeconds(current, localDayKey(), 10)') && appSource.includes('studyStats, a1CourseIndex, selectedStage, displayName') && appSource.includes('currentDailyStreak(studyStats.activeDays)') && !appSource.includes('streak: 0'), 'Active-use time, saved daily streak, and sidebar streak display must be connected to real persisted progress');
const wordsSource = appSource.slice(appSource.indexOf('function WordsPage('), appSource.indexOf('function ProgressPage('));
check(wordsSource.includes('levelLessons(stage)') && wordsSource.includes('customCards') && wordsSource.includes("source: 'custom'"), 'The vocabulary dictionary and full-level review deck must both include personal additions');
for (const [stageId, minimumCards] of [['A1.1', 60], ['A1.2', 45], ['A1.3', 45]]) {
  const flash = bookActivities.stages?.[stageId]?.flash || {};
  const cardCount = Object.values(flash).reduce((total, deck) => total + (deck.words?.length || 0) + (deck.sentences?.length || 0), 0);
  check(cardCount >= minimumCards, `${stageId}: extracted original flashcards must include words and sentences`);
}
const readerImportSource = await readFile(path.join(root, 'scripts/import-book-readers.py'), 'utf8');
check(readerImportSource.includes('#tabs,.tabs{display:none!important;}'), 'Book reader imports must hide the unit tab bars in every embedded reader');
check(readerImportSource.includes('def strip_alt_digital_from_index') && readerImportSource.includes('html = strip_alt_digital_from_index(html)'), 'Book reader imports must remove ALT | DIGITAL from all learner-facing index metadata');
const directReaderStyleSource = await readFile(path.join(root, 'src/components/direct-reader.css'), 'utf8');
check(directReaderStyleSource.includes('.direct-book-reader iframe') && directReaderStyleSource.includes('height: 100%') && appSource.includes('function installReaderReturnControl(') && appSource.includes("querySelector('.top1')"), 'Full-screen reader return button must be injected inside the book reader’s existing top toolbar');
const readerReturnSource = appSource.slice(appSource.indexOf('function installReaderReturnControl('), appSource.indexOf('function DirectOriginalBookReader('));
check(readerReturnSource.includes('toolbar.appendChild(button)') && readerReturnSource.includes('toolbar.style.position = \'relative\'') && !readerReturnSource.includes('toolbar.style.display') && !readerReturnSource.includes('toolbar.style.transition'), 'Reader return control must preserve the original toolbar visibility and show/hide transition behavior');
for (const reader of ['A1.1', 'A1.2', 'A1.3', 'A2.1', 'A2.2', 'A2.3']) {
  const readerHtml = await readFile(path.join(root, `public/materials/readers/${reader}/index.html`), 'utf8');
  check(readerHtml.includes('#tabs,.tabs{display:none!important;}'), `${reader}: unit tab bar must be hidden in the lesson reader`);
  const idxStart = readerHtml.indexOf('const IDX = ');
  const idxEnd = readerHtml.indexOf(';\n', idxStart);
  check(idxStart >= 0 && idxEnd > idxStart && !/ALT\s*\|\s*DIGITAL/i.test(readerHtml.slice(idxStart, idxEnd)), `${reader}: production labels must be absent from its table-of-contents metadata`);
}

check(appSource.includes('selectedStage, displayName') && appSource.includes("useState(initial.selectedStage || 'A1.1')"), 'Profile stage selection must persist locally');
check(!/drive\.google\.com/i.test(appSource), 'Learner-facing pages must not send students to Google Drive');
check(appSource.includes('function BookLessonMaterials(') && appSource.includes('<BookLessonMaterials lessonId={lessonId}/>'), 'Each mapped lesson must open its own original book pages and audio in-app');
check(appSource.includes('<BookListeningLibrary stage={stage} focusLessonId={focusLessonId}/>'), 'Listening page must expose only original audio mapped to the selected course stage');
check(bookAudioPlayerSource.includes('onClick={() => changeRate(value)}') && bookAudioPlayerSource.toLowerCase().includes('versión alternativa'), 'Original audio player must provide speed choices and explicit alternate-track labels');
check(!/window\.open\(|target=["']_blank/i.test(appSource), 'Course material playback must stay inside the application');
check(Object.keys(courseBookMaterials).length === 20, 'Imported book resources must map all 20 A1 and A2.1–A2.3 lessons');
check(courseBookMaterials['A1-0']?.pages[0]?.page === 10 && courseBookMaterials['A1-9']?.pages.at(-1)?.page === 139, 'A1 page ranges must follow the actual three archived course units');
check(courseBookMaterials['A2-1']?.pages[0]?.page === 10 && courseBookMaterials['A2-4']?.pages.at(-1)?.page === 65, 'A2.1 pages must follow the four units actually present in its ready-to-website archive');
check(courseBookMaterials['A2-5']?.pages[0]?.page === 66 && courseBookMaterials['A2-8']?.pages[0]?.page === 108 && courseBookMaterials['A2-8']?.pages.some(item => item.page === 206), 'A2.2 lesson materials must include units 5–8 plus their linked grammar and exercise pages');
check(courseBookMaterials['A2-9']?.pages[0]?.page === 122 && courseBookMaterials['A2-10']?.pages[0]?.page === 136 && courseBookMaterials['A2-10']?.pages.some(item => item.page === 947), 'A2.3 lesson materials must include units 9–10 plus their linked transcript pages');
check(courseBookMaterials['A2-5']?.tracks.length === 18 && courseBookMaterials['A2-10']?.tracks.length === 8, 'A2.2 and A2.3 materials must map their verified primary and alternate recordings');
const readerManifest = JSON.parse(await readFile(path.join(root, 'public/materials/readers/reader-manifest.json'), 'utf8'));
const expectedReaders = { 'A1.1': [121, 12, 64], 'A1.2': [81, 9, 48], 'A1.3': [79, 11, 48], 'A2.1': [56, 15, 0], 'A2.2': [114, 46, 0], 'A2.3': [62, 12, 0] };
for (const [course, [pageCount, audioTracks, quizQuestions]] of Object.entries(expectedReaders)) {
  const reader = readerManifest[course];
  check(Boolean(reader), `${course}: original in-app reader must be present`);
  check(reader.pageCount === pageCount && reader.pageNumbers.length === pageCount, `${course}: reader scan count must match the locally installed pages`);
  check(reader.audioTracks === audioTracks && reader.interactiveQuizQuestions === quizQuestions, `${course}: preserved reader activity metadata must match the inspected source`);
  check(existsSync(path.join(root, 'public', reader.url)), `${course}: in-app reader route must be a real file`);
  check(reader.pageNumbers.every((page) => {
    const asset = reader.pageAssets?.[String(page)] || `p${String(page).padStart(3, '0')}.webp`;
    return existsSync(path.join(root, 'public/materials/books', course, 'pages', asset));
  }), `${course}: every reader page must resolve to its original local scan`);
  if (course.startsWith('A1.')) {
    check(Array.isArray(reader.missingIndexedTranscriptPages), `${course}: manifest must disclose unavailable indexed transcript scans`);
    check(reader.pageNumbers.every(page => !reader.missingIndexedTranscriptPages.includes(page)), `${course}: unavailable transcript scans must not be exposed as working pages`);
    const transcriptPages = reader.pageNumbers.filter(page => page >= 1001 && page <= 1032);
    check(transcriptPages.every(page => reader.pageAssets[String(page)]?.startsWith('t')), `${course}: transcript page IDs must map to the source transcript image filenames`);
  }
  const readerHtml = await readFile(path.join(root, 'public', reader.url), 'utf8');
  check(readerHtml.includes('كل الإجابات') && readerHtml.includes('فهرس الوحدة'), `${course}: original answer controls and unit index must remain in the reader`);
  check(!/youtube\.com|youtu\.be|drive\.google/i.test(readerHtml), `${course}: reader must not send the learner to external video or Drive pages`);
  if (course.startsWith('A1.')) check(!readerHtml.includes('src="pages/'), `${course}: static and fallback page templates must use local optimized scans`);
  const readerStyles = course.startsWith('A1.') ? await readFile(path.join(root, 'public/materials/readers', course, 'tabs_style.css'), 'utf8') : readerHtml;
  check(readerStyles.includes('#editBtn,#openAdmin,#adminPanel,#editTray{display:none!important;}'), `${course}: teacher editing and admin controls must stay hidden from learners`);
  const inlineScripts = [...readerHtml.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
  for (const [, attributes, code] of inlineScripts) {
    if (/\bsrc=/i.test(attributes) || !code.trim()) continue;
    const syntax = spawnSync(process.execPath, ['--check', '-'], { input: code, encoding: 'utf8' });
    check(syntax.status === 0, `${course}: embedded reader script must parse (${syntax.stderr.trim()})`);
  }
  if (course.startsWith('A1.')) {
    for (const filename of ['tabs_data.js', 'tabs_engine.js']) {
      const code = await readFile(path.join(root, 'public/materials/readers', course, filename), 'utf8');
      const syntax = spawnSync(process.execPath, ['--check', '-'], { input: code, encoding: 'utf8' });
      check(syntax.status === 0, `${course}: ${filename} must parse (${syntax.stderr.trim()})`);
    }
  }
}
check(appSource.includes('function OriginalBookReader(') && appSource.includes('sandbox="allow-scripts allow-same-origin"'), 'Original reader must stay sandboxed and embedded inside the lesson dialog');
check(appSource.includes('function PathPage(') && appSource.includes('const sequence = [') && appSource.includes('island-steps'), 'Learning path must render lesson-by-lesson islands with their own ordered activity sequence');
const islandSteps = ['lesson', 'grammar', 'listening', 'games', 'speaking', 'quiz', 'exam'];
const islandDefinition = appSource.slice(appSource.indexOf('const sequence = ['), appSource.indexOf('];', appSource.indexOf('const sequence = [')));
check(islandSteps.every((step, index) => islandDefinition.indexOf(`id: '${step}'`) >= 0 && (index === 0 || islandDefinition.indexOf(`id: '${step}'`) > islandDefinition.indexOf(`id: '${islandSteps[index - 1]}'`))), 'Every island must follow lesson → grammar → listening → games → speaking → quiz → exam order');
check(appSource.includes('function originalReaderForLesson(') && appSource.includes('siteAsset(`/materials/readers/${course}/index.html?unit=') && appSource.includes('&v=${encodeURIComponent(siteBuildId)}#p${firstPage}'), 'Each lesson must open the current cache-busted reader file, restricted to its unit and under the project-site base');
check(appSource.includes('readerUnitsForLesson') && appSource.includes('encodeURIComponent(units.join(','))'), 'A lesson reader URL must include only the mapped unit key(s)');
check(appSource.includes('courseBookMaterials as sourceCourseBookMaterials') && appSource.includes('src: siteAsset(page.src)') && appSource.includes('src: siteAsset(track.src)') && appSource.includes('siteImage(page.src)') && appSource.includes('siteImage(nextPage.src)') && appSource.includes('siteImage(material.pages[0].src)') && appSource.includes('siteImage(art.image)'), 'Textbook scans and generated grammar art must honor the project-site base path and use versioned image URLs');
const viteConfigSource = await readFile(path.join(root, 'vite.config.js'), 'utf8');
const pagesWorkflowSource = await readFile(path.join(root, '.github/workflows/deploy-pages.yml'), 'utf8');
check(viteConfigSource.includes("process.env.GITHUB_ACTIONS === 'true' ? '/Demo/' : '/'") && viteConfigSource.includes('__APP_BUILD_ID__') && viteConfigSource.includes('process.env.GITHUB_SHA?.slice(0, 8)'), 'GitHub Actions build must use the /Demo/ project base and inject a per-commit asset cache key');
check(pagesWorkflowSource.includes('actions/upload-pages-artifact@v3') && pagesWorkflowSource.includes('actions/deploy-pages@v4') && pagesWorkflowSource.includes('path: dist') && pagesWorkflowSource.includes('npm run pages:fix-assets') && pagesWorkflowSource.includes('pages: write'), 'GitHub Pages must rebase bundled reader media and publish the built Vite dist artifact through Actions');
check(appSource.includes("index >= 5 && index <= 8 ? 'A2.2'") && appSource.includes("index >= 9 && index <= 10 ? 'A2.3'"), 'A2 lessons 5–10 must open the restored A2.2 and A2.3 in-app readers');
const importerSource = await readFile(path.join(root, 'scripts/import-book-readers.py'), 'utf8');
check(importerSource.includes('def add_lesson_unit_filter') && importerSource.includes('UNITS.filter(unit => __lessonUnitKeys.has(unit.k))'), 'Reader import must preserve unit-only filtering in future imports');
for (const stage of Object.keys(expectedReaders)) { const html = await readFile(path.join(root, `public/materials/readers/${stage}/index.html`), 'utf8'); check(html.includes('__lessonUnitKeys') && html.includes('PAGES.splice'), `${stage}: reader must filter page navigation to one lesson when a unit is requested`); }

const grammarDetails = await import('../src/data/grammarDetails.js');
const sentenceBanks = await import('../src/data/sentences.js');
for (const lessonId of Object.keys(lessonLibrary)) {
  check(Boolean(grammarGuides.grammarGuides[lessonId]?.explanation), `${lessonId}: detailed grammar guide must exist`);
  const grammarPractice = grammarGuides.grammarGuides[lessonId]?.practice || '';
  if (grammarPractice.includes('___')) check(/\[\[[^\]]*___[^\]]*\]\]/u.test(grammarPractice), `${lessonId}: the complete Spanish sentence around a fill-in blank must be direction-isolated`);
  check(grammarDetails.grammarDetails[lessonId]?.length >= 3, `${lessonId}: the grammar guide must include at least three lesson-specific subtopics`);
  const story = lessonStories[lessonId];
  check(story?.title && story.sentences?.length >= 5, `${lessonId}: a complete, lesson-specific speaking story must have at least five sentences`);
  check(story.sentences.every(sentence => sentence.es?.trim() && /[\u0600-\u06ff]/u.test(sentence.ar || '')), `${lessonId}: every Spanish story sentence must have its corresponding Arabic line`);
  check(sentenceBanks.lessonSentenceBanks[lessonId]?.length >= 3, `${lessonId}: independent sentence game bank must contain multiple prompts`);
  const matchCandidates = [...lessonLibrary[lessonId].words, ...(grammarDetails.grammarDetails[lessonId] || []).map(topic => ({ es: topic.es, ar: topic.ar })), ...(grammarGuides.grammarGuides[lessonId]?.examples || []).map(([es, ar]) => ({ es, ar }))];
  check(new Set(matchCandidates.filter(item => item.es && item.ar).map(item => `${item.es} :: ${item.ar}`)).size >= 7, `${lessonId}: vocabulary matching needs a substantial lesson-specific pair bank`);
  const orderBank = [lessonLibrary[lessonId].example, ...(sentenceBanks.lessonSentenceBanks[lessonId] || []), ...story.sentences.map(sentence => sentence.es)];
  check(new Set(orderBank.filter(Boolean)).size >= 8, `${lessonId}: sentence-building needs enough distinct phrases for varied rounds`);
  check(lessonLibrary[lessonId].words.length + 1 + (grammarGuides.grammarGuides[lessonId]?.examples?.length || 0) + story.sentences.length >= 10, `${lessonId}: quiz bank must combine vocabulary, grammar, lesson, and story questions`);
}

const materials = [
  { id: 'A1.1', ids: ['A1-0', 'A1-1', 'A1-2', 'A1-3'] },
  { id: 'A1.2', ids: ['A1-4', 'A1-5', 'A1-6'] },
  { id: 'A1.3', ids: ['A1-7', 'A1-8', 'A1-9'] },
  { id: 'A2.1', ids: ['A2-1', 'A2-2', 'A2-3', 'A2-4'] },
  { id: 'A2.2', ids: ['A2-5', 'A2-6', 'A2-7', 'A2-8'] },
  { id: 'A2.3', ids: ['A2-9', 'A2-10'] },
];
for (const material of materials) {
  const file = path.join(root, 'public/materials', material.id, 'activity-data.json');
  const data = JSON.parse(await readFile(file, 'utf8'));
  check(data.material === material.id, `${material.id}: material identifier must match folder`);
  check(data.itemCount === material.ids.length, `${material.id}: itemCount must match generated activities`);
  check(JSON.stringify(data.activities.map((activity) => activity.id)) === JSON.stringify(material.ids), `${material.id}: examples must follow the local course map`);
  check(data.activities.every((activity) => activity.translationArabic === lessonLibrary[activity.id].translation.trim()), `${material.id}: Arabic material text must remain sourced from local lessons`);
  check(data.activities.every((activity) => !/(?:\b(?:actividad|unidad|unit|activity)\b|النشاط|الوحدة)/iu.test(activity.translationArabic)), `${material.id}: Arabic text must not contain activity/unit labels`);
}

const translations = JSON.parse(await readFile(path.join(root, 'scripts/listening-translations.json'), 'utf8'));
check(translations.source === 'src/data/lessons.js', 'Translation export must declare the local project source');
check(translations.itemCount === items.length, 'Translation export count must match local examples');
check(translations.items.every((item) => item.arabic === lessonLibrary[item.id].translation.trim()), 'Translation export must preserve full local Arabic examples');
check(!JSON.stringify(translations).includes('drive.google.com'), 'Translation export must not include Drive transcript content or links');

const extraction = spawnSync(process.execPath, ['scripts/extract-course-assets.mjs', '--check'], { cwd: root, encoding: 'utf8' });
check(extraction.status === 0, `Generated files must be current. ${extraction.stdout}${extraction.stderr}`);

const bookCheck = spawnSync(process.execPath, ['scripts/book-materials-check.mjs'], { cwd: root, encoding: 'utf8' });
check(bookCheck.status === 0, `Imported textbook files must exist and match their declared formats. ${bookCheck.stdout}${bookCheck.stderr}`);
console.log(bookCheck.stdout.trim());
console.log(`Quality checks passed: ${checks} assertions across ${items.length} local examples and ${materials.length} material files.`);
console.log('Note: this validates currently available local lesson examples; it does not claim recovery of the historical 56-recording / 861-row archive.');
