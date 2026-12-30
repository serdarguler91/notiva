import { trigger } from 'react-native-haptic-feedback';

import { settings } from '../store/settings';

const options = {
  enableVibrateFallback: false,
  ignoreAndroidSystemSettings: false,
};

const fire = (type: Parameters<typeof trigger>[0]) => {
  if (!settings.get().haptics) {
    return;
  }
  try {
    trigger(type, options);
  } catch {
    // Titreşim hiçbir zaman akışı bozmamalı.
  }
};

export const haptics = {
  /** Düğme, satır dokunuşu */
  light: () => fire('impactLight'),
  /** Ekle, kaydet gibi belirgin eylemler */
  medium: () => fire('impactMedium'),
  /** Seçici, sekme değişimi */
  selection: () => fire('selection'),
  /** Tamamlandı */
  success: () => fire('notificationSuccess'),
  /** Silme onayı */
  warning: () => fire('notificationWarning'),
};
