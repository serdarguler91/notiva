import { LayoutAnimation, Platform } from 'react-native';

import { formatDayAndTime } from '../domain/dates';
import { strings } from '../i18n/locale';
import { snoozeTarget } from '../domain/reminders';
import type { Reminder, SnoozeOption } from '../domain/types';
import { haptics } from '../services/haptics';
import { store } from '../store/store';
import { showToast } from './toast';
import { inTransition } from './transition';

/**
 * Hatırlatıcı eylemleri: depo değişikliği + titreşim + geri alınabilir bilgi.
 * Liste, düzenleyici, hızlı işlemler ve bildirim uyarısı aynı işlevleri kullanır.
 */

/**
 * Yalnızca yer değiştirme ve silinme canlandırılır. "create" bilerek yok:
 * yeni eklenen cam yüzeylere saydamlık animasyonu uygulanırsa iOS'ta cam bozulur.
 */
export function animateLayout(duration = 260): void {
  if (Platform.OS !== 'web' && !inTransition()) {
    LayoutAnimation.configureNext({
      duration,
      update: { type: 'easeInEaseOut' },
      delete: { type: 'easeInEaseOut', property: 'opacity' },
    });
  }
}

const undo = (before: Reminder) => () => {
  animateLayout();
  store.restore(before);
};

export function complete(r: Reminder, withHaptic = true): void {
  const before = store.complete(r.id);
  if (!before) {
    return;
  }
  if (withHaptic) {
    haptics.success();
  }
  animateLayout();
  const after = store.get(r.id);
  const L = strings().toast;
  showToast(
    r.repeat === 'none' || !after
      ? L.completed
      : L.next(formatDayAndTime(after.dueAt, Date.now())),
    undo(before),
  );
}

export function uncomplete(r: Reminder): void {
  animateLayout();
  store.uncomplete(r.id);
}

export function snooze(r: Reminder, option: SnoozeOption): void {
  const target = snoozeTarget(option, Date.now());
  const before = store.snooze(r.id, option);
  if (!before) {
    return;
  }
  haptics.light();
  animateLayout();
  showToast(
    strings().toast.snoozed(formatDayAndTime(target, Date.now())),
    undo(before),
  );
}

export function remove(r: Reminder): void {
  const before = store.remove(r.id);
  if (!before) {
    return;
  }
  animateLayout();
  showToast(strings().toast.deleted, undo(before));
}

export function clearCompleted(): void {
  animateLayout();
  store.clearCompleted();
  showToast(strings().toast.cleared);
}
