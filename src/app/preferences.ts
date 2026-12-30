import type { Lang } from '../i18n/locale';
import { haptics } from '../services/haptics';
import { initNotifications } from '../services/notifications';
import { settings, type ThemeChoice } from '../store/settings';
import { store } from '../store/store';

/**
 * Tercih değişiklikleri ve yan etkileri. Bekleyen bildirimlerin metni dile,
 * sesi tercihe bağlı olduğu için ikisinde de plan yeniden yazılır.
 */

export function setTheme(theme: ThemeChoice): void {
  settings.set({ theme });
}

export function setLanguage(lang: Lang): void {
  settings.set({ lang });
  // Bildirimdeki düğmelerin yazıları da dile göre değişir.
  initNotifications();
  store.resync();
}

export function setSound(sound: boolean): void {
  settings.set({ sound });
  store.resync();
}

export function setHaptics(enabled: boolean): void {
  settings.set({ haptics: enabled });
  if (enabled) {
    haptics.selection();
  }
}
