/**
 * Tarih yardımcıları. Intl'e bağımlı değil; Türkçe adlar sabit dizilerden gelir.
 * Tüm hesaplar cihazın yerel saatiyle yapılır, böylece yaz/kış saati
 * geçişlerinde duvar saati (ör. 09:00) korunur.
 */

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export const MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

export const MONTHS_SHORT = [
  'Oca',
  'Şub',
  'Mar',
  'Nis',
  'May',
  'Haz',
  'Tem',
  'Ağu',
  'Eyl',
  'Eki',
  'Kas',
  'Ara',
];

/** Date#getDay() sırasıyla: Pazar = 0 */
export const WEEKDAYS = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

/** Takvim başlığı için, Pazartesi ile başlar */
export const WEEKDAY_INITIALS_MON_FIRST = [
  'Pzt',
  'Sal',
  'Çar',
  'Per',
  'Cum',
  'Cmt',
  'Paz',
];

const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

export function startOfDay(ts: number): number {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Takvim günü ekler; saat/dakika korunur. */
export function addDays(ts: number, days: number): number {
  const d = new Date(ts);
  return new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate() + days,
    d.getHours(),
    d.getMinutes(),
    d.getSeconds(),
    d.getMilliseconds(),
  ).getTime();
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/**
 * Ay ekler. Hedef ayda gün yoksa (ör. 31 Ocak + 1 ay) ayın son gününe
 * sabitlenir. Hesap her zaman verilen tarihten yapılır; çağıran taraf
 * seriyi hep aynı çapadan türetirse kayma birikmez (31 Oca → 28 Şub → 31 Mar).
 */
export function addMonthsClamped(ts: number, months: number): number {
  const d = new Date(ts);
  const total = d.getMonth() + months;
  const year = d.getFullYear() + Math.floor(total / 12);
  const month = ((total % 12) + 12) % 12;
  const day = Math.min(d.getDate(), daysInMonth(year, month));
  return new Date(
    year,
    month,
    day,
    d.getHours(),
    d.getMinutes(),
    d.getSeconds(),
    d.getMilliseconds(),
  ).getTime();
}

export function isSameDay(a: number, b: number): boolean {
  return startOfDay(a) === startOfDay(b);
}

/** b - a, takvim günü cinsinden (yaz saatinden etkilenmez). */
export function calendarDaysBetween(a: number, b: number): number {
  return Math.round((startOfDay(b) - startOfDay(a)) / DAY);
}

export function withTime(ts: number, hours: number, minutes: number): number {
  const d = new Date(ts);
  return new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
    hours,
    minutes,
    0,
    0,
  ).getTime();
}

export function withDate(
  ts: number,
  year: number,
  month: number,
  day: number,
): number {
  const d = new Date(ts);
  return new Date(
    year,
    month,
    day,
    d.getHours(),
    d.getMinutes(),
    0,
    0,
  ).getTime();
}

export function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "27 Aralık" veya yıl farklıysa "3 Ocak 2027" */
export function formatDate(ts: number, now: number, short = false): string {
  const d = new Date(ts);
  const names = short ? MONTHS_SHORT : MONTHS;
  const base = `${d.getDate()} ${names[d.getMonth()]}`;
  return d.getFullYear() === new Date(now).getFullYear()
    ? base
    : `${base} ${d.getFullYear()}`;
}

/** "Bugün", "Yarın", "Dün", yakın günlerde gün adı, diğerlerinde tarih */
export function formatDayLabel(ts: number, now: number): string {
  const diff = calendarDaysBetween(now, ts);
  if (diff === 0) {
    return 'Bugün';
  }
  if (diff === 1) {
    return 'Yarın';
  }
  if (diff === -1) {
    return 'Dün';
  }
  if (diff > 1 && diff < 7) {
    return WEEKDAYS[new Date(ts).getDay()];
  }
  return formatDate(ts, now, true);
}

/** Liste grup başlığı: "Yarın · 28 Aralık Pazartesi" */
export function formatGroupTitle(
  ts: number,
  now: number,
): { title: string; detail: string } {
  const d = new Date(ts);
  const diff = calendarDaysBetween(now, ts);
  const weekday = WEEKDAYS[d.getDay()];
  const date = formatDate(ts, now);
  if (diff === 0) {
    return { title: 'Bugün', detail: `${date} ${weekday}` };
  }
  if (diff === 1) {
    return { title: 'Yarın', detail: `${date} ${weekday}` };
  }
  if (diff === -1) {
    return { title: 'Dün', detail: `${date} ${weekday}` };
  }
  return { title: weekday, detail: date };
}

/** "27 Aralık Pazar" */
export function formatLongDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${WEEKDAYS[d.getDay()]}`;
}

/** "Bugün 09:00", "Yarın 18:30", "3 Oca 09:00" */
export function formatDayAndTime(ts: number, now: number): string {
  return `${formatDayLabel(ts, now)} ${formatTime(ts)}`;
}

/** Şimdiden sonraki ilk tam saat (ör. 14:20 → 15:00). */
export function nextRoundHour(now: number): number {
  const d = new Date(now);
  return new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
    d.getHours() + 1,
    0,
    0,
    0,
  ).getTime();
}

/** Yarın 09:00 */
export function tomorrowMorning(now: number): number {
  return withTime(addDays(now, 1), 9, 0);
}
