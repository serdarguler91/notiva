import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
} from 'react-native-svg';

import { useTheme } from '../theme/theme';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';

export const FAB_SIZE = 60;
/** Düğmenin sekme çubuğuyla arasındaki boşluk */
export const FAB_GAP = 14;
/** Liste sonuna eklenecek boşluk: son satır düğmenin altında kalmasın. */
export const FAB_CLEARANCE = FAB_SIZE + FAB_GAP + 10;

interface Props {
  label: string;
  /** Ekranın altından uzaklık */
  bottom: number;
  onPress: () => void;
}

/**
 * Sağ altta sabit duran "yeni hatırlatıcı" düğmesi. Kabarık bir düğme gibi
 * çizilir: yukarıdan aşağı koyulaşan dolgu, üst yarıda yumuşak bir parlama,
 * altta ince bir gölge çizgisi; çevresinde kenarlık yoktur. Yere yakın koyu
 * bir gölge ile vurgu renginde geniş bir parıltı onu içerikten ayırır.
 */
export function Fab({ label, bottom, onPress }: Props) {
  const t = useTheme();
  const r = FAB_SIZE / 2;
  const glow = t.dark ? 'rgba(255,106,61,0.36)' : 'rgba(229,83,42,0.40)';
  const contact = t.dark ? 'rgba(0,0,0,0.55)' : 'rgba(60,24,8,0.28)';
  return (
    <PressableScale
      onPress={onPress}
      haptic="medium"
      pressedScale={0.93}
      hitSlop={8}
      accessibilityLabel={label}
      style={[
        styles.fab,
        {
          bottom,
          backgroundColor: t.accent,
          boxShadow: `0px 2px 5px ${contact}, 0px 14px 28px ${glow}`,
        },
      ]}
    >
      <Svg width={FAB_SIZE} height={FAB_SIZE}>
        <Defs>
          <LinearGradient id="fabFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={t.dark ? '#FF9068' : '#FF8254'} />
            <Stop offset="0.5" stopColor={t.accent} />
            <Stop offset="1" stopColor={t.dark ? '#E84E20' : '#C93E15'} />
          </LinearGradient>
          <RadialGradient id="fabShine" cx="0.5" cy="0.08" r="0.62">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.3} />
            <Stop offset="0.6" stopColor="#FFFFFF" stopOpacity={0.07} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="fabEdge" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
            <Stop offset="0.35" stopColor="#FFFFFF" stopOpacity={0} />
            <Stop offset="0.7" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.22} />
          </LinearGradient>
        </Defs>
        <Circle cx={r} cy={r} r={r} fill="url(#fabFill)" />
        {/* Üstten vuran yumuşak ışık: kenarı belli olmadan kabarıklık verir. */}
        <Circle cx={r} cy={r} r={r} fill="url(#fabShine)" />
        {/* Üstte ışık, altta gölge: yalnızca kenarın uçlarında görünür. */}
        <Circle
          cx={r}
          cy={r}
          r={r - 0.6}
          fill="none"
          stroke="url(#fabEdge)"
          strokeWidth={1.2}
        />
      </Svg>
      <View style={styles.icon} pointerEvents="none">
        <Icon name="plus" size={28} color={t.onAccent} strokeWidth={2.5} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 18,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
  },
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
