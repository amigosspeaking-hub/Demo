import { useMemo, useState } from 'react';
import { BookOpen, Check, ChevronDown, CircleHelp, Eye, EyeOff, Headphones, Lightbulb, Volume2 } from 'lucide-react';
import { bookPracticeA11 } from '../data/bookPracticeA11.js';
import { siteAsset, siteImage } from '../data/siteAssets.js';
import './book-practice.css';

const topics = ['الكل', ...new Set(bookPracticeA11.map(item => item.topic))];

function isSpanishLine(text) {
  return /^[\p{Script=Latin}\d¿¡]/u.test(String(text).trim());
}

function BookPracticePage() {
  const [filter, setFilter] = useState('الكل');
  const [revealed, setRevealed] = useState(() => new Set());
  const exercises = useMemo(() => bookPracticeA11.filter(item => filter === 'الكل' || item.topic === filter), [filter]);

  function toggleAnswer(number) {
    setRevealed(current => {
      const next = new Set(current);
      if (next.has(number)) next.delete(number);
      else next.add(number);
      return next;
    });
  }

  return <section className="book-practice-page" aria-labelledby="book-practice-title">
    <header className="book-practice-hero">
      <div className="book-practice-hero-copy">
        <span className="book-practice-kicker"><BookOpen size={16}/> تدريبات من الكتاب الأصلي <span>A1.1</span></span>
        <h2 id="book-practice-title">Más ejercicios <b>· الوحدة 1</b></h2>
        <p>تدرّب على أنشطة <b lang="es" dir="ltr">Nosotros y nosotras</b> واحدة واحدة، واكشف الحل لما تخلص محاولتك.</p>
        <div className="book-practice-hero-meta"><span><BookOpen size={15}/> 28 تمرينًا</span><span>صفحات الكتاب 141–147</span><span>كل إجابة مستقلة</span></div>
      </div>
      <div className="book-practice-stamp" aria-hidden="true"><span>UNIDAD</span><b>1</b><i>¡Vamos!</i></div>
      <div className="book-practice-hero-foot"><Lightbulb size={16}/><span>حلّ الأول، وبعدها اضغط «إظهار الإجابة» الخاصة بالتمرين — باقي الإجابات هتفضل مخفية.</span></div>
    </header>

    <div className="book-practice-toolbar">
      <div className="book-practice-toolbar-title"><span className="book-practice-eyebrow">مكتبة التدريبات</span><b>{filter === 'الكل' ? 'كل أنشطة الوحدة' : filter}</b><small>ظاهر {exercises.length} من {bookPracticeA11.length} تمرين</small></div>
      <div className="book-practice-filters" role="group" aria-label="تصفية تدريبات الكتاب">
        {topics.map(topic => <button key={topic} type="button" className={filter === topic ? 'selected' : ''} aria-pressed={filter === topic} onClick={() => setFilter(topic)}>{topic}</button>)}
      </div>
    </div>

    <div className="book-practice-list">
      {exercises.map(item => {
        const answerIsOpen = revealed.has(item.number);
        const pageImage = siteImage(siteAsset(`/materials/books/A1.1/pages/p${String(item.page).padStart(3, '0')}.webp`));
        const audioSrc = item.audio ? siteAsset(`/materials/books/${item.audioStage || 'A1.1'}/audio/${item.audio}`) : null;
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
          {audioSrc && <div className="book-practice-audio"><span><Headphones size={17}/> اسمع التسجيل الأصلي <b lang="es" dir="ltr">PISTA {item.audio.match(/_(\d+)\.mp3$/)?.[1]}</b></span><audio controls preload="none" src={audioSrc} aria-label={`التسجيل الأصلي للتمرين ${item.number}`}>المتصفح لا يدعم تشغيل الصوت.</audio></div>}
          <button type="button" className="book-practice-answer-button" aria-expanded={answerIsOpen} aria-controls={`book-practice-answer-${item.number}`} onClick={() => toggleAnswer(item.number)}>
            {answerIsOpen ? <EyeOff size={17}/> : <Eye size={17}/>} {answerIsOpen ? 'إخفاء الإجابة' : 'إظهار الإجابة'} <span>{answerIsOpen ? <Check size={15}/> : <CircleHelp size={15}/>}</span>
          </button>
          {answerIsOpen && <div className="book-practice-answer" id={`book-practice-answer-${item.number}`}>
            <div className="book-practice-answer-heading"><span><Check size={16}/></span><div><b>الإجابة</b><small>تمرين {item.number} · صفحة {item.page}</small></div></div>
            <div className="book-practice-answer-lines">{item.answer.map((line, index) => <p key={index} dir={isSpanishLine(line) ? 'ltr' : 'auto'} lang={isSpanishLine(line) ? 'es' : undefined}>{line}</p>)}</div>
          </div>}
        </article>;
      })}
    </div>

    <footer className="book-practice-footer"><Volume2 size={17}/><span>التدريبات المفتوحة نوعين: لها حل محدد، أو إجابة نموذجية تقدر تعدّلها على حسب تجربتك.</span><span className="book-practice-answer-count">أظهرت {revealed.size} إجابة</span></footer>
  </section>;
}

export default BookPracticePage;
