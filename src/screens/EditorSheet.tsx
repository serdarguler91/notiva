import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SnoozeTiles } from '../components/ActionsSheet';
import { Glass } from '../components/Glass';
import { Icon, type IconName } from '../components/Icon';
import { PressableScale } from '../components/PressableScale';
import { Sheet } from '../components/Sheet';
import { DatePicker, TimePicker } from '../components/pickers';
import { Select } from '../components/Select';
import { Txt } from '../components/Txt';
import {
  addDays,
  calendarDaysBetween,
  WEEKDAYS,
  formatDate,
  formatDayLabel,
  formatTime,
  withDate,
  withTime,
} from '../domain/dates';
import { isCompleted } from '../domain/reminders';
import {
  REPEAT_SENTENCE,
  type Reminder,
  type ReminderDraft,
  type Repeat,
  type SnoozeOption,
} from '../domain/types';
import {
  PICK_ERROR_MESSAGES,
  type PickSource,
} from '../services/attachmentTypes';
import {
  deleteAttachment,
  pickImage,
  useAttachmentUri,
} from '../services/attachments';
import { haptics } from '../services/haptics';
import { radius, type, useTheme } from '../theme/theme';

export interface EditorRequest {
  /** Her açılışta artar; form durumunu sıfırlar */
  session: number;
  /** Düzenlenen hatırlatıcı; yeni kayıt için null */
  reminder: Reminder | null;
  /** Yeni kayıt için önerilen zaman */
  initialDueAt: number;
}

interface Props {
  request: EditorRequest | null;
  now: number;
  onClose: () => void;
  onSubmit: (draft: ReminderDraft, existing: Reminder | null) => void;
  onComplete: (r: Reminder) => void;
  onUncomplete: (r: Reminder) => void;
  onSnooze: (r: Reminder, option: SnoozeOption) => void;
  onDelete: (r: Reminder) => void;
  onMessage: (message: string) => void;
  onViewImage: (path: string) => void;
}

// react-native-web henüz `submitBehavior` tanımıyor; Enter yeni satır açmasın.
const WEB_BLUR_ON_SUBMIT =
  Platform.OS === 'web' ? ({ blurOnSubmit: true } as object) : null;

const REPEATS: Repeat[] = ['none', 'daily', 'weekly', 'monthly'];

const animate = () => {
  if (Platform.OS !== 'web') {
    LayoutAnimation.configureNext({
      duration: 220,
      update: { type: 'easeInEaseOut' },
      delete: { type: 'easeInEaseOut', property: 'opacity' },
    });
  }
};

export function EditorSheet({ request, onClose, ...rest }: Props) {
  // Kapanış animasyonu boyunca son isteği göstermeye devam et.
  const last = useRef<EditorRequest | null>(request);
  if (request) {
    last.current = request;
  }
  const shown = last.current;
  // Vazgeçildiğinde kaydedilmemiş görseli temizlemek için.
  const cancelRef = useRef<() => void>(() => {});

  return (
    <Sheet
      visible={!!request}
      tall
      onClose={() => {
        cancelRef.current();
        onClose();
      }}
    >
      {shown && (
        <EditorBody
          key={shown.session}
          request={shown}
          onClose={onClose}
          cancelRef={cancelRef}
          {...rest}
        />
      )}
    </Sheet>
  );
}

interface BodyProps extends Omit<Props, 'request'> {
  request: EditorRequest;
  cancelRef: React.MutableRefObject<() => void>;
}

function EditorBody({
  request,
  now,
  onClose,
  onSubmit,
  onComplete,
  onUncomplete,
  onSnooze,
  onDelete,
  onMessage,
  onViewImage,
  cancelRef,
}: BodyProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const existing = request.reminder;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [dueAt, setDueAt] = useState(existing?.dueAt ?? request.initialDueAt);
  const [repeat, setRepeat] = useState<Repeat>(existing?.repeat ?? 'none');
  const [image, setImage] = useState<string | null>(existing?.image ?? null);
  const [open, setOpen] = useState<'date' | 'time' | null>(null);
  const [picking, setPicking] = useState(false);
  const imageUri = useAttachmentUri(image);

  // Görsel kırpılmadan, kendi en-boy oranıyla gösterilir.
  const [ratio, setRatio] = useState<number | null>(null);
  const [previewWidth, setPreviewWidth] = useState(0);
  useEffect(() => {
    setRatio(null);
    if (!imageUri) {
      return;
    }
    let alive = true;
    Image.getSize(
      imageUri,
      (w, h) => alive && w > 0 && h > 0 && setRatio(w / h),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [imageUri]);
  const previewHeight =
    ratio && previewWidth
      ? Math.min(460, Math.max(140, previewWidth / ratio))
      : 220;

  /** Bu oturumda eklenen, henüz kaydedilmemiş görsel dosyası. */
  const unsaved = useRef<string | null>(null);
  const titleRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    cancelRef.current = () => {
      deleteAttachment(unsaved.current);
      unsaved.current = null;
    };
  }, [cancelRef]);

  useEffect(() => {
    if (existing) {
      return;
    }
    // Sayfa yerine otursun, sonra klavye açılsın.
    const id = setTimeout(() => titleRef.current?.focus(), 380);
    return () => clearTimeout(id);
  }, [existing]);

  const canSave = title.trim().length > 0;
  const date = new Date(dueAt);
  const inPast = dueAt < now && !(existing && isCompleted(existing));
  const dirty =
    !existing ||
    title.trim() !== existing.title ||
    note.trim() !== existing.note ||
    dueAt !== existing.dueAt ||
    repeat !== existing.repeat ||
    image !== existing.image;

  const cancel = () => {
    cancelRef.current();
    onClose();
  };

  const save = () => {
    if (!canSave) {
      haptics.warning();
      titleRef.current?.focus();
      return;
    }
    haptics.medium();
    unsaved.current = null; // artık hatırlatıcıya ait
    onSubmit({ title, note, dueAt, repeat, image }, existing);
  };

  const toggle = (section: 'date' | 'time') => {
    haptics.selection();
    animate();
    setOpen(o => (o === section ? null : section));
  };

  const pick = async (source: PickSource) => {
    if (picking) {
      return;
    }
    setPicking(true);
    const result = await pickImage(source);
    setPicking(false);
    if (result.ok) {
      deleteAttachment(unsaved.current);
      unsaved.current = result.path;
      animate();
      setImage(result.path);
      haptics.light();
    } else if (result.reason !== 'cancelled') {
      onMessage(PICK_ERROR_MESSAGES[result.reason]);
    }
  };

  const removeImage = () => {
    deleteAttachment(unsaved.current);
    unsaved.current = null;
    animate();
    setImage(null);
  };

  const quickDates: Array<{ label: string; ts: number }> = [
    { label: 'Bugün', ts: now },
    { label: 'Yarın', ts: addDays(now, 1) },
    // Gelecek haftanın pazartesisi
    {
      label: 'Gelecek hafta',
      ts: addDays(now, (8 - new Date(now).getDay()) % 7 || 7),
    },
  ];

  const field = ({
    icon,
    label,
    value,
    active,
    onPress,
  }: {
    icon: IconName;
    label: string;
    value: string;
    active: boolean;
    onPress: () => void;
  }) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded: active }}
      style={styles.field}
    >
      <Icon name={icon} size={21} color={active ? t.accent : t.textSecondary} />
      <Txt variant="body" style={styles.fieldLabel}>
        {label}
      </Txt>
      <View
        style={[
          styles.valuePill,
          { backgroundColor: active ? t.accentSoft : t.sunken },
        ]}
      >
        <Txt variant="callout" tabular tone={active ? 'accent' : 'primary'}>
          {value}
        </Txt>
      </View>
    </Pressable>
  );

  const dayDiff = calendarDaysBetween(now, dueAt);
  const dateValue =
    Math.abs(dayDiff) <= 1
      ? `${formatDayLabel(dueAt, now)}, ${formatDate(dueAt, now)}`
      : `${formatDate(dueAt, now)} ${WEEKDAYS[date.getDay()]}`;

  const divider = (
    <View style={[styles.divider, { backgroundColor: t.hairline }]} />
  );

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <PressableScale onPress={cancel} accessibilityLabel="Vazgeç">
          <Glass style={styles.headerButton} interactive>
            <Icon name="close" size={20} color={t.text} strokeWidth={2.1} />
          </Glass>
        </PressableScale>
        <Txt variant="headline">
          {existing ? 'Hatırlatıcı' : 'Yeni hatırlatıcı'}
        </Txt>
        <PressableScale
          onPress={save}
          haptic={false}
          accessibilityLabel={existing ? 'Kaydet' : 'Ekle'}
          accessibilityState={{ disabled: !canSave }}
        >
          <Glass
            style={styles.headerButton}
            tint={canSave && dirty ? t.accent : undefined}
            interactive
          >
            <Icon
              name="check"
              size={21}
              color={canSave && dirty ? t.onAccent : t.textTertiary}
              strokeWidth={2.5}
            />
          </Glass>
        </PressableScale>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 32 },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        // Klavye açılınca sayfa yerinde kalır; kaydırma alanı kendini ayarlar.
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        <TextInput
          ref={titleRef}
          value={title}
          onChangeText={setTitle}
          placeholder="Ne hatırlatayım?"
          placeholderTextColor={t.textTertiary}
          selectionColor={t.accent}
          style={[type.title, styles.titleInput, { color: t.text }]}
          multiline
          submitBehavior="blurAndSubmit"
          {...WEB_BLUR_ON_SUBMIT}
          returnKeyType="done"
          maxLength={140}
          accessibilityLabel="Başlık"
        />
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Not ekle"
          placeholderTextColor={t.textTertiary}
          selectionColor={t.accent}
          style={[type.body, styles.noteInput, { color: t.text }]}
          multiline
          maxLength={1000}
          accessibilityLabel="Not"
        />

        <View style={styles.chips}>
          {quickDates.map(q => {
            const active = calendarDaysBetween(q.ts, dueAt) === 0;
            return (
              <PressableScale
                key={q.label}
                haptic="selection"
                onPress={() => {
                  const d = new Date(q.ts);
                  setDueAt(
                    withDate(dueAt, d.getFullYear(), d.getMonth(), d.getDate()),
                  );
                }}
                style={[
                  styles.chip,
                  { backgroundColor: active ? t.accentSoft : t.surface },
                ]}
              >
                <Txt
                  variant="callout"
                  tone={active ? 'accent' : 'secondary'}
                  style={active && styles.strong}
                >
                  {q.label}
                </Txt>
              </PressableScale>
            );
          })}
        </View>

        <View style={[styles.card, { backgroundColor: t.surface }]}>
          {field({
            icon: 'calendar',
            label: 'Tarih',
            value: dateValue,
            active: open === 'date',
            onPress: () => toggle('date'),
          })}
          {open === 'date' && (
            <DatePicker
              value={dueAt}
              now={now}
              onChange={(y, m, d) => setDueAt(withDate(dueAt, y, m, d))}
            />
          )}
          {divider}
          {field({
            icon: 'clock',
            label: 'Saat',
            value: formatTime(dueAt),
            active: open === 'time',
            onPress: () => toggle('time'),
          })}
          {open === 'time' && (
            <TimePicker
              value={dueAt}
              onChange={(h, m) => setDueAt(withTime(dueAt, h, m))}
            />
          )}
          {divider}
          <Select<Repeat>
            value={repeat}
            label="Tekrar"
            options={REPEATS.map(r => ({ key: r, label: REPEAT_SENTENCE[r] }))}
            onChange={setRepeat}
          >
            <View style={styles.field}>
              <Icon name="repeat" size={21} color={t.textSecondary} />
              <Txt variant="body" style={styles.fieldLabel}>
                Tekrar
              </Txt>
              <Txt
                variant="body"
                tone={repeat === 'none' ? 'secondary' : 'accent'}
              >
                {REPEAT_SENTENCE[repeat]}
              </Txt>
              <View style={styles.selectChevron}>
                <Icon
                  name="chevronUpDown"
                  size={17}
                  color={repeat === 'none' ? t.textTertiary : t.accent}
                  strokeWidth={2.2}
                />
              </View>
            </View>
          </Select>
        </View>

        {inPast && (
          <Txt variant="footnote" tone="accent" style={styles.hint}>
            Seçtiğin zaman geçmişte kaldı; bu tarih için bildirim gönderilmez.
          </Txt>
        )}
        {repeat === 'monthly' && date.getDate() > 28 && (
          <Txt variant="footnote" tone="secondary" style={styles.hint}>
            Her ayın {date.getDate()}. günü; daha kısa aylarda ayın son günü
            hatırlatılır.
          </Txt>
        )}

        <View style={[styles.card, { backgroundColor: t.surface }]}>
          {image ? (
            <View>
              <Pressable
                onPress={() => {
                  haptics.light();
                  onViewImage(image);
                }}
                onLayout={e => setPreviewWidth(e.nativeEvent.layout.width)}
                accessibilityRole="button"
                accessibilityLabel="Görseli tam ekran aç"
                style={[
                  styles.preview,
                  { backgroundColor: t.sunken, height: previewHeight },
                ]}
              >
                {imageUri && (
                  <Image
                    source={{ uri: imageUri }}
                    style={StyleSheet.absoluteFill}
                    resizeMode="contain"
                  />
                )}
                <View style={styles.expand} pointerEvents="none">
                  <Icon
                    name="expand"
                    size={15}
                    color="#FFFFFF"
                    strokeWidth={2.2}
                  />
                </View>
              </Pressable>
              <Pressable
                onPress={() => {
                  haptics.light();
                  removeImage();
                }}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Görseli kaldır"
                style={styles.remove}
              >
                <Icon
                  name="close"
                  size={16}
                  color="#FFFFFF"
                  strokeWidth={2.4}
                />
              </Pressable>
            </View>
          ) : (
            <View style={styles.imageRow}>
              <Icon name="image" size={21} color={t.textSecondary} />
              <Txt variant="body" style={styles.fieldLabel}>
                Görsel
              </Txt>
              <PressableScale
                onPress={() => pick('camera')}
                style={[styles.pill, { backgroundColor: t.sunken }]}
                accessibilityLabel="Kamerayla çek"
              >
                <Icon name="camera" size={17} color={t.text} />
                <Txt variant="footnote" style={styles.pillLabel}>
                  Kamera
                </Txt>
              </PressableScale>
              <PressableScale
                onPress={() => pick('library')}
                style={[styles.pill, { backgroundColor: t.sunken }]}
                accessibilityLabel="Galeriden seç"
              >
                <Icon name="image" size={17} color={t.text} />
                <Txt variant="footnote" style={styles.pillLabel}>
                  Galeri
                </Txt>
              </PressableScale>
            </View>
          )}
        </View>

        {existing && !isCompleted(existing) && (
          <>
            <Txt variant="caption" tone="tertiary" style={styles.caption}>
              Ertele
            </Txt>
            <SnoozeTiles onPick={option => onSnooze(existing, option)} />
            <PressableScale
              onPress={() => onComplete(existing)}
              haptic={false}
              style={[styles.primary, { backgroundColor: t.accent }]}
            >
              <Icon
                name="check"
                size={20}
                color={t.onAccent}
                strokeWidth={2.4}
              />
              <Txt
                variant="bodyStrong"
                tone="onAccent"
                style={styles.primaryLabel}
              >
                Tamamlandı
              </Txt>
            </PressableScale>
          </>
        )}

        {existing && isCompleted(existing) && (
          <PressableScale
            onPress={() => onUncomplete(existing)}
            style={[styles.primary, { backgroundColor: t.surface }]}
          >
            <Icon name="undo" size={20} color={t.text} />
            <Txt variant="bodyStrong" style={styles.primaryLabel}>
              Tamamlanmadı olarak işaretle
            </Txt>
          </PressableScale>
        )}

        {existing && (
          <PressableScale
            onPress={() => onDelete(existing)}
            haptic="warning"
            style={styles.delete}
            accessibilityLabel="Hatırlatıcıyı sil"
          >
            <Icon name="trash" size={19} color={t.textSecondary} />
            <Txt variant="callout" tone="secondary" style={styles.primaryLabel}>
              Hatırlatıcıyı sil
            </Txt>
          </PressableScale>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    paddingTop: 2,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  strong: { fontWeight: '700' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 10 },
  titleInput: {
    padding: 0,
    minHeight: 34,
    fontSize: 26,
    lineHeight: 32,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  noteInput: {
    padding: 0,
    marginTop: 8,
    minHeight: 44,
    textAlignVertical: 'top',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  chips: { flexDirection: 'row', gap: 8, marginTop: 14 },
  chip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { borderRadius: radius.lg, marginTop: 14, overflow: 'hidden' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: 16,
  },
  fieldLabel: { flex: 1, marginLeft: 14 },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 51 },
  valuePill: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectChevron: { marginLeft: 4 },
  hint: { marginTop: 10, marginHorizontal: 6 },
  imageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 60,
    paddingHorizontal: 16,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    marginLeft: 8,
  },
  pillLabel: { marginLeft: 6, fontWeight: '600' },
  preview: { overflow: 'hidden' },
  expand: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  remove: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  caption: { marginTop: 26, marginBottom: 10, marginLeft: 4 },
  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 54,
    borderRadius: radius.lg,
    marginTop: 14,
  },
  primaryLabel: { marginLeft: 8 },
  delete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 50,
    marginTop: 8,
  },
});
