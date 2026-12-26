export type PickSource = 'camera' | 'library';

export type PickResult =
  | { ok: true; path: string }
  | { ok: false; reason: 'cancelled' | 'unavailable' | 'permission' | 'error' };

export const PICK_ERROR_MESSAGES: Record<
  'unavailable' | 'permission' | 'error',
  string
> = {
  unavailable: 'Bu cihazda kamera kullanılamıyor.',
  permission: 'Erişim izni verilmedi. Ayarlar’dan izin verebilirsin.',
  error: 'Görsel eklenemedi. Tekrar dener misin?',
};
