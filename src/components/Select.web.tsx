import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { haptics } from '../services/haptics';
import { strings } from '../i18n/locale';
import { NATIVE_DRIVER, useTheme } from '../theme/theme';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { useOverlay } from './Overlay';
import type { SelectOption, SelectProps } from './selectTypes';
import { Txt } from './Txt';

const ITEM = 46;
const WIDTH = 228;

interface Anchor {
  top: number;
  bottom: number;
  right: number;
  rootHeight: number;
}

function Menu<K extends string>({
  anchor,
  title,
  value,
  options,
  onPick,
  onClose,
}: {
  anchor: Anchor;
  title?: string;
  value?: K;
  options: SelectOption<K>[];
  onPick: (key: K) => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(a, {
      toValue: 1,
      useNativeDriver: NATIVE_DRIVER,
      speed: 26,
      bounciness: 6,
    }).start();
  }, [a]);

  const height = options.length * ITEM + (title ? 34 : 0) + 12;
  const below = anchor.bottom + 8 + height < anchor.rootHeight - 12;
  const position = below
    ? { top: anchor.bottom + 8 }
    : { top: Math.max(12, anchor.top - 8 - height) };
  const origin = { transformOrigin: below ? 'top right' : 'bottom right' };

  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityLabel={strings().common.closeMenu}
      />
      <Animated.View
        style={[
          styles.menu,
          position,
          origin as object,
          {
            right: Math.max(12, anchor.right),
            opacity: a,
            transform: [
              {
                scale: a.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.86, 1],
                }),
              },
            ],
          },
        ]}
      >
        <Glass style={styles.glass}>
          {title && (
            <Txt variant="footnote" tone="secondary" style={styles.title}>
              {title}
            </Txt>
          )}
          {options.map((o, i) => (
            <Pressable
              key={o.key}
              accessibilityRole="menuitem"
              accessibilityState={{ selected: o.key === value }}
              onPress={() => {
                haptics.selection();
                onPick(o.key);
                onClose();
              }}
              style={({ pressed }) => [
                styles.item,
                (i > 0 || !!title) && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: t.hairline,
                },
                pressed && { backgroundColor: t.hairline },
              ]}
            >
              {value !== undefined ? (
                <View style={styles.check}>
                  {o.key === value && (
                    <Icon
                      name="check"
                      size={17}
                      color={t.text}
                      strokeWidth={2.4}
                    />
                  )}
                </View>
              ) : (
                <View style={styles.indent} />
              )}
              <Txt variant="body">{o.label}</Txt>
            </Pressable>
          ))}
        </Glass>
      </Animated.View>
    </View>
  );
}

/** Tarayıcıda iOS menüsünü andıran cam açılır menü. */
export function Select<K extends string>({
  value,
  options,
  onChange,
  title,
  label,
  style,
  children,
}: SelectProps<K>) {
  const overlay = useOverlay();
  const ref = useRef<React.ComponentRef<typeof View>>(null);

  const open = () => {
    const root = overlay?.rootRef.current;
    if (!overlay || !root || !ref.current) {
      return;
    }
    haptics.light();
    root.measureInWindow((rx, ry, rw, rh) => {
      ref.current?.measureInWindow((x, y, w, h) => {
        const anchor: Anchor = {
          top: y - ry,
          bottom: y - ry + h,
          right: rw - (x - rx + w),
          rootHeight: rh,
        };
        overlay.open(close => (
          <Menu
            anchor={anchor}
            title={title}
            value={value}
            options={options}
            onPick={onChange}
            onClose={close}
          />
        ));
      });
    });
  };

  return (
    <Pressable
      ref={ref}
      onPress={open}
      style={style}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  menu: { position: 'absolute', width: WIDTH },
  glass: { borderRadius: 20, overflow: 'hidden', paddingVertical: 5 },
  title: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 9 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    height: ITEM,
    paddingRight: 18,
  },
  check: { width: 44, alignItems: 'center' },
  indent: { width: 18 },
});
