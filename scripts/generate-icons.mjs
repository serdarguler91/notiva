/**
 * Notiva ikon üretici.
 *
 * Tek bir vektör tanımdan iOS uygulama ikonunu (varsayılan, koyu ve renkli
 * varyant), açılış ekranı logosunu ve web simgelerini üretir.
 *
 *   npm run icons
 *
 * İşaret: kemer biçiminde bir "n" ve sağ üstünde bildirim noktası.
 * src/components/Icon.tsx içindeki <Logo> ile aynı çizimdir.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ACCENT = '#FF5F2E';

// İşaret 64 birimlik ızgarada çizilir, sonra tuvale ölçeklenir.
const ARCH = 'M19 47V29.5a11.5 11.5 0 0 1 23 0V47';
const DOT = { cx: 48.5, cy: 15.5, r: 5.6 };
const MARK_CENTER = { x: 34.4, y: 30.6 };

/** İşareti (cx, cy) merkezine `scale` ölçeğiyle yerleştiren dönüşüm. */
const place = (cx, cy, scale) =>
  `translate(${cx - MARK_CENTER.x * scale} ${
    cy - MARK_CENTER.y * scale
  }) scale(${scale})`;

function appIcon({ variant }) {
  const S = 1024;
  const dark = variant === 'dark';
  const tinted = variant === 'tinted';
  const bgTop = tinted ? '#1C1C1C' : dark ? '#1A1816' : '#34302B';
  const bgBottom = tinted ? '#000000' : dark ? '#000000' : '#12110F';
  const inkTop = tinted ? '#FFFFFF' : '#FFFDF8';
  const inkBottom = tinted ? '#BDBDBD' : '#DDD5C6';
  const dot = tinted ? '#FFFFFF' : ACCENT;
  const transform = place(S / 2, S / 2 + 14, 13.6);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stop-color="${bgTop}"/>
      <stop offset="1" stop-color="${bgBottom}"/>
    </linearGradient>
    <radialGradient id="sheen" cx="0.22" cy="0.08" r="0.95">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="${
        tinted ? 0.06 : 0.13
      }"/>
      <stop offset="0.55" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="ember" cx="0.69" cy="0.3" r="0.42">
      <stop offset="0" stop-color="${ACCENT}" stop-opacity="${
    tinted ? 0 : dark ? 0.3 : 0.36
  }"/>
      <stop offset="1" stop-color="${ACCENT}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ink" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${inkTop}"/>
      <stop offset="1" stop-color="${inkBottom}"/>
    </linearGradient>
    <radialGradient id="dot" cx="0.36" cy="0.3" r="0.8">
      <stop offset="0" stop-color="${tinted ? '#FFFFFF' : '#FF8A57'}"/>
      <stop offset="1" stop-color="${tinted ? '#D0D0D0' : '#F24A1C'}"/>
    </radialGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="22"/>
    </filter>
    <filter id="halo" x="-200%" y="-200%" width="500%" height="500%">
      <feGaussianBlur stdDeviation="30"/>
    </filter>
  </defs>

  <rect width="${S}" height="${S}" fill="url(#bg)"/>
  <rect width="${S}" height="${S}" fill="url(#ember)"/>
  <rect width="${S}" height="${S}" fill="url(#sheen)"/>

  <!-- İşaretin altındaki yumuşak gölge -->
  <g transform="translate(0 26)" opacity="0.5" filter="url(#soft)">
    <path transform="${transform}" d="${ARCH}" fill="none" stroke="#000000" stroke-width="8.5"
      stroke-linecap="round" stroke-linejoin="round"/>
  </g>

  <g transform="${transform}">
    <path d="${ARCH}" fill="none" stroke="url(#ink)" stroke-width="8.5"
      stroke-linecap="round" stroke-linejoin="round"/>
  </g>

  <!-- Bildirim noktası ve parıltısı -->
  <g transform="${transform}">
    ${
      tinted
        ? ''
        : `<circle cx="${DOT.cx}" cy="${DOT.cy}" r="${
            DOT.r * 1.5
          }" fill="${dot}" opacity="0.55" filter="url(#halo)" transform="scale(1)"/>`
    }
    <circle cx="${DOT.cx}" cy="${DOT.cy}" r="${DOT.r}" fill="url(#dot)"/>
  </g>
</svg>`;
}

/** Saydam zeminli işaret (açılış ekranı ve uygulama içi kullanım). */
function mark({ ink, size }) {
  const scale = size / 64;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <g transform="${place(size / 2, size / 2, scale)}">
    <path d="${ARCH}" fill="none" stroke="${ink}" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${DOT.cx}" cy="${DOT.cy}" r="${DOT.r}" fill="${ACCENT}"/>
  </g>
</svg>`;
}

async function render(
  svg,
  file,
  { size, flatten = false, round = false } = {},
) {
  let image = sharp(Buffer.from(svg), { density: 144 });
  if (size) {
    image = image.resize(size, size);
  }
  if (round) {
    // Web simgeleri için köşeleri yuvarla (iOS kendi maskesini uygular).
    const r = Math.round(size * 0.225);
    const mask = Buffer.from(
      `<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}" ry="${r}"/></svg>`,
    );
    image = sharp(await image.png().toBuffer()).composite([
      { input: mask, blend: 'dest-in' },
    ]);
  }
  if (flatten) {
    // App Store ikonlarında alfa kanalı olmamalı.
    image = image.flatten({ background: '#12110F' }).removeAlpha();
  }
  const out = join(root, file);
  await mkdir(dirname(out), { recursive: true });
  await image.png({ compressionLevel: 9 }).toFile(out);
  console.log('✓', file);
}

const json = (file, data) =>
  writeFile(join(root, file), `${JSON.stringify(data, null, 2)}\n`).then(() =>
    console.log('✓', file),
  );

const assets = 'ios/Notiva/Images.xcassets';
const info = { author: 'xcode', version: 1 };
const darkAppearance = [{ appearance: 'luminosity', value: 'dark' }];

// --- iOS uygulama ikonu (tek boyut + koyu / renkli varyant) -----------------
await render(
  appIcon({ variant: 'default' }),
  `${assets}/AppIcon.appiconset/AppIcon.png`,
  { size: 1024, flatten: true },
);
await render(
  appIcon({ variant: 'dark' }),
  `${assets}/AppIcon.appiconset/AppIcon-Dark.png`,
  { size: 1024, flatten: true },
);
await render(
  appIcon({ variant: 'tinted' }),
  `${assets}/AppIcon.appiconset/AppIcon-Tinted.png`,
  { size: 1024, flatten: true },
);
await json(`${assets}/AppIcon.appiconset/Contents.json`, {
  images: [
    {
      filename: 'AppIcon.png',
      idiom: 'universal',
      platform: 'ios',
      size: '1024x1024',
    },
    {
      appearances: darkAppearance,
      filename: 'AppIcon-Dark.png',
      idiom: 'universal',
      platform: 'ios',
      size: '1024x1024',
    },
    {
      appearances: [{ appearance: 'luminosity', value: 'tinted' }],
      filename: 'AppIcon-Tinted.png',
      idiom: 'universal',
      platform: 'ios',
      size: '1024x1024',
    },
  ],
  info,
});

// --- Açılış ekranı: logo + zemin rengi (açık / koyu) ------------------------
const LOGO_PT = 96;
const logoImages = [];
for (const [suffix, ink, appearances] of [
  ['', '#17150F', undefined],
  ['-dark', '#F5F2EB', darkAppearance],
]) {
  for (const scale of [1, 2, 3]) {
    const filename = `LaunchLogo${suffix}${scale > 1 ? `@${scale}x` : ''}.png`;
    await render(
      mark({ ink, size: LOGO_PT * scale }),
      `${assets}/LaunchLogo.imageset/${filename}`,
    );
    logoImages.push({
      idiom: 'universal',
      filename,
      scale: `${scale}x`,
      ...(appearances ? { appearances } : {}),
    });
  }
}
await json(`${assets}/LaunchLogo.imageset/Contents.json`, {
  images: logoImages,
  info,
});

const color = (r, g, b) => ({
  'color-space': 'srgb',
  components: { red: r, green: g, blue: b, alpha: '1.000' },
});
await mkdir(join(root, `${assets}/LaunchBackground.colorset`), {
  recursive: true,
});
await json(`${assets}/LaunchBackground.colorset/Contents.json`, {
  colors: [
    { idiom: 'universal', color: color('0xF5', '0xF3', '0xEE') },
    {
      idiom: 'universal',
      appearances: darkAppearance,
      color: color('0x0E', '0x0D', '0x0B'),
    },
  ],
  info,
});

// --- "Bugün" sekmesi: içinde ayın günü yazan takvim (1-31) ------------------
// iOS sekme çubuğu resmi tek renge boyar (şablon); bu yüzden yalnızca siyah ve
// saydamlık kullanılır. Hangi günün gösterileceğini Tabs.tsx seçer.
const dayIcon = (day, size) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 28 28" fill="none"><rect x="3.6" y="4.6" width="20.8" height="19.4" rx="5.2" stroke="#000" stroke-width="1.9"/><path d="M3.6 10.4h20.8" stroke="#000" stroke-width="1.9"/><text x="14" y="20.7" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="9.6" fill="#000">${day}</text></svg>`;
await mkdir(join(root, 'src/navigation/today'), { recursive: true });
for (let day = 1; day <= 31; day += 1) {
  for (const scale of [2, 3]) {
    await render(
      dayIcon(day, 28 * scale),
      `src/navigation/today/day-${day}@${scale}x.png`,
      { size: 28 * scale },
    );
  }
}
await writeFile(
  join(root, 'src/navigation/todayIcons.ts'),
  `// Bu dosyayı scripts/generate-icons.mjs üretir; elle düzenleme.
import type { ImageSourcePropType } from 'react-native';

/** Ayın günü → sekme ikonu. Dizin: gün - 1. */
export const TODAY_ICONS: ImageSourcePropType[] = [
${Array.from({ length: 31 }, (_, i) => `  require('./today/day-${i + 1}.png'),`).join('\n')}
];
`,
);

// --- Web ---------------------------------------------------------------------
const web = appIcon({ variant: 'default' });
await render(web, 'web-public/favicon-32.png', { size: 32, round: true });
await render(web, 'web-public/icon-192.png', { size: 192, round: true });
await render(web, 'web-public/icon-512.png', { size: 512, round: true });
await render(web, 'web-public/apple-touch-icon.png', {
  size: 180,
  flatten: true,
});

// --- Depoda görünen kaynak / önizleme ---------------------------------------
await writeFile(join(root, 'assets/icon.svg'), appIcon({ variant: 'default' }));
await render(web, 'assets/icon-preview.png', { size: 512, round: true });
console.log('Bitti.');
