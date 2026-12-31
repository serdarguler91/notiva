import { strings } from '../i18n/locale';
import { formatTime } from './dates';
import { occurrencesAfter } from './recurrence';
import { isCompleted } from './reminders';
import type { Reminder, Repeat } from './types';

/**
 * Bildirim planlayıcı (saf fonksiyon; platformdan bağımsız, testlenebilir).
 *
 * iOS aynı anda en fazla 64 bekleyen yerel bildirim tutar; fazlası sessizce
 * atılır. Bu yüzden her şey tek seferlik (one-shot) bildirim olarak ve bir
 * bütçe dahilinde planlanır:
 *
 *  1. Önce her etkin hatırlatıcının EN YAKIN uyarısına yer ayrılır.
 *  2. Kalan yer, tekrarlı işlerin sonraki tekrarlarıyla zaman sırasına göre
 *     doldurulur (günlük/haftalık/aylık için ufuk sınırlıdır).
 *
 * Uygulama her açıldığında plan yeniden hesaplandığı için ufuk kendiliğinden
 * ileri kayar. Kimlikler deterministiktir (hatırlatıcı + zaman); aynı plan
 * tekrar uygulanınca bildirimler çiftlenmez.
 */

export const IOS_PENDING_LIMIT = 64;
/** Sınırın altında küçük bir pay bırakılır. */
export const DEFAULT_BUDGET = 60;

/** Bir hatırlatıcı için en fazla kaç ileri tarihli bildirim planlanır. */
export const HORIZON: Record<Repeat, number> = {
  none: 1,
  // Gün içi tekrarlar bütçeyi hızlı tüketir: yaklaşık bir-üç gün ilerisi
  // planlanır, uygulama açıldıkça ufuk ileri kayar.
  h1: 24,
  h2: 14,
  h3: 10,
  h4: 8,
  h6: 8,
  h8: 6,
  h12: 6,
  daily: 14,
  weekly: 8,
  monthly: 6,
};

export interface PlannedNotification {
  /** Deterministik kimlik: `${reminderId}@${saniye}` */
  id: string;
  reminderId: string;
  fireAt: number;
  title: string;
  body: string;
}

/** Bir hatırlatıcının şu andan sonraki istenen uyarı zamanları, artan sırada. */
export function alertTimes(
  r: Reminder,
  now: number,
  limit = HORIZON[r.repeat],
): number[] {
  if (isCompleted(r) || limit <= 0) {
    return [];
  }
  const times: number[] = [];
  const snoozed = r.snoozedUntil !== null && r.snoozedUntil > now;
  if (snoozed) {
    times.push(r.snoozedUntil as number);
  } else if (r.dueAt > now) {
    times.push(r.dueAt);
  }
  if (r.repeat !== 'none' && times.length < limit) {
    // Geçerli tekrardan ve varsa ertelemeden sonraki tekrarlar. Ertelenen
    // süre içine düşen tekrarlar bilerek atlanır.
    const floor = Math.max(
      now,
      r.dueAt,
      snoozed ? (r.snoozedUntil as number) : 0,
    );
    times.push(
      ...occurrencesAfter(r.anchorAt, r.repeat, floor, limit - times.length),
    );
  }
  return times;
}

function bodyFor(r: Reminder, fireAt: number): string {
  if (r.note) {
    return r.note;
  }
  const L = strings();
  const time = formatTime(fireAt);
  return r.repeat === 'none'
    ? L.notification.at(time)
    : `${L.repeat[r.repeat]} · ${time}`;
}

export function notificationId(reminderId: string, fireAt: number): string {
  return `${reminderId}@${Math.floor(fireAt / 1000)}`;
}

export function planNotifications(
  reminders: Reminder[],
  now: number,
  budget = DEFAULT_BUDGET,
): PlannedNotification[] {
  const first: PlannedNotification[] = [];
  const rest: PlannedNotification[] = [];

  for (const r of reminders) {
    const times = alertTimes(r, now);
    times.forEach((fireAt, i) => {
      const entry: PlannedNotification = {
        id: notificationId(r.id, fireAt),
        reminderId: r.id,
        fireAt,
        title: r.title,
        body: bodyFor(r, fireAt),
      };
      (i === 0 ? first : rest).push(entry);
    });
  }

  const byTime = (a: PlannedNotification, b: PlannedNotification) =>
    a.fireAt - b.fireAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  first.sort(byTime);
  rest.sort(byTime);

  const chosen = first.slice(0, budget);
  if (chosen.length < budget) {
    chosen.push(...rest.slice(0, budget - chosen.length));
  }
  return chosen.sort(byTime);
}
