export const DAILY_STREAK_SECONDS = 60;

export function localDayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function previousDay(dayKey) {
  const [year, month, day] = dayKey.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  date.setDate(date.getDate() - 1);
  return localDayKey(date);
}

export function normalizeStudyStats(value = {}) {
  value = value && typeof value === 'object' ? value : {};
  const dailySeconds = Object.fromEntries(Object.entries(value.dailySeconds || {})
    .filter(([day, seconds]) => /^\d{4}-\d{2}-\d{2}$/u.test(day) && Number.isFinite(Number(seconds)))
    .map(([day, seconds]) => [day, Math.max(0, Math.floor(Number(seconds)))]));
  const activeDays = new Set((Array.isArray(value.activeDays) ? value.activeDays : [])
    .filter(day => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(day)));
  for (const [day, seconds] of Object.entries(dailySeconds)) {
    if (seconds >= DAILY_STREAK_SECONDS) activeDays.add(day);
  }
  const dailyTotal = Object.values(dailySeconds).reduce((sum, seconds) => sum + seconds, 0);
  return {
    totalSeconds: Math.max(dailyTotal, Math.max(0, Math.floor(Number(value.totalSeconds) || 0))),
    dailySeconds,
    activeDays: [...activeDays].sort(),
  };
}

export function recordActiveSeconds(value, dayKey, seconds) {
  const current = normalizeStudyStats(value);
  const added = Math.max(0, Math.min(30, Math.floor(Number(seconds) || 0)));
  if (!added || !/^\d{4}-\d{2}-\d{2}$/u.test(dayKey)) return current;
  const dailySeconds = { ...current.dailySeconds, [dayKey]: (current.dailySeconds[dayKey] || 0) + added };
  const activeDays = new Set(current.activeDays);
  if (dailySeconds[dayKey] >= DAILY_STREAK_SECONDS) activeDays.add(dayKey);
  return {
    totalSeconds: current.totalSeconds + added,
    dailySeconds,
    activeDays: [...activeDays].sort(),
  };
}

export function currentDailyStreak(activeDays, today = localDayKey()) {
  const active = new Set(activeDays || []);
  let cursor = active.has(today) ? today : previousDay(today);
  let streak = 0;
  while (active.has(cursor) && streak < 3660) {
    streak += 1;
    cursor = previousDay(cursor);
  }
  return streak;
}

export function achievementProgress({ xp = 0, doneLessons = 0, savedCount = 0, totalSeconds = 0, activeDays = 0, streak = 0 } = {}) {
  const minutes = Math.floor(totalSeconds / 60);
  const achievements = [
    { id: 'first-lesson', icon: '🚀', title: 'أول خطوة', description: 'أكمل محاضرتك الأولى.', value: doneLessons, goal: 1, unit: 'محاضرة', tone: 'green' },
    { id: 'five-lessons', icon: '📚', title: 'مستكشف الدروس', description: 'أكمل خمس محاضرات.', value: doneLessons, goal: 5, unit: 'محاضرات', tone: 'green' },
    { id: 'ten-lessons', icon: '🎓', title: 'على الطريق الصح', description: 'أكمل عشر محاضرات.', value: doneLessons, goal: 10, unit: 'محاضرات', tone: 'green' },
    { id: 'ten-saved', icon: '🔖', title: 'قاموسك بيكبر', description: 'احفظ عشر مفردات أو إضافات شخصية.', value: savedCount, goal: 10, unit: 'بطاقات', tone: 'orange' },
    { id: 'thirty-saved', icon: '📖', title: 'جامع الكلمات', description: 'اجمع ثلاثين بطاقة في قائمتك.', value: savedCount, goal: 30, unit: 'بطاقة', tone: 'orange' },
    { id: 'thirty-minutes', icon: '⏱️', title: 'نصف ساعة تركيز', description: 'اقضِ ٣٠ دقيقة نشطة في الموقع.', value: minutes, goal: 30, unit: 'دقيقة', tone: 'purple' },
    { id: 'two-hours', icon: '⌛', title: 'وقت يصنع فرقًا', description: 'اجمع ساعتين من وقت التعلّم النشط.', value: minutes, goal: 120, unit: 'دقيقة', tone: 'purple' },
    { id: 'three-day-streak', icon: '🔥', title: 'ثلاثة أيام متتالية', description: 'ذاكر دقيقة نشطة على الأقل لثلاثة أيام متتالية.', value: streak, goal: 3, unit: 'أيام', tone: 'orange' },
    { id: 'seven-day-streak', icon: '🌟', title: 'أسبوع من الالتزام', description: 'حافظ على الاستريك لمدة سبعة أيام.', value: streak, goal: 7, unit: 'أيام', tone: 'orange' },
    { id: 'fourteen-active-days', icon: '🗓️', title: 'مواظب', description: 'سجّل نشاطًا في أربعة عشر يومًا.', value: activeDays, goal: 14, unit: 'يومًا', tone: 'blue' },
    { id: 'hundred-xp', icon: '⚡', title: '١٠٠ نقطة خبرة', description: 'اجمع مئة نقطة خبرة.', value: xp, goal: 100, unit: 'نقطة', tone: 'yellow' },
    { id: 'five-hundred-xp', icon: '🏅', title: '٥٠٠ نقطة خبرة', description: 'واصل التدريب واجمع خمسمئة نقطة.', value: xp, goal: 500, unit: 'نقطة', tone: 'yellow' },
  ];
  return achievements.map(item => ({
    ...item,
    earned: item.value >= item.goal,
    percent: Math.min(100, Math.round(item.value / item.goal * 100)),
    count: `${Math.min(item.value, item.goal)} / ${item.goal} ${item.unit}`,
  }));
}

export function formatStudyDuration(seconds = 0) {
  const safeSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
  if (safeSeconds < 60) return `${safeSeconds} ثانية`;
  const minutes = Math.floor(safeSeconds / 60);
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours && remainder) return `${hours} س ${remainder} د`;
  if (hours) return `${hours} ساعة`;
  return `${minutes} دقيقة`;
}
