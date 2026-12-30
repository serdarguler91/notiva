import { en } from './en';
import { tr, type Strings } from './tr';

/**
 * Geçerli dil. React'ten bağımsızdır: tarih biçimleme ve bildirim metinleri
 * (uygulama çizilmeden de) aynı sözlüğü kullanır. Bileşenler için kanca
 * useStrings.ts'tedir.
 */

export type Lang = 'tr' | 'en';

export const LANGS: Lang[] = ['tr', 'en'];

/** Dillerin kendi dillerindeki adları */
export const LANG_NAMES: Record<Lang, string> = {
  tr: 'Türkçe',
  en: 'English',
};

const TABLE: Record<Lang, Strings> = { tr, en };

let lang: Lang = 'tr';
const listeners = new Set<() => void>();

export const getLang = (): Lang => lang;

export function setLang(next: Lang): void {
  if (next !== lang) {
    lang = next;
    listeners.forEach(l => l());
  }
}

export function subscribeLang(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Geçerli dilin sözlüğü */
export const strings = (): Strings => TABLE[lang];

/**
 * Büyük harfe çevirir. Türkçede "i" → "İ", "ı" → "I" olmalıdır; iOS'un
 * `textTransform: 'uppercase'` özelliği bunu bilmez ("GECIKEN" yazar).
 */
export function upper(text: string): string {
  return lang === 'tr'
    ? text.replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase()
    : text.toUpperCase();
}
