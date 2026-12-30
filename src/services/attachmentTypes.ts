export type PickSource = 'camera' | 'library';

export type PickResult =
  | { ok: true; path: string }
  | { ok: false; reason: 'cancelled' | 'unavailable' | 'permission' | 'error' };
