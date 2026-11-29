#!/usr/bin/env node
import assert from 'node:assert/strict';
import { lessonLibrary } from '../../src/data/lessons.js';
import { buildLevelCards, createCustomCard, getStudyCards, mergeStudyData, parseStudyDeck, serializeStudyDeck } from '../../src/data/studyDeck.js';
import { achievementProgress, currentDailyStreak, DAILY_STREAK_SECONDS, formatStudyDuration, localDayKey, normalizeStudyStats, recordActiveSeconds } from '../../src/data/progressUtils.js';

let checks = 0;
const check = (condition, message) => { checks += 1; assert.ok(condition, message); };
const lessons = Object.entries(lessonLibrary).map(([id, lesson]) => ({ id, ...lesson }));
const a1Lessons = lessons.filter(lesson => lesson.id.startsWith('A1-'));
const a2Lessons = lessons.filter(lesson => lesson.id.startsWith('A2-'));
const a1Cards = buildLevelCards(a1Lessons);
const a2Cards = buildLevelCards(a2Lessons);
check(a1Lessons.length > 1 && a1Cards.length === a1Lessons.reduce((sum, lesson) => sum + lesson.words.length, 0), 'A1 cards must include vocabulary from every lesson, not one selected lesson');
check(a2Lessons.length > 1 && a2Cards.length === a2Lessons.reduce((sum, lesson) => sum + lesson.words.length, 0), 'A2 cards must include vocabulary from every lesson');
check(new Set(a1Cards.map(card => card.spanish.toLocaleLowerCase())).size === a1Cards.length, 'Built-in level cards should be deduplicated by Spanish headword');
check(a1Cards.every(card => card.source === 'book' && card.lessonId && card.lessonTitle), 'Built-in cards must retain their lesson provenance');

const custom = createCustomCard({ spanish: 'tener ganas de', arabic: 'عنده رغبة في', example: 'Tengo ganas de estudiar.', exampleTranslation: 'نفسي أذاكر.' }, 42);
check(custom.id === 'custom-42' && custom.source === 'custom' && custom.lessonId === null, 'User-added entries must be clearly attributed as personal, never as book content');
assert.throws(() => createCustomCard({ spanish: 'hola', arabic: '' }), /اكتب الكلمة/u, 'Invalid personal cards should be rejected');
const deck = getStudyCards(a1Cards, ['hola', 'No entiendo'], [custom]);
check(deck.length === a1Cards.length + 1, 'The full level deck should include personal cards without dropping level words');
check(deck.find(card => card.spanish === custom.spanish)?.source === 'custom', 'Personal card source should stay personal in the review deck');
check(deck.find(card => card.spanish === 'No entiendo')?.saved, 'Saved words must map back to the corresponding full-level review card');
check(deck.find(card => card.spanish === '¿Cómo se dice…?')?.lessonId === 'A1-0', 'Built-in cards must preserve their originating lesson link');

const merged = mergeStudyData(['hola', custom.spanish], [custom], { savedWords: ['HOLA', 'buenas'], customCards: [{ spanish: 'buenas', arabic: 'أهلًا', example: 'Buenos días.' }] });
check(merged.savedWords.length === 3, 'Import must merge saved words without case-insensitive duplicates');
check(merged.customCards.length === 2 && merged.customCards.every(card => card.source === 'custom'), 'Import must preserve user-added cards and avoid assigning them book provenance');
const exportText = serializeStudyDeck({ savedWords: merged.savedWords, customCards: merged.customCards, cards: deck });
const exportJson = JSON.parse(exportText);
check(exportJson.schema === 'amigo-study-deck' && exportJson.cards.length === deck.length, 'Export must contain a versioned full deck snapshot');
const imported = parseStudyDeck(exportText);
check(imported.savedWords.length === 3 && imported.customCards.length === 2, 'Re-import must retain the word-to-card relationships');
check(imported.customCards.find(card => card.spanish === 'tener ganas de')?.example === 'Tengo ganas de estudiar.', 'Re-import must retain personal card examples and translation fields');
assert.throws(() => parseStudyDeck('{broken json'), /JSON صالح/u, 'Malformed JSON should fail with a clear Arabic message');
assert.throws(() => parseStudyDeck({ schema: 'other-app', savedWords: [] }), /نسخة احتياطية/u, 'Foreign backups should not be silently imported');

const today = '2026-11-16';
const yesterday = '2026-11-15';
let stats = normalizeStudyStats({ totalSeconds: -50, dailySeconds: { [today]: '55', 'invalid': 20 }, activeDays: [] });
check(stats.totalSeconds === 55 && stats.dailySeconds[today] === 55, 'Study time normalization must discard malformed days and negative totals');
stats = recordActiveSeconds(stats, today, 10);
check(stats.dailySeconds[today] === 65 && stats.activeDays.includes(today), 'An active day must be counted after reaching one full minute');
check(currentDailyStreak([today, yesterday], today) === 2, 'Daily streak must count consecutive local calendar days');
check(currentDailyStreak([yesterday], today) === 1 && currentDailyStreak([], today) === 0, 'Streak may continue from yesterday but must break after a missed day');
check(DAILY_STREAK_SECONDS === 60 && formatStudyDuration(65) === '1 دقيقة' && formatStudyDuration(3600) === '1 ساعة', 'Study time labels and daily threshold must be human-readable');
check(localDayKey(new Date(2026, 10, 16, 12)) === today, 'Day keys must use the local calendar date');
const achievements = achievementProgress({ xp: 100, doneLessons: 5, savedCount: 10, totalSeconds: 1800, activeDays: 14, streak: 7 });
check(achievements.length >= 10 && achievements.every(item => item.percent >= 0 && item.percent <= 100), 'Expanded achievement progress must return bounded, measurable goals');
check(achievements.filter(item => item.earned).length >= 8, 'Lesson, saved-card, time, streak, activity-day, and XP achievements should unlock from their respective metrics');
console.log(`Study deck and progress checks passed · ${checks} assertions`);
