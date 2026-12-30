import React from 'react';
import { Platform, Pressable, StyleSheet, Switch, View } from 'react-native';

import { version } from '../../package.json';
import { askPermission, usePermission } from '../app/permission';
import {
  setHaptics,
  setLanguage,
  setSound,
  setTheme,
} from '../app/preferences';
import { Choice } from '../components/Choice';
import { Icon, Logo, type IconName } from '../components/Icon';
import { Screen } from '../components/Screen';
import { Txt } from '../components/Txt';
import { LANGS, LANG_NAMES } from '../i18n/locale';
import { useStrings } from '../i18n/useStrings';
import { dismiss } from '../navigation/ref';
import { haptics } from '../services/haptics';
import { openNotificationSettings } from '../services/notifications';
import { useSettings } from '../store/settings';
import { radius, useTheme } from '../theme/theme';

// Tarayıcıda anahtarın topuzu varsayılan olarak renklidir; iOS'taki gibi beyaz olsun.
const WEB_SWITCH =
  Platform.OS === 'web'
    ? ({ thumbColor: '#FFFFFF', activeThumbColor: '#FFFFFF' } as object)
    : null;

/** "İstanbul · GMT+3": telefonun saat dilimi. */
function timeZoneLabel(): string {
  const offset = -new Date().getTimezoneOffset();
  const hours = Math.floor(Math.abs(offset) / 60);
  const minutes = Math.abs(offset) % 60;
  const gmt = `GMT${offset >= 0 ? '+' : '−'}${hours}${
    minutes ? `:${minutes < 10 ? '0' : ''}${minutes}` : ''
  }`;
  let zone = '';
  try {
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {
    // Saat dilimi adı okunamazsa yalnızca fark gösterilir.
  }
  const city = zone.split('/').pop()?.replace(/_/g, ' ');
  return city ? `${city} · ${gmt}` : gmt;
}

/**
 * Ayarlar. iOS'un sayfa biçimli penceresinde açılır; her değişiklik anında
 * uygulanır ve saklanır, ayrıca "kaydet" yoktur.
 */
export function SettingsScreen() {
  const t = useTheme();
  const s = useStrings();
  const prefs = useSettings();
  const permission = usePermission();

  const section = (
    title: string,
    body: React.ReactNode,
    hint?: string | false,
  ) => (
    <View style={styles.section}>
      <Txt variant="caption" tone="tertiary" style={styles.sectionTitle}>
        {title}
      </Txt>
      {body}
      {hint ? (
        <Txt variant="footnote" tone="tertiary" style={styles.hint}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );

  const row = (icon: IconName, label: string, trailing: React.ReactNode) => (
    <View style={styles.row}>
      <Icon name={icon} size={21} color={t.textSecondary} />
      <Txt variant="body" style={styles.rowLabel}>
        {label}
      </Txt>
      {trailing}
    </View>
  );

  const toggle = (value: boolean, onChange: (next: boolean) => void) => (
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{
        true: t.accent,
        // Kapalı hali iOS'ta sistemin kendi rengi kalır.
        false: Platform.OS === 'web' ? t.sunken : undefined,
      }}
      // React Native iOS anahtarını varsayılan olarak üste hizalar
      // (alignSelf: flex-start); satırın ortasına alınır.
      style={styles.toggle}
      {...WEB_SWITCH}
    />
  );

  const divider = (
    <View style={[styles.divider, { backgroundColor: t.hairline }]} />
  );

  const permissionValue = {
    granted: s.settings.permissionOn,
    denied: s.settings.permissionOff,
    undetermined: s.settings.permissionUnknown,
  }[permission];

  return (
    <Screen
      title={s.settings.title}
      left={{
        label: s.common.close,
        icon: 'close',
        symbol: 'xmark',
        onPress: dismiss,
      }}
    >
      <View style={styles.content}>
        {section(
          s.settings.appearance,
          <Choice
            value={prefs.theme}
            onChange={setTheme}
            options={[
              { key: 'system', label: s.settings.themeSystem, icon: 'phone' },
              { key: 'light', label: s.settings.themeLight, icon: 'sun' },
              { key: 'dark', label: s.settings.themeDark, icon: 'moon' },
            ]}
          />,
          prefs.theme === 'system' && s.settings.themeHint,
        )}

        {section(
          s.settings.language,
          <Choice
            value={prefs.lang}
            onChange={setLanguage}
            options={LANGS.map(l => ({ key: l, label: LANG_NAMES[l] }))}
          />,
        )}

        {section(
          s.settings.notifications,
          <View style={[styles.card, { backgroundColor: t.surface }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${s.settings.permission}: ${permissionValue}`}
              onPress={() => {
                haptics.light();
                if (permission === 'undetermined') {
                  askPermission();
                } else {
                  openNotificationSettings();
                }
              }}
            >
              {row(
                permission === 'granted' ? 'bell' : 'bellOff',
                s.settings.permission,
                <>
                  <Txt
                    variant="body"
                    tone={permission === 'granted' ? 'secondary' : 'accent'}
                  >
                    {permissionValue}
                  </Txt>
                  <View style={styles.chevron}>
                    <Icon
                      name="chevronRight"
                      size={16}
                      color={t.textTertiary}
                      strokeWidth={2.2}
                    />
                  </View>
                </>,
              )}
            </Pressable>
            {divider}
            {row('speaker', s.settings.sound, toggle(prefs.sound, setSound))}
          </View>,
          permission !== 'granted' && s.settings.permissionHint,
        )}

        {section(
          s.settings.general,
          <View style={[styles.card, { backgroundColor: t.surface }]}>
            {row(
              'vibrate',
              s.settings.haptics,
              toggle(prefs.haptics, setHaptics),
            )}
            {divider}
            {row(
              'globe',
              s.settings.timeZone,
              <Txt variant="body" tone="secondary" tabular>
                {timeZoneLabel()}
              </Txt>,
            )}
          </View>,
          s.settings.timeZoneHint,
        )}

        <View style={styles.about}>
          <Logo size={44} ink={t.text} accent={t.accent} />
          <Txt variant="headline" style={styles.name}>
            Notiva
          </Txt>
          <Txt variant="footnote" tone="secondary" tabular>
            {s.settings.version(version)}
          </Txt>
          <Txt variant="footnote" tone="tertiary" style={styles.privacy}>
            {s.settings.privacy}
          </Txt>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 4 },
  section: { marginTop: 22 },
  sectionTitle: { marginLeft: 6, marginBottom: 10 },
  hint: { marginTop: 10, marginHorizontal: 6 },
  card: { borderRadius: radius.lg, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: 16,
  },
  rowLabel: { flex: 1, marginLeft: 14 },
  toggle: { alignSelf: 'center' },
  chevron: { marginLeft: 6 },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 51 },
  about: { alignItems: 'center', marginTop: 38, paddingHorizontal: 24 },
  name: { marginTop: 6 },
  privacy: { marginTop: 14, textAlign: 'center', maxWidth: 300 },
});
