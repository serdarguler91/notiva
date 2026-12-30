import { createNavigationContainerRef } from '@react-navigation/native';
import { Alert, Platform } from 'react-native';

import { markTransition } from '../app/transition';
import { strings } from '../i18n/locale';
import type { ConfirmParams, RootParams } from './types';

export const navigationRef = createNavigationContainerRef<RootParams>();

/**
 * Açık pencereyi kapatır. Ardından gelen depo değişikliği yerleşim
 * animasyonu başlatmasın diye geçişi önceden işaretler.
 */
export function dismiss(): void {
  markTransition();
  if (navigationRef.isReady() && navigationRef.canGoBack()) {
    navigationRef.goBack();
  }
}

type ConfirmHandler = () => void;
let pending: ConfirmHandler | null = null;

/**
 * Onay penceresi: iOS'ta sistemin kendi uyarısı (UIAlertController); web
 * önizlemesinde alttan açılan sayfa. İşlev gezinme durumuna konmaz.
 */
export function confirm({
  onConfirm,
  ...params
}: ConfirmParams & { onConfirm: ConfirmHandler }): void {
  if (Platform.OS === 'ios') {
    Alert.alert(params.title, params.message, [
      { text: strings().common.cancel, style: 'cancel' },
      { text: params.confirm, style: 'destructive', onPress: onConfirm },
    ]);
    return;
  }
  pending = onConfirm;
  navigationRef.navigate('Confirm', params);
}

export function runConfirmed(): void {
  const handler = pending;
  pending = null;
  handler?.();
}
