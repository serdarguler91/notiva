/** Menüdeki sırayla: önce gün içi aralıklar, sonra günlük ve üstü. */
export const REPEATS = [
  'none',
  'h1',
  'h2',
  'h3',
  'h4',
  'h6',
  'h8',
  'h12',
  'daily',
  'weekly',
  'monthly',
] as const;

export type Repeat = (typeof REPEATS)[number];

/** Gün içi tekrarların aralığı (saat). Diğer tekrarlarda yoktur. */
export const REPEAT_HOURS: Partial<Record<Repeat, number>> = {
  h1: 1,
  h2: 2,
  h3: 3,
  h4: 4,
  h6: 6,
  h8: 8,
  h12: 12,
};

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
