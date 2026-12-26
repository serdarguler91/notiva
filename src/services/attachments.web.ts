import { useEffect, useState } from 'react';

import { newId } from '../domain/reminders';
import type { PickResult, PickSource } from './attachmentTypes';

/**
 * Tarayıcı karşılığı: görsel küçültülüp IndexedDB'de saklanır; hatırlatıcıda
 * yine yalnızca göreli bir anahtar ("attachments/abc.jpg") tutulur.
 */

const g = globalThis as any;
const DB_NAME = 'notiva';
const STORE = 'attachments';
const MAX_EDGE = 1600;

const urlCache = new Map<string, string>();

function openDb(): Promise<any> {
  return new Promise((resolve, reject) => {
    const req = g.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(
  mode: 'readonly' | 'readwrite',
  run: (store: any) => any,
): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = run(t.objectStore(STORE));
    t.oncomplete = () => resolve(req?.result as T);
    t.onerror = () => reject(t.error);
  });
}

function chooseFile(source: PickSource): Promise<any | null> {
  return new Promise(resolve => {
    const input = g.document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    if (source === 'camera') {
      input.capture = 'environment';
    }
    let settled = false;
    const finish = (file: any | null) => {
      if (!settled) {
        settled = true;
        resolve(file);
      }
    };
    input.onchange = () => finish(input.files?.[0] ?? null);
    input.oncancel = () => finish(null);
    input.click();
  });
}

async function downscale(file: any): Promise<any> {
  const bitmap = await g.createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = g.document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
}

export async function pickImage(source: PickSource): Promise<PickResult> {
  try {
    const file = await chooseFile(source);
    if (!file) {
      return { ok: false, reason: 'cancelled' };
    }
    const blob = (await downscale(file)) ?? file;
    const relative = `${STORE}/${newId()}.jpg`;
    await tx('readwrite', store => store.put(blob, relative));
    urlCache.set(relative, g.URL.createObjectURL(blob));
    return { ok: true, path: relative };
  } catch (e) {
    console.warn('[ek] eklenemedi', e);
    return { ok: false, reason: 'error' };
  }
}

export function useAttachmentUri(relative: string | null): string | null {
  const [uri, setUri] = useState<string | null>(
    relative ? urlCache.get(relative) ?? null : null,
  );
  useEffect(() => {
    let alive = true;
    if (!relative) {
      setUri(null);
      return;
    }
    const cached = urlCache.get(relative);
    if (cached) {
      setUri(cached);
      return;
    }
    setUri(null);
    tx<any>('readonly', store => store.get(relative))
      .then(blob => {
        if (blob && alive) {
          const url = g.URL.createObjectURL(blob);
          urlCache.set(relative, url);
          setUri(url);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [relative]);
  return uri;
}

export async function deleteAttachment(relative: string | null): Promise<void> {
  if (!relative) {
    return;
  }
  try {
    const url = urlCache.get(relative);
    if (url) {
      g.URL.revokeObjectURL(url);
      urlCache.delete(relative);
    }
    await tx('readwrite', store => store.delete(relative));
  } catch {
    // yok say
  }
}

export async function pruneAttachments(
  keep: Array<string | null>,
): Promise<void> {
  try {
    const wanted = new Set(keep.filter(Boolean));
    const keys = await tx<string[]>('readonly', store => store.getAllKeys());
    await Promise.all(
      keys.filter(k => !wanted.has(k)).map(k => deleteAttachment(k)),
    );
  } catch {
    // temizlik isteğe bağlıdır
  }
}
