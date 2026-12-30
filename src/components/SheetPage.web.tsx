import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { useStrings } from '../i18n/useStrings';
import { radius, useTheme } from '../theme/theme';
import { Glass } from './Glass';
import { SheetHeader } from './SheetHeader';
import type { SheetPageProps } from './sheetTypes';

/** Tarayıcıda alttan açılan sayfa: karartma, tutamaç ve cam zemin. */
export function SheetPage({ children, ...header }: SheetPageProps) {
  const navigation = useNavigation();
  const t = useTheme();
  const s = useStrings().common;
  const offset = useRef(new Animated.Value(60)).current;
  useEffect(() => {
    Animated.spring(offset, {
      toValue: 0,
      useNativeDriver: false,
      speed: 22,
      bounciness: 4,
    }).start();
  }, [offset]);
  return (
    <View style={styles.root}>
      <Pressable
        accessibilityLabel={s.close}
        style={[StyleSheet.absoluteFill, { backgroundColor: t.overlay }]}
        onPress={() => navigation.goBack()}
      />
      <Animated.View
        style={[styles.panel, { transform: [{ translateY: offset }] }]}
      >
        <Glass style={styles.glass}>
          <View style={[styles.grabber, { backgroundColor: t.textTertiary }]} />
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
          >
            <SheetHeader {...header} />
            {children}
          </ScrollView>
        </Glass>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  panel: { margin: 8, maxHeight: '90%' },
  glass: { borderRadius: radius.xl, overflow: 'hidden' },
  grabber: {
    width: 38,
    height: 5,
    borderRadius: 3,
    alignSelf: 'center',
    marginTop: 7,
    opacity: 0.45,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 22,
    gap: 16,
  },
});
