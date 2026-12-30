import React from 'react';
import { StyleSheet, View } from 'react-native';

import { radius, useTheme } from '../theme/theme';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Txt } from './Txt';

export interface ChoiceOption<K extends string> {
  key: K;
  label: string;
  icon?: IconName;
}

interface Props<K extends string> {
  value: K;
  options: ChoiceOption<K>[];
  onChange: (key: K) => void;
}

/** Yan yana kutucuklardan tek seçim (tema, dil). Seçili olan vurgu rengindedir. */
export function Choice<K extends string>({
  value,
  options,
  onChange,
}: Props<K>) {
  const t = useTheme();
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {options.map(o => {
        const selected = o.key === value;
        return (
          <PressableScale
            key={o.key}
            haptic="selection"
            onPress={() => onChange(o.key)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={o.label}
            style={[
              styles.tile,
              o.icon ? styles.tall : styles.short,
              {
                backgroundColor: selected ? t.accentSoft : t.surface,
                borderColor: selected ? t.accent : 'transparent',
              },
            ]}
          >
            {o.icon && (
              <Icon
                name={o.icon}
                size={22}
                color={selected ? t.accent : t.textSecondary}
              />
            )}
            <Txt
              variant="callout"
              tone={selected ? 'accent' : 'primary'}
              style={[o.icon && styles.label, selected && styles.selected]}
            >
              {o.label}
            </Txt>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  tile: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tall: { height: 82 },
  short: { height: 52 },
  label: { marginTop: 8 },
  selected: { fontWeight: '700' },
});
