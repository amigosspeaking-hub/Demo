import React, { useEffect, useRef, useState } from 'react';
import { AudioLines, BookOpen, Captions, ListChecks, Pause, Play, RotateCcw } from 'lucide-react';

const panelActions = {
  transcript: { label: 'التفريغ والترجمة', icon: Captions, available: 'hasTranscript' },
  summary: { label: 'الملخص بالعربي', icon: BookOpen, available: 'hasSummary' },
  exercises: { label: 'أسئلة الاستماع', icon: ListChecks, available: 'hasExercises' },
};

export default function BookAudioPlayer({
  track,
  activePanel,
  onPanelChange,
  onTimeChange,
  onSeekReady,
  hasTranscript = false,
  hasSummary = false,
  hasExercises = false,
  panelTypes = ['transcript', 'summary', 'exercises'],
}) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;
    audio.pause();
    audio.currentTime = 0;
    audio.playbackRate = 1;
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setRate(1);
    setError('');
    return () => audio.pause();
  }, [track?.src]);

  useEffect(() => {
    if (!onSeekReady) return undefined;
    const seekTo = async seconds => {
      const audio = audioRef.current;
      if (!audio) return;
      audio.currentTime = Math.max(0, Math.min(audio.duration || Infinity, seconds));
      setCurrentTime(audio.currentTime);
      try { await audio.play(); } catch { setError('No se pudo reproducir este audio.'); }
    };
    onSeekReady(seekTo);
    return () => onSeekReady(null);
  }, [onSeekReady, track?.src]);

  async function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    setError('');
    if (audio.paused) {
      try { await audio.play(); } catch { setError('No se pudo reproducir este audio.'); }
    } else audio.pause();
  }

  function changeRate(value) {
    setRate(value);
    if (audioRef.current) audioRef.current.playbackRate = value;
  }

  const timeLabel = value => `${Math.floor((value || 0) / 60)}:${String(Math.floor((value || 0) % 60)).padStart(2, '0')}`;
  if (!track) return null;

  function skip(seconds) {
    if (!audioRef.current) return;
    audioRef.current.currentTime = Math.max(0, Math.min(duration || Infinity, audioRef.current.currentTime + seconds));
    setCurrentTime(audioRef.current.currentTime);
  }

  const progress = duration ? `${Math.min(100, currentTime / duration * 100)}%` : '0%';
  const availablePanels = { hasTranscript, hasSummary, hasExercises };

  return <div className={`book-audio-player ${playing ? 'is-playing' : ''}`} lang="es" dir="ltr" aria-label="Reproductor de audio en español" style={{ '--audio-progress': progress }}>
    <audio ref={audioRef} src={track.src} preload="metadata" onPlay={() => { setPlaying(true); setError(''); }} onPause={() => setPlaying(false)} onLoadedMetadata={event => setDuration(event.currentTarget.duration || 0)} onDurationChange={event => setDuration(event.currentTarget.duration || 0)} onTimeUpdate={event => { const time = event.currentTarget.currentTime || 0; setCurrentTime(time); onTimeChange?.(time); }} onEnded={event => { setPlaying(false); setCurrentTime(event.currentTarget.currentTime || duration); }} onError={() => setError('مش قادرين نشغّل التسجيل دلوقتي.')} />
    <div className="book-audio-top"><span className="player-art" aria-hidden="true"><AudioLines size={25}/><i/></span><div className="player-track-copy"><small>ESCUCHA · {track.variant === 'alternativa' ? 'VERSIÓN ALTERNATIVA' : `PISTA ${track.id}`}</small><b lang="es" dir="ltr">{track.title}</b></div><span className="player-live-indicator" lang="ar" dir="rtl"><i/>{playing ? 'شغّال' : 'جاهز للاستماع'}</span></div>
    <div className="player-waveform" aria-hidden="true">{Array.from({ length: 40 }, (_, index) => <i key={index} className={index / 40 * 100 <= parseFloat(progress) ? 'passed' : ''} style={{ '--wave-height': `${18 + ((index * 37 + 19) % 68)}%`, '--bar-delay': `${(index % 9) * -0.08}s` }}/>)}</div>
    <div className="book-audio-seek"><span>{timeLabel(currentTime)}</span><input type="range" min="0" max={duration || 0} step="0.1" value={Math.min(currentTime, duration || 0)} onChange={event => { if (audioRef.current) { audioRef.current.currentTime = Number(event.target.value); setCurrentTime(Number(event.target.value)); } }} aria-label="البحث في التسجيل" disabled={!duration}/><span>{timeLabel(duration)}</span></div>
    <div className="book-audio-controls player-controls"><button className="player-skip player-skip-back" onClick={() => skip(-10)} aria-label="ارجع عشر ثوانٍ"><RotateCcw size={25}/><span>10</span></button><button className="player-play-button" onClick={toggle} aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل التسجيل'}>{playing ? <Pause size={23} fill="currentColor"/> : <Play size={23} fill="currentColor"/>}</button><button className="player-skip player-skip-forward" onClick={() => skip(10)} aria-label="تقدم عشر ثوانٍ"><RotateCcw size={25}/><span>10</span></button><div className="book-audio-rates" aria-label="سرعة الاستماع">{[0.75, 1, 1.25, 1.5].map(value => <button key={value} className={rate === value ? 'selected' : ''} onClick={() => changeRate(value)} aria-pressed={rate === value}>{value}×</button>)}</div></div>
    {onPanelChange && panelTypes.length > 0 && <div className="player-study-actions" dir="rtl"><span>كمل مذاكرتك</span><div>{panelTypes.map(type => {
      const action = panelActions[type];
      if (!action) return null;
      const Icon = action.icon;
      return <button key={type} type="button" className={activePanel === type ? 'selected' : ''} onClick={() => onPanelChange(activePanel === type ? null : type)} disabled={!availablePanels[action.available]} aria-pressed={activePanel === type}><Icon size={18}/>{action.label}</button>;
    })}</div></div>}
    {error && <small className="book-audio-error" role="status" dir="rtl">{error}</small>}
  </div>;
}
