import { strings } from '../i18n/locale';

/**
 * Tarih yardımcıları. Intl'e bağımlı değil; ay ve gün adları geçerli dilin
 * sözlüğünden (i18n) gelir.
 * Tüm hesaplar cihazın yerel saatiyle yapılır, böylece yaz/kış saati
 * geçişlerinde duvar saati (ör. 09:00) korunur.
 */

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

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
  const L = strings();
  const d = new Date(ts);
  const names = short ? L.monthsShort : L.months;
  return L.date(
    d.getDate(),
    names[d.getMonth()],
    d.getFullYear() === new Date(now).getFullYear() ? null : d.getFullYear(),
  );
}

export const weekdayName = (ts: number): string =>
  strings().weekdays[new Date(ts).getDay()];

/** "Bugün", "Yarın", "Dün", yakın günlerde gün adı, diğerlerinde tarih */
export function formatDayLabel(ts: number, now: number): string {
  const L = strings();
  const diff = calendarDaysBetween(now, ts);
  if (diff === 0) {
    return L.today;
  }
  if (diff === 1) {
    return L.tomorrow;
  }
  if (diff === -1) {
    return L.yesterday;
  }
  if (diff > 1 && diff < 7) {
    return weekdayName(ts);
  }
  return formatDate(ts, now, true);
}

/** "27 Aralık Pazar" */
export function formatDateWithWeekday(ts: number, now: number): string {
  return strings().dateWithWeekday(formatDate(ts, now), weekdayName(ts));
}

/** Liste grup başlığı: "Yarın · 28 Aralık Pazartesi" */
export function formatGroupTitle(
  ts: number,
  now: number,
): { title: string; detail: string } {
  const L = strings();
  const diff = calendarDaysBetween(now, ts);
  const title =
    diff === 0
      ? L.today
      : diff === 1
      ? L.tomorrow
      : diff === -1
      ? L.yesterday
      : null;
  return title
    ? { title, detail: formatDateWithWeekday(ts, now) }
    : { title: weekdayName(ts), detail: formatDate(ts, now) };
}

/** Bugün sekmesinin üst satırı: "27 Aralık · Pazar" */
export function formatDateCaption(ts: number): string {
  return strings().dateCaption(formatDate(ts, ts), weekdayName(ts));
}

/** Düzenleyicideki tarih değeri: "Yarın, 28 Aralık" ya da "3 Ocak Pazar" */
export function formatEditorDate(ts: number, now: number): string {
  return Math.abs(calendarDaysBetween(now, ts)) <= 1
    ? strings().dayAndDate(formatDayLabel(ts, now), formatDate(ts, now))
    : formatDateWithWeekday(ts, now);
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
