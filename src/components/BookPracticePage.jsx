import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Captions, Check, ChevronDown, CircleHelp, Eye, EyeOff, Headphones, Lightbulb, LockKeyhole, Search, Volume2, X } from 'lucide-react';
import { bookPracticeA11 } from '../data/bookPracticeA11.js';
import { bookPracticeAudioTranscripts } from '../data/bookPracticeAudioTranscripts.js';
import { siteAsset, siteImage } from '../data/siteAssets.js';
import './book-practice.css';

const topics = ['الكل', ...new Set(bookPracticeA11.map(item => item.topic))];
const workbookUnits = [
  { number: 0, title: 'En el aula', summary: 'عبارات الفصل والتحيات', status: 'قريبًا' },
  { number: 1, title: 'Nosotros y nosotras', summary: 'التعارف، الجنسيات، المهن والأرقام', status: 'متاحة', available: true },
  { number: 2, title: 'Quiero aprender español', summary: 'اللغات وطرق تعلّم الإسبانية', status: 'قريبًا' },
  { number: 3, title: '¿Dónde está Santiago?', summary: 'الأماكن والبلدان والطقس', status: 'قريبًا' },
];

function isSpanishLine(text) {
  return /^[\p{Script=Latin}\d¿¡]/u.test(String(text).trim());
}

function BookPracticePage() {
  const [filter, setFilter] = useState('الكل');
  const [query, setQuery] = useState('');
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [revealed, setRevealed] = useState(() => new Set());
  const exercises = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return bookPracticeA11.filter(item => {
      const matchesTopic = filter === 'الكل' || item.topic === filter;
      const searchableText = [item.title, item.topic, item.instruction, ...item.content].join(' ').toLocaleLowerCase();
      return matchesTopic && (!term || searchableText.includes(term));
    });
  }, [filter, query]);
  const visibleRevealedCount = exercises.filter(item => revealed.has(item.number)).length;

  function toggleAnswer(number) {
    setRevealed(current => {
      const next = new Set(current);
      if (next.has(number)) next.delete(number);
      else next.add(number);
      return next;
    });
  }

  if (!selectedUnit) return <section className="book-practice-page book-unit-picker" aria-labelledby="book-unit-picker-title" lang="ar" dir="rtl">
    <header className="book-unit-picker-hero">
      <span className="book-practice-kicker"><BookOpen size={16}/> مكتبة تدريبات الكتاب <span>A1.1</span></span>
      <h2 id="book-unit-picker-title">اختار الوحدة اللي عايز تراجعها</h2>
      <p>كل وحدة هتفتح تدريبات <b lang="es" dir="ltr">Más ejercicios</b> بإجاباتها، ومصدر كل نشاط من صفحات الكتاب.</p>
      <div className="book-unit-picker-meta"><span>📘 Aula internacional Plus 1</span><span>تجربة الوحدة الأولى جاهزة</span></div>
    </header>
    <div className="book-unit-grid" aria-label="وحدات تدريبات الكتاب">
      {workbookUnits.map(unit => <article key={unit.number} className={`book-unit-card${unit.available ? ' available' : ' coming-soon'}`}>
        <div className="book-unit-card-top"><span className="book-unit-card-number">{String(unit.number).padStart(2, '0')}</span><span className={`book-unit-status${unit.available ? ' ready' : ''}`}>{unit.available ? <Check size={13}/> : <LockKeyhole size={13}/>} {unit.status}</span></div>
        <div className="book-unit-card-copy"><span>UNIDAD {unit.number}</span><h3 lang="es" dir="ltr">{unit.title}</h3><p>{unit.summary}</p></div>
        {unit.available ? <><div className="book-unit-card-details"><span><BookOpen size={14}/> 28 تمرينًا</span><span>صفحات 141–147</span></div><button type="button" className="book-unit-open" onClick={() => setSelectedUnit(unit.number)}>افتح تدريبات الوحدة <ArrowRight size={16}/></button></> : <div className="book-unit-card-details"><span>المحتوى بيتجهّز</span></div>}
      </article>)}
    </div>
    <p className="book-unit-picker-foot"><Lightbulb size={16}/> الوحدات اللي عليها «قريبًا» هتظهر هنا لما تكتمل تدريباتها الموثّقة.</p>
  </section>;

  return <section className="book-practice-page" aria-labelledby="book-practice-title" lang="ar" dir="rtl">
    <button type="button" className="book-practice-back" onClick={() => setSelectedUnit(null)}><ArrowRight size={17}/> رجوع لاختيار الوحدة</button>
    <header className="book-practice-hero">
      <div className="book-practice-hero-copy">
        <span className="book-practice-kicker"><BookOpen size={16}/> تدريبات من الكتاب الأصلي <span>A1.1</span></span>
        <h2 id="book-practice-title"><span lang="es" dir="ltr">Más ejercicios</span> <b lang="ar" dir="rtl">· الوحدة 1</b></h2>
        <p>تدرّب على أنشطة <b lang="es" dir="ltr">Nosotros y nosotras</b> واحدة واحدة، واكشف الحل لما تخلص محاولتك.</p>
        <div className="book-practice-hero-meta"><span><BookOpen size={15}/> 28 نشاطًا موثّقًا</span><span>صفحات الكتاب 141–147</span><span><Headphones size={15}/> 3 تسجيلات مع تفريغ وترجمة</span></div>
      </div>
      <div className="book-practice-stamp" aria-hidden="true"><span>UNIDAD</span><b>1</b><i>¡Vamos!</i></div>
      <div className="book-practice-hero-foot"><Lightbulb size={16}/><span>كل نشاط له زر حلّ مستقل: افتح إجابة النشاط اللي خلصته بس، وباقي الحلول تفضل مقفولة. اسمع التسجيل وافتح تفريغه وقت ما تحتاج.</span></div>
    </header>

    <div className="book-practice-toolbar">
      <div className="book-practice-toolbar-heading"><div className="book-practice-toolbar-title"><span className="book-practice-eyebrow">مكتبة التدريبات</span><b>{filter === 'الكل' ? 'كل أنشطة الوحدة' : filter}</b><small>ظاهر {exercises.length} من {bookPracticeA11.length} نشاطًا</small></div>
        <label className="book-practice-search"><Search size={17}/><span className="sr-only">ابحث في تدريبات الوحدة</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="ابحث عن نشاط أو كلمة…" aria-label="ابحث في تدريبات الوحدة"/>{query && <button type="button" aria-label="مسح البحث" onClick={() => setQuery('')}><X size={15}/></button>}</label>
      </div>
      <div className="book-practice-filters" role="group" aria-label="تصفية تدريبات الكتاب حسب النوع">
        {topics.map(topic => { const count = topic === 'الكل' ? bookPracticeA11.length : bookPracticeA11.filter(item => item.topic === topic).length; return <button key={topic} type="button" className={filter === topic ? 'selected' : ''} aria-pressed={filter === topic} onClick={() => setFilter(topic)}><span>{topic}</span><small>{count}</small></button>; })}
      </div>
    </div>
    <div className="book-practice-progress" aria-live="polite"><span className="book-practice-progress-icon"><Check size={16}/></span><div><b>إجابات مكشوفة: {visibleRevealedCount} من {exercises.length}</b><span>فتح الحل لا يغيّر إجابات الأنشطة الأخرى.</span></div><span className="book-practice-progress-meter"><i style={{ width: `${exercises.length ? visibleRevealedCount / exercises.length * 100 : 0}%` }}/></span></div>

    {exercises.length === 0 ? <div className="book-practice-empty"><Search size={21}/><b>ملقيناش نشاط بالمواصفات دي</b><span>جرّب كلمة تانية أو ارجع لكل الأنشطة.</span><button type="button" onClick={() => { setQuery(''); setFilter('الكل'); }}>عرض كل الأنشطة</button></div> : <div className="book-practice-list">
      {exercises.map(item => {
        const answerIsOpen = revealed.has(item.number);
        const pageImage = siteImage(siteAsset(`/materials/books/A1.1/pages/p${String(item.page).padStart(3, '0')}.webp`));
        const audioSrc = item.audio ? siteAsset(`/materials/books/${item.audioStage || 'A1.1'}/audio/${item.audio}`) : null;
        const transcript = item.audio ? bookPracticeAudioTranscripts[item.audio] : null;
        return <article className={`book-practice-card${answerIsOpen ? ' answer-open' : ''}`} key={item.number}>
          <header className="book-practice-card-head">
            <span className="book-practice-number">{String(item.number).padStart(2, '0')}</span>
            <div className="book-practice-card-title"><span>{item.topic}</span><h3>{item.title}</h3></div>
            <a className="book-practice-source" href={pageImage} target="_blank" rel="noreferrer" aria-label={`فتح صورة صفحة ${item.page} من الكتاب`}>ص. {item.page} <ChevronDown size={14}/></a>
          </header>
          <div className="book-practice-task" lang="es" dir="ltr">{item.instruction}</div>
          {item.note && <p className="book-practice-note"><Lightbulb size={15}/><span>{item.note}</span></p>}
          <div className="book-practice-content">
            {item.content.map((line, index) => <p key={index} className={isSpanishLine(line) ? 'practice-line spanish-line' : 'practice-line'} dir={isSpanishLine(line) ? 'ltr' : 'auto'} lang={isSpanishLine(line) ? 'es' : undefined}>{line}</p>)}
          </div>
          {audioSrc && <div className="book-practice-listening">
            <div className="book-practice-audio"><span><Headphones size={17}/> التسجيل الأصلي <b lang="es" dir="ltr">PISTA {item.audio.match(/_(\d+)\.mp3$/)?.[1]}</b></span><audio controls preload="none" src={audioSrc} aria-label={`التسجيل الأصلي للتمرين ${item.number}`}>المتصفح لا يدعم تشغيل الصوت.</audio></div>
            {transcript && <details className="book-practice-transcript"><summary><span><Captions size={17}/> التفريغ والترجمة العربية</span><ChevronDown size={17}/></summary>
              <div className="book-practice-transcript-content"><div className="book-practice-transcript-labels"><span lang="es" dir="ltr">ESPAÑOL · كما في التسجيل</span><span>بالعربي · معنى الكلمات</span></div>
                <div className="book-practice-transcript-lines">{transcript.spanish.map((line, index) => <div className="book-practice-transcript-row" key={`${item.audio}-${index}`}><p lang="es" dir="ltr">{line}</p><p lang="ar" dir="rtl">{transcript.arabic[index]}</p></div>)}</div>
                <p className="book-practice-transcript-foot">التفريغ مرتبط بالتسجيل الأصلي لهذا التمرين؛ شغّل الصوت واسمع، وبعدها راجع السطر اللي محتاجه.</p>
              </div>
            </details>}
          </div>}
          <button type="button" className="book-practice-answer-button" aria-expanded={answerIsOpen} aria-controls={`book-practice-answer-${item.number}`} aria-label={`${answerIsOpen ? 'إخفاء' : 'إظهار'} حل التمرين ${item.number}`} onClick={() => toggleAnswer(item.number)}>
            {answerIsOpen ? <EyeOff size={17}/> : <Eye size={17}/>} {answerIsOpen ? 'إخفاء حلّ التمرين' : 'إظهار حلّ التمرين'} <span className="book-practice-answer-button-number">{String(item.number).padStart(2, '0')}</span>
          </button>
          <div className="book-practice-answer" id={`book-practice-answer-${item.number}`} hidden={!answerIsOpen}>
            <div className="book-practice-answer-heading"><span><Check size={16}/></span><div><b>الحل النموذجي لهذا النشاط</b><small>تمرين {item.number} · صفحة {item.page}</small></div></div>
            <div className="book-practice-answer-lines">{item.answer.map((line, index) => <p key={index} dir={isSpanishLine(line) ? 'ltr' : 'auto'} lang={isSpanishLine(line) ? 'es' : undefined}>{line}</p>)}</div>
          </div>
        </article>;
      })}
    </div>}

    <footer className="book-practice-footer"><Volume2 size={17}/><span>التمارين المفتوحة لها إجابات نموذجية قابلة للتعديل؛ جرّب إجابتك الأول وبعدين قارنها بالحل.</span><span className="book-practice-answer-count">إجابات ظاهرة: {visibleRevealedCount}</span></footer>
  </section>;
}

export default BookPracticePage;
