import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useEffect } from 'react';

import { onOpenReminder } from '../app/events';
import { ActionsScreen } from '../screens/ActionsScreen';
import { ConfirmScreen } from '../screens/ConfirmScreen';
import { EditorScreen } from '../screens/EditorScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { ViewerScreen } from '../screens/ViewerScreen';
import { store, useStore } from '../store/store';
import { useTheme } from '../theme/theme';
import {
  modalOptions,
  sheetOptions,
  stackOptions,
  viewerOptions,
} from './options';
import { navigationRef } from './ref';
import { Tabs } from './Tabs';
import type { EditorParams, RootParams } from './types';

export type EditorStackParams = { Form: EditorParams | undefined };

const Editor = createNativeStackNavigator<EditorStackParams>();
const Settings = createNativeStackNavigator<{ Preferences: undefined }>();
const Root = createNativeStackNavigator<RootParams>();

/**
 * Kök yığın: sekmeler ve onların üstünde açılan pencereler. Pencereler
 * iOS'un kendi sunumlarıdır: düzenleyici ve ayarlar sayfa biçimli modal, hızlı işlemler
 * formSheet (cam), görsel tam ekran.
 */
export function RootNavigator() {
  const t = useTheme();
  const { ready } = useStore();

  // Bildirime dokunulduysa ilgili hatırlatıcıyı aç.
  useEffect(() => {
    if (!ready) {
      return;
    }
    return onOpenReminder(id => {
      if (store.get(id) && navigationRef.isReady()) {
        navigationRef.navigate('Editor', { id });
      }
    });
  }, [ready]);

  return (
    <Root.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: t.bg },
      }}
    >
      <Root.Screen name="Tabs" component={Tabs} />
      {/* Pencerenin de gezinme çubuğu olsun diye tek ekranlık yığın. */}
      <Root.Screen name="Editor" options={modalOptions}>
        {({ route }) => (
          <Editor.Navigator screenOptions={stackOptions(t)}>
            <Editor.Screen
              name="Form"
              component={EditorScreen}
              initialParams={route.params}
            />
          </Editor.Navigator>
        )}
      </Root.Screen>
      <Root.Screen name="Settings" options={modalOptions}>
        {() => (
          <Settings.Navigator screenOptions={stackOptions(t)}>
            <Settings.Screen name="Preferences" component={SettingsScreen} />
          </Settings.Navigator>
        )}
      </Root.Screen>
      <Root.Group screenOptions={sheetOptions(t)}>
        <Root.Screen name="Actions" component={ActionsScreen} />
        <Root.Screen name="Confirm" component={ConfirmScreen} />
      </Root.Group>
      <Root.Screen
        name="Viewer"
        component={ViewerScreen}
        options={viewerOptions}
      />
    </Root.Navigator>
  );
}
