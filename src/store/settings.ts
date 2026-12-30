import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';

import { LANGS, setLang, type Lang } from '../i18n/locale';

/**
 * Kullanıcı tercihleri. Hatırlatıcı deposu gibi React'ten bağımsız tek bir
 * modüldür; bildirim ve titreşim servisleri de buradan okur.
 */

const STORAGE_KEY = 'notiva:settings:v1';

export type ThemeChoice = 'system' | 'light' | 'dark';

export const THEMES: ThemeChoice[] = ['system', 'light', 'dark'];

export interface Settings {
  theme: ThemeChoice;
  lang: Lang;
  /** Bildirim sesi */
  sound: boolean;
  /** Dokunuşlarda titreşim */
  haptics: boolean;
}

export interface SettingsState extends Settings {
  /** Diskten okundu mu */
  ready: boolean;
}

const DEFAULTS: Settings = {
  theme: 'system',
  lang: 'tr',
  sound: true,
  haptics: true,
};

let state: SettingsState = { ...DEFAULTS, ready: false };
const listeners = new Set<() => void>();

const getState = () => state;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Tercihi çalışan uygulamaya yansıtır: dil sözlüğü ve sistem görünümü. */
function apply(): void {
  setLang(state.lang);
  try {
    // Yerel çubuklar, menüler ve uyarılar da aynı görünümü alır.
    Appearance.setColorScheme(
      state.theme === 'system' ? 'unspecified' : state.theme,
    );
  } catch {
    // Görünüm zorlanamıyorsa uygulama kendi paletini yine de uygular.
  }
}

function sanitize(raw: unknown): Settings {
  const v = (raw ?? {}) as Record<string, unknown>;
  return {
    theme: THEMES.includes(v.theme as ThemeChoice)
      ? (v.theme as ThemeChoice)
      : DEFAULTS.theme,
    lang: LANGS.includes(v.lang as Lang) ? (v.lang as Lang) : DEFAULTS.lang,
    sound: typeof v.sound === 'boolean' ? v.sound : DEFAULTS.sound,
    haptics: typeof v.haptics === 'boolean' ? v.haptics : DEFAULTS.haptics,
  };
}

async function load(): Promise<void> {
  let loaded = DEFAULTS;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      loaded = sanitize(JSON.parse(raw));
    }
  } catch (e) {
    console.warn('[ayarlar] okunamadı', e);
  }
  state = { ...loaded, ready: true };
  apply();
  listeners.forEach(l => l());
}

/** Tercihler diskten yüklendiğinde çözülür. */
const ready: Promise<void> = load();

export const settings = {
  get: getState,
  subscribe,
  ready,

  set(patch: Partial<Settings>): void {
    state = { ...state, ...patch };
    apply();
    listeners.forEach(l => l());
    const saved: Settings = {
      theme: state.theme,
      lang: state.lang,
      sound: state.sound,
      haptics: state.haptics,
    };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(saved)).catch(e =>
      console.warn('[ayarlar] yazılamadı', e),
    );
  },
};

export function useSettings(): SettingsState {
  return useSyncExternalStore(subscribe, getState, getState);
}
