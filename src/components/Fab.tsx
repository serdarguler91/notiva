import React from 'react';
import { StyleSheet } from 'react-native';

import { glow, useTheme } from '../theme/theme';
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
 * Sağ altta sabit duran "yeni hatırlatıcı" düğmesi. Düz vurgu rengi ve
 * parıltı: cam değildir, bu yüzden altından içerik geçerken de okunaklı kalır.
 */
export function Fab({ label, bottom, onPress }: Props) {
  const t = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      haptic="medium"
      pressedScale={0.92}
      hitSlop={6}
      accessibilityLabel={label}
      style={[styles.fab, glow(t), { bottom, backgroundColor: t.accent }]}
    >
      <Icon name="plus" size={28} color={t.onAccent} strokeWidth={2.4} />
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
    alignItems: 'center',
    justifyContent: 'center',
  },
});
