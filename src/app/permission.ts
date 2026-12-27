import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import type { PermissionState } from '../services/notificationTypes';
import {
  getPermissionState,
  requestPermission,
} from '../services/notifications';
import { store } from '../store/store';

/** Bildirim izninin durumu; uygulama her öne geldiğinde tazelenir. */
let state: PermissionState = 'undetermined';
const listeners = new Set<() => void>();

function set(next: PermissionState): void {
  if (next !== state) {
    state = next;
    listeners.forEach(l => l());
  }
}

export function refreshPermission(): void {
  getPermissionState().then(set);
}

/** İzin hiç sorulmadıysa sistem penceresini gösterir (ilk hatırlatıcıdan sonra). */
export async function askPermission(): Promise<void> {
  const current = await getPermissionState();
  set(current === 'undetermined' ? await requestPermission() : current);
  store.resync();
}

refreshPermission();
AppState.addEventListener('change', s => {
  if (s === 'active') {
    refreshPermission();
  }
});

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const get = () => state;

export const usePermission = () => useSyncExternalStore(subscribe, get, get);
