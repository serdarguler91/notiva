import React, { useEffect, useState } from 'react';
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

import { OverlayProvider } from './components/Overlay';
import { HomeScreen } from './screens/HomeScreen';
import {
  consumeInitialNotification,
  initNotifications,
  registerForegroundHandler,
} from './services/notifications';
import { store } from './store/store';
import { LayoutContext, type AppLayout } from './theme/layout';
import { ThemeContext, dark, light } from './theme/theme';

export default function App() {
  const palette = useColorScheme() === 'dark' ? dark : light;
  const [layout, setLayout] = useState<AppLayout>(() => {
    const { width, height } = Dimensions.get('window');
    return { width, height };
  });

  useEffect(() => {
    initNotifications();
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
            <OverlayProvider>
              <HomeScreen />
            </OverlayProvider>
          </View>
        </LayoutContext.Provider>
      </ThemeContext.Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
});
