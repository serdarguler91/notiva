import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { glow, useTheme } from '../theme/theme';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';

/** Dış halkayla birlikte düğmenin çapı */
export const FAB_SIZE = 66;
/** Düğmeyi içerikten ayıran, zemin rengindeki halkanın kalınlığı */
const RING = 4;
const DISC = FAB_SIZE - RING * 2;
/** Düğmenin sekme çubuğuyla arasındaki boşluk */
export const FAB_GAP = 12;
/** Liste sonuna eklenecek boşluk: son satır düğmenin altında kalmasın. */
export const FAB_CLEARANCE = FAB_SIZE + FAB_GAP + 10;

interface Props {
  label: string;
  /** Ekranın altından uzaklık */
  bottom: number;
  onPress: () => void;
}

/**
 * Sağ altta sabit duran "yeni hatırlatıcı" düğmesi: vurgu renginde eğimli
 * dolgu, üstte ışık alan ince bir kenar, zemin renginde bir dış halka ve
 * parıltı. Cam değildir; altından içerik geçerken de okunaklı kalır.
 */
export function Fab({ label, bottom, onPress }: Props) {
  const t = useTheme();
  const r = DISC / 2;
  return (
    <PressableScale
      onPress={onPress}
      haptic="medium"
      pressedScale={0.92}
      hitSlop={6}
      accessibilityLabel={label}
      style={[styles.fab, glow(t), { bottom, backgroundColor: t.bg }]}
    >
      <View style={styles.disc}>
        <Svg width={DISC} height={DISC}>
          <Defs>
            <LinearGradient id="fabFill" x1="0.15" y1="0" x2="0.85" y2="1">
              <Stop offset="0" stopColor={t.dark ? '#FF8E63' : '#FF7A4C'} />
              <Stop offset="0.55" stopColor={t.accent} />
              <Stop offset="1" stopColor={t.dark ? '#EE5425' : '#CC4118'} />
            </LinearGradient>
            <LinearGradient id="fabRim" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.6} />
              <Stop offset="0.6" stopColor="#FFFFFF" stopOpacity={0.08} />
              <Stop offset="1" stopColor="#000000" stopOpacity={0.12} />
            </LinearGradient>
          </Defs>
          <Circle cx={r} cy={r} r={r} fill="url(#fabFill)" />
          <Circle
            cx={r}
            cy={r}
            r={r - 0.75}
            fill="none"
            stroke="url(#fabRim)"
            strokeWidth={1.5}
          />
        </Svg>
        <View style={styles.icon} pointerEvents="none">
          <Icon name="plus" size={28} color={t.onAccent} strokeWidth={2.4} />
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 16,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disc: { width: DISC, height: DISC },
  icon: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
