import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useStrings } from '../i18n/useStrings';
import { useTheme } from '../theme/theme';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import type { SheetPageProps } from './sheetTypes';
import { Txt } from './Txt';

/** Alttan açılan sayfanın başlığı: solda kapat, ortada başlık. */
export function SheetHeader({
  title,
  subtitle,
}: Pick<SheetPageProps, 'title' | 'subtitle'>) {
  const navigation = useNavigation();
  const t = useTheme();
  const s = useStrings().common;
  return (
    <View style={styles.header}>
      <PressableScale
        onPress={() => navigation.goBack()}
        accessibilityLabel={s.close}
      >
        <Glass style={styles.button} interactive>
          <Icon name="close" size={20} color={t.text} strokeWidth={2.2} />
        </Glass>
      </PressableScale>
      <View style={styles.titles}>
        <Txt variant="headline" accessibilityRole="header" numberOfLines={1}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt variant="footnote" tone="secondary" tabular numberOfLines={1}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      <View style={styles.spacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  titles: { flex: 1, alignItems: 'center' },
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: { width: 44 },
});
