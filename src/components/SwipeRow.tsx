import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { useTheme } from '../theme/theme';
import { Icon } from './Icon';

/** Sil düğmesinin çapı ve satır kenarlarına uzaklığı */
const BUTTON = 48;
const MARGIN = 14;
/** Düğme açık kaldığında satırın kaydığı uzaklık */
const OPEN = BUTTON + MARGIN * 2;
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
 * Sola kaydırınca sil düğmesini açan satır; iOS Mail'deki hareketin karşılığı.
 * Satır kayarken yuvarlak düğme büyüyerek belirir, biraz çekince açık kalır;
 * daha çok çekince düğme satır boyunca uzar ve bırakınca satır silinir.
 *
 * Genişlik de canlandırıldığı için hareket JS tarafında sürülür. Ekranın
 * kaydırması kilitlenmez (kilitlemek iOS'ta içeriği başlığın altına iter);
 * yatay başlayan harekette dikey kaymayı ScrollView'un yön kilidi önler.
 */
export function SwipeRow({ label, onDelete, children }: Props) {
  const t = useTheme();
  const x = useRef(new Animated.Value(0)).current;
  /** Satırın durduğu konum: 0 (kapalı) ya da -OPEN (açık) */
  const rest = useRef(0);
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const armed = useRef(false);
  /** Son hareketin bittiği an (tarayıcıdaki sahte tıklamayı ayıklamak için) */
  const endedAt = useRef(0);
  const [active, setActive] = useState(false);
  const latest = useRef(onDelete);
  latest.current = onDelete;

  const { handle, pan, remove } = useMemo(() => {
    const settle = (to: number, done?: () => void) => {
      rest.current = to;
      Animated.timing(x, {
        toValue: to,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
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
      settle(-widthRef.current, () => latest.current());
    };

    const position = (g: PanResponderGestureState) =>
      Math.max(-widthRef.current, Math.min(0, rest.current + g.dx));

    const finish = (g: PanResponderGestureState, cancelled: boolean) => {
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
        (at < -widthRef.current * FULL_SWIPE || (g.vx < -1.3 && at < -OPEN))
      ) {
        removeRow();
        return;
      }
      if (at < -OPEN / 2 && g.vx < 0.4) {
        openRow = self;
        settle(-OPEN);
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
        setActive(true);
        x.stopAnimation();
      },
      onPanResponderMove: (_e, g) => {
        const at = position(g);
        x.setValue(at);
        const past = at < -widthRef.current * FULL_SWIPE;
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

  // Satır listeden ayrılırken açık satır kaydı kalmasın.
  useEffect(
    () => () => {
      if (openRow === handle) {
        openRow = null;
      }
    },
    [handle],
  );

  // Tarayıcı, sürükleme aynı öğede bitince "click" de gönderir ve satır
  // açılır; iOS'ta dokunuş zaten iptal edilir. Hareketin hemen ardından gelen
  // tıklama, satıra ulaşmadan yakalama aşamasında yutulur.
  const content = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => {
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

  // Düğme: satır OPEN kadar kayana dek büyüyerek belirir; sonrasında sol
  // kenarı satırı izler ve düğme satır boyunca uzar.
  const full = Math.max(width, OPEN + 1);
  const buttonWidth = x.interpolate({
    inputRange: [-full, -OPEN, 0],
    outputRange: [full - MARGIN * 2, BUTTON, BUTTON],
    extrapolate: 'clamp',
  });
  const scale = x.interpolate({
    inputRange: [-OPEN, -12, 0],
    outputRange: [1, 0.35, 0.35],
    extrapolate: 'clamp',
  });
  const opacity = x.interpolate({
    inputRange: [-OPEN * 0.6, -10, 0],
    outputRange: [1, 0, 0],
    extrapolate: 'clamp',
  });

  return (
    <View
      onLayout={e => {
        widthRef.current = e.nativeEvent.layout.width;
        setWidth(e.nativeEvent.layout.width);
      }}
    >
      {active && (
        <View style={[StyleSheet.absoluteFill, styles.actions]}>
          <Animated.View
            style={[
              styles.button,
              {
                width: buttonWidth,
                opacity,
                backgroundColor: t.accent,
                transform: [{ scale }],
              },
            ]}
          >
            <Pressable
              onPress={remove}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={label}
              style={styles.hit}
            >
              <Icon name="trash" size={21} color={t.onAccent} strokeWidth={2} />
            </Pressable>
          </Animated.View>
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
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingRight: MARGIN,
  },
  button: { height: BUTTON, borderRadius: BUTTON / 2, overflow: 'hidden' },
  hit: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
