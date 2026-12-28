import { useNavigation } from '@react-navigation/native';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { clearCompleted, complete, snooze, uncomplete } from '../app/actions';
import { usePermission } from '../app/permission';
import { useNow } from '../app/useNow';
import { EmptyState } from '../components/EmptyState';
import { Icon, Logo } from '../components/Icon';
import { PressableScale } from '../components/PressableScale';
import { ReminderRow } from '../components/ReminderRow';
import { Screen } from '../components/Screen';
import type { HeaderAction } from '../components/screenTypes';
import { Txt } from '../components/Txt';
import { MONTHS, WEEKDAYS, formatGroupTitle } from '../domain/dates';
import {
  buildSections,
  effectiveAt,
  groupByDay,
  isCompleted,
  isOverdue,
  searchReminders,
} from '../domain/reminders';
import type { Reminder } from '../domain/types';
import { confirm } from '../navigation/ref';
import { openNotificationSettings } from '../services/notifications';
import { useStore } from '../store/store';
import { NATIVE_DRIVER, elevation, radius, useTheme } from '../theme/theme';

export type Section = 'today' | 'upcoming' | 'completed';

const TITLES: Record<Section, string> = {
  today: 'Bugün',
  upcoming: 'Yaklaşan',
  completed: 'Tamamlanan',
};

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
      <ReminderRow
        key={r.id}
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
    ));

  const group = (
    key: string | number,
    title: string,
    detail: string | null,
    items: Reminder[],
    timeOnly: boolean,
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
  let headline: React.ReactNode;
  if (section === 'today') {
    headline = count ? <>{accentNumber} hatırlatıcı</> : 'Her şey yolunda';
  } else if (section === 'upcoming') {
    headline = count ? <>{accentNumber} hatırlatıcı sırada</> : 'Önün açık';
  } else {
    headline = count ? (
      <>{accentNumber} iş tamamlandı</>
    ) : (
      'Henüz tamamlanan yok'
    );
  }

  let body: React.ReactNode = null;
  if (!ready) {
    body = null;
  } else if (results) {
    body =
      results.total === 0 ? (
        <EmptyState
          icon="search"
          title="Sonuç bulunamadı"
          subtitle={`“${query.trim()}” ile eşleşen bir hatırlatıcı yok.`}
        />
      ) : (
        <>
          {results.today.length > 0 &&
            group('s-today', 'Bugün', null, results.today, false)}
          {results.upcoming.length > 0 &&
            group('s-upcoming', 'Yaklaşan', null, results.upcoming, false)}
          {results.completed.length > 0 &&
            group('s-completed', 'Tamamlanan', null, results.completed, false)}
        </>
      );
  } else if (section === 'today') {
    const overdue = sections.today.filter(r => isOverdue(r, now));
    const dueToday = sections.today.filter(r => !isOverdue(r, now));
    body =
      count === 0 ? (
        <EmptyState
          icon="sparkle"
          title="Liste tertemiz"
          subtitle="Aklındakini eklemek için sağ üstteki artıya dokun."
        />
      ) : (
        <>
          {overdue.length > 0 &&
            group('overdue', 'Geciken', null, overdue, true)}
          {dueToday.length > 0 &&
            group('today', 'Sırada', null, dueToday, true)}
        </>
      );
  } else if (section === 'upcoming') {
    body =
      count === 0 ? (
        <EmptyState
          icon="calendar"
          title="Yaklaşan bir şey yok"
          subtitle="İleri tarihli hatırlatıcıların gün gün burada sıralanır."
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
          title="Burası zamanla dolacak"
          subtitle="Tamamladığın işler burada birikir."
        />
      ) : (
        group('completed', 'Tamamlanan', null, sections.completed, false)
      );
  }

  const today = new Date(now);
  // "Ekle" her sekmede sağ üstte, vurgu renginde; sekme çubuğunda yalnızca
  // gidilecek yerler durur.
  const right: HeaderAction[] = [
    {
      label: 'Ekle',
      icon: 'plus',
      symbol: 'plus',
      prominent: true,
      onPress: () => navigation.navigate('Editor'),
    },
  ];
  if (section === 'completed' && count > 0) {
    right.push({
      label: 'Tamamlananları temizle',
      icon: 'trash',
      symbol: 'trash',
      onPress: () =>
        confirm({
          title: 'Tamamlananlar silinsin mi?',
          message: `${count} tamamlanmış hatırlatıcı kalıcı olarak silinecek.`,
          confirm: 'Hepsini sil',
          onConfirm: clearCompleted,
        }),
    });
  }

  return (
    <Screen
      title={TITLES[section]}
      inTab
      leading={<Logo size={34}ink={t.text} accent={t.accent} />}
      search={{
        placeholder: 'Hatırlatıcılarda ara',
        label: 'Ara',
        value: query,
        onChange: setQuery,
      }}
      right={right}
    >
      {!results && (
        <View style={styles.intro}>
          {section === 'today' && (
            <Txt variant="caption" tone="tertiary">
              {today.getDate()} {MONTHS[today.getMonth()]} ·{' '}
              {WEEKDAYS[today.getDay()]}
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
              Bildirimler kapalı
            </Txt>
            <Txt variant="footnote" tone="secondary">
              Hatırlatıcıların sessiz kalır.
            </Txt>
          </View>
          <PressableScale
            onPress={openNotificationSettings}
            style={[styles.noticeButton, { backgroundColor: t.accent }]}
          >
            <Txt variant="footnote" tone="onAccent" style={styles.strong}>
              Ayarlar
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
