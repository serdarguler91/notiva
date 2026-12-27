import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { PressableScale } from '../components/PressableScale';
import { SheetPage } from '../components/SheetPage';
import { Txt } from '../components/Txt';
import { runConfirmed } from '../navigation/ref';
import type { RootParams } from '../navigation/types';
import { radius, useTheme } from '../theme/theme';

/** Onay sayfası. Yalnızca web önizlemesinde; iOS'ta sistem uyarısı açılır. */
export function ConfirmScreen() {
  const t = useTheme();
  const navigation = useNavigation();
  const { title, message, confirm } =
    useRoute<RouteProp<RootParams, 'Confirm'>>().params;
  return (
    <SheetPage title={title}>
      {message ? (
        <Txt variant="body" tone="secondary">
          {message}
        </Txt>
      ) : null}
      <PressableScale
        haptic="warning"
        onPress={() => {
          navigation.goBack();
          runConfirmed();
        }}
        style={[styles.button, { backgroundColor: t.accent }]}
      >
        <Txt variant="bodyStrong" tone="onAccent">
          {confirm}
        </Txt>
      </PressableScale>
    </SheetPage>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 54,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
