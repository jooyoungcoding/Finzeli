export interface HslColor {
  readonly h: number; // 0..360
  readonly s: number; // 0..100
  readonly l: number; // 0..100
}

export interface ColorPreset {
  readonly hex: string;
  readonly label: string;
}

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export const FULL_COLOR_PALETTE: readonly ColorPreset[] = [
  // Reds & Corals
  { hex: '#FCA5A5', label: 'Soft Red' },
  { hex: '#F87171', label: 'Light Red' },
  { hex: '#EF4444', label: 'Coral Red' },
  { hex: '#DC2626', label: 'Crimson' },
  // Oranges
  { hex: '#FDBA74', label: 'Peach' },
  { hex: '#FB923C', label: 'Tangerine' },
  { hex: '#F97316', label: 'Vibrant Orange' },
  { hex: '#EA580C', label: 'Burnt Orange' },
  // Ambers & Yellows
  { hex: '#FCD34D', label: 'Warm Yellow' },
  { hex: '#F59E0B', label: 'Amber' },
  { hex: '#EAB308', label: 'Golden Yellow' },
  { hex: '#CA8A04', label: 'Ochre' },
  // Limes & Greens
  { hex: '#A3E635', label: 'Lime' },
  { hex: '#84CC16', label: 'Chartreuse' },
  { hex: '#22C55E', label: 'Fresh Green' },
  { hex: '#16A34A', label: 'Forest Green' },
  // Emeralds & Mints
  { hex: '#34D399', label: 'Soft Emerald' },
  { hex: '#00D09E', label: 'Mint Green' },
  { hex: '#10B981', label: 'Emerald' },
  { hex: '#059669', label: 'Deep Emerald' },
  // Teals & Cyans
  { hex: '#2DD4BF', label: 'Aqua' },
  { hex: '#14B8A6', label: 'Teal' },
  { hex: '#06B6D4', label: 'Cyan' },
  { hex: '#0891B2', label: 'Ocean Cyan' },
  // Sky & Blues
  { hex: '#6DB6FE', label: 'Sky Blue' },
  { hex: '#38BDF8', label: 'Light Sky' },
  { hex: '#3299FF', label: 'Azure Blue' },
  { hex: '#3B82F6', label: 'Cobalt Blue' },
  { hex: '#0068FF', label: 'Royal Blue' },
  { hex: '#2563EB', label: 'Deep Blue' },
  { hex: '#1D4ED8', label: 'Navy Blue' },
  { hex: '#1E3A8A', label: 'Midnight Blue' },
  // Indigos & Violets
  { hex: '#818CF8', label: 'Periwinkle' },
  { hex: '#6366F1', label: 'Indigo' },
  { hex: '#4F46E5', label: 'Royal Indigo' },
  { hex: '#8B5CF6', label: 'Violet' },
  // Purples & Fuchsias
  { hex: '#C084FC', label: 'Lavender' },
  { hex: '#A855F7', label: 'Purple' },
  { hex: '#9333EA', label: 'Amethyst' },
  { hex: '#D946EF', label: 'Fuchsia' },
  // Pinks & Roses
  { hex: '#F472B6', label: 'Bubblegum Pink' },
  { hex: '#EC4899', label: 'Rose Pink' },
  { hex: '#DB2777', label: 'Magenta' },
  { hex: '#F43F5E', label: 'Rose' },
  // Browns & Neutrals
  { hex: '#D97706', label: 'Caramel' },
  { hex: '#B45309', label: 'Bronze' },
  { hex: '#92400E', label: 'Espresso' },
  { hex: '#78716C', label: 'Warm Gray' },
  { hex: '#94A3B8', label: 'Cool Gray' },
  { hex: '#64748B', label: 'Slate' },
  { hex: '#475569', label: 'Charcoal' },
  { hex: '#1E293B', label: 'Dark Slate' },
];

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function toHexChannel(value: number): string {
  return Math.round(clamp(value, 0, 255))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
}

export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 100) / 100;
  const light = clamp(l, 0, 100) / 100;

  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = c;
  } else if (hue < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return `#${toHexChannel((r + m) * 255)}${toHexChannel((g + m) * 255)}${toHexChannel((b + m) * 255)}`;
}

export function hexToHsl(hex: string): HslColor {
  const trimmed = hex.trim();
  if (!HEX_COLOR_PATTERN.test(trimmed)) {
    return { h: 210, s: 98, l: 71 };
  }

  const r = Number.parseInt(trimmed.slice(1, 3), 16) / 255;
  const g = Number.parseInt(trimmed.slice(3, 5), 16) / 255;
  const b = Number.parseInt(trimmed.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === r) {
      h = 60 * (((g - b) / delta) % 6);
    } else if (max === g) {
      h = 60 * ((b - r) / delta + 2);
    } else {
      h = 60 * ((r - g) / delta + 4);
    }
  }
  if (h < 0) {
    h += 360;
  }

  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function sanitizeHexInput(raw: string): string {
  const cleaned = raw.replace(/[^#0-9A-Fa-f]/g, '').toUpperCase();
  const withoutHashes = cleaned.replace(/#/g, '').slice(0, 6);
  return withoutHashes.length > 0 || raw.startsWith('#')
    ? `#${withoutHashes}`
    : '';
}
