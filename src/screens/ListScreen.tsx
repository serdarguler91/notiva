import { useNavigation } from '@react-navigation/native';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';

import {
  clearCompleted,
  complete,
  remove,
  snooze,
  uncomplete,
} from '../app/actions';
import { usePermission } from '../app/permission';
import { useNow } from '../app/useNow';
import { EmptyState } from '../components/EmptyState';
import { Icon, Logo } from '../components/Icon';
import { PressableScale } from '../components/PressableScale';
import { ReminderRow } from '../components/ReminderRow';
import { Screen } from '../components/Screen';
import { SwipeRow } from '../components/SwipeRow';
import type { HeaderAction } from '../components/screenTypes';
import { Txt } from '../components/Txt';
import { formatDateCaption, formatGroupTitle } from '../domain/dates';
import {
  buildSections,
  effectiveAt,
  groupByDay,
  isCompleted,
  isOverdue,
  searchReminders,
} from '../domain/reminders';
import type { Reminder } from '../domain/types';
import { useStrings } from '../i18n/useStrings';
import { confirm } from '../navigation/ref';
import { haptics } from '../services/haptics';
import { openNotificationSettings } from '../services/notifications';
import { useStore } from '../store/store';
import { NATIVE_DRIVER, elevation, radius, useTheme } from '../theme/theme';

export type Section = 'today' | 'upcoming' | 'completed';

/** İçerik değişince (arama) yumuşakça beliren sarmalayıcı. Cam içermez. */
function FadeIn({ children }: { children: React.ReactNode }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(a, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [a]);
  return (
    <Animated.View
      style={{
        opacity: a,
        transform: [
          {
            translateY: a.interpolate({
              inputRange: [0, 1],
              outputRange: [8, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Bir bölümün listesi (Bugün, Yaklaşan ya da Tamamlanan). Her biri iOS sekme
 * çubuğunda ayrı bir sekmedir; arama alanı gezinme çubuğundadır ve tüm
 * hatırlatıcılarda arar.
 */
export function ListScreen({ section }: { section: Section }) {
  const t = useTheme();
  const s = useStrings();
  const navigation = useNavigation();
  const { reminders, ready } = useStore();
  const now = useNow();
  const permission = usePermission();
  const [query, setQuery] = useState('');

  const sections = useMemo(
    () => buildSections(reminders, now),
    [reminders, now],
  );

  const results = useMemo(() => {
    if (!query.trim()) {
      return null;
    }
    const found = new Set(searchReminders(reminders, query).map(r => r.id));
    return {
      today: sections.today.filter(r => found.has(r.id)),
      upcoming: sections.upcoming.filter(r => found.has(r.id)),
      completed: sections.completed.filter(r => found.has(r.id)),
      total: found.size,
    };
  }, [query, reminders, sections]);

  const open = useCallback(
    (r: Reminder) => navigation.navigate('Editor', { id: r.id }),
    [navigation],
  );
  const actions = useCallback(
    (r: Reminder) => navigation.navigate('Actions', { id: r.id }),
    [navigation],
  );
  const view = useCallback(
    (path: string) => navigation.navigate('Viewer', { path }),
    [navigation],
  );
  const toggle = useCallback((r: Reminder) => {
    if (isCompleted(r)) {
      uncomplete(r);
    } else {
      // Satır kendi titreşimini ve animasyonunu zaten yaptı.
      complete(r, false);
    }
  }, []);

  const rows = (items: Reminder[], timeOnly: boolean) =>
    items.map((r, i) => (
      <SwipeRow key={r.id} label={s.row.delete} onDelete={() => remove(r)}>
        <ReminderRow
          reminder={r}
          now={now}
          timeOnly={timeOnly}
          divider={i < items.length - 1}
          onOpen={open}
          onToggle={toggle}
          onActions={actions}
          onSnooze={snooze}
          onViewImage={view}
        />
      </SwipeRow>
    ));

  const group = (
    key: string | number,
    title: string,
    detail: string | null,
    items: Reminder[],
    timeOnly: boolean,
    /** Başlığın sağındaki eylem (ör. "Tümünü sil") */
    action?: { label: string; a11y: string; onPress: () => void },
  ) => (
    <View key={key} style={styles.group}>
      <View style={styles.groupHead}>
        <Txt variant="caption" tone="secondary">
          {title}
        </Txt>
        {detail && (
          <Txt variant="footnote" tone="tertiary" style={styles.groupDetail}>
            {detail}
          </Txt>
        )}
        {action && (
          <Pressable
            onPress={action.onPress}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={action.a11y}
            style={styles.groupAction}
          >
            <Txt variant="footnote" tone="accent" style={styles.strong}>
              {action.label}
            </Txt>
          </Pressable>
        )}
      </View>
      <View
        style={[styles.card, elevation(t, 1), { backgroundColor: t.surface }]}
      >
        {/* Gölge dışta, kırpma içte: basılı satır zemini köşelerden taşmasın. */}
        <View style={styles.cardClip}>{rows(items, timeOnly)}</View>
      </View>
    </View>
  );

  const count = sections[section].length;
  const accentNumber = (
    <Txt variant="display" tone="accent">
      {count}
    </Txt>
  );
  const counted = {
    today: s.list.waiting,
    upcoming: s.list.planned,
    completed: s.list.done,
  }[section];
  const none = {
    today: s.list.noneToday,
    upcoming: s.list.noneUpcoming,
    completed: s.list.noneCompleted,
  }[section];
  const headline: React.ReactNode = count ? (
    <>
      {accentNumber} {counted(count)}
    </>
  ) : (
    none
  );

  let body: React.ReactNode = null;
  if (!ready) {
    body = null;
  } else if (results) {
    body =
      results.total === 0 ? (
        <EmptyState
          icon="search"
          title={s.list.noResults}
          subtitle={s.list.noResultsFor(query.trim())}
        />
      ) : (
        <>
          {results.today.length > 0 &&
            group('s-today', s.tabs.today, null, results.today, false)}
          {results.upcoming.length > 0 &&
            group('s-upcoming', s.tabs.upcoming, null, results.upcoming, false)}
          {results.completed.length > 0 &&
            group(
              's-completed',
              s.tabs.completed,
              null,
              results.completed,
              false,
            )}
        </>
      );
  } else if (section === 'today') {
    const overdue = sections.today.filter(r => isOverdue(r, now));
    const dueToday = sections.today.filter(r => !isOverdue(r, now));
    body =
      count === 0 ? (
        <EmptyState
          icon="sparkle"
          title={s.list.emptyToday.title}
          subtitle={s.list.emptyToday.subtitle}
        />
      ) : (
        <>
          {overdue.length > 0 &&
            group('overdue', s.list.overdue, null, overdue, true)}
          {dueToday.length > 0 &&
            group('today', s.list.dueToday, null, dueToday, true)}
        </>
      );
  } else if (section === 'upcoming') {
    body =
      count === 0 ? (
        <EmptyState
          icon="calendar"
          title={s.list.emptyUpcoming.title}
          subtitle={s.list.emptyUpcoming.subtitle}
        />
      ) : (
        groupByDay(sections.upcoming, effectiveAt).map(g => {
          const label = formatGroupTitle(g.day, now);
          return group(g.day, label.title, label.detail, g.items, true);
        })
      );
  } else {
    body =
      count === 0 ? (
        <EmptyState
          icon="check"
          title={s.list.emptyCompleted.title}
          subtitle={s.list.emptyCompleted.subtitle}
        />
      ) : (
        group('completed', s.tabs.completed, null, sections.completed, false, {
          label: s.list.clearAll,
          a11y: s.list.clearCompleted,
          onPress: () => {
            haptics.light();
            confirm({
              title: s.list.confirmClearTitle,
              message: s.list.confirmClearMessage(count),
              confirm: s.list.confirmClearAction,
              onConfirm: clearCompleted,
            });
          },
        })
      );
  }

  // Sağ üstte ayarlar; "yeni hatırlatıcı" sağ altta sabit durur (Tabs).
  const right: HeaderAction[] = [
    {
      label: s.list.settings,
      icon: 'settings',
      symbol: 'gearshape',
      bare: true,
      onPress: () => navigation.navigate('Settings'),
    },
  ];
  return (
    <Screen
      title={s.tabs[section]}
      inTab
      leading={<Logo size={42} ink={t.text} accent={t.accent} />}
      search={{
        placeholder: s.list.searchPlaceholder,
        label: s.list.search,
        value: query,
        onChange: setQuery,
      }}
      right={right}
    >
      {!results && (
        <View style={styles.intro}>
          {section === 'today' && (
            <Txt variant="caption" tone="tertiary">
              {formatDateCaption(now)}
            </Txt>
          )}
          <Txt variant="display" style={styles.headline} numberOfLines={2}>
            {headline}
          </Txt>
        </View>
      )}

      {permission === 'denied' && section === 'today' && !results && (
        <View style={[styles.notice, { backgroundColor: t.accentSoft }]}>
          <Icon name="bellOff" size={20} color={t.accent} />
          <View style={styles.noticeText}>
            <Txt variant="callout" style={styles.strong}>
              {s.list.notificationsOff}
            </Txt>
            <Txt variant="footnote" tone="secondary">
              {s.list.notificationsOffDetail}
            </Txt>
          </View>
          <PressableScale
            onPress={openNotificationSettings}
            style={[styles.noticeButton, { backgroundColor: t.accent }]}
          >
            <Txt variant="footnote" tone="onAccent" style={styles.strong}>
              {s.list.turnOn}
            </Txt>
          </PressableScale>
        </View>
      )}

      <FadeIn key={results ? 'search' : 'list'}>{body}</FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: '700' },
  intro: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 2 },
  headline: { marginTop: 4 },
  group: { marginTop: 18, paddingHorizontal: 16 },
  groupHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: 8,
    marginBottom: 10,
  },
  groupDetail: { marginLeft: 8 },
  groupAction: { marginLeft: 'auto' },
  card: { borderRadius: radius.lg },
  cardClip: { borderRadius: radius.lg, overflow: 'hidden' },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 14,
    padding: 14,
    borderRadius: radius.lg,
  },
  noticeText: { flex: 1, marginLeft: 12 },
  noticeButton: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
