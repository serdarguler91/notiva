import { Linking } from 'react-native';
import notifee, {
  AuthorizationStatus,
  EventType,
  TriggerType,
  type Event,
  type TimestampTrigger,
} from 'react-native-notify-kit';

import { planNotifications, type PlannedNotification } from '../domain/planner';
import { effectiveAt, isCompleted } from '../domain/reminders';
import type { Reminder } from '../domain/types';
import { strings } from '../i18n/locale';
import { settings as preferences } from '../store/settings';
import type {
  DueListener,
  NotificationAction,
  PermissionState,
} from './notificationTypes';

/**
 * Yerel bildirimler (react-native-notify-kit). Sunucu, push ve
 * aps-environment yok; her şey cihazda planlanır.
 */

const CATEGORY_ID = 'reminder';

type ActionHandler = (
  action: NotificationAction,
  reminderId: string,
) => void | Promise<void>;

let actionHandler: ActionHandler | null = null;

export function setNotificationActionHandler(handler: ActionHandler): void {
  actionHandler = handler;
}

/**
 * Kategori: bildirimdeki düğmeler. `foreground: true` uygulamayı açar.
 * Dil değişince yeniden çağrılır; düğme yazıları geçerli dilden gelir.
 */
export async function initNotifications(): Promise<void> {
  const L = strings().notification;
  try {
    await notifee.setNotificationCategories([
      {
        id: CATEGORY_ID,
        actions: [
          { id: 'done', title: L.done, foreground: true },
          { id: 'snooze:10m', title: L.snooze10m, foreground: true },
          { id: 'snooze:1h', title: L.snooze1h, foreground: true },
          { id: 'snooze:tomorrow', title: L.snoozeTomorrow, foreground: true },
        ],
      },
    ]);
  } catch (e) {
    console.warn('[bildirim] kategori ayarlanamadı', e);
  }
}

function toState(status: AuthorizationStatus): PermissionState {
  if (
    status === AuthorizationStatus.AUTHORIZED ||
    status === AuthorizationStatus.PROVISIONAL
  ) {
    return 'granted';
  }
  return status === AuthorizationStatus.DENIED ? 'denied' : 'undetermined';
}

export async function getPermissionState(): Promise<PermissionState> {
  try {
    const settings = await notifee.getNotificationSettings();
    return toState(settings.authorizationStatus);
  } catch {
    return 'undetermined';
  }
}

/** İzin sorulmadıysa sistem penceresini gösterir. */
export async function requestPermission(): Promise<PermissionState> {
  try {
    const settings = await notifee.requestPermission({
      alert: true,
      sound: true,
      badge: false,
    });
    return toState(settings.authorizationStatus);
  } catch {
    return 'undetermined';
  }
}

export function openNotificationSettings(): void {
  Linking.openSettings().catch(() => {});
}

// ---------------------------------------------------------------------------
// Planlama
// ---------------------------------------------------------------------------

/** Bu oturumda sisteme en son yazılan içerik; değişmeyenler yeniden yazılmaz. */
const applied = new Map<string, string>();
let queue: Promise<void> = Promise.resolve();

const signature = (p: PlannedNotification, sound: boolean) =>
  `${p.fireAt}|${p.title}|${p.body}|${sound ? 1 : 0}`;

async function applyPlan(reminders: Reminder[]): Promise<void> {
  const now = Date.now();
  const plan = planNotifications(reminders, now);
  const wanted = new Set(plan.map(p => p.id));
  const { sound } = preferences.get();

  // 1) Planda olmayan bekleyen bildirimleri kaldır.
  const pending = await notifee.getTriggerNotificationIds();
  const stale = pending.filter(id => !wanted.has(id));
  if (stale.length > 0) {
    await notifee.cancelTriggerNotifications(stale);
    stale.forEach(id => applied.delete(id));
  }
  const pendingSet = new Set(pending);

  // 2) Planı yaz. Aynı kimlikle oluşturmak var olanın yerine geçer; bu yüzden
  //    her açılışta yeniden planlamak bildirimleri çiftlemez.
  for (const p of plan) {
    if (p.fireAt <= Date.now() + 500) {
      continue;
    }
    const sig = signature(p, sound);
    if (pendingSet.has(p.id) && applied.get(p.id) === sig) {
      continue;
    }
    const trigger: TimestampTrigger = {
      type: TriggerType.TIMESTAMP,
      timestamp: p.fireAt,
    };
    try {
      await notifee.createTriggerNotification(
        {
          id: p.id,
          title: p.title,
          body: p.body,
          data: { reminderId: p.reminderId },
          ios: {
            categoryId: CATEGORY_ID,
            ...(sound ? { sound: 'default' } : null),
            foregroundPresentationOptions: {
              banner: true,
              list: true,
              sound,
              badge: false,
            },
          },
        },
        trigger,
      );
      applied.set(p.id, sig);
    } catch (e) {
      console.warn('[bildirim] planlanamadı', p.id, e);
    }
  }

  // 3) Artık geçerli olmayan (tamamlanmış, ertelenmiş, silinmiş) işlerin
  //    bildirim merkezinde kalan bildirimlerini temizle.
  try {
    const byId = new Map(reminders.map(r => [r.id, r]));
    const displayed = await notifee.getDisplayedNotifications();
    const obsolete = displayed
      .filter(d => {
        const reminderId = d.notification.data?.reminderId;
        if (typeof reminderId !== 'string' || !d.id) {
          return false;
        }
        const r = byId.get(reminderId);
        return !r || isCompleted(r) || effectiveAt(r) > now;
      })
      .map(d => d.id as string);
    if (obsolete.length > 0) {
      await notifee.cancelDisplayedNotifications(obsolete);
    }
  } catch {
    // Temizlik başarısız olsa da plan geçerlidir.
  }
}

/**
 * Bekleyen bildirimleri hatırlatıcılarla eşitler. Çağrılar sıraya alınır;
 * art arda gelen değişiklikler birbirinin üstüne yazmaz.
 */
export function syncNotifications(reminders: Reminder[]): Promise<void> {
  queue = queue
    .then(() => applyPlan(reminders))
    .catch(e => console.warn('[bildirim] eşitleme', e));
  return queue;
}

// ---------------------------------------------------------------------------
// Olaylar
// ---------------------------------------------------------------------------

const recent = new Map<string, number>();

/** Aynı dokunuş birden çok kanaldan (ön plan, arka plan, ilk bildirim) gelebilir. */
function isDuplicate(key: string): boolean {
  const now = Date.now();
  for (const [k, t] of recent) {
    if (now - t > 5000) {
      recent.delete(k);
    }
  }
  if (recent.has(key)) {
    return true;
  }
  recent.set(key, now);
  return false;
}

function toAction(pressActionId: string | undefined): NotificationAction {
  switch (pressActionId) {
    case 'done':
      return { type: 'done' };
    case 'snooze:10m':
      return { type: 'snooze', option: '10m' };
    case 'snooze:1h':
      return { type: 'snooze', option: '1h' };
    case 'snooze:tomorrow':
      return { type: 'snooze', option: 'tomorrow' };
    default:
      return { type: 'open' };
  }
}

async function dispatch(
  notificationId: string | undefined,
  reminderId: unknown,
  pressActionId: string | undefined,
): Promise<void> {
  if (typeof reminderId !== 'string') {
    return;
  }
  const action = toAction(pressActionId);
  if (isDuplicate(`${notificationId}|${action.type}|${pressActionId ?? ''}`)) {
    return;
  }
  await actionHandler?.(action, reminderId);
}

async function onEvent({ type, detail }: Event): Promise<void> {
  if (type !== EventType.PRESS && type !== EventType.ACTION_PRESS) {
    return;
  }
  const n = detail.notification;
  await dispatch(
    n?.id,
    n?.data?.reminderId,
    type === EventType.ACTION_PRESS ? detail.pressAction?.id : undefined,
  );
}

/** index.js içinde, AppRegistry'den önce çağrılır. */
export function registerBackgroundHandler(): void {
  notifee.onBackgroundEvent(onEvent);
}

export function registerForegroundHandler(): () => void {
  return notifee.onForegroundEvent(event => {
    onEvent(event).catch(() => {});
  });
}

/** Uygulama bir bildirimle (ya da düğmesiyle) açıldıysa onu işler. */
export async function consumeInitialNotification(): Promise<void> {
  try {
    const initial = await notifee.getInitialNotification();
    if (initial) {
      const id = initial.pressAction?.id;
      await dispatch(
        initial.notification.id,
        initial.notification.data?.reminderId,
        id && id !== 'default' ? id : undefined,
      );
    }
  } catch {
    // yok say
  }
}

/** Yalnızca web'de uygulama içi uyarı vardır; iOS'ta sistem bildirimi gösterilir. */
export function subscribeDue(_listener: DueListener): () => void {
  return () => {};
}
