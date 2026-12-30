import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import {
  applyDraft,
  completeReminder,
  createReminder,
  isCompleted,
  snoozeReminder,
  uncompleteReminder,
} from '../domain/reminders';
import type {
  Reminder,
  ReminderDraft,
  Repeat,
  SnoozeOption,
} from '../domain/types';
import { deleteAttachment, pruneAttachments } from '../services/attachments';
import { syncNotifications } from '../services/notifications';
import { settings } from './settings';

/**
 * Uygulama durumu. React'ten bağımsız tek bir modül deposudur; böylece
 * bildirim düğmeleri (uygulama henüz çizilmeden) aynı veriye erişebilir.
 * Veriler AsyncStorage'da tek bir JSON anahtarında durur.
 */

const STORAGE_KEY = 'notiva:reminders:v1';

export interface State {
  ready: boolean;
  reminders: Reminder[];
}

let state: State = { ready: false, reminders: [] };
const listeners = new Set<() => void>();

const getState = () => state;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

let writing: Promise<void> = Promise.resolve();

function persist(reminders: Reminder[]): void {
  const payload = JSON.stringify({ version: 1, reminders });
  writing = writing
    .then(() => AsyncStorage.setItem(STORAGE_KEY, payload))
    .catch(e => console.warn('[depo] yazılamadı', e));
}

function commit(reminders: Reminder[]): void {
  state = { ready: true, reminders };
  listeners.forEach(l => l());
  persist(reminders);
  syncNotifications(reminders);
}

const REPEATS: Repeat[] = ['none', 'daily', 'weekly', 'monthly'];
const num = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null;

/** Bozuk ya da eski kayıtları ayıklar; eksik alanları tamamlar. */
function sanitize(raw: unknown): Reminder[] {
  const list = Array.isArray((raw as any)?.reminders)
    ? (raw as any).reminders
    : [];
  const out: Reminder[] = [];
  for (const item of list) {
    const dueAt = num(item?.dueAt);
    if (
      !item ||
      typeof item.id !== 'string' ||
      typeof item.title !== 'string' ||
      dueAt === null
    ) {
      continue;
    }
    out.push({
      id: item.id,
      title: item.title,
      note: typeof item.note === 'string' ? item.note : '',
      dueAt,
      anchorAt: num(item.anchorAt) ?? dueAt,
      repeat: REPEATS.includes(item.repeat) ? item.repeat : 'none',
      snoozedUntil: num(item.snoozedUntil),
      completedAt: num(item.completedAt),
      lastCompletedAt: num(item.lastCompletedAt),
      image: typeof item.image === 'string' ? item.image : null,
      createdAt: num(item.createdAt) ?? dueAt,
      updatedAt: num(item.updatedAt) ?? dueAt,
    });
  }
  return out;
}

async function load(): Promise<void> {
  // Bildirim metinleri dile, sesi tercihe bağlı: önce tercihler okunur.
  await settings.ready;
  let reminders: Reminder[] = [];
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      reminders = sanitize(JSON.parse(raw));
    }
  } catch (e) {
    console.warn('[depo] okunamadı', e);
  }
  state = { ready: true, reminders };
  listeners.forEach(l => l());
  // Her açılışta: bildirimleri yeniden planla, sahipsiz görselleri temizle.
  syncNotifications(reminders);
  pruneAttachments(reminders.map(r => r.image));
}

/** Depo diskten yüklendiğinde çözülür. */
const ready: Promise<void> = load();

const find = (id: string) => state.reminders.find(r => r.id === id);

function replace(next: Reminder): void {
  commit(state.reminders.map(r => (r.id === next.id ? next : r)));
}

export const store = {
  getState,
  subscribe,
  ready,
  get: find,

  add(draft: ReminderDraft): Reminder {
    const reminder = createReminder(draft, Date.now());
    commit([...state.reminders, reminder]);
    return reminder;
  },

  update(id: string, draft: ReminderDraft): void {
    const current = find(id);
    if (!current) {
      return;
    }
    if (current.image && current.image !== draft.image) {
      deleteAttachment(current.image);
    }
    replace(applyDraft(current, draft, Date.now()));
  },

  /** Tamamlar; geri almak için önceki hali döndürür. */
  complete(id: string): Reminder | null {
    const current = find(id);
    if (!current || isCompleted(current)) {
      return null;
    }
    replace(completeReminder(current, Date.now()));
    return current;
  },

  uncomplete(id: string): void {
    const current = find(id);
    if (current) {
      replace(uncompleteReminder(current, Date.now()));
    }
  },

  snooze(id: string, option: SnoozeOption): Reminder | null {
    const current = find(id);
    if (!current) {
      return null;
    }
    replace(snoozeReminder(current, option, Date.now()));
    return current;
  },

  /** Geri al: hatırlatıcıyı verilen eski haline döndürür (silinmişse geri ekler). */
  restore(snapshot: Reminder): void {
    if (find(snapshot.id)) {
      replace(snapshot);
    } else {
      commit([...state.reminders, snapshot]);
    }
  },

  /**
   * Siler. Görsel hemen silinmez ki "Geri al" çalışabilsin; sahipsiz kalan
   * dosyaları bir sonraki açılıştaki temizlik kaldırır.
   */
  remove(id: string): Reminder | null {
    const current = find(id);
    if (!current) {
      return null;
    }
    commit(state.reminders.filter(r => r.id !== id));
    return current;
  },

  clearCompleted(): void {
    const done = state.reminders.filter(isCompleted);
    if (done.length === 0) {
      return;
    }
    done.forEach(r => deleteAttachment(r.image));
    commit(state.reminders.filter(r => !isCompleted(r)));
  },

  /** Uygulama öne geldiğinde: saat ilerlemiş olabilir, planı tazele. */
  resync(): void {
    if (state.ready) {
      syncNotifications(state.reminders);
    }
  },
};

export function useStore(): State {
  return useSyncExternalStore(subscribe, getState, getState);
}
