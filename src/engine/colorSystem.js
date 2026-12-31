export const palettes = [
  {
    name: 'Bauhaus Warmth',
    bg: '#19151a',
    accent: '#ff674d',
    secondary: ['#f4c95d', '#55b5a8', '#f1e6d0'],
    uiTint: '#f4c95d',
  },
  {
    name: 'Midnight Neon',
    bg: '#101522',
    accent: '#a78bfa',
    secondary: ['#55e6c1', '#ff6b9a', '#f4d35e'],
    uiTint: '#b8a5ff',
  },
  {
    name: 'Nordic Pastel',
    bg: '#202b32',
    accent: '#eab6a7',
    secondary: ['#a9c5b5', '#9bbbd0', '#eadcb8'],
    uiTint: '#d9d6c9',
  },
  {
    name: 'Terracotta & Sage',
    bg: '#24211d',
    accent: '#df7659',
    secondary: ['#9eaa83', '#e6c89a', '#778a80'],
    uiTint: '#d8c5a1',
  },
  {
    name: 'Cyber Dusk',
    bg: '#171326',
    accent: '#ff5ca8',
    secondary: ['#54d6d0', '#8582ff', '#ffc857'],
    uiTint: '#79e4dd',
  },
];

const GOLDEN_ANGLE = 137.507764;

export function generatePalette(seed = Math.random() * 360) {
  const hue = ((seed % 360) + 360) % 360;
  const hues = [hue, hue + GOLDEN_ANGLE, hue + GOLDEN_ANGLE * 2, hue + GOLDEN_ANGLE * 3];
  const colors = hues.map((value, index) =>
    hslToHex(value % 360, [68, 58, 62, 52][index], [62, 66, 54, 72][index]),
  );

  return {
    name: 'Golden Hour',
    bg: hslToHex((hue + 205) % 360, 24, 12),
    accent: colors[0],
    secondary: colors.slice(1),
    uiTint: colors[3],
  };
}

export function lerpColor(from, to, amount) {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  const t = Math.max(0, Math.min(1, amount));
  return `#${[0, 1, 2]
    .map((channel) => Math.round(a[channel] + (b[channel] - a[channel]) * t).toString(16).padStart(2, '0'))
    .join('')}`;
}

export function shiftColor(color, amount) {
  return lerpColor(color, amount >= 0 ? '#ffffff' : '#000000', Math.min(Math.abs(amount), 1));
}

function hexToRgb(hex) {
  const normalized = hex.replace('#', '');
  const expanded = normalized.length === 3 ? normalized.split('').map((part) => part + part).join('') : normalized;
  return [0, 2, 4].map((offset) => Number.parseInt(expanded.slice(offset, offset + 2), 16));
}

function hslToHex(hue, saturation, lightness) {
  const s = saturation / 100;
  const l = lightness / 100;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const section = hue / 60;
  const x = chroma * (1 - Math.abs((section % 2) - 1));
  const [r, g, b] =
    section < 1 ? [chroma, x, 0] :
      section < 2 ? [x, chroma, 0] :
        section < 3 ? [0, chroma, x] :
          section < 4 ? [0, x, chroma] :
            section < 5 ? [x, 0, chroma] : [chroma, 0, x];
  const m = l - chroma / 2;
  return `#${[r, g, b].map((channel) => Math.round((channel + m) * 255).toString(16).padStart(2, '0')).join('')}`;
}
