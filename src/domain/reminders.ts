import { HOUR, MINUTE, addDays, startOfDay, tomorrowMorning } from './dates';
import { nextOccurrenceAfter } from './recurrence';
import type { Reminder, ReminderDraft, SnoozeOption } from './types';

export function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** Uyarının verileceği an: ertelendiyse erteleme zamanı, değilse planlanan zaman. */
export function effectiveAt(r: Reminder): number {
  return r.snoozedUntil ?? r.dueAt;
}

export function isCompleted(r: Reminder): boolean {
  return r.completedAt !== null;
}

export function isOverdue(r: Reminder, now: number): boolean {
  return !isCompleted(r) && effectiveAt(r) < now;
}

export function createReminder(
  draft: ReminderDraft,
  now: number,
  id = newId(),
): Reminder {
  return {
    id,
    title: draft.title.trim(),
    note: draft.note.trim(),
    dueAt: draft.dueAt,
    anchorAt: draft.dueAt,
    repeat: draft.repeat,
    snoozedUntil: null,
    completedAt: null,
    lastCompletedAt: null,
    image: draft.image,
    createdAt: now,
    updatedAt: now,
  };
}

export function applyDraft(
  r: Reminder,
  draft: ReminderDraft,
  now: number,
): Reminder {
  const scheduleChanged = draft.dueAt !== r.dueAt || draft.repeat !== r.repeat;
  return {
    ...r,
    title: draft.title.trim(),
    note: draft.note.trim(),
    image: draft.image,
    repeat: draft.repeat,
    dueAt: draft.dueAt,
    // Zaman ya da tekrar değiştiyse seri yeni tarihten başlar, erteleme düşer
    // ve tamamlanmış bir hatırlatıcı yeniden etkinleşir.
    anchorAt: scheduleChanged ? draft.dueAt : r.anchorAt,
    snoozedUntil: scheduleChanged ? null : r.snoozedUntil,
    completedAt: scheduleChanged ? null : r.completedAt,
    updatedAt: now,
  };
}

/**
 * Tamamla. Tekrarsız iş "tamamlanan"a geçer; tekrarlı iş serinin şu andan
 * (ve geçerli tekrardan) sonraki ilk tarihine ilerler.
 */
export function completeReminder(r: Reminder, now: number): Reminder {
  if (r.repeat === 'none') {
    return { ...r, completedAt: now, snoozedUntil: null, updatedAt: now };
  }
  return {
    ...r,
    dueAt: nextOccurrenceAfter(r.anchorAt, r.repeat, Math.max(now, r.dueAt)),
    snoozedUntil: null,
    lastCompletedAt: now,
    updatedAt: now,
  };
}

export function uncompleteReminder(r: Reminder, now: number): Reminder {
  return { ...r, completedAt: null, updatedAt: now };
}

export function snoozeTarget(option: SnoozeOption, now: number): number {
  switch (option) {
    case '10m':
      return now + 10 * MINUTE;
    case '1h':
      return now + HOUR;
    case 'tomorrow':
      return tomorrowMorning(now);
  }
}

export function snoozeReminder(
  r: Reminder,
  option: SnoozeOption,
  now: number,
): Reminder {
  return {
    ...r,
    snoozedUntil: snoozeTarget(option, now),
    completedAt: null,
    updatedAt: now,
  };
}

// ---------------------------------------------------------------------------
// Bölümler
// ---------------------------------------------------------------------------

export interface Sections {
  /** Gecikenler dahil, bugün bitmeden uyarı verecek etkin işler. */
  today: Reminder[];
  /** Yarından itibaren. */
  upcoming: Reminder[];
  completed: Reminder[];
}

export function buildSections(reminders: Reminder[], now: number): Sections {
  const tomorrow = addDays(startOfDay(now), 1);
  const today: Reminder[] = [];
  const upcoming: Reminder[] = [];
  const completed: Reminder[] = [];
  for (const r of reminders) {
    if (isCompleted(r)) {
      completed.push(r);
    } else if (effectiveAt(r) < tomorrow) {
      today.push(r);
    } else {
      upcoming.push(r);
    }
  }
  const byTime = (a: Reminder, b: Reminder) =>
    effectiveAt(a) - effectiveAt(b) || a.createdAt - b.createdAt;
  today.sort(byTime);
  upcoming.sort(byTime);
  completed.sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  return { today, upcoming, completed };
}

export interface DayGroup {
  /** Günün başlangıcı (epoch ms); liste anahtarı olarak da kullanılır. */
  day: number;
  items: Reminder[];
}

/** Zaman sırasına dizilmiş listeyi takvim günlerine böler. */
export function groupByDay(
  sorted: Reminder[],
  timeOf: (r: Reminder) => number,
): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const r of sorted) {
    const day = startOfDay(timeOf(r));
    const last = groups[groups.length - 1];
    if (last && last.day === day) {
      last.items.push(r);
    } else {
      groups.push({ day, items: [r] });
    }
  }
  return groups;
}

// ---------------------------------------------------------------------------
// Arama
// ---------------------------------------------------------------------------

const FOLD: Record<string, string> = {
  İ: 'i',
  I: 'i',
  ı: 'i',
  Ş: 's',
  ş: 's',
  Ğ: 'g',
  ğ: 'g',
  Ü: 'u',
  ü: 'u',
  Ö: 'o',
  ö: 'o',
  Ç: 'c',
  ç: 'c',
  Â: 'a',
  â: 'a',
  Î: 'i',
  î: 'i',
  Û: 'u',
  û: 'u',
};

/** Türkçe harfleri sadeleştirir: "Çay İÇ" → "cay ic". Motorun yerel ayarına güvenmez. */
export function foldText(s: string): string {
  return s.replace(/[İIıŞşĞğÜüÖöÇçÂâÎîÛû]/g, ch => FOLD[ch]).toLowerCase();
}

export function searchReminders(
  reminders: Reminder[],
  query: string,
): Reminder[] {
  const terms = foldText(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) {
    return [];
  }
  return reminders.filter(r => {
    const haystack = foldText(`${r.title}\n${r.note}`);
    return terms.every(t => haystack.includes(t));
  });
}
