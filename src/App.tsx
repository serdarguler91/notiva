import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  type Theme,
} from '@react-navigation/native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  AppState,
  Dimensions,
  StatusBar,
  StyleSheet,
  View,
  useColorScheme,
} from 'react-native';
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from 'react-native-safe-area-context';

import { complete, snooze } from './app/actions';
import { markTransition } from './app/transition';
import { DueBanner } from './components/DueBanner';
import { OverlayProvider } from './components/Overlay';
import { ToastHost } from './components/ToastHost';
import { RootNavigator } from './navigation/RootNavigator';
import { navigationRef } from './navigation/ref';
import {
  consumeInitialNotification,
  initNotifications,
  registerForegroundHandler,
} from './services/notifications';
import { settings, useSettings } from './store/settings';
import { store } from './store/store';
import { LayoutContext, type AppLayout } from './theme/layout';
import { ThemeContext, dark, light } from './theme/theme';

export default function App() {
  const system = useColorScheme();
  const prefs = useSettings();
  // Tema tercihi sistemin önüne geçer; "Sistem" seçiliyken telefon izlenir.
  const scheme = prefs.theme === 'system' ? system : prefs.theme;
  const palette = scheme === 'dark' ? dark : light;
  const [layout, setLayout] = useState<AppLayout>(() => {
    const { width, height } = Dimensions.get('window');
    return { width, height };
  });

  useEffect(() => {
    // Bildirim düğmelerinin dili tercihlerden gelir.
    settings.ready.then(initNotifications);
    const unsubscribe = registerForegroundHandler();
    consumeInitialNotification();
    // Uygulama her öne geldiğinde bildirim planını tazele.
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        store.resync();
      }
    });
    return () => {
      unsubscribe();
      sub.remove();
    };
  }, []);

  const theme = useMemo<Theme>(() => {
    const base = palette.dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: palette.accent,
        background: palette.bg,
        card: palette.bg,
        text: palette.text,
        border: palette.hairline,
      },
    };
  }, [palette]);

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <ThemeContext.Provider value={palette}>
        <LayoutContext.Provider value={layout}>
          <StatusBar
            barStyle={palette.dark ? 'light-content' : 'dark-content'}
          />
          <View
            style={[styles.root, { backgroundColor: palette.bg }]}
            onLayout={e => {
              const { width, height } = e.nativeEvent.layout;
              if (width !== layout.width || height !== layout.height) {
                setLayout({ width, height });
              }
            }}
          >
            {prefs.ready && (
              <OverlayProvider>
                <NavigationContainer
                  ref={navigationRef}
                  theme={theme}
                  onStateChange={markTransition}
                  documentTitle={{ formatter: () => 'Notiva' }}
                >
                  <RootNavigator />
                </NavigationContainer>
                <DueBanner
                  onComplete={r => complete(r)}
                  onSnooze={r => snooze(r, '10m')}
                />
              </OverlayProvider>
            )}
            <ToastHost />
          </View>
        </LayoutContext.Provider>
      </ThemeContext.Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
});
