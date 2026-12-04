import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronDown,
  CircleHelp, Eye, EyeOff, Lightbulb, LockKeyhole, RotateCcw,
} from 'lucide-react';
import { bookPracticeA11 } from '../data/bookPracticeA11.js';
import { bookPracticeAudioTranscripts } from '../data/bookPracticeAudioTranscripts.js';
import {
  bookPracticeInteractions, bookPracticePages, scoreWorkbookPage, workbookAnswerKey,
} from '../data/bookPracticeInteractions.js';
import { siteAsset, siteImage } from '../data/siteAssets.js';
import BookAudioPlayer from './BookAudioPlayer.jsx';
import './book-practice.css';

const workbookUnits = [
  { number: 0, title: 'En el aula', summary: 'عبارات الفصل والتحيات', status: 'قريبًا' },
  { number: 1, title: 'Nosotros y nosotras', summary: 'التعارف، الجنسيات، المهن والأرقام', status: 'متاحة', available: true, pages: '141–147' },
  { number: 2, title: 'Quiero aprender español', summary: 'اللغات وطرق تعلّم الإسبانية', status: 'متاحة', available: true, pages: '148–154' },
  { number: 3, title: '¿Dónde está Santiago?', summary: 'الأماكن والبلدان والطقس', status: 'متاحة', available: true, pages: '155–161' },
];

const workbookProgressStorageKey = 'hola-book-practice-progress-v1';
const availableWorkbookUnits = new Set(workbookUnits.filter(unit => unit.available).map(unit => unit.number));

function isRecord(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function readWorkbookProgress() {
  const emptyProgress = { selectedUnit: null, selectedExerciseNumber: null, answers: {}, exerciseResults: {}, shownSolutions: [], reviewed: [], hasSavedProgress: false };
  if (typeof window === 'undefined') return emptyProgress;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(workbookProgressStorageKey) || 'null');
    if (!isRecord(parsed) || parsed.version !== 1) return emptyProgress;
    const selectedUnit = availableWorkbookUnits.has(parsed.selectedUnit) ? parsed.selectedUnit : null;
    const selectedExerciseNumber = selectedUnit && bookPracticeA11.some(item => item.number === parsed.selectedExerciseNumber && item.unitNumber === selectedUnit)
      ? parsed.selectedExerciseNumber
      : null;
    const exerciseResults = isRecord(parsed.exerciseResults)
      ? Object.fromEntries(Object.entries(parsed.exerciseResults).filter(([number, result]) => bookPracticeA11.some(item => item.number === Number(number)) && isRecord(result)))
      : {};
    const validNumbers = new Set(bookPracticeA11.map(item => item.number));
    return {
      selectedUnit,
      selectedExerciseNumber,
      answers: isRecord(parsed.answers) ? parsed.answers : {},
      exerciseResults,
      shownSolutions: Array.isArray(parsed.shownSolutions) ? parsed.shownSolutions.filter(number => validNumbers.has(number)) : [],
      reviewed: Array.isArray(parsed.reviewed) ? parsed.reviewed.filter(number => validNumbers.has(number)) : [],
      hasSavedProgress: true,
    };
  } catch {
    return emptyProgress;
  }
}

const arabicActivityHelp = {
  1: 'اكتب كلمة إسبانية تبدأ بالحرف نفسه؛ أي كلمة صحيحة تُقبل، مش لازم تحفظ أمثلة الحل.',
  2: 'اختار هل التعبير تحية SALUDAR أو وداع DESPEDIRSE.',
  3: 'اختار مكان عمل مناسبًا لكل مهنة. أكثر من اختيار ممكن لبعض المهن.',
  4: 'اختار Él أو Ella. الاسم والعمر وحدهما لا يكفيان لتحديد جنس المتكلم.',
  5: 'اكتب خمس جمل عن أشخاص تعرفهم، مع المهنة ومكان العمل.',
  6: 'كمّل حوار الفندق باسم وجنسية ومهنة؛ استخدم بياناتك أو بيانات خيالية.',
  7: 'وصّل كل سؤال برقم الإجابة المناسبة من القائمة.',
  8: 'جاوب عن الأسئلة السبعة ببياناتك أنت.',
  9: 'اكتب الكلمات الناقصة لتكوين سؤال مناسب للإجابة المعطاة.',
  10: 'اسمع التسجيل واكتب المقطع الناقص، أو اكتب الكلمة كاملة.',
  11: 'اسمع الكلمات وكرّرها، ويمكنك تسجيل صوتك بهاتفك إن أحببت؛ صفحة الويب لا تسجّل صوتك.',
  12: 'حل العملية الحسابية واكتب الناتج؛ اقبل الرقم أو اسمه بالإسباني.',
  13: 'أكمل كل متتالية بثلاثة أعداد إضافية بالترتيب.',
  14: 'اسمع التسجيل واختار الرقم الذي تسمعه من كل زوج.',
  15: 'وصّل كل صورة بالمهنة المناسبة.',
  16: 'صنّف كل كلمة حسب كونها مهنة أو جنسية، وصيغتها للمذكر أو المؤنث.',
  17: 'أكمل تصريف الأفعال ser وtener وllamarse في الخانات الفارغة.',
  18: 'اختار صيغة الفعل المناسبة لإكمال الجمل.',
  19: 'اقرأ بطاقة الهوية واستنتج الاسم والجنسية وتاريخ الميلاد والجنس.',
  20: 'أجب عن أسئلة بطاقة الهوية. العمر يعتمد على السنة التي تحسب منها.',
  21: 'حوّل إجابات Oliver إلى أسئلة: مرة بصيغة tú ومرة بصيغة usted.',
  22: 'اختار العبارة التي تكمل كل جملة. انتبه إلى حرف الجر وأداة التنكير.',
  23: 'اكتب كلمتين على الأقل ترتبطان بكل كلمة.',
  24: 'ابحث عن أصحاب الأسماء واكتب مهنتهم وجنسيتهم.',
  25: 'قدّم ثلاثة أشخاص مهمين لك بالاسم والعمر والجنسية والمهنة.',
  26: 'اختار فعلين يرتبطان بكل أيقونة.',
  27: 'اختار عشر كلمات أو تعبيرات من الوحدة وترجمها إلى لغتك.',
  28: 'صنّف كلماتك حسب تشابهها مع العربية أو اختلافها أو شبهها بلغة أخرى تعرفها.',
};

function isSpanishText(text) {
  return /^[\p{Script=Latin}\d¿¡]/u.test(String(text).trim());
}

function filled(value) {
  return Array.isArray(value) ? value.length > 0 : typeof value === 'boolean' ? value : String(value ?? '').trim().length > 0;
}

function allFields(config) {
  return (config?.fields || []).flatMap(field => field.type === 'pair' ? field.parts : [field]);
}

function safeId(value) {
  return String(value).replace(/[^\p{L}\p{N}_-]/gu, '-');
}

function expectedLabel(field) {
  if (field.expectedLabel) return field.expectedLabel;
  if (field.validator === 'starts-with') return `كلمة تبدأ بحرف ${field.expected}`;
  if (field.validator === 'age-from-date') return `50 سنة في سنة الكتاب 2014، أو العمر الحالي حسب سنة الحساب`;
  const accepted = field.accepted || [];
  const labels = accepted.map(value => field.options?.find(option => option.value === value)?.label || value);
  return labels.join(' / ');
}

function modelAnswerFor(field) {
  if (field.modelAnswer) return String(field.modelAnswer);
  return (field.accepted || []).map(value => {
    const option = field.options?.find(candidate => candidate.value === value);
    if (!option) return value;
    const label = option.label;
    if (!isSpanishText(label)) return label;
    const parts = label.split(' · ');
    return /^\d+$/u.test(parts[0]) ? parts.slice(1).join(' · ') : parts[0];
  }).join(' / ');
}

// Keep embedded Spanish as complete LTR runs; isolate list separators before RTL layout can reorder the words.
const latinRunPattern = /[\p{Script=Latin}\d]+(?:[ \t]+[\p{Script=Latin}\d]+)*(?:(?:[ \t]*[.,;:!?·،؛/–—-]+[ \t]*|[ \t]+و[ \t]*)[\p{Script=Latin}\d]+(?:[ \t]+[\p{Script=Latin}\d]+)*)*(?:[.,;:!?]+)?/gu;
const arabicRunPattern = /[\p{Script=Arabic}\p{M}٠-٩]+(?:[ \t]+[\p{Script=Arabic}\p{M}٠-٩]+)*(?:[.,;:!?·،؛/–—-]+[ \t]*[\p{Script=Arabic}\p{M}٠-٩]+(?:[ \t]+[\p{Script=Arabic}\p{M}٠-٩]+)*)*(?:[.,;:!?]+)?/gu;

function normalizeInlineSpanishLists(text) {
  return String(text ?? '').replace(/(?<=[\p{Script=Latin}\d])[ \t]+و[ \t]*(?=[\p{Script=Latin}\d])/gu, ' · ');
}

function ArabicCopy({ text }) {
  const value = normalizeInlineSpanishLists(text);
  if (isSpanishText(value)) return <bdi lang="es" dir="ltr">{value}</bdi>;
  const parts = [];
  let cursor = 0;
  for (const match of value.matchAll(latinRunPattern)) {
    const index = match.index ?? 0;
    if (index > cursor) parts.push(value.slice(cursor, index));
    parts.push(<bdi key={`${index}-${match[0]}`} lang="es" dir="ltr">{match[0]}</bdi>);
    cursor = index + match[0].length;
  }
  if (cursor < value.length) parts.push(value.slice(cursor));
  return <>{parts}</>;
}

function BilingualCopy({ text }) {
  const value = normalizeInlineSpanishLists(text);
  const runs = [];
  for (const match of value.matchAll(latinRunPattern)) runs.push({ start: match.index ?? 0, end: (match.index ?? 0) + match[0].length, dir: 'ltr', lang: 'es', text: match[0] });
  for (const match of value.matchAll(arabicRunPattern)) runs.push({ start: match.index ?? 0, end: (match.index ?? 0) + match[0].length, dir: 'rtl', lang: 'ar', text: match[0] });
  runs.sort((left, right) => left.start - right.start);
  if (!runs.length) return value;

  const segments = [];
  let cursor = 0;
  for (const run of runs) {
    if (run.start < cursor) continue;
    const gap = value.slice(cursor, run.start);
    if (segments.length) segments[segments.length - 1].text += gap;
    else run.text = gap + run.text;
    segments.push(run);
    cursor = run.end;
  }
  if (cursor < value.length) segments[segments.length - 1].text += value.slice(cursor);
  return <>{segments.map((segment, index) => <bdi key={`${segment.dir}-${index}`} lang={segment.lang} dir={segment.dir}>{segment.text}</bdi>)}</>;
}

function ModelFeedback({ answer, inline = false }) {
  const className = inline ? 'workbook-inline-feedback workbook-model-feedback' : 'workbook-field-feedback workbook-model-feedback';
  const segments = String(answer).split(/\s*(?:;|·|\n)\s*/u).map(segment => segment.trim()).filter(Boolean);
  const parsed = segments.map(text => {
    const equalsIndex = text.indexOf('=');
    const spanish = equalsIndex > 0 ? text.slice(0, equalsIndex).trim() : '';
    const arabic = equalsIndex > 0 ? text.slice(equalsIndex + 1).trim() : '';
    return { text, spanish, arabic, bilingualPair: Boolean(spanish && arabic && isSpanishText(spanish) && /[\u0600-\u06ff]/u.test(arabic)) };
  });
  const pairs = parsed.filter(segment => segment.bilingualPair);
  const notes = parsed.filter(segment => !segment.bilingualPair);
  return <small className={className} lang="ar" dir="rtl">
    <b className="workbook-model-label">الإجابة النموذجية:</b>
    {pairs.length >= 2 ? <span className="workbook-model-content">
      <span className="workbook-model-pair-list" role="table" aria-label="ترجمات إسبانية وعربية">
        <span className="workbook-model-pair-heading" role="row"><bdi lang="es" dir="ltr" role="columnheader">ESPAÑOL</bdi><bdi lang="ar" dir="rtl" role="columnheader">المعنى بالعربي</bdi></span>
        {pairs.map((pair, index) => <span className="workbook-model-pair" role="row" key={`${index}-${pair.spanish}`}><bdi lang="es" dir="ltr" role="cell">{pair.spanish}</bdi><bdi lang="ar" dir="rtl" role="cell">{pair.arabic}</bdi></span>)}
      </span>
      {notes.map((note, index) => <span className="workbook-model-note" key={`${index}-${note.text}`}><BilingualCopy text={note.text}/></span>)}
    </span> : segments.length > 1 ? <span className="workbook-model-content">
      {parsed.map((segment, index) => {
        const spanishOnly = isSpanishText(segment.text) && !/[\u0600-\u06ff]/u.test(segment.text);
        return <span className={`workbook-model-line${spanishOnly ? ' is-spanish-answer' : ''}`} lang={spanishOnly ? 'es' : 'ar'} dir={spanishOnly ? 'ltr' : 'rtl'} key={`${index}-${segment.text}`}><BilingualCopy text={segment.text}/></span>;
      })}
    </span> : <span className={`workbook-model-copy${isSpanishText(answer) && !/[\u0600-\u06ff]/u.test(answer) ? ' is-spanish-answer' : ''}`} lang={isSpanishText(answer) && !/[\u0600-\u06ff]/u.test(answer) ? 'es' : 'ar'} dir={isSpanishText(answer) && !/[\u0600-\u06ff]/u.test(answer) ? 'ltr' : 'rtl'}><BilingualCopy text={answer}/></span>}
  </small>;
}

function WorkbookField({ activityNumber, field, answers, fieldResult, onChange, inline = false, showModelAnswer = false }) {
  const key = workbookAnswerKey(activityNumber, field.id);
  const id = `workbook-field-${safeId(key)}`;
  const feedbackId = `${id}-feedback`;
  const value = answers[key] ?? (field.type === 'checkbox' ? false : '');
  const outcome = fieldResult?.[key];
  const modelAnswer = modelAnswerFor(field);
  const revealInPlace = showModelAnswer && Boolean(modelAnswer) && !field.manual && !field.hideInlineModel && field.type !== 'radio' && field.type !== 'checkbox';
  const modelOption = field.options?.find(option => option.value === field.accepted?.[0]) || field.options?.find(option => option.label === modelAnswer);
  const selectValue = revealInPlace && field.type === 'select' ? modelOption?.value ?? field.accepted?.[0] ?? '' : value;
  const selectedOption = field.options?.find(option => option.value === selectValue);
  const selectDirection = selectedOption && isSpanishText(selectedOption.label) ? 'ltr' : 'rtl';
  const invalid = outcome === 'incorrect' || outcome === 'unanswered';
  const resultClass = outcome && !showModelAnswer ? ` is-${outcome}` : '';
  const inlineControlRef = useRef(null);
  const inlineControlSize = useRef(null);
  useLayoutEffect(() => {
    if (!inline || showModelAnswer || !inlineControlRef.current || !['select', 'text'].includes(field.type)) return;
    const rect = inlineControlRef.current.getBoundingClientRect();
    if (rect.width && rect.height) inlineControlSize.current = { width: rect.width, height: rect.height };
  }, [field.type, inline, showModelAnswer, value]);
  const stableInlineStyle = inline && (revealInPlace || Boolean(outcome)) && inlineControlSize.current
    ? { width: `${inlineControlSize.current.width}px`, height: `${inlineControlSize.current.height}px` }
    : undefined;
  const common = {
    id,
    ref: ['select', 'text'].includes(field.type) ? inlineControlRef : undefined,
    'aria-label': revealInPlace ? `الإجابة النموذجية: ${field.prompt}` : field.prompt,
    'aria-invalid': invalid && !showModelAnswer ? 'true' : undefined,
    'aria-describedby': invalid && !showModelAnswer ? feedbackId : undefined,
    onChange: event => onChange(activityNumber, field.id, field.type === 'checkbox' ? event.target.checked : event.target.value),
  };

  const imageKind = field.image?.kind || 'photo';
  const fieldImage = field.image ? <img className={`workbook-field-image workbook-field-image-${imageKind}`} src={siteImage(siteAsset(field.image.src))} alt={field.image.alt} loading="lazy"/> : null;

  let input;
  if (field.type === 'select') {
    input = <select {...common} className={`workbook-select${revealInPlace ? ' is-model-revealed' : ''}`} value={selectValue} disabled={revealInPlace} dir={selectDirection} style={{ direction: selectDirection, textAlign: selectDirection === 'ltr' ? 'left' : 'right', ...stableInlineStyle }}>
      <option value="" dir="rtl">اختر إجابتك…</option>
      {field.options.map(option => <option key={option.value} value={option.value} lang={isSpanishText(option.label) ? 'es' : undefined} dir={isSpanishText(option.label) ? 'ltr' : 'rtl'}>{option.label}</option>)}
    </select>;
  } else if (field.type === 'radio') {
    input = <fieldset className="workbook-radio-group" aria-label={field.prompt}>
      <legend className="sr-only">{field.prompt}</legend>
      {field.options.map(option => {
        const isModelAnswer = Boolean(showModelAnswer && field.accepted?.includes(option.value));
        return <label className={`workbook-radio-option${value === option.value ? ' chosen' : ''}${isModelAnswer ? ' model-answer' : ''}`} key={option.value}>
        <input type="radio" name={id} value={option.value} checked={value === option.value} onChange={event => onChange(activityNumber, field.id, event.target.value)} aria-invalid={invalid ? 'true' : undefined}/>
        <span lang={isSpanishText(option.label) ? 'es' : undefined} dir={isSpanishText(option.label) ? 'ltr' : 'auto'}>{option.label}</span>
        </label>;
      })}
    </fieldset>;
  } else if (field.type === 'checkbox') {
    input = <label className={`workbook-check-option${value ? ' checked' : ''}`} htmlFor={id}>
      <input {...common} type="checkbox" checked={Boolean(value)}/>
      <span lang={isSpanishText(field.prompt) ? 'es' : 'ar'} dir={isSpanishText(field.prompt) ? 'ltr' : 'rtl'}>{isSpanishText(field.prompt) ? field.prompt : <ArabicCopy text={field.prompt}/>}</span>
    </label>;
  } else if (field.type === 'textarea') {
    input = <textarea {...common} className="workbook-textarea" value={value} rows={field.rows || 2} placeholder={field.placeholder || 'اكتب إجابتك…'} dir="auto"/>;
  } else {
    input = <input {...common} className={`workbook-text-input${inline ? ' workbook-inline-input' : ''}${revealInPlace ? ' is-model-revealed' : ''}`} type="text" value={revealInPlace ? modelAnswer : value} placeholder={field.placeholder || (inline ? '…' : 'اكتب إجابتك…')} autoComplete="off" disabled={revealInPlace} dir={revealInPlace ? (isSpanishText(modelAnswer) ? 'ltr' : 'rtl') : 'auto'} style={stableInlineStyle}/>;
  }

  const displayedAnswer = input;
  const hiddenFeedback = invalid && <span className="sr-only" id={feedbackId}>{outcome === 'unanswered' ? 'لسه ما كتبتش إجابة.' : <>الإجابة المقبولة: <bdi lang="es" dir="ltr">{expectedLabel(field)}</bdi></>}</span>;

  if (inline) return <span className={`workbook-inline-field${resultClass}`} data-result={outcome || undefined}>
    {displayedAnswer}
    {!revealInPlace && field.suffix && <span className="workbook-inline-suffix" lang="es" dir="ltr">{field.suffix}</span>}
    {showModelAnswer && modelAnswer && field.manual && <ModelFeedback answer={modelAnswer} inline/>}
    {hiddenFeedback}
  </span>;

  return <div className={`workbook-field${resultClass}`} data-result={outcome || undefined}>
    {field.type !== 'checkbox' && <div className={`workbook-field-prompt${field.image ? ` has-image is-${imageKind}` : ''}`}>
      {fieldImage}
      <label className={`workbook-field-label${isSpanishText(field.prompt) ? ' spanish-field-label' : ''}`} htmlFor={field.type === 'radio' || revealInPlace ? undefined : id} lang={isSpanishText(field.prompt) ? 'es' : 'ar'} dir={isSpanishText(field.prompt) ? 'ltr' : 'rtl'}>{isSpanishText(field.prompt) ? field.prompt : <ArabicCopy text={field.prompt}/>}</label>
    </div>}
    {displayedAnswer}
    {showModelAnswer && modelAnswer && (field.manual || field.type === 'checkbox') && <ModelFeedback answer={modelAnswer}/>}
    {hiddenFeedback}
  </div>;
}

function ExerciseStimulus({ item }) {
  const contentLines = Array.isArray(item.content) ? item.content : item.content ? [item.content] : [];
  return <div className="book-exercise-stimulus">
    {contentLines.map((line, index) => <p key={index} lang={isSpanishText(line) ? 'es' : 'ar'} dir={isSpanishText(line) ? 'ltr' : 'rtl'}>{isSpanishText(line) ? line : <ArabicCopy text={line}/>}</p>)}
  </div>;
}

function ExerciseInteraction({ activityNumber, config, answers, fieldResult, onChange, showModelAnswers }) {
  const fields = config.fields || [];
  const fieldById = new Map(fields.map(field => [field.id, field]));
  const renderField = (field, inline = false) => <WorkbookField key={field.id} activityNumber={activityNumber} field={field} answers={answers} fieldResult={fieldResult} onChange={onChange} inline={inline} showModelAnswer={showModelAnswers}/>;

  if (config.layout === 'sentence-lines') return <div className="workbook-sentence-lines" lang="es" dir="ltr">
    {config.lines.map((line, index) => <div className={`workbook-sentence-row${line.label ? ' has-label' : ' no-label'}`} key={`${line.label}-${index}`}>
      {line.label && <span className="workbook-sentence-label" lang="es" dir="ltr">{line.label}.</span>}
      <p>{line.parts.map((part, partIndex) => typeof part === 'string' ? <React.Fragment key={partIndex}>{part}</React.Fragment> : renderField(fieldById.get(part.field), true))}</p>
    </div>)}
  </div>;

  if (config.layout === 'verb-table') return <div className="workbook-table-wrap" lang="es" dir="ltr"><table className="workbook-answer-table" lang="es" dir="ltr">
    <thead><tr>{config.table.columns.map(column => <th key={column}>{column}</th>)}</tr></thead>
    <tbody>{config.table.rows.map(row => <tr key={row.label}><th scope="row" lang="es" dir="ltr">{row.label}</th>{row.cells.map((cell, index) => <td key={`${row.label}-${index}`}>{typeof cell === 'string' ? <span lang="es" dir="ltr">{cell}</span> : renderField(fieldById.get(cell.field), true)}</td>)}</tr>)}</tbody>
  </table></div>;

  if (config.layout === 'letters') return <div className="workbook-letter-grid" lang="es" dir="ltr">{[fields.slice(0, 13), fields.slice(13)].map((column, columnIndex) => <div className="workbook-letter-column" key={columnIndex}>
    {column.map(field => <div className="workbook-letter-cell" key={field.id}>
      <span className="workbook-letter" lang="es" dir="ltr">{field.id}</span>{renderField(field, true)}
    </div>)}
  </div>)}</div>;

  if (config.layout === 'radio-grid') return <div className="workbook-radio-list">{fields.map(field => <div className="workbook-radio-row" key={field.id}>{renderField(field)}</div>)}</div>;

  if (config.layout === 'repeat-list') return <div className="workbook-repeat-grid">{fields.map(field => renderField(field))}</div>;

  if (config.layout === 'word-classes') return <div className="workbook-word-cloud">{fields.map(field => <div className="workbook-word-class" key={field.id}>
    <span lang="es" dir="ltr">{field.prompt}</span>{renderField(field, true)}
  </div>)}</div>;

  if (config.layout === 'identity-card') return <div className="workbook-identity-layout">
    <div className="workbook-identity-card" aria-label="بيانات بطاقة الهوية من الكتاب">
      <div className="identity-card-mark">{config.document.country}</div><small>{config.document.title}</small>
      <div className="identity-card-surname"><span>PRIMER APELLIDO · SEGUNDO APELLIDO</span><b lang="es" dir="ltr">{config.document.surname}</b></div>
      <div className="identity-card-grid"><div><span>NOMBRE</span><b lang="es" dir="ltr">{config.document.givenName}</b></div><div><span>NACIONALIDAD</span><b lang="es" dir="ltr">{config.document.nationality}</b></div><div><span>FECHA DE NACIMIENTO</span><b lang="es" dir="ltr">{config.document.birthDate}</b></div><div><span>SEXO</span><b lang="es" dir="ltr">{config.document.sex}</b></div></div>
    </div>
    <div className="workbook-identity-questions">{fields.map(field => renderField(field))}</div>
  </div>;

  if (config.layout === 'people-research') return <div className="workbook-people-list">{Array.from({ length: fields.length / 2 }, (_, index) => {
    const profession = fields[index * 2]; const nationality = fields[index * 2 + 1]; const personName = profession.prompt.split(' · ')[0];
    return <article className="workbook-person-row" key={personName}><h4 lang="es" dir="ltr">{personName}</h4><div>{renderField(profession)}{renderField(nationality)}</div></article>;
  })}</div>;

  if (config.layout === 'verb-pairs') return <div className="workbook-verb-pairs">{Array.from({ length: fields.length / 2 }, (_, index) => {
    const image = config.icons?.[index];
    return <div className="workbook-verb-pair" key={index}>
      <div className="workbook-verb-pair-symbol">{image && <img src={siteImage(siteAsset(image.src))} alt={image.alt} loading="lazy"/>}<b>{fields[index * 2].prompt.split(' · ')[0]}</b></div>
      {renderField(fields[index * 2])}{renderField(fields[index * 2 + 1])}
    </div>;
  })}</div>;

  if (config.layout === 'translation-pairs') return <div className="workbook-translation-grid">{fields.map(pair => <article className="workbook-translation-pair" key={pair.id}>
    <b>{pair.prompt}</b><div>{pair.parts.map(part => renderField(part))}</div>
  </article>)}</div>;

  if (config.layout === 'column-writing') return <div className="workbook-column-writing-exercise">
    <section className="workbook-match-columns" aria-label="أفعال وتعبيرات كوّن منها أكبر عدد ممكن من التركيبات" lang="es" dir="ltr">
      {[config.columns.left, config.columns.right].map((column, columnIndex) => <div className="workbook-match-column" key={columnIndex}>
        <h4 lang="ar" dir="rtl">{columnIndex === 0 ? 'أفعال' : 'تعبيرات'}</h4>
        <ol>{column.map((phrase, index) => <li key={`${columnIndex}-${index}`}><span lang="es" dir="ltr">{phrase}</span></li>)}</ol>
      </div>)}
    </section>
    <section className="workbook-column-writing-answer" aria-label="اكتب التركيبات الممكنة">
      <header><b>كوّن أكبر عدد من التركيبات واكتبها</b><span lang="es" dir="ltr">Forma todas las combinaciones posibles</span></header>
      <div>{fields.map(field => renderField(field))}</div>
    </section>
  </div>;

  if (config.layout === 'column-matching') return <div className="workbook-column-match-exercise">
    <section className="workbook-match-columns" aria-label="عناصر العمودين التي ستوصل بينها" lang="es" dir="ltr">
      {[config.columns.left, config.columns.right].map((column, columnIndex) => <div className="workbook-match-column" key={columnIndex}>
        <h4 lang="ar" dir="rtl">{columnIndex === 0 ? 'العمود الأول' : 'العمود الثاني'}</h4>
        <ol>{column.map((phrase, index) => <li key={`${columnIndex}-${index}`}><span lang="es" dir="ltr">{phrase}</span></li>)}</ol>
      </div>)}
    </section>
    <section className="workbook-column-match-answers" aria-label="اختر المطابقات الصحيحة">
      <header><b>وصّل العناصر لتكوين تعبيرات</b><span lang="es" dir="ltr">Relaciona las dos columnas</span></header>
      <div>{fields.map(field => renderField(field))}</div>
    </section>
  </div>;

  if (config.layout === 'because-para-columns') return <div className="workbook-reason-exercise">
    <section className="workbook-reason-columns" aria-label="عنصر من كل عمود لتكوين جملة" lang="es" dir="ltr">
      <div className="workbook-reason-column">
        <h4 lang="ar" dir="rtl">بداية الجملة</h4>
        <ol>{config.columns.left.map((phrase, index) => <li key={`left-${index}`}><span lang="es" dir="ltr">{phrase}</span></li>)}</ol>
      </div>
      <div className="workbook-reason-connectors" aria-label="para أو porque" lang="es" dir="ltr"><b>para</b><span>o</span><b>porque</b></div>
      <div className="workbook-reason-column">
        <h4 lang="ar" dir="rtl">سبب أو هدف</h4>
        <ol>{config.columns.right.map((phrase, index) => <li key={`right-${index}`}><span lang="es" dir="ltr">{phrase}</span></li>)}</ol>
      </div>
    </section>
    <section className="workbook-reason-answers" aria-label="اكتب الجمل بعد توصيل عناصر العمودين">
      <header><b>بعد ما توصل العناصر، اكتب الجمل الست</b><span lang="es" dir="ltr">Escribe las frases completas</span></header>
      <div className="workbook-reason-answer-grid">{fields.map(field => renderField(field))}</div>
    </section>
  </div>;

  if (config.layout === 'image-matching-grid' || config.layout === 'icon-matching-grid') return <div className={`workbook-${config.layout}`}>{fields.map(field => renderField(field))}</div>;
  if (config.layout === 'matching') return <div className="workbook-matching-list">{fields.map(field => renderField(field))}</div>;
  if (config.layout === 'sequence-list') return <div className="workbook-sequence-list">{fields.map(field => renderField(field))}</div>;
  if (config.layout === 'open-fields') return <div className="workbook-open-fields">{fields.map(field => renderField(field))}</div>;
  return <div className="workbook-open-fields">{fields.map(field => renderField(field))}</div>;
}

function AudioAndTranscript({ item }) {
  const [activePanel, setActivePanel] = useState(null);
  if (!item.audio) return null;
  const trackId = item.audio.match(/_(\d+)\.mp3$/u)?.[1] || '';
  const displayNumber = item.activityNumber || item.number;
  const track = {
    id: trackId,
    title: item.instruction,
    variant: 'principal',
    src: siteAsset(`/materials/books/${item.audioStage || 'A1.1'}/audio/${item.audio}`),
  };
  const transcript = bookPracticeAudioTranscripts[item.audio];
  return <div className="workbook-listening-tools">
    <BookAudioPlayer track={track} activePanel={activePanel} onPanelChange={setActivePanel} hasTranscript={Boolean(transcript?.spanish?.length)} panelTypes={['transcript']}/>
    {transcript && activePanel === 'transcript' && <section className="native-audio-transcript listening-tool-panel workbook-transcript-panel" aria-label={`تفريغ التسجيل ${trackId}`}>
      <header className="transcript-panel-heading"><span lang="es" dir="ltr">TRANSCRIPCIÓN · PISTA {trackId}</span><b lang="ar" dir="rtl">التفريغ والترجمة العربية</b></header>
      <div className="transcript-column-heads" dir="ltr"><span lang="es" dir="ltr">ESPAÑOL · النص الأصلي</span><span lang="ar" dir="rtl">العربية · الترجمة</span></div>
      <div className="transcript-pair transcript-paired-rows" dir="ltr">{transcript.spanish.map((line, index) => <div className="transcript-row" key={`${item.audio}-${index}`}><p lang="es" dir="ltr">{line}</p><p lang="ar" dir="rtl">{transcript.arabic[index] || ''}</p></div>)}</div>
    </section>}
  </div>;
}

function ExerciseCard({ item, config, answers, result, shownSolution, reviewed, onChange, onToggleSolution, onMarkReviewed }) {
  const displayNumber = item.activityNumber || item.number;
  const fieldResult = result?.fieldResults;
  const checkableFields = (config.fields || []).filter(field => !field.manual);
  const incorrectHere = checkableFields.some(field => fieldResult?.[workbookAnswerKey(item.number, field.id)] === 'incorrect');
  const hasResult = Boolean(result);
  const hasWrittenModelAnswers = (config.fields || []).some(field => field.manual && field.type === 'textarea' && field.modelAnswer);
  const solutionLabel = shownSolution ? 'إخفاء النموذج' : hasWrittenModelAnswers ? 'إظهار النموذج تحت إجابتك' : 'إظهار الإجابات في مكانها';
  const [sourcePageOpen, setSourcePageOpen] = useState(false);
  const sourceImage = siteImage(siteAsset(`/materials/books/A1.1/pages/p${String(item.page).padStart(3, '0')}.webp`));
  const sourcePageId = `workbook-source-page-${item.number}`;
  const solutionId = `workbook-solution-${item.number}`;

  return <article className={`workbook-exercise${hasResult ? ' has-result' : ''}${incorrectHere ? ' has-errors' : ''}`}>
    <header className="workbook-exercise-head">
      <span className="workbook-exercise-number" lang="es" dir="ltr">{String(displayNumber).padStart(2, '0')}</span>
      <div><span className="workbook-exercise-topic">{item.topic}</span><h3>{item.title}</h3></div>
      <button type="button" className="workbook-source-page-toggle" aria-expanded={sourcePageOpen} aria-controls={sourcePageId} onClick={() => setSourcePageOpen(open => !open)}><BookOpen size={14}/><span>صفحة {item.page}</span><ChevronDown size={14} aria-hidden="true"/></button>
    </header>
    {sourcePageOpen && <figure className="workbook-source-page" id={sourcePageId}>
      <figcaption><BookOpen size={14}/> الصفحة الأصلية من الكتاب · ص. {item.page}</figcaption>
      <img src={sourceImage} alt={`الصفحة الأصلية ${item.page} من كتاب Aula internacional Plus 1`} loading="lazy"/>
    </figure>}
    <p className="workbook-instruction" lang="es" dir="ltr">{item.instruction}</p>
    <p className="workbook-arabic-help" lang="ar" dir="rtl"><ArabicCopy text={item.help || arabicActivityHelp[displayNumber]}/></p>
    {config.showStimulus !== false && <ExerciseStimulus item={item}/>}
    {config.image && <figure className={`workbook-exercise-image${config.image.kind ? ` is-${config.image.kind}` : ''}`}><img src={siteImage(siteAsset(config.image.src))} alt={config.image.alt} loading="lazy"/></figure>}
    {config.document && <p className="workbook-document-caption">اقرأ بطاقة البيانات ثم جاوب عن الأسئلة:</p>}
    {item.note && <p className="workbook-item-note" lang="ar" dir="rtl"><Lightbulb size={14}/><span><ArabicCopy text={item.note}/></span></p>}
    <div id={solutionId}>
      <ExerciseInteraction activityNumber={item.number} config={config} answers={answers} fieldResult={fieldResult} onChange={onChange} showModelAnswers={shownSolution}/>
    </div>
    {item.audio && <AudioAndTranscript item={item}/>}
    {config.note && <p className="workbook-review-note" lang="ar" dir="rtl"><CircleHelp size={15}/><span><ArabicCopy text={config.note}/></span></p>}
    <div className="workbook-individual-solution">
      <button type="button" aria-expanded={shownSolution} aria-controls={solutionId} aria-label={`${shownSolution ? 'إخفاء' : 'إظهار'} حل التمرين ${displayNumber}`} onClick={() => onToggleSolution(item.number)}>
        {shownSolution ? <EyeOff size={16}/> : <Eye size={16}/>} {solutionLabel} <span>{String(displayNumber).padStart(2, '0')}</span>
      </button>
      {shownSolution && config.fields?.some(field => field.manual) && <button type="button" className="workbook-reviewed-button" aria-pressed={reviewed} onClick={() => onMarkReviewed(item.number)}>{reviewed ? <><Check size={14}/> تمت المراجعة</> : 'علّم أني راجعت النموذج'}</button>}
    </div>
  </article>;
}

function ExerciseResult({ result, item, shownSolution, onToggleSolution }) {
  if (!result) return null;
  const displayNumber = item.activityNumber || item.number;
  const hasObjectiveFields = result.total > 0;
  const hasMistakes = result.incorrect > 0 || result.unanswered > 0;
  const status = result.incorrect ? 'has-errors' : hasObjectiveFields ? 'is-correct' : 'self-review-only';
  return <span className={`workbook-grade-feedback ${status}`} role="status" aria-label={`نتيجة التمرين ${displayNumber}`}>
    {result.incorrect ? <CircleHelp size={15} aria-hidden="true"/> : hasObjectiveFields ? <CheckCircle2 size={15} aria-hidden="true"/> : <Lightbulb size={15} aria-hidden="true"/>}
    <span className="workbook-grade-feedback-copy">
      {hasObjectiveFields ? <>نتيجة {displayNumber}: صحيح {result.correct} · للمراجعة {result.incorrect} · بدون إجابة {result.unanswered}{result.openActivities > 0 ? ' · الكتابي للمراجعة الذاتية' : ''}</> : 'تمرين مفتوح؛ راجع إجابتك مع النموذج.'}
    </span>
    {hasMistakes && <button type="button" className="workbook-grade-review" onClick={onToggleSolution} aria-pressed={shownSolution} aria-label={shownSolution ? 'إخفاء نموذج الإجابات' : 'عرض الإجابات الصحيحة ومراجعة الأخطاء'}>{shownSolution ? <EyeOff size={14}/> : <Eye size={14}/>}<span>{shownSolution ? 'إخفاء' : 'راجع'}</span></button>}
  </span>;
}

function ExercisePicker({ unit, exercises, results, reviewed, onSelect }) {
  const pages = bookPracticePages.filter(page => page.unitNumber === unit.number);
  const completedCount = exercises.filter(item => results[item.number] || reviewed.has(item.number)).length;
  return <section className="book-exercise-picker" aria-labelledby="book-exercise-picker-title">
    <header className="book-exercise-picker-heading">
      <div><span className="book-page-kicker">UNIDAD {unit.number} · ص. {unit.pages}</span><h3 id="book-exercise-picker-title">اختار التمرين اللي عايز تحله</h3><p>كل تمرين هيفتح لوحده وبمساحته. تقدر ترجع للقائمة وتختار أي سؤال.</p></div>
      <div className="book-exercise-picker-progress"><bdi dir="ltr">{completedCount} / {exercises.length}</bdi><small>تمارين اتراجعت</small></div>
    </header>
    <div className="book-exercise-page-groups">
      {pages.map(page => {
        const pageExercises = exercises.filter(item => item.page === page.page);
        if (!pageExercises.length) return null;
        return <section className="book-exercise-page-group" key={page.page} aria-label={`تمارين الصفحة ${page.page}`}>
          <h4><span>صفحة الكتاب</span><bdi dir="ltr">{page.page}</bdi></h4>
          <div className="book-exercise-choice-grid">
            {pageExercises.map(item => {
              const done = Boolean(results[item.number] || reviewed.has(item.number));
              return <button type="button" className={`book-exercise-choice${done ? ' is-done' : ''}`} key={item.number} onClick={() => onSelect(item.number)}>
                <span className="book-exercise-choice-number">{String(item.activityNumber || item.number).padStart(2, '0')}</span>
                <span className="book-exercise-choice-copy"><b>{item.title}</b><small>{item.topic}</small></span>
                <span className="book-exercise-choice-status" aria-label={done ? 'تمت المراجعة' : 'لم تتم المراجعة'}>{done ? <CheckCircle2 size={17}/> : <ArrowLeft size={16}/>}</span>
              </button>;
            })}
          </div>
        </section>;
      })}
    </div>
  </section>;
}

function BookPracticePage() {
  const [savedProgress] = useState(readWorkbookProgress);
  const [selectedUnit, setSelectedUnit] = useState(savedProgress.selectedUnit);
  const [selectedExerciseNumber, setSelectedExerciseNumber] = useState(savedProgress.selectedExerciseNumber);
  const [answers, setAnswers] = useState(savedProgress.answers);
  const [exerciseResults, setExerciseResults] = useState(savedProgress.exerciseResults);
  const [shownSolutions, setShownSolutions] = useState(() => new Set(savedProgress.shownSolutions));
  const [reviewed, setReviewed] = useState(() => new Set(savedProgress.reviewed));
  const [saveState, setSaveState] = useState(savedProgress.hasSavedProgress ? 'saved' : 'ready');
  const exercises = useMemo(() => selectedUnit ? bookPracticeA11.filter(item => item.unitNumber === selectedUnit) : [], [selectedUnit]);
  const activeExercise = exercises.find(item => item.number === selectedExerciseNumber) || null;
  const activeIndex = activeExercise ? exercises.findIndex(item => item.number === activeExercise.number) : -1;
  const activeConfig = activeExercise ? bookPracticeInteractions[activeExercise.number] : null;
  const activeResult = activeExercise ? exerciseResults[activeExercise.number] || null : null;
  const activeFields = activeConfig ? allFields(activeConfig) : [];
  const answeredCount = activeExercise ? activeFields.filter(field => filled(answers[workbookAnswerKey(activeExercise.number, field.id)])).length : 0;
  const completedCount = exercises.filter(item => exerciseResults[item.number] || reviewed.has(item.number)).length;
  const selectedUnitDetails = workbookUnits.find(unit => unit.number === selectedUnit);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(workbookProgressStorageKey, JSON.stringify({
        version: 1,
        selectedUnit,
        selectedExerciseNumber,
        answers,
        exerciseResults,
        shownSolutions: [...shownSolutions],
        reviewed: [...reviewed],
      }));
      setSaveState('saved');
    } catch {
      setSaveState('unavailable');
    }
  }, [selectedUnit, selectedExerciseNumber, answers, exerciseResults, shownSolutions, reviewed]);

  function updateAnswer(activityNumber, fieldId, value) {
    const key = workbookAnswerKey(activityNumber, fieldId);
    setAnswers(current => ({ ...current, [key]: value }));
    setExerciseResults(current => { const next = { ...current }; delete next[activityNumber]; return next; });
    setShownSolutions(current => { const next = new Set(current); next.delete(activityNumber); return next; });
    setReviewed(current => { const next = new Set(current); next.delete(activityNumber); return next; });
  }

  function gradeExercise(item) {
    const result = scoreWorkbookPage({ page: item.page, left: [item.number], right: [] }, answers);
    setExerciseResults(current => ({ ...current, [item.number]: result }));
  }

  function clearExerciseGrading(item) {
    setExerciseResults(current => { const next = { ...current }; delete next[item.number]; return next; });
    setShownSolutions(current => { const next = new Set(current); next.delete(item.number); return next; });
  }

  function toggleSolution(activityNumber) {
    const isCurrentlyShown = shownSolutions.has(activityNumber);
    setShownSolutions(current => { const next = new Set(current); if (next.has(activityNumber)) next.delete(activityNumber); else next.add(activityNumber); return next; });
    if (!isCurrentlyShown) setTimeout(() => document.querySelector('#workbook-exercise-top [data-result="incorrect"], #workbook-exercise-top [data-result="unanswered"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 40);
  }

  function markReviewed(activityNumber) {
    setReviewed(current => { const next = new Set(current); if (next.has(activityNumber)) next.delete(activityNumber); else next.add(activityNumber); return next; });
  }

  function openExercise(number) {
    setSelectedExerciseNumber(number);
    setTimeout(() => document.getElementById('workbook-exercise-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  }

  function navigateExercise(nextIndex) {
    const next = exercises[Math.max(0, Math.min(exercises.length - 1, nextIndex))];
    if (next) openExercise(next.number);
  }

  if (!selectedUnit) return <section className="book-practice-page book-unit-picker" aria-labelledby="book-unit-picker-title" lang="ar" dir="rtl">
    <header className="book-unit-picker-hero">
      <span className="book-practice-kicker"><BookOpen size={16}/> مكتبة تدريبات الكتاب <span>A1.1</span></span>
      <h2 id="book-unit-picker-title">اختار الوحدة اللي عايز تراجعها</h2>
      <p>اختار الوحدة، وبعدها هتظهر قائمة التمارين. افتح أي تمرين لوحده، حلّه، وبعدها انتقل للي بعده.</p>
      <div className="book-unit-picker-meta"><span>📘 Aula internacional Plus 1</span><span>٣ وحدات · ٢١ صفحة · ص. 141–161</span></div>
    </header>
    <div className="book-unit-grid" aria-label="وحدات تدريبات الكتاب">
      {workbookUnits.map(unit => <article key={unit.number} className={`book-unit-card${unit.available ? ' available' : ' coming-soon'}`}>
        <div className="book-unit-card-top"><span className="book-unit-card-number">{String(unit.number).padStart(2, '0')}</span><span className={`book-unit-status${unit.available ? ' ready' : ''}`}>{unit.available ? <Check size={13}/> : <LockKeyhole size={13}/>} {unit.status}</span></div>
        <div className="book-unit-card-copy"><span>UNIDAD {unit.number}</span><h3 lang="es" dir="ltr">{unit.title}</h3><p>{unit.summary}</p></div>
        {unit.available ? <><div className="book-unit-card-details"><span><BookOpen size={14}/> {bookPracticeA11.filter(item => item.unitNumber === unit.number).length} تمرينًا</span><span>الكتاب ص. {unit.pages}</span></div><button type="button" className="book-unit-open" onClick={() => { setSelectedExerciseNumber(null); setSelectedUnit(unit.number); }}>اختار تمرينًا <ArrowLeft size={16}/></button></> : <div className="book-unit-card-details"><span>المحتوى بيتجهّز</span></div>}
      </article>)}
    </div>
    <p className="book-unit-picker-foot"><Lightbulb size={16}/> الوحدات اللي عليها «قريبًا» هتظهر هنا لما تكتمل أنشطتها وإجاباتها الموثّقة.</p>
  </section>;

  const unitExercises = exercises;
  const unitProgress = selectedUnitDetails ? `${completedCount} / ${unitExercises.length}` : '';
  return <section className="book-workbook" aria-labelledby="workbook-title" lang="ar" dir="rtl">
    <button type="button" className="book-practice-back" onClick={() => { setSelectedUnit(null); setSelectedExerciseNumber(null); }}><ArrowRight size={17}/> رجوع لاختيار الوحدة</button>
    <header className="book-workbook-intro" id="workbook-title">
      <div><span className="book-practice-kicker"><BookOpen size={16}/> كراسة تفاعلية · A1.1</span><h2><span lang="es" dir="ltr">{selectedUnitDetails?.title}</span> <b>· الوحدة {selectedUnit}</b></h2><p>اختار سؤالًا من القائمة. كل تمرين له صفحة مستقلة، وإجاباته تظهر في أماكنها بدون مربعات تصحيح مكررة.</p></div>
      <div className="book-workbook-progress"><b><bdi dir="ltr">{unitProgress}</bdi></b><small>تمارين اتراجعت</small></div>
    </header>
    {!activeExercise ? <>
      <ExercisePicker unit={selectedUnitDetails} exercises={unitExercises} results={exerciseResults} reviewed={reviewed} onSelect={openExercise}/>
      </> : <>
        <nav className="workbook-question-toolbar" aria-label="التنقل بين قائمة التمارين والتمرين الحالي">
          <button type="button" onClick={() => setSelectedExerciseNumber(null)}><ArrowRight size={16}/> قائمة التمارين</button>
          <span>تمرين <bdi dir="ltr">{activeIndex + 1} / {unitExercises.length}</bdi></span>
          <span>صفحة الكتاب <bdi dir="ltr">{activeExercise.page}</bdi></span>
        </nav>
        <div className="book-workbook-page-position" aria-live="polite"><span>التمرين <bdi dir="ltr">{activeExercise.activityNumber || activeExercise.number}</bdi></span><span><bdi dir="ltr">{answeredCount} / {activeFields.length}</bdi> خانات مكتملة</span><span className={`workbook-save-status${saveState === 'unavailable' ? ' is-unavailable' : ''}`} title={saveState === 'unavailable' ? 'تعذر حفظ التقدم على هذا الجهاز' : 'يُحفظ تقدمك تلقائيًا على هذا الجهاز'}>{saveState === 'unavailable' ? 'الحفظ غير متاح' : 'حفظ تلقائي'}</span><span className="book-workbook-position-progress"><i style={{ width: `${activeFields.length ? answeredCount / activeFields.length * 100 : 0}%` }}/></span></div>
        <article className="book-workbook-page single-exercise" id="workbook-exercise-top" aria-label={`التمرين ${activeExercise.activityNumber || activeExercise.number}`}>
          <div className="book-workbook-columns single-column">
            <div className="workbook-column workbook-column-single">
              <ExerciseCard item={activeExercise} config={activeConfig} answers={answers} result={activeResult} shownSolution={shownSolutions.has(activeExercise.number)} reviewed={reviewed.has(activeExercise.number)} onChange={updateAnswer} onToggleSolution={toggleSolution} onMarkReviewed={markReviewed}/>
              <div className="workbook-page-actions single-exercise-actions">
                <div className={`workbook-page-action-note${activeResult ? ' has-result' : ''}`} aria-live={activeResult ? 'polite' : undefined}>
                  {activeResult ? <ExerciseResult result={activeResult} item={activeExercise} shownSolution={shownSolutions.has(activeExercise.number)} onToggleSolution={() => toggleSolution(activeExercise.number)}/> : <><Check size={15}/><span>صحّح إجابات هذا التمرين فقط؛ التمارين الأخرى لا تظهر هنا.</span></>}
                </div>
                <button type="button" className="workbook-check-page" onClick={() => activeResult ? clearExerciseGrading(activeExercise) : gradeExercise(activeExercise)}>{activeResult ? <RotateCcw size={18}/> : <CheckCircle2 size={18}/>}{activeResult ? 'عدّل إجاباتك' : 'صحّح التمرين'}</button>
              </div>
            </div>
          </div>
        </article>
        <nav className="workbook-bottom-navigation" aria-label="التنقل بين التمارين">
          <button type="button" disabled={activeIndex <= 0} onClick={() => navigateExercise(activeIndex - 1)}><ArrowRight size={17}/> التمرين السابق</button>
          <span>تمرين <bdi dir="ltr">{activeIndex + 1}</bdi> من <bdi dir="ltr">{unitExercises.length}</bdi></span>
          <button type="button" disabled={activeIndex >= unitExercises.length - 1} onClick={() => navigateExercise(activeIndex + 1)}>التمرين التالي <ArrowLeft size={17}/></button>
        </nav>
      </>}
  </section>;
}

export default BookPracticePage;
