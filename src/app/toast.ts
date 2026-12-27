import { useSyncExternalStore } from 'react';

/** Kısa bilgi balonu; isteğe bağlı "Geri al" eylemiyle. React dışından da gösterilebilir. */
export interface ToastData {
  /** Aynı metin art arda gelse de yeniden gösterilsin diye */
  key: number;
  message: string;
  onUndo?: () => void;
}

let current: ToastData | null = null;
let key = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

export function showToast(message: string, onUndo?: () => void): void {
  key += 1;
  current = { key, message, onUndo };
  emit();
}

export function hideToast(): void {
  if (current) {
    current = null;
    emit();
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const get = () => current;

export const useToast = () => useSyncExternalStore(subscribe, get, get);
