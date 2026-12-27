import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  AppState,
  Easing,
  Keyboard,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { onOpenReminder } from '../app/events';
import { useNow } from '../app/useNow';
import { ActionsSheet } from '../components/ActionsSheet';
import { DueBanner } from '../components/DueBanner';
import { EmptyState } from '../components/EmptyState';
import { Glass } from '../components/Glass';
import { Icon, Logo } from '../components/Icon';
import { PressableScale } from '../components/PressableScale';
import { ReminderRow } from '../components/ReminderRow';
import { ImageViewer } from '../components/ImageViewer';
import { Sheet } from '../components/Sheet';
import { TAB_BAR_HEIGHT, TabBar } from '../components/TabBar';
import { Toast, type ToastData } from '../components/Toast';
import { Txt } from '../components/Txt';
import {
  MONTHS,
  WEEKDAYS,
  formatDayAndTime,
  formatGroupTitle,
  nextRoundHour,
  startOfDay,
  tomorrowMorning,
} from '../domain/dates';
import {
  buildSections,
  effectiveAt,
  groupByDay,
  isCompleted,
  isOverdue,
  searchReminders,
  snoozeTarget,
} from '../domain/reminders';
import type { Reminder, ReminderDraft, SnoozeOption } from '../domain/types';
import { haptics } from '../services/haptics';
import type { PermissionState } from '../services/notificationTypes';
import {
  getPermissionState,
  openNotificationSettings,
  requestPermission,
} from '../services/notifications';
import { store, useStore } from '../store/store';
import {
  NATIVE_DRIVER,
  elevation,
  radius,
  type,
  useTheme,
} from '../theme/theme';
import { EditorSheet, type EditorRequest } from './EditorSheet';

type Tab = 'today' | 'upcoming' | 'completed';

const animateLayout = () => {
  if (Platform.OS !== 'web') {
    // Yalnızca yer değiştirme ve silinme canlandırılır. "create" bilerek yok:
    // yeni eklenen cam yüzeylere saydamlık animasyonu uygulanmasın.
    LayoutAnimation.configureNext({
      duration: 260,
      update: { type: 'easeInEaseOut' },
      delete: { type: 'easeInEaseOut', property: 'opacity' },
    });
  }
};

/** İçerik değişince (sekme, arama) yumuşakça beliren sarmalayıcı. */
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

export function HomeScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { reminders, ready } = useStore();
  const now = useNow();

  const [tab, setTab] = useState<Tab>('today');
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [editor, setEditor] = useState<EditorRequest | null>(null);
  const [actionsFor, setActionsFor] = useState<Reminder | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [viewer, setViewer] = useState<string | null>(null);
  const [permission, setPermission] = useState<PermissionState>('undetermined');
  const session = useRef(0);
  const toastKey = useRef(0);
  const searchRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  /** 0: olağan görünüm, 1: arama (alt çubuk ve arama düğmesi dışarı kayar) */
  const chrome = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(chrome, {
      toValue: searching ? 1 : 0,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [searching, chrome]);

  const sections = useMemo(
    () => buildSections(reminders, now),
    [reminders, now],
  );

  const showToast = useCallback((message: string, onUndo?: () => void) => {
    toastKey.current += 1;
    setToast({
      key: toastKey.current,
      message,
      actionLabel: onUndo ? 'Geri al' : undefined,
      onAction: onUndo,
    });
  }, []);

  // --- Bildirim izni -------------------------------------------------------

  const refreshPermission = useCallback(() => {
    getPermissionState().then(setPermission);
  }, []);

  useEffect(() => {
    refreshPermission();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        refreshPermission();
      }
    });
    return () => sub.remove();
  }, [refreshPermission]);

  const askPermission = useCallback(async () => {
    const current = await getPermissionState();
    const next =
      current === 'undetermined' ? await requestPermission() : current;
    setPermission(next);
    store.resync();
  }, []);

  // --- Açma / kapama -------------------------------------------------------

  const openEditor = useCallback(
    (reminder: Reminder | null, initialDueAt = 0) => {
      session.current += 1;
      setActionsFor(null);
      setEditor({ session: session.current, reminder, initialDueAt });
    },
    [],
  );

  const openNew = () => {
    haptics.medium();
    Keyboard.dismiss();
    openEditor(
      null,
      tab === 'upcoming'
        ? tomorrowMorning(Date.now())
        : nextRoundHour(Date.now()),
    );
  };

  // Bildirime dokunulduysa ilgili hatırlatıcıyı aç.
  useEffect(() => {
    if (!ready) {
      return;
    }
    return onOpenReminder(id => {
      const r = store.get(id);
      if (r) {
        openEditor(r);
      }
    });
  }, [ready, openEditor]);

  // --- Eylemler ------------------------------------------------------------

  const complete = useCallback(
    (r: Reminder, withHaptic = true) => {
      const before = store.complete(r.id);
      if (!before) {
        return;
      }
      if (withHaptic) {
        haptics.success();
      }
      animateLayout();
      const after = store.get(r.id);
      showToast(
        r.repeat === 'none' || !after
          ? 'Tamamlandı'
          : `Sıradaki: ${formatDayAndTime(after.dueAt, Date.now())}`,
        () => {
          animateLayout();
          store.restore(before);
        },
      );
    },
    [showToast],
  );

  const uncomplete = useCallback((r: Reminder) => {
    animateLayout();
    store.uncomplete(r.id);
  }, []);

  const snooze = useCallback(
    (r: Reminder, option: SnoozeOption) => {
      const target = snoozeTarget(option, Date.now());
      const before = store.snooze(r.id, option);
      if (!before) {
        return;
      }
      haptics.light();
      animateLayout();
      showToast(`Ertelendi · ${formatDayAndTime(target, Date.now())}`, () => {
        animateLayout();
        store.restore(before);
      });
    },
    [showToast],
  );

  const remove = useCallback(
    (r: Reminder) => {
      const before = store.remove(r.id);
      if (!before) {
        return;
      }
      animateLayout();
      showToast('Hatırlatıcı silindi', () => {
        animateLayout();
        store.restore(before);
      });
    },
    [showToast],
  );

  const submit = (draft: ReminderDraft, existing: Reminder | null) => {
    animateLayout();
    if (existing) {
      store.update(existing.id, draft);
    } else {
      const created = store.add(draft);
      // Yeni kayıt hangi bölüme düştüyse onu göster.
      const landed: Tab =
        effectiveAt(created) < startOfDay(Date.now()) + 86_400_000
          ? 'today'
          : 'upcoming';
      if (!searching && landed !== tab) {
        setTab(landed);
      }
      askPermission();
    }
    setEditor(null);
  };

  const toggleRow = useCallback(
    (r: Reminder) => {
      if (isCompleted(r)) {
        uncomplete(r);
      } else {
        // Satır kendi titreşimini ve animasyonunu zaten yaptı.
        complete(r, false);
      }
    },
    [complete, uncomplete],
  );

  // --- Arama ---------------------------------------------------------------

  const startSearch = () => {
    haptics.light();

    setSearching(true);
    setTimeout(() => searchRef.current?.focus(), 60);
  };

  const stopSearch = () => {
    Keyboard.dismiss();

    setSearching(false);
    setQuery('');
  };

  const results = useMemo(() => {
    if (!searching || !query.trim()) {
      return null;
    }
    const found = new Set(searchReminders(reminders, query).map(r => r.id));
    return {
      today: sections.today.filter(r => found.has(r.id)),
      upcoming: sections.upcoming.filter(r => found.has(r.id)),
      completed: sections.completed.filter(r => found.has(r.id)),
      total: found.size,
    };
  }, [searching, query, reminders, sections]);

  // --- Çizim ---------------------------------------------------------------

  const rows = (items: Reminder[], timeOnly: boolean) =>
    items.map((r, i) => (
      <ReminderRow
        key={r.id}
        reminder={r}
        now={now}
        timeOnly={timeOnly}
        divider={i < items.length - 1}
        onOpen={openEditor}
        onToggle={toggleRow}
        onActions={setActionsFor}
        onSnooze={snooze}
        onViewImage={setViewer}
      />
    ));

  const group = (
    key: string | number,
    title: string,
    detail: string | null,
    items: Reminder[],
    timeOnly: boolean,
    action?: React.ReactNode,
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
        <View style={styles.flex} />
        {action}
      </View>
      <View
        style={[styles.card, elevation(t, 1), { backgroundColor: t.surface }]}
      >
        {/* Gölge dışta, kırpma içte: basılı satır zemini köşelerden taşmasın. */}
        <View style={styles.cardClip}>{rows(items, timeOnly)}</View>
      </View>
    </View>
  );

  const today = new Date(now);
  const overdue = sections.today.filter(r => isOverdue(r, now));
  const dueToday = sections.today.filter(r => !isOverdue(r, now));

  let headline: React.ReactNode;
  const accentNumber = (n: number) => (
    <Txt variant="display" tone="accent">
      {n}
    </Txt>
  );
  if (tab === 'today') {
    headline = sections.today.length ? (
      <>Bugün {accentNumber(sections.today.length)} hatırlatıcı</>
    ) : (
      'Bugün her şey yolunda'
    );
  } else if (tab === 'upcoming') {
    headline = sections.upcoming.length ? (
      <>Önünde {accentNumber(sections.upcoming.length)} hatırlatıcı</>
    ) : (
      'Önün açık'
    );
  } else {
    headline = sections.completed.length ? (
      <>{accentNumber(sections.completed.length)} iş tamamlandı</>
    ) : (
      'Henüz tamamlanan yok'
    );
  }

  let body: React.ReactNode = null;
  if (!ready) {
    body = null;
  } else if (searching) {
    if (!results) {
      body = (
        <EmptyState
          icon="search"
          title="Ne arıyorsun?"
          subtitle="Başlıkta ya da notta geçen bir kelime yaz."
        />
      );
    } else if (results.total === 0) {
      body = (
        <EmptyState
          icon="search"
          title="Sonuç bulunamadı"
          subtitle={`“${query.trim()}” ile eşleşen bir hatırlatıcı yok.`}
        />
      );
    } else {
      body = (
        <>
          {results.today.length > 0 &&
            group('s-today', 'Bugün', null, results.today, false)}
          {results.upcoming.length > 0 &&
            group('s-upcoming', 'Yaklaşan', null, results.upcoming, false)}
          {results.completed.length > 0 &&
            group('s-completed', 'Tamamlanan', null, results.completed, false)}
        </>
      );
    }
  } else if (tab === 'today') {
    body =
      sections.today.length === 0 ? (
        <EmptyState
          icon="sparkle"
          title="Liste tertemiz"
          subtitle="Aklındakini eklemek için aşağıdaki artı düğmesine dokun."
        />
      ) : (
        <>
          {overdue.length > 0 &&
            group('overdue', 'Geciken', null, overdue, true)}
          {dueToday.length > 0 &&
            group('today', 'Sırada', null, dueToday, true)}
        </>
      );
  } else if (tab === 'upcoming') {
    body =
      sections.upcoming.length === 0 ? (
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
      sections.completed.length === 0 ? (
        <EmptyState
          icon="check"
          title="Burası zamanla dolacak"
          subtitle="Tamamladığın işler burada birikir."
        />
      ) : (
        group(
          'completed',
          'Tamamlanan',
          null,
          sections.completed,
          false,
          <Pressable
            hitSlop={12}
            accessibilityRole="button"
            onPress={() => {
              haptics.light();
              setConfirmClear(true);
            }}
          >
            <Txt variant="footnote" tone="accent" style={styles.strong}>
              Temizle
            </Txt>
          </Pressable>,
        )
      );
  }

  const fabBottom = insets.bottom + 22;

  return (
    <View style={[styles.root, { backgroundColor: t.bg }]}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        {searching ? (
          <View style={styles.searchRow}>
            <View style={[styles.searchField, { backgroundColor: t.sunken }]}>
              <Icon name="search" size={19} color={t.textSecondary} />
              <TextInput
                ref={searchRef}
                value={query}
                onChangeText={setQuery}
                placeholder="Hatırlatıcılarda ara"
                placeholderTextColor={t.textTertiary}
                selectionColor={t.accent}
                style={[type.body, styles.searchInput, { color: t.text }]}
                returnKeyType="search"
                autoCorrect={false}
                autoCapitalize="none"
                accessibilityLabel="Ara"
              />
              {query.length > 0 && (
                <Pressable
                  onPress={() => setQuery('')}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Aramayı temizle"
                  style={[styles.clear, { backgroundColor: t.textTertiary }]}
                >
                  <Icon
                    name="close"
                    size={12}
                    color={t.sunken}
                    strokeWidth={3}
                  />
                </Pressable>
              )}
            </View>
            <Pressable
              onPress={stopSearch}
              hitSlop={10}
              accessibilityRole="button"
            >
              <Txt variant="body" tone="accent" style={styles.cancel}>
                Vazgeç
              </Txt>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.brandRow}>
              <View style={styles.brand}>
                <Logo size={28} ink={t.text} accent={t.accent} />
                <Txt variant="headline" style={styles.brandName}>
                  Notiva
                </Txt>
              </View>
            </View>

            <Txt variant="caption" tone="tertiary" style={styles.overline}>
              {today.getDate()} {MONTHS[today.getMonth()]} ·{' '}
              {WEEKDAYS[today.getDay()]}
            </Txt>
            <Txt variant="display" style={styles.headline} numberOfLines={2}>
              {headline}
            </Txt>
          </>
        )}
      </View>

      <Animated.View
        style={[
          styles.searchButton,
          {
            top: insets.top + 10,
            transform: [
              {
                translateX: chrome.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 120],
                }),
              },
            ],
          },
        ]}
        pointerEvents={searching ? 'none' : 'box-none'}
        aria-hidden={searching}
      >
        <PressableScale
          onPress={startSearch}
          haptic={false}
          accessibilityLabel="Ara"
        >
          <Glass style={styles.iconButton} interactive>
            <Icon name="search" size={21} color={t.text} />
          </Glass>
        </PressableScale>
      </Animated.View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={{
          paddingBottom: fabBottom + TAB_BAR_HEIGHT + 40,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        {permission === 'denied' && !searching && (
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
        <FadeIn key={searching ? 'search' : tab}>{body}</FadeIn>
      </ScrollView>

      {!searching && (
        <View
          style={[styles.fade, { height: fabBottom + TAB_BAR_HEIGHT + 44 }]}
          pointerEvents="none"
        >
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={t.bg} stopOpacity={0} />
                <Stop offset="0.7" stopColor={t.bg} stopOpacity={0.95} />
                <Stop offset="1" stopColor={t.bg} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#fade)" />
          </Svg>
        </View>
      )}
      {/*
        Cam yüzeyler (sekme çubuğu, artı, arama düğmesi) hiç sökülmez ve
        saydamlıkları canlandırılmaz; arama sırasında ekran dışına kayarlar.
        iOS'ta cam malzeme, yeniden takılırken ya da saydamlığı değişirken
        çizilmeyi bırakabiliyor.
      */}
      <Animated.View
        style={[
          styles.bottomBar,
          {
            bottom: fabBottom,
            transform: [
              {
                translateY: chrome.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, fabBottom + TAB_BAR_HEIGHT + 40],
                }),
              },
            ],
          },
        ]}
        pointerEvents={searching ? 'none' : 'box-none'}
        aria-hidden={searching}
      >
        <TabBar<Tab>
          value={tab}
          onChange={setTab}
          tabs={[
            {
              key: 'today',
              label: 'Bugün',
              icon: 'sun',
              badge: sections.today.length,
            },
            { key: 'upcoming', label: 'Yaklaşan', icon: 'calendar' },
            { key: 'completed', label: 'Tamamlanan', icon: 'checkCircle' },
          ]}
        />
        <PressableScale
          onPress={openNew}
          haptic={false}
          pressedScale={0.92}
          accessibilityLabel="Yeni hatırlatıcı"
        >
          <Glass style={styles.fab} tint={t.accent} interactive>
            <Icon name="plus" size={28} color={t.onAccent} strokeWidth={2.4} />
          </Glass>
        </PressableScale>
      </Animated.View>

      <Toast
        toast={toast}
        bottom={searching ? fabBottom + 8 : fabBottom + TAB_BAR_HEIGHT + 14}
        onHide={() => setToast(null)}
      />

      <DueBanner
        onComplete={r => complete(r)}
        onSnooze={r => snooze(r, '10m')}
      />

      <ActionsSheet
        reminder={actionsFor}
        now={now}
        onClose={() => setActionsFor(null)}
        onComplete={r => {
          setActionsFor(null);
          complete(r);
        }}
        onSnooze={(r, option) => {
          setActionsFor(null);
          snooze(r, option);
        }}
        onEdit={r => openEditor(r)}
        onDelete={r => {
          setActionsFor(null);
          remove(r);
        }}
      />

      <EditorSheet
        request={editor}
        now={now}
        onClose={() => setEditor(null)}
        onSubmit={submit}
        onComplete={r => {
          setEditor(null);
          complete(r);
        }}
        onUncomplete={r => {
          setEditor(null);
          uncomplete(r);
        }}
        onSnooze={(r, option) => {
          setEditor(null);
          snooze(r, option);
        }}
        onDelete={r => {
          setEditor(null);
          remove(r);
        }}
        onMessage={showToast}
        onViewImage={setViewer}
      />

      <Sheet visible={confirmClear} onClose={() => setConfirmClear(false)}>
        <View style={styles.confirm}>
          <Txt variant="title">Tamamlananlar silinsin mi?</Txt>
          <Txt variant="body" tone="secondary" style={styles.confirmText}>
            {sections.completed.length} tamamlanmış hatırlatıcı kalıcı olarak
            silinecek.
          </Txt>
          <PressableScale
            haptic="warning"
            onPress={() => {
              setConfirmClear(false);
              animateLayout();
              store.clearCompleted();
              showToast('Tamamlananlar temizlendi');
            }}
            style={[styles.confirmButton, { backgroundColor: t.accent }]}
          >
            <Txt variant="bodyStrong" tone="onAccent">
              Hepsini sil
            </Txt>
          </PressableScale>
          <PressableScale
            onPress={() => setConfirmClear(false)}
            style={[
              styles.confirmButton,
              styles.confirmCancel,
              { backgroundColor: t.surface },
            ]}
          >
            <Txt variant="bodyStrong">Vazgeç</Txt>
          </PressableScale>
        </View>
      </Sheet>

      <ImageViewer path={viewer} onClose={() => setViewer(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  strong: { fontWeight: '700' },
  header: { paddingHorizontal: 20, paddingBottom: 14 },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
  },
  brand: { flexDirection: 'row', alignItems: 'center' },
  brandName: { marginLeft: 8, letterSpacing: -0.4 },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overline: { marginTop: 22 },
  headline: { marginTop: 6 },
  searchRow: { flexDirection: 'row', alignItems: 'center', height: 44 },
  searchField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: radius.md,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    padding: 0,
    height: 44,
    lineHeight: undefined,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  clear: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancel: { marginLeft: 14, fontWeight: '600' },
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
    marginTop: 6,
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
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  searchButton: { position: 'absolute', right: 20 },
  bottomBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fab: {
    width: TAB_BAR_HEIGHT,
    height: TAB_BAR_HEIGHT,
    borderRadius: TAB_BAR_HEIGHT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirm: { paddingHorizontal: 18, paddingTop: 4, paddingBottom: 18 },
  confirmText: { marginTop: 8, marginBottom: 12 },
  confirmButton: {
    height: 54,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  confirmCancel: {},
});
