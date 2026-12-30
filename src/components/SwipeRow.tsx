import React, { useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type PanResponderGestureState,
} from 'react-native';

import { haptics } from '../services/haptics';
import { NATIVE_DRIVER, useTheme } from '../theme/theme';
import { Icon } from './Icon';
import { useScrollLock } from './scrollLock';

/** Açık kalan sil düğmesinin genişliği */
const ACTION_WIDTH = 76;
/** Satır bu orandan fazla çekilip bırakılırsa doğrudan silinir. */
const FULL_SWIPE = 0.55;

interface Handle {
  close: () => void;
}

/** Aynı anda yalnızca bir satır açık kalır. */
let openRow: Handle | null = null;

interface Props {
  /** Sil düğmesinin erişilebilirlik etiketi */
  label: string;
  onDelete: () => void;
  children: React.ReactNode;
}

/**
 * Sola kaydırınca sil düğmesini açan satır (iOS listelerindeki hareket).
 * Biraz çekince düğme açık kalır; sonuna kadar çekince satır silinir.
 */
export function SwipeRow({ label, onDelete, children }: Props) {
  const t = useTheme();
  const lock = useScrollLock();
  const x = useRef(new Animated.Value(0)).current;
  /** Satırın durduğu konum: 0 (kapalı) ya da -ACTION_WIDTH (açık) */
  const rest = useRef(0);
  const width = useRef(0);
  const armed = useRef(false);
  /** Son hareketin bittiği an (tarayıcıdaki sahte tıklamayı ayıklamak için) */
  const endedAt = useRef(0);
  const [active, setActive] = useState(false);
  const latest = useRef({ onDelete, lock });
  latest.current = { onDelete, lock };

  const { handle, pan, remove } = useMemo(() => {
    const settle = (to: number, done?: () => void) => {
      rest.current = to;
      Animated.timing(x, {
        toValue: to,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }).start(({ finished }) => {
        if (!finished) {
          return;
        }
        if (to === 0) {
          setActive(false);
        }
        done?.();
      });
    };

    const self: Handle = {
      close: () => {
        if (openRow === self) {
          openRow = null;
        }
        settle(0);
      },
    };

    const removeRow = () => {
      if (openRow === self) {
        openRow = null;
      }
      haptics.warning();
      settle(-width.current, () => latest.current.onDelete());
    };

    const position = (g: PanResponderGestureState) =>
      Math.max(-width.current, Math.min(0, rest.current + g.dx));

    const finish = (g: PanResponderGestureState, cancelled: boolean) => {
      latest.current.lock(false);
      armed.current = false;
      endedAt.current = Date.now();
      const at = position(g);
      const tapped = Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6;
      if (rest.current < 0 && tapped) {
        self.close();
        return;
      }
      if (
        !cancelled &&
        (at < -width.current * FULL_SWIPE ||
          (g.vx < -1.3 && at < -ACTION_WIDTH))
      ) {
        removeRow();
        return;
      }
      if (at < -ACTION_WIDTH / 2 && g.vx < 0.4) {
        openRow = self;
        settle(-ACTION_WIDTH);
      } else {
        self.close();
      }
    };

    const responder = PanResponder.create({
      // Açık satıra dokunmak onu kapatır; alttaki satır eylemi çalışmaz.
      onStartShouldSetPanResponderCapture: () => rest.current < 0,
      // Yatay hareket: kapalıyken yalnızca sola, açıkken iki yöne.
      onMoveShouldSetPanResponderCapture: (_e, g) =>
        Math.abs(g.dx) > 10 &&
        Math.abs(g.dx) > Math.abs(g.dy) * 1.5 &&
        (g.dx < 0 || rest.current < 0),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        if (openRow && openRow !== self) {
          openRow.close();
        }
        latest.current.lock(true);
        setActive(true);
        x.stopAnimation();
      },
      onPanResponderMove: (_e, g) => {
        const at = position(g);
        x.setValue(at);
        const past = at < -width.current * FULL_SWIPE;
        if (past !== armed.current) {
          armed.current = past;
          haptics.selection();
        }
      },
      onPanResponderRelease: (_e, g) => finish(g, false),
      onPanResponderTerminate: (_e, g) => finish(g, true),
    });

    return { handle: self, pan: responder, remove: removeRow };
  }, [x]);

  // Satır listeden ayrılırken açık satır kaydı ve kaydırma kilidi kalmasın.
  React.useEffect(
    () => () => {
      if (openRow === handle) {
        openRow = null;
      }
      latest.current.lock(false);
    },
    [handle],
  );

  // Tarayıcı, sürükleme aynı öğede bitince "click" de gönderir ve satır
  // açılır; iOS'ta dokunuş zaten iptal edilir. Hareketin hemen ardından gelen
  // tıklama, satıra ulaşmadan yakalama aşamasında yutulur.
  const content = useRef<React.ComponentRef<typeof View>>(null);
  React.useEffect(() => {
    const node = content.current as unknown as {
      addEventListener?: (t: string, l: (e: Event) => void, c: boolean) => void;
      removeEventListener?: (
        t: string,
        l: (e: Event) => void,
        c: boolean,
      ) => void;
    } | null;
    if (Platform.OS !== 'web' || !node?.addEventListener) {
      return;
    }
    const guard = (e: Event) => {
      if (Date.now() - endedAt.current < 400) {
        e.stopPropagation();
        e.preventDefault();
      }
    };
    node.addEventListener('click', guard, true);
    return () => node.removeEventListener?.('click', guard, true);
  }, []);

  return (
    <View onLayout={e => (width.current = e.nativeEvent.layout.width)}>
      {active && (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.actions,
            { backgroundColor: t.accent },
          ]}
        >
          <Pressable
            onPress={remove}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={styles.button}
          >
            <Icon name="trash" size={22} color={t.onAccent} strokeWidth={2} />
          </Pressable>
        </View>
      )}
      <Animated.View
        ref={content}
        {...pan.panHandlers}
        style={{ backgroundColor: t.surface, transform: [{ translateX: x }] }}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', justifyContent: 'flex-end' },
  button: {
    width: ACTION_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
