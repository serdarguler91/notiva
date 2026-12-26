import { createContext, useContext } from 'react';
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Tasarım dili: sıcak nötrler (kâğıt / kömür) ve TEK vurgu rengi.
 * Başka renk yok; hiyerarşi ton, ağırlık ve boşlukla kurulur.
 */

export interface Palette {
  dark: boolean;
  /** Zemin */
  bg: string;
  /** Kart ve sayfa yüzeyi */
  surface: string;
  /** Girdi, sekme zemini gibi ikincil yüzey */
  sunken: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  hairline: string;
  accent: string;
  /** Vurgu renginin soluk zemini */
  accentSoft: string;
  /** Vurgu rengi üzerindeki metin */
  onAccent: string;
  overlay: string;
  /** Cam yüzeyin yarı saydam dolgusu (web ve iOS 26 öncesi için) */
  glass: string;
  glassBorder: string;
}

export const light: Palette = {
  dark: false,
  bg: '#F5F3EE',
  surface: '#FFFFFF',
  sunken: '#ECE9E2',
  text: '#17150F',
  textSecondary: '#6F6A60',
  textTertiary: '#A9A398',
  hairline: 'rgba(23,21,15,0.08)',
  accent: '#E5532A',
  accentSoft: 'rgba(229,83,42,0.11)',
  onAccent: '#FFFFFF',
  overlay: 'rgba(23,21,15,0.32)',
  glass: 'rgba(255,255,255,0.62)',
  glassBorder: 'rgba(255,255,255,0.75)',
};

export const dark: Palette = {
  dark: true,
  bg: '#0E0D0B',
  surface: '#1A1917',
  sunken: '#252320',
  text: '#F5F2EB',
  textSecondary: '#A6A196',
  textTertiary: '#6C685F',
  hairline: 'rgba(245,242,235,0.09)',
  accent: '#FF6A3D',
  accentSoft: 'rgba(255,106,61,0.16)',
  onAccent: '#FFFFFF',
  overlay: 'rgba(0,0,0,0.55)',
  glass: 'rgba(52,49,45,0.58)',
  glassBorder: 'rgba(255,255,255,0.13)',
};

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

/** iOS 26+ ile gelen daha yuvarlak, iç içe uyumlu köşeler. */
export const radius = { sm: 12, md: 16, lg: 26, xl: 34, pill: 999 } as const;

/** iOS'ta sistem yazı tipi (SF Pro); web'de ona en yakın yığın. */
const fontFamily = Platform.select({
  web: 'Inter, -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif',
  default: undefined,
});

const base = (
  fontSize: number,
  lineHeight: number,
  fontWeight: TextStyle['fontWeight'],
  letterSpacing = 0,
): TextStyle => ({
  fontFamily,
  fontSize,
  lineHeight,
  fontWeight,
  letterSpacing,
});

export const type = {
  display: base(32, 38, '700', -0.9),
  title: base(22, 28, '700', -0.5),
  headline: base(17, 22, '600', -0.3),
  body: base(16, 22, '400', -0.2),
  bodyStrong: base(16, 22, '600', -0.2),
  callout: base(15, 20, '500', -0.15),
  footnote: base(13, 18, '500', -0.05),
  caption: base(12, 16, '600', 0.9),
} as const;

export type TypeVariant = keyof typeof type;

/**
 * Yüzeyleri zeminden ayıran yumuşak gölge. `boxShadow` hem Yeni Mimari'de
 * (iOS) hem web'de aynı sonucu verir.
 */
export function elevation(p: Palette, level: 1 | 2 | 3): ViewStyle {
  const spec = {
    1: { y: 2, blur: 12, opacity: p.dark ? 0.35 : 0.05 },
    2: { y: 10, blur: 28, opacity: p.dark ? 0.5 : 0.12 },
    3: { y: 18, blur: 44, opacity: p.dark ? 0.65 : 0.18 },
  }[level];
  const rgb = p.dark ? '0,0,0' : '42,32,16';
  return {
    boxShadow: `0px ${spec.y}px ${spec.blur}px rgba(${rgb},${spec.opacity})`,
  };
}

/** Vurgu renginde parıltı (artı düğmesi için). */
export function glow(p: Palette): ViewStyle {
  return {
    boxShadow: `0px 12px 26px ${
      p.dark ? 'rgba(255,106,61,0.34)' : 'rgba(229,83,42,0.38)'
    }`,
  };
}

export const ThemeContext = createContext<Palette>(light);

export const useTheme = () => useContext(ThemeContext);

/** Web'de yerel sürücü yok; uyarı vermemesi için. */
export const NATIVE_DRIVER = Platform.OS !== 'web';
