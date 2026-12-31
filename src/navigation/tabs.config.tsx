import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import type { IconName } from '../components/Icon';
import { ListScreen, type Section } from '../screens/ListScreen';
import { useTheme } from '../theme/theme';
import { stackOptions } from './options';
import type { TabParams } from './types';

/** Her sekmenin kendi yığını vardır; gezinme çubuğu ve arama yığından gelir. */
const Stack = createNativeStackNavigator<{ List: undefined }>();

function listStack(section: Section) {
  const Body = () => <ListScreen section={section} />;
  return function TabStack() {
    const t = useTheme();
    return (
      <Stack.Navigator screenOptions={stackOptions(t)}>
        <Stack.Screen name="List" component={Body} />
      </Stack.Navigator>
    );
  };
}

export const TABS = [
  {
    name: 'Today',
    section: 'today',
    // Güneş yerine tarih: uygulama gece de kullanılır. İkon, içinde ayın
    // günü yazan takvimdir (iOS'ta todayIcons, web'de CalendarDayIcon).
    icon: 'calendar',
    symbol: null,
    component: listStack('today'),
  },
  {
    name: 'Upcoming',
    section: 'upcoming',
    icon: 'calendarClock',
    symbol: 'calendar.badge.clock',
    component: listStack('upcoming'),
  },
  {
    name: 'Completed',
    section: 'completed',
    icon: 'checkCircle',
    symbol: 'checkmark.circle.fill',
    component: listStack('completed'),
  },
] as const satisfies ReadonlyArray<{
  name: keyof TabParams;
  /** Başlığı sözlükten gelir: tabs[section] */
  section: Section;
  /** Web önizlemesindeki ikon */
  icon: IconName;
  /** iOS'taki SF Symbol; "Bugün" için yok (resim kullanılır) */
  symbol: string | null;
  component: () => React.JSX.Element;
}>;
