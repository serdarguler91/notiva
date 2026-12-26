import { planNotifications } from '../domain/planner';
import type { Reminder } from '../domain/types';
import type {
  DueListener,
  NotificationAction,
  PermissionState,
} from './notificationTypes';

/**
 * Tarayıcı karşılığı. Sekme açıkken zamanlayıcılarla çalışır: vakti gelen
 * hatırlatıcı uygulama içinde bir uyarı olarak gösterilir, izin verildiyse
 * tarayıcı bildirimi de çıkar. Asıl davranış iOS'taki notifications.ts'tedir.
 */

type ActionHandler = (
  action: NotificationAction,
  reminderId: string,
) => void | Promise<void>;

const MAX_TIMEOUT = 2_000_000_000; // setTimeout üst sınırına yakın (~23 gün)
const g = globalThis as any;

let actionHandler: ActionHandler | null = null;
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const dueListeners = new Set<DueListener>();

export function setNotificationActionHandler(handler: ActionHandler): void {
  actionHandler = handler;
}

export async function initNotifications(): Promise<void> {}

export async function getPermissionState(): Promise<PermissionState> {
  if (!g.Notification) {
    return 'granted';
  }
  // Tarayıcıda uygulama içi uyarı her zaman çalışır; "kapalı" uyarısı göstermeyiz.
  return g.Notification.permission === 'default' ? 'undetermined' : 'granted';
}

export async function requestPermission(): Promise<PermissionState> {
  try {
    if (g.Notification && g.Notification.permission === 'default') {
      await g.Notification.requestPermission();
    }
  } catch {
    // yok say
  }
  return 'granted';
}

export function openNotificationSettings(): void {}

function fire(reminderId: string, title: string, body: string): void {
  dueListeners.forEach(l => l(reminderId));
  try {
    if (
      g.Notification &&
      g.Notification.permission === 'granted' &&
      g.document?.hidden
    ) {
      const n = new g.Notification(title, {
        body,
        tag: reminderId,
        icon: '/icon-192.png',
      });
      n.onclick = () => {
        g.focus?.();
        actionHandler?.({ type: 'open' }, reminderId);
        n.close();
      };
    }
  } catch {
    // yok say
  }
}

export function syncNotifications(reminders: Reminder[]): Promise<void> {
  timers.forEach(t => clearTimeout(t));
  timers.clear();
  const now = Date.now();
  for (const p of planNotifications(reminders, now)) {
    const delay = p.fireAt - now;
    if (delay > 0 && delay < MAX_TIMEOUT) {
      timers.set(
        p.id,
        setTimeout(() => {
          timers.delete(p.id);
          fire(p.reminderId, p.title, p.body);
        }, delay),
      );
    }
  }
  return Promise.resolve();
}

export function registerBackgroundHandler(): void {}

export function registerForegroundHandler(): () => void {
  return () => {};
}

export async function consumeInitialNotification(): Promise<void> {}

export function subscribeDue(listener: DueListener): () => void {
  dueListeners.add(listener);
  return () => {
    dueListeners.delete(listener);
  };
}
