import { useSyncExternalStore } from 'react';

import { getLang, strings, subscribeLang } from './locale';
import type { Strings } from './tr';

/** Geçerli dilin metinleri; dil değişince bileşen yeniden çizilir. */
export function useStrings(): Strings {
  useSyncExternalStore(subscribeLang, getLang, getLang);
  return strings();
}
