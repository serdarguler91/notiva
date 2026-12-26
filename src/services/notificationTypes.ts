import type { SnoozeOption } from '../domain/types';

export type PermissionState = 'granted' | 'denied' | 'undetermined';

export type NotificationAction =
  | { type: 'open' }
  | { type: 'done' }
  | { type: 'snooze'; option: SnoozeOption };

/** Uygulama açıkken vakti gelen hatırlatıcı (web'de uygulama içi uyarı için). */
export type DueListener = (reminderId: string) => void;
