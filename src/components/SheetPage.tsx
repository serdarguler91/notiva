import React from 'react';
import { StyleSheet, View } from 'react-native';

import { SheetHeader } from './SheetHeader';
import type { SheetPageProps } from './sheetTypes';

/**
 * iOS formSheet içeriği. Cam zemin, tutamaç, köşeler ve kapatma hareketi
 * sistemden gelir; yükseklik içeriğe göre ayarlanır.
 */
export function SheetPage({ children, ...header }: SheetPageProps) {
  return (
    // collapsable: React Native bu kutuyu düzleştirmesin; sayfa yüksekliği
    // bu görünümden ölçülür.
    <View collapsable={false} style={styles.content}>
      <SheetHeader {...header} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 34,
    gap: 16,
  },
});
