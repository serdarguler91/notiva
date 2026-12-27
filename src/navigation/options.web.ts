import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';

import type { Palette } from '../theme/theme';

/** Tarayıcıda başlığı Screen.web.tsx, alttan açılan sayfayı SheetPage.web.tsx çizer. */
export const stackOptions = (t: Palette): NativeStackNavigationOptions => ({
  headerShown: false,
  contentStyle: { backgroundColor: t.bg },
});

export const modalOptions: NativeStackNavigationOptions = {
  presentation: 'modal',
  headerShown: false,
};

export const sheetOptions = (_t: Palette): NativeStackNavigationOptions => ({
  presentation: 'transparentModal',
  headerShown: false,
  contentStyle: { backgroundColor: 'transparent' },
});

export const viewerOptions: NativeStackNavigationOptions = {
  presentation: 'transparentModal',
  animation: 'fade',
  headerShown: false,
  contentStyle: { backgroundColor: '#000000' },
};
