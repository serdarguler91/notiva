export type Repeat = 'none' | 'daily' | 'weekly' | 'monthly';

export type SnoozeOption = '10m' | '1h' | 'tomorrow';

export interface Reminder {
  id: string;
  title: string;
  note: string;
  /** Geçerli tekrarın planlanan zamanı (epoch ms). */
  dueAt: number;
  /**
   * Tekrar serisinin çapası: kullanıcının seçtiği tarih/saat. Aylık tekrarda
   * "ayın 31'i" bilgisini korumak için tekrarlar hep buradan türetilir.
   */
  anchorAt: number;
  repeat: Repeat;
  /** Ertelendiyse uyarının verileceği zaman; seriyi kaydırmaz. */
  snoozedUntil: number | null;
  /** Yalnızca tekrarsız hatırlatıcılar "tamamlanan"a düşer. */
  completedAt: number | null;
  /** Tekrarlı işlerde son tamamlanma zamanı. */
  lastCompletedAt: number | null;
  /** Belgeler klasörüne göreli görsel yolu, ör. "attachments/abc.jpg". */
  image: string | null;
  createdAt: number;
  updatedAt: number;
}

/** Düzenleyicinin ürettiği alanlar. */
export interface ReminderDraft {
  title: string;
  note: string;
  dueAt: number;
  repeat: Repeat;
  image: string | null;
}

export const REPEAT_LABELS: Record<Repeat, string> = {
  none: 'Yok',
  daily: 'Günlük',
  weekly: 'Haftalık',
  monthly: 'Aylık',
};

export const REPEAT_SENTENCE: Record<Repeat, string> = {
  none: 'Tekrar yok',
  daily: 'Her gün',
  weekly: 'Her hafta',
  monthly: 'Her ay',
};

export const SNOOZE_LABELS: Record<SnoozeOption, string> = {
  '10m': '10 dk',
  '1h': '1 saat',
  tomorrow: 'Yarın',
};
