import { MenuView } from '@react-native-menu/menu';
import React from 'react';
import { View } from 'react-native';

import { haptics } from '../services/haptics';
import { useTheme } from '../theme/theme';
import type { SelectProps } from './selectTypes';

/**
 * Seçim menüsü. iOS'ta yerel UIMenu açılır; görünümü (Liquid Glass dahil)
 * sistemden gelir. Web karşılığı Select.web.tsx'tedir.
 */
export function Select<K extends string>({
  value,
  options,
  onChange,
  title,
  label,
  style,
  children,
}: SelectProps<K>) {
  const t = useTheme();
  return (
    <MenuView
      title={title}
      style={style}
      shouldOpenOnLongPress={false}
      themeVariant={t.dark ? 'dark' : 'light'}
      actions={options.map(o => ({
        id: o.key,
        title: o.label,
        state: value !== undefined && o.key === value ? 'on' : 'off',
      }))}
      onPressAction={({ nativeEvent }) => {
        haptics.selection();
        onChange(nativeEvent.event as K);
      }}
    >
      <View accessible accessibilityRole="button" accessibilityLabel={label}>
        {children}
      </View>
    </MenuView>
  );
}
