import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { haptics } from '../services/haptics';
import { NATIVE_DRIVER } from '../theme/theme';
import { Glass } from './Glass';
import { Txt } from './Txt';

export interface ToastData {
  /** Aynı metin art arda gelse de yeniden gösterilsin diye */
  key: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface Props {
  toast: ToastData | null;
  bottom: number;
  onHide: () => void;
}

const DURATION = 4200;

/** Altta beliren kısa bilgi; isteğe bağlı "Geri al" eylemiyle. */
export function Toast({ toast, bottom, onHide }: Props) {
  const [shown, setShown] = useState<ToastData | null>(toast);
  const anim = useRef(new Animated.Value(0)).current;
  const hideRef = useRef(onHide);
  hideRef.current = onHide;

  useEffect(() => {
    if (!toast) {
      Animated.timing(anim, {
        toValue: 0,
        duration: 160,
        useNativeDriver: NATIVE_DRIVER,
      }).start(({ finished }) => finished && setShown(null));
      return;
    }
    setShown(toast);
    Animated.spring(anim, {
      toValue: 1,
      useNativeDriver: NATIVE_DRIVER,
      speed: 18,
      bounciness: 6,
    }).start();
    const id = setTimeout(() => hideRef.current(), DURATION);
    return () => clearTimeout(id);
  }, [toast, anim]);

  if (!shown) {
    return null;
  }

  return (
    <View style={[styles.host, { bottom }]} pointerEvents="box-none">
      <Animated.View
        accessibilityLiveRegion="polite"
        style={[
          {
            opacity: anim,
            transform: [
              {
                translateY: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [16, 0],
                }),
              },
              {
                scale: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.96, 1],
                }),
              },
            ],
          },
        ]}
      >
        <Glass style={styles.toast}>
          <Txt variant="callout" numberOfLines={1} style={styles.message}>
            {shown.message}
          </Txt>
          {shown.actionLabel && (
            <Pressable
              hitSlop={12}
              accessibilityRole="button"
              onPress={() => {
                haptics.light();
                shown.onAction?.();
                hideRef.current();
              }}
            >
              <Txt variant="callout" tone="accent" style={styles.action}>
                {shown.actionLabel}
              </Txt>
            </Pressable>
          )}
        </Glass>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: 420,
    minHeight: 50,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
  },
  message: { flexShrink: 1 },
  action: { marginLeft: 18, fontWeight: '700' },
});
