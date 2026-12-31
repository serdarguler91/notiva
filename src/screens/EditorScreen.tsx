import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';

import {
  animateLayout,
  complete,
  remove,
  snooze,
  uncomplete,
} from '../app/actions';
import { askPermission } from '../app/permission';
import { showToast } from '../app/toast';
import { useNow } from '../app/useNow';
import { Icon, type IconName } from '../components/Icon';
import { PressableScale } from '../components/PressableScale';
import { Screen } from '../components/Screen';
import { SnoozeTiles } from '../components/SnoozeTiles';
import { DatePicker, TimePicker } from '../components/pickers';
import { Select } from '../components/Select';
import { Txt } from '../components/Txt';
import {
  addDays,
  calendarDaysBetween,
  formatEditorDate,
  formatTime,
  nextRoundHour,
  withDate,
  withTime,
} from '../domain/dates';
import { isCompleted, isOverdue } from '../domain/reminders';
import {
  REPEATS,
  REPEAT_HOURS,
  type Reminder,
  type Repeat,
} from '../domain/types';
import { useStrings } from '../i18n/useStrings';
import type { PickSource } from '../services/attachmentTypes';
import {
  deleteAttachment,
  pickImage,
  useAttachmentUri,
} from '../services/attachments';
import { haptics } from '../services/haptics';
import type { EditorStackParams } from '../navigation/RootNavigator';
import { dismiss } from '../navigation/ref';
import { store } from '../store/store';
import { radius, type, useTheme } from '../theme/theme';

// react-native-web henüz `submitBehavior` tanımıyor; Enter yeni satır açmasın.
const WEB_BLUR_ON_SUBMIT =
  Platform.OS === 'web' ? ({ blurOnSubmit: true } as object) : null;

const animate = () => animateLayout(220);

/**
 * Hatırlatıcı düzenleyici. iOS'un sayfa biçimli penceresinde (modal) açılır;
 * "Vazgeç" ve "Kaydet" gezinme çubuğundaki sistem düğmeleridir.
 */
export function EditorScreen() {
  const t = useTheme();
  const s = useStrings();
  const navigation = useNavigation();
  const params = useRoute<RouteProp<EditorStackParams, 'Form'>>().params;
  const now = useNow();
  // Pencere açıldığı andaki hali; düzenleme bunun üzerinden yapılır.
  const [existing] = useState<Reminder | null>(() =>
    params?.id ? store.get(params.id) ?? null : null,
  );
  const [initialDueAt] = useState(
    () => params?.dueAt ?? nextRoundHour(Date.now()),
  );
  const saved = useRef(false);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [dueAt, setDueAt] = useState(existing?.dueAt ?? initialDueAt);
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

  // Pencere kaydedilmeden kapanırsa (düğme ya da aşağı çekme) eklenen görsel silinir.
  useEffect(
    () => () => {
      if (!saved.current) {
        deleteAttachment(unsaved.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (existing) {
      return;
    }
    // Sayfa yerine otursun, sonra klavye açılsın.
    const id = setTimeout(() => titleRef.current?.focus(), 550);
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

  const save = () => {
    if (!canSave) {
      haptics.warning();
      titleRef.current?.focus();
      return;
    }
    haptics.medium();
    saved.current = true; // eklenen görsel artık hatırlatıcıya ait
    const draft = { title, note, dueAt, repeat, image };
    if (existing) {
      store.update(existing.id, draft);
    } else {
      store.add(draft);
      askPermission();
    }
    dismiss();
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
      showToast(s.editor.pickErrors[result.reason]);
    }
  };

  const removeImage = () => {
    deleteAttachment(unsaved.current);
    unsaved.current = null;
    animate();
    setImage(null);
  };

  const quickDates: Array<{ label: string; ts: number }> = [
    { label: s.today, ts: now },
    { label: s.tomorrow, ts: addDays(now, 1) },
    // Gelecek haftanın pazartesisi
    {
      label: s.editor.nextWeek,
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

  const dateValue = formatEditorDate(dueAt, now);

  const divider = (
    <View style={[styles.divider, { backgroundColor: t.hairline }]} />
  );

  return (
    <Screen
      title={existing ? s.editor.editTitle : s.editor.newTitle}
      left={{
        label: s.common.cancel,
        icon: 'close',
        symbol: 'xmark',
        onPress: () => dismiss(),
      }}
      right={[
        {
          label: existing ? s.editor.save : s.editor.add,
          icon: 'check',
          symbol: 'checkmark',
          prominent: true,
          disabled: !(canSave && dirty),
          onPress: save,
        },
      ]}
    >
      <View style={styles.content}>
        <TextInput
          ref={titleRef}
          value={title}
          onChangeText={setTitle}
          placeholder={s.editor.titlePlaceholder}
          placeholderTextColor={t.textTertiary}
          selectionColor={t.accent}
          style={[type.title, styles.titleInput, { color: t.text }]}
          multiline
          submitBehavior="blurAndSubmit"
          {...WEB_BLUR_ON_SUBMIT}
          returnKeyType="done"
          maxLength={140}
          accessibilityLabel={s.editor.titleLabel}
        />
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder={s.editor.notePlaceholder}
          placeholderTextColor={t.textTertiary}
          selectionColor={t.accent}
          style={[type.body, styles.noteInput, { color: t.text }]}
          multiline
          maxLength={1000}
          accessibilityLabel={s.editor.noteLabel}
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
            label: s.editor.date,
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
            label: s.editor.time,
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
            label={s.editor.repeat}
            options={REPEATS.map(r => ({ key: r, label: s.repeat[r] }))}
            onChange={setRepeat}
          >
            <View style={styles.field}>
              <Icon name="repeat" size={21} color={t.textSecondary} />
              <Txt variant="body" style={styles.fieldLabel}>
                {s.editor.repeat}
              </Txt>
              <Txt
                variant="body"
                tone={repeat === 'none' ? 'secondary' : 'accent'}
              >
                {s.repeat[repeat]}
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
            {s.editor.pastHint}
          </Txt>
        )}
        {REPEAT_HOURS[repeat] && (
          <Txt variant="footnote" tone="secondary" style={styles.hint}>
            {s.editor.hourlyHint}
          </Txt>
        )}
        {repeat === 'monthly' && date.getDate() > 28 && (
          <Txt variant="footnote" tone="secondary" style={styles.hint}>
            {s.editor.monthlyHint(date.getDate())}
          </Txt>
        )}

        <View style={[styles.card, { backgroundColor: t.surface }]}>
          {image ? (
            <View>
              <Pressable
                onPress={() => {
                  haptics.light();
                  navigation.navigate('Viewer', { path: image });
                }}
                onLayout={e => setPreviewWidth(e.nativeEvent.layout.width)}
                accessibilityRole="button"
                accessibilityLabel={s.editor.openImage}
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
                accessibilityLabel={s.editor.removeImage}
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
                {s.editor.image}
              </Txt>
              <PressableScale
                onPress={() => pick('camera')}
                style={[styles.pill, { backgroundColor: t.sunken }]}
                accessibilityLabel={s.editor.takePhoto}
              >
                <Icon name="camera" size={17} color={t.text} />
                <Txt variant="footnote" style={styles.pillLabel}>
                  {s.editor.camera}
                </Txt>
              </PressableScale>
              <PressableScale
                onPress={() => pick('library')}
                style={[styles.pill, { backgroundColor: t.sunken }]}
                accessibilityLabel={s.editor.chooseFromLibrary}
              >
                <Icon name="image" size={17} color={t.text} />
                <Txt variant="footnote" style={styles.pillLabel}>
                  {s.editor.library}
                </Txt>
              </PressableScale>
            </View>
          )}
        </View>

        {/* Erteleme yalnızca vakti gelmiş hatırlatıcıda: çalan alarmı ertelemek gibi. */}
        {existing && isOverdue(existing, now) && (
          <>
            <Txt variant="caption" tone="tertiary" style={styles.caption}>
              {s.snooze.title}
            </Txt>
            <SnoozeTiles
              onPick={option => {
                dismiss();
                snooze(existing, option);
              }}
            />
          </>
        )}
        {existing && !isCompleted(existing) && (
          <>
            <PressableScale
              onPress={() => {
                dismiss();
                complete(existing);
              }}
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
                {s.editor.done}
              </Txt>
            </PressableScale>
          </>
        )}

        {existing && isCompleted(existing) && (
          <PressableScale
            onPress={() => {
              dismiss();
              uncomplete(existing);
            }}
            style={[styles.primary, { backgroundColor: t.surface }]}
          >
            <Icon name="undo" size={20} color={t.text} />
            <Txt variant="bodyStrong" style={styles.primaryLabel}>
              {s.editor.markUndone}
            </Txt>
          </PressableScale>
        )}

        {existing && (
          <PressableScale
            onPress={() => {
              dismiss();
              remove(existing);
            }}
            haptic="warning"
            style={styles.delete}
            accessibilityLabel={s.editor.delete}
          >
            <Icon name="trash" size={19} color={t.textSecondary} />
            <Txt variant="callout" tone="secondary" style={styles.primaryLabel}>
              {s.editor.delete}
            </Txt>
          </PressableScale>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: '700' },
  content: { paddingHorizontal: 20, paddingTop: 6 },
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
    // Uzun not kendi içinde kayar; alan klavyenin altına uzamaz.
    maxHeight: 112,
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
