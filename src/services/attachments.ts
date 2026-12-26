import * as RNFS from '@dr.pogodin/react-native-fs';
import {
  launchCamera,
  launchImageLibrary,
  type ImagePickerResponse,
} from 'react-native-image-picker';

import { newId } from '../domain/reminders';
import type { PickResult, PickSource } from './attachmentTypes';

/**
 * Görsel ekleri. Seçilen dosya uygulamanın Belgeler klasöründeki kalıcı
 * `attachments/` dizinine kopyalanır ve yalnızca GÖRELİ yol saklanır;
 * iOS uygulama kapsayıcısının mutlak yolu güncellemelerde değişebilir.
 */

const DIR = 'attachments';
const root = () => RNFS.DocumentDirectoryPath;
const stripScheme = (uri: string) =>
  decodeURIComponent(uri.replace(/^file:\/\//, ''));

const PICKER_OPTIONS = {
  mediaType: 'photo',
  quality: 0.8,
  maxWidth: 2048,
  maxHeight: 2048,
  includeBase64: false,
} as const;

async function persist(response: ImagePickerResponse): Promise<PickResult> {
  if (response.didCancel) {
    return { ok: false, reason: 'cancelled' };
  }
  if (response.errorCode) {
    return {
      ok: false,
      reason:
        response.errorCode === 'camera_unavailable'
          ? 'unavailable'
          : response.errorCode === 'permission'
          ? 'permission'
          : 'error',
    };
  }
  const asset = response.assets?.[0];
  if (!asset?.uri) {
    return { ok: false, reason: 'cancelled' };
  }
  try {
    const dir = `${root()}/${DIR}`;
    if (!(await RNFS.exists(dir))) {
      await RNFS.mkdir(dir);
    }
    const match = /\.([a-zA-Z0-9]{2,5})$/.exec(asset.fileName ?? asset.uri);
    const ext = (match?.[1] ?? 'jpg').toLowerCase();
    const relative = `${DIR}/${newId()}.${ext}`;
    await RNFS.copyFile(stripScheme(asset.uri), `${root()}/${relative}`);
    return { ok: true, path: relative };
  } catch (e) {
    console.warn('[ek] kopyalanamadı', e);
    return { ok: false, reason: 'error' };
  }
}

export async function pickImage(source: PickSource): Promise<PickResult> {
  try {
    const response =
      source === 'camera'
        ? await launchCamera({
            ...PICKER_OPTIONS,
            saveToPhotos: false,
            cameraType: 'back',
          })
        : await launchImageLibrary({ ...PICKER_OPTIONS, selectionLimit: 1 });
    return persist(response);
  } catch (e) {
    console.warn('[ek] seçici açılamadı', e);
    return { ok: false, reason: 'error' };
  }
}

/** Göreli yoldan, <Image> için o anki mutlak adres. */
export function useAttachmentUri(relative: string | null): string | null {
  return relative ? `file://${root()}/${relative}` : null;
}

export async function deleteAttachment(relative: string | null): Promise<void> {
  if (!relative) {
    return;
  }
  try {
    const path = `${root()}/${relative}`;
    if (await RNFS.exists(path)) {
      await RNFS.unlink(path);
    }
  } catch {
    // dosya zaten yoksa sorun değil
  }
}

/** Hiçbir hatırlatıcıya bağlı olmayan dosyaları siler (açılışta çağrılır). */
export async function pruneAttachments(
  keep: Array<string | null>,
): Promise<void> {
  try {
    const dir = `${root()}/${DIR}`;
    if (!(await RNFS.exists(dir))) {
      return;
    }
    const wanted = new Set(keep.filter(Boolean));
    const files = await RNFS.readDir(dir);
    await Promise.all(
      files
        .filter(f => f.isFile() && !wanted.has(`${DIR}/${f.name}`))
        .map(f => RNFS.unlink(f.path).catch(() => {})),
    );
  } catch {
    // temizlik isteğe bağlıdır
  }
}
