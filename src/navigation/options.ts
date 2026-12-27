import { isLiquidGlassSupported } from '@callstack/liquid-glass';
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';

import type { Palette } from '../theme/theme';

/**
 * iOS gezinme çubuğu. Başlık çubuğun içindedir; iOS 26+ üzerinde çubuk
 * saydamdır ve düğmeler sistemin cam düğmeleridir. Kaydırılan içerik başlığa
 * karışmasın diye zemini Screen.tsx çizer. Web karşılığı options.web.ts'tedir.
 */
export const stackOptions = (t: Palette): NativeStackNavigationOptions => ({
  headerTransparent: isLiquidGlassSupported,
  headerStyle: isLiquidGlassSupported ? undefined : { backgroundColor: t.bg },
  headerShadowVisible: false,
  // iOS 27: çubuk kaydırınca kaybolmasın.
  headerMinimizeBehavior: 'never',
  scrollEdgeEffects: { top: 'hidden' },
  headerTintColor: t.text,
  headerTitleStyle: { color: t.text },
  headerBackButtonDisplayMode: 'minimal',
  contentStyle: { backgroundColor: t.bg },
});

/** Tam boy pencere (düzenleyici): iOS'un sayfa biçimli modal'ı. */
export const modalOptions: NativeStackNavigationOptions = {
  presentation: 'modal',
  headerShown: false,
};

/** İçeriği kadar yükselen kısa sayfa: iOS formSheet, zemini sistemin camı. */
export const sheetOptions = (t: Palette): NativeStackNavigationOptions => ({
  presentation: 'formSheet',
  headerShown: false,
  sheetGrabberVisible: true,
  sheetCornerRadius: 34,
  sheetBackgroundEffect: 'automatic',
  sheetAllowedDetents: 'fitToContents',
  contentStyle: {
    backgroundColor: isLiquidGlassSupported ? 'transparent' : t.bg,
  },
});

/** Tam ekran görsel. */
export const viewerOptions: NativeStackNavigationOptions = {
  presentation: 'fullScreenModal',
  animation: 'fade',
  headerShown: false,
  contentStyle: { backgroundColor: '#000000' },
};
