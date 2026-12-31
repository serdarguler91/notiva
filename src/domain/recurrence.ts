import { DAY, HOUR, addDays, addMonthsClamped } from './dates';
import { REPEAT_HOURS, type Repeat } from './types';

type Repeating = Exclude<Repeat, 'none'>;

/**
 * Serinin k. tekrarı (k = 0 çapanın kendisi).
 * Her tekrar çapadan hesaplanır; böylece aylık tekrarda
 * 31 Oca → 28 Şub → 31 Mar olur, 28'e takılıp kalmaz.
 * Gün içi tekrarlar (ör. 2 saatte bir) sabit aralıktır: geçen süre sayılır,
 * yaz saati geçişinde duvar saati kayar ama aralık bozulmaz.
 */
export function occurrenceAt(
  anchorAt: number,
  repeat: Repeating,
  k: number,
): number {
  const hours = REPEAT_HOURS[repeat];
  if (hours) {
    return anchorAt + k * hours * HOUR;
  }
  switch (repeat) {
    case 'daily':
      return addDays(anchorAt, k);
    case 'weekly':
      return addDays(anchorAt, k * 7);
    default:
      return addMonthsClamped(anchorAt, k);
  }
}

function estimateIndex(
  anchorAt: number,
  repeat: Repeating,
  after: number,
): number {
  if (after <= anchorAt) {
    return 0;
  }
  if (repeat === 'monthly') {
    const a = new Date(anchorAt);
    const b = new Date(after);
    const months =
      (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
    return Math.max(0, months - 1);
  }
  const hours = REPEAT_HOURS[repeat];
  const period = hours ? hours * HOUR : repeat === 'daily' ? DAY : 7 * DAY;
  // Yaz saati geçişleri için bir adım geriden başla.
  return Math.max(0, Math.floor((after - anchorAt) / period) - 1);
}

/** `after` anından kesin olarak sonraki ilk tekrarın sıra numarası. */
export function nextIndexAfter(
  anchorAt: number,
  repeat: Repeating,
  after: number,
): number {
  let k = estimateIndex(anchorAt, repeat, after);
  while (occurrenceAt(anchorAt, repeat, k) <= after) {
    k += 1;
  }
  return k;
}

/** `after` anından kesin olarak sonraki ilk tekrar. */
export function nextOccurrenceAfter(
  anchorAt: number,
  repeat: Repeating,
  after: number,
): number {
  return occurrenceAt(
    anchorAt,
    repeat,
    nextIndexAfter(anchorAt, repeat, after),
  );
}

/** `after` anından sonraki ilk `count` tekrar, artan sırada. */
export function occurrencesAfter(
  anchorAt: number,
  repeat: Repeating,
  after: number,
  count: number,
): number[] {
  const out: number[] = [];
  let k = nextIndexAfter(anchorAt, repeat, after);
  for (let i = 0; i < count; i += 1) {
    out.push(occurrenceAt(anchorAt, repeat, k + i));
  }
  return out;
}
