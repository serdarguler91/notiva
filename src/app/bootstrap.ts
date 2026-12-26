import { MINUTE } from '../domain/dates';
import { effectiveAt, isCompleted } from '../domain/reminders';
import {
  registerBackgroundHandler,
  setNotificationActionHandler,
} from '../services/notifications';
import { store } from '../store/store';
import { requestOpenReminder } from './events';

/**
 * Uygulama çizilmeden önce (index.js) bir kez çalışır: bildirim düğmeleri
 * uygulamayı soğuk başlattığında da eylemin işlenebilmesi için.
 */
setNotificationActionHandler(async (action, reminderId) => {
  await store.ready;
  const reminder = store.get(reminderId);
  if (!reminder) {
    return;
  }
  switch (action.type) {
    case 'done':
      // Yalnızca vakti gelmiş tekrarı tamamla; eski bir bildirimden gelen
      // dokunuş, sıradaki tekrarı yanlışlıkla atlatmasın.
      if (
        !isCompleted(reminder) &&
        effectiveAt(reminder) <= Date.now() + MINUTE
      ) {
        store.complete(reminderId);
      }
      break;
    case 'snooze':
      store.snooze(reminderId, action.option);
      break;
    case 'open':
      requestOpenReminder(reminderId);
      break;
  }
});

registerBackgroundHandler();
