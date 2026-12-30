import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hideToast, useToast, type ToastData } from '../app/toast';
import { useStrings } from '../i18n/useStrings';
import { haptics } from '../services/haptics';
import { NATIVE_DRIVER } from '../theme/theme';
import { Glass } from './Glass';
import { Txt } from './Txt';
import { WindowOverlay } from './WindowOverlay';

const HIDDEN = -160;
const DURATION = 4200;

/**
 * Üstten inen kısa bilgi; isteğe bağlı "Geri al" eylemiyle. Cam olduğu için
 * saydamlık değil konum canlandırılır. Açık pencerelerin de üstünde görünür.
 */
export function ToastHost() {
  const insets = useSafeAreaInsets();
  const s = useStrings().common;
  const current = useToast();
  const [shown, setShown] = useState<ToastData | null>(null);
  const y = useRef(new Animated.Value(HIDDEN)).current;

  useEffect(() => {
    if (!current) {
      Animated.timing(y, {
        toValue: HIDDEN,
        duration: 220,
        useNativeDriver: NATIVE_DRIVER,
      }).start(({ finished }) => finished && setShown(null));
      return;
    }
    setShown(current);
    AccessibilityInfo.announceForAccessibility(current.message);
    Animated.spring(y, {
      toValue: 0,
      useNativeDriver: NATIVE_DRIVER,
      speed: 16,
      bounciness: 7,
    }).start();
    const id = setTimeout(hideToast, DURATION);
    return () => clearTimeout(id);
  }, [current, y]);

  if (!shown) {
    return null;
  }
  return (
    <WindowOverlay>
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.host,
          { top: Math.max(insets.top, 14) + 4, transform: [{ translateY: y }] },
        ]}
      >
        <Glass style={styles.toast}>
          <Pressable
            onPress={hideToast}
            accessibilityRole="button"
            accessibilityLabel={`${shown.message}. ${s.close}`}
            style={styles.message}
          >
            <Txt variant="callout" numberOfLines={2} style={styles.text}>
              {shown.message}
            </Txt>
          </Pressable>
          {shown.onUndo ? (
            <Pressable
              hitSlop={12}
              accessibilityRole="button"
              onPress={() => {
                haptics.light();
                shown.onUndo?.();
                hideToast();
              }}
            >
              <Txt variant="callout" tone="accent" style={styles.action}>
                {s.undo}
              </Txt>
            </Pressable>
          ) : null}
        </Glass>
      </Animated.View>
    </WindowOverlay>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: 460,
    minHeight: 50,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 26,
  },
  message: { flexShrink: 1 },
  text: { fontWeight: '600' },
  action: { marginLeft: 18, fontWeight: '700' },
});
