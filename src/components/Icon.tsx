import React from 'react';
import Svg, { Circle, Path, Rect, Text as SvgText } from 'react-native-svg';

/**
 * Tek çizgi kalınlığında, yuvarlak uçlu küçük ikon seti (24×24 ızgara).
 * Harici ikon yazı tipi yok.
 */

const PATHS = {
  plus: ['M12 5v14', 'M5 12h14'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z', 'M20 20l-3.9-3.9'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 7.5V12l3 2'],
  calendar: [
    'M6.5 5h11A2.5 2.5 0 0 1 20 7.5v10a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-10A2.5 2.5 0 0 1 6.5 5Z',
    'M4 10h16',
    'M8.5 3v4',
    'M15.5 3v4',
  ],
  repeat: [
    'M17 3.5l3 3-3 3',
    'M4 11.5v-1a4 4 0 0 1 4-4h12',
    'M7 20.5l-3-3 3-3',
    'M20 12.5v1a4 4 0 0 1-4 4H4',
  ],
  bell: ['M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15l1.5-2Z', 'M10 21h4'],
  bellOff: [
    'M8.2 6.3A6 6 0 0 1 18 11v4',
    'M6 12v4.5l-1.5 2H17',
    'M10 21h4',
    'M4 4l16 16',
  ],
  image: [
    'M6.5 4.5h11a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17V7a2.5 2.5 0 0 1 2.5-2.5Z',
    'M4 16l4.3-4.3a1.5 1.5 0 0 1 2.1 0L16 17.5',
    'M14 15.5l1.4-1.4a1.5 1.5 0 0 1 2.1 0L20 16.5',
  ],
  camera: [
    'M4 9a2.5 2.5 0 0 1 2.5-2.5h1.2l1.2-2h6.2l1.2 2h1.2A2.5 2.5 0 0 1 20 9v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17V9Z',
    'M12 16a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z',
  ],
  trash: [
    'M4.5 7h15',
    'M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2',
    'M6.5 7l.8 11.1a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9L17.500 7',
    'M10 11v5',
    'M14 11v5',
  ],
  chevronLeft: ['M14.5 5.5L8 12l6.5 6.5'],
  chevronRight: ['M9.5 5.5L16 12l-6.500 6.5'],
  chevronDown: ['M5.5 9.5L12 16l6.5-6.5'],
  note: ['M5 7h14', 'M5 12h14', 'M5 17h9'],
  sunrise: [
    'M12 4v3',
    'M5.6 8.600l2 2',
    'M18.4 8.600l-2 2',
    'M3 16h3',
    'M18 16h3',
    'M8 16a4 4 0 0 1 8 0',
    'M4 20h16',
  ],
  sun: [
    'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Z',
    'M12 2.5v2',
    'M12 19.5v2',
    'M4.2 4.2l1.4 1.4',
    'M18.4 18.4l1.4 1.4',
    'M2.5 12h2',
    'M19.5 12h2',
    'M4.2 19.8l1.4-1.4',
    'M18.4 5.6l1.4-1.4',
  ],
  checkCircle: [
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z',
    'M8 12.4l2.8 2.8L16 9.6',
  ],
  chevronUpDown: ['M8 9.5L12 5.5l4 4', 'M8 14.5l4 4 4-4'],
  expand: ['M14 4h6v6', 'M20 4l-7 7', 'M10 20H4v-6', 'M4 20l7-7'],
  undo: ['M9 7L4.5 11.5 9 16', 'M5 11.500h9a5 5 0 0 1 0 10h-2'],
  calendarClock: [
    'M11.5 20h-5A2.5 2.5 0 0 1 4 17.5v-10A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5V11',
    'M4 10h16',
    'M8.5 3v4',
    'M15.5 3v4',
    'M17.5 21.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
    'M17.5 15.9v1.7l1.2.8',
  ],
  moon: ['M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z'],
  phone: [
    'M8.5 3h7A2.5 2.5 0 0 1 18 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 6 18.5v-13A2.5 2.5 0 0 1 8.5 3Z',
    'M10.5 17.5h3',
  ],
  globe: [
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z',
    'M3 12h18',
    'M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z',
  ],
  speaker: [
    'M5 9.5h3l4.5-3.5v12L8 14.5H5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z',
    'M16 9.5a3.5 3.5 0 0 1 0 5',
    'M18.5 7a7 7 0 0 1 0 10',
  ],
  vibrate: [
    'M9.5 4h5A1.5 1.5 0 0 1 16 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 18.5v-13A1.5 1.5 0 0 1 9.5 4Z',
    'M4.5 9v6',
    'M19.5 9v6',
  ],
  settings: [
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    'M10.45 5.28L10.72 2.89L13.28 2.89L13.55 5.28L15.66 6.15L17.54 4.65L19.35 6.46L17.85 8.34L18.72 10.45L21.11 10.72L21.11 13.28L18.72 13.55L17.85 15.66L19.35 17.54L17.54 19.35L15.66 17.85L13.55 18.72L13.28 21.11L10.72 21.11L10.45 18.72L8.34 17.85L6.46 19.35L4.65 17.54L6.15 15.66L5.28 13.55L2.89 13.28L2.89 10.72L5.28 10.45L6.15 8.34L4.65 6.46L6.46 4.65L8.34 6.15Z',
  ],
  sparkle: [
    'M12 4l1.7 4.800L18.500 10.500l-4.800 1.700L12 17l-1.700-4.800L5.500 10.500l4.800-1.700L12 4Z',
    'M18.500 16v3',
    'M17 17.500h3',
  ],
} as const;

export type IconName = keyof typeof PATHS;

interface Props {
  name: IconName;
  size?: number;
  color: string;
  strokeWidth?: number;
}

export function Icon({ name, size = 22, color, strokeWidth = 1.8 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {PATHS[name].map(d => (
        <Path
          key={d}
          d={d}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}

/**
 * İçinde ayın günü yazan takvim: "Bugün" sekmesi. iOS'taki karşılığı
 * scripts/generate-icons.mjs ile üretilen resimlerdir.
 */
export function CalendarDayIcon({
  day,
  size = 22,
  color,
  strokeWidth = 1.8,
}: {
  day: number;
  size?: number;
  color: string;
  strokeWidth?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <Rect
        x={3.6}
        y={4.6}
        width={20.8}
        height={19.4}
        rx={5.2}
        stroke={color}
        strokeWidth={strokeWidth}
      />
      <Path d="M3.6 10.4h20.8" stroke={color} strokeWidth={strokeWidth} />
      <SvgText
        x={14}
        y={20.7}
        textAnchor="middle"
        fontSize={9.6}
        fontWeight="700"
        fontFamily="Inter, -apple-system, Helvetica, Arial, sans-serif"
        fill={color}
      >
        {day}
      </SvgText>
    </Svg>
  );
}

/**
 * Marka işareti: kemer biçiminde bir "n" ve sağ üstünde bildirim noktası.
 * Uygulama ikonuyla aynı çizim (bkz. scripts/generate-icons.mjs).
 */
export function Logo({
  size = 30,
  ink,
  accent,
}: {
  size?: number;
  ink: string;
  accent: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Path
        d="M19 47V29.500a11.500 11.500 0 0 1 23 0V47"
        stroke={ink}
        strokeWidth={8.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={48.5} cy={15.5} r={5.5} fill={accent} />
    </Svg>
  );
}
