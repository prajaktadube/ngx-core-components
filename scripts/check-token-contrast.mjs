import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tokens = JSON.parse(await readFile(join(root, 'projects/ngx-core-components/themes/design-tokens.json'), 'utf8'));

function parseHex(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance(hex) {
  const [r, g, b] = parseHex(hex).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const light = tokens.ngx.color;
const dark = tokens.ngx.dark;

const pairs = [
  { name: 'Light: text on surface', fg: light.text.$value, bg: light.surface.$value, min: 4.5 },
  { name: 'Light: textSecondary on surface', fg: light.textSecondary.$value, bg: light.surface.$value, min: 4.5 },
  { name: 'Light: textInverse on primary', fg: light.textInverse.$value, bg: light.primary.$value, min: 4.5 },
  { name: 'Light: textInverse on primaryHover', fg: light.textInverse.$value, bg: light.primaryHover.$value, min: 4.5 },
  { name: 'Dark: text on surface', fg: dark.text.$value, bg: dark.surface.$value, min: 4.5 },
  { name: 'Dark: textSecondary on surface', fg: dark.textSecondary.$value, bg: dark.surface.$value, min: 4.5 },
  { name: 'Dark: text on surfaceAlt', fg: dark.text.$value, bg: dark.surfaceAlt.$value, min: 4.5 },
];

let failed = 0;
for (const pair of pairs) {
  const ratio = contrastRatio(pair.fg, pair.bg);
  const ok = ratio >= pair.min;
  if (!ok) failed++;
  console.log(
    `${ok ? 'PASS' : 'FAIL'} ${pair.name}: ${ratio.toFixed(2)}:1 (min ${pair.min}:1) [${pair.fg} on ${pair.bg}]`
  );
}

if (failed > 0) {
  process.exitCode = 1;
  throw new Error(`${failed} token contrast pair(s) failed WCAG AA.`);
}
