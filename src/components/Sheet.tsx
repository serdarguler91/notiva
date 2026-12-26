import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppLayout } from '../theme/layout';
import { NATIVE_DRIVER, radius, useTheme } from '../theme/theme';
import { Glass } from './Glass';

interface Props {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Ekranın neredeyse tamamını kaplar (düzenleyici için) */
  tall?: boolean;
  /** Kapanış animasyonu bitince çağrılır */
  onClosed?: () => void;
}

/**
 * Alttan açılan sayfa. Kısa sayfalar iOS 26+ düzenindeki gibi kenarlardan
 * içeride duran yüzen bir cam karttır; `tall` sayfa (düzenleyici) opaktır. Kök görünümün üstünde mutlak konumlanır; yerel Modal
 * kullanmadığı için iOS ve web'de aynı davranır. Tutamaçtan aşağı çekilerek
 * ya da arka plana dokunarak kapanır.
 */
export function Sheet({ visible, onClose, onClosed, children, tall }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useAppLayout();
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;
  const drag = useRef(new Animated.Value(0)).current;
  const closedRef = useRef(onClosed);
  closedRef.current = onClosed;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      drag.setValue(0);
      Animated.spring(progress, {
        toValue: 1,
        useNativeDriver: NATIVE_DRIVER,
        damping: 26,
        stiffness: 260,
        mass: 0.9,
      }).start();
    } else {
      Keyboard.dismiss();
      Animated.timing(progress, {
        toValue: 0,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }).start(({ finished }) => {
        if (finished) {
          setMounted(false);
          closedRef.current?.();
        }
      });
    }
  }, [visible, progress, drag]);

  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) =>
        g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_e, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_e, g) => {
        if (g.dy > 110 || g.vy > 0.9) {
          closeRef.current();
        } else {
          Animated.spring(drag, {
            toValue: 0,
            useNativeDriver: NATIVE_DRIVER,
            bounciness: 4,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(drag, {
          toValue: 0,
          useNativeDriver: NATIVE_DRIVER,
          bounciness: 4,
        }).start();
      },
    }),
  ).current;

  if (!mounted) {
    return null;
  }

  const translateY = Animated.add(
    progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }),
    drag,
  );

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: t.overlay, opacity: progress },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Kapat"
          accessibilityRole="button"
        />
      </Animated.View>
      <KeyboardAvoidingView
        style={styles.host}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        pointerEvents="box-none"
      >
        {tall ? (
          <Animated.View
            style={[
              styles.sheet,
              {
                backgroundColor: t.bg,
                height: height - insets.top - 12,
                transform: [{ translateY }],
              },
            ]}
          >
            <View {...pan.panHandlers} style={styles.grip}>
              <View
                style={[styles.handle, { backgroundColor: t.textTertiary }]}
              />
            </View>
            {children}
          </Animated.View>
        ) : (
          <Animated.View
            style={[
              styles.floating,
              {
                maxHeight: height - insets.top - 24,
                marginBottom: Math.max(insets.bottom, 10),
                transform: [{ translateY }],
              },
            ]}
          >
            <Glass style={styles.card}>
              <View {...pan.panHandlers} style={styles.grip}>
                <View
                  style={[styles.handle, { backgroundColor: t.textTertiary }]}
                />
              </View>
              {children}
            </Glass>
          </Animated.View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    overflow: 'hidden',
  },
  floating: { marginHorizontal: 10 },
  card: { borderRadius: radius.xl, overflow: 'hidden' },
  grip: { height: 24, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 36, height: 5, borderRadius: 3, opacity: 0.45 },
});
