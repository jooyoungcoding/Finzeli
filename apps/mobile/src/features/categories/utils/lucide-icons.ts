import type { ComponentType } from 'react';
import * as LucideIcons from 'lucide-react-native/icons';

export interface LucideIconRenderProps {
  readonly size?: number;
  readonly color?: string;
  readonly strokeWidth?: number;
}

export type LucideIconComponent = ComponentType<LucideIconRenderProps>;

export interface LucideIconEntry {
  readonly key: string;
  readonly pascalName: string;
  readonly label: string;
  readonly searchText: string;
  readonly Component: LucideIconComponent;
}

const PASCAL_TO_KEBAB_EXCEPTIONS: Readonly<Record<string, string>> = {
  ArrowDown01: 'arrow-down-0-1',
  ArrowDown10: 'arrow-down-1-0',
  ArrowDownAZ: 'arrow-down-a-z',
  ArrowDownZA: 'arrow-down-z-a',
  ArrowUp01: 'arrow-up-0-1',
  ArrowUp10: 'arrow-up-1-0',
  ArrowUpAZ: 'arrow-up-a-z',
  ArrowUpZA: 'arrow-up-z-a',
  Axis3d: 'axis-3d',
  FileAxis3d: 'file-axis-3d',
  Grid2x2: 'grid-2x2',
  Grid2x2Check: 'grid-2x2-check',
  Grid2x2Plus: 'grid-2x2-plus',
  Grid2x2X: 'grid-2x2-x',
  Grid3x2: 'grid-3x2',
  Grid3x3: 'grid-3x3',
  Grid3x3Off: 'grid-3x3-off',
  Move3d: 'move-3d',
  Printer3d: 'printer-3d',
  Rotate3d: 'rotate-3d',
  Scale3d: 'scale-3d',
};

const ICON_KEY_ALIASES: Readonly<Record<string, string>> = {
  home: 'house',
  'fork-knife': 'utensils',
};

// Extra search tags (English + Vietnamese without diacritics) for common category queries.
const ICON_SEARCH_TAGS: Readonly<Record<string, string>> = {
  utensils: 'food eat dining meal restaurant an uong com',
  'utensils-crossed': 'food eat dining meal restaurant an uong',
  coffee: 'drink cafe food ca phe nuoc uong',
  'cup-soda': 'drink beverage food tra sua nuoc uong',
  pizza: 'food eat fastfood an uong',
  soup: 'food eat pho bun an uong',
  sandwich: 'food eat banh mi an uong',
  beef: 'food eat meat an uong',
  salad: 'food eat healthy an uong',
  cake: 'food dessert birthday an uong banh',
  apple: 'food fruit grocery an uong',
  wine: 'drink bar party ruou uong',
  beer: 'drink bar party bia uong',
  'shopping-bag': 'shop groceries buy mua sam cho',
  'shopping-cart': 'shop groceries supermarket mua sam sieu thi',
  shirt: 'clothes fashion shopping quan ao mua sam',
  car: 'transport drive vehicle taxi grab di chuyen xe',
  'car-front': 'transport drive vehicle di chuyen xe',
  bus: 'transport transit public di chuyen xe buyt',
  bike: 'transport bicycle sport di chuyen xe dap',
  fuel: 'gas petrol transport xang xe di chuyen',
  plane: 'travel flight trip du lich may bay',
  house: 'home rent housing apartment nha o thue nha',
  'key-round': 'rent home house thue nha khoa',
  bed: 'home hotel sleep nha o',
  zap: 'electricity bill utility power dien hoa don',
  droplet: 'water bill utility nuoc hoa don',
  wifi: 'internet bill utility mang hoa don',
  receipt: 'bill invoice payment expense hoa don',
  pill: 'health medicine pharmacy medical y te thuoc suc khoe',
  'heart-pulse': 'health medical hospital doctor y te suc khoe',
  stethoscope: 'health doctor hospital y te kham benh',
  hospital: 'health medical y te benh vien',
  dumbbell: 'gym fitness sport health the thao',
  'gamepad-2': 'game entertainment fun play giai tri choi game',
  film: 'movie cinema entertainment giai tri phim',
  music: 'song concert entertainment giai tri nhac',
  ticket: 'movie event entertainment ve giai tri',
  tv: 'entertainment streaming giai tri',
  'graduation-cap': 'education school study tuition giao dục hoc tap',
  'book-open': 'education study read book sach hoc tap giao duc',
  laptop: 'work freelance tech computer cong viec may tinh',
  smartphone: 'phone bill mobile tech dien thoai',
  gift: 'present birthday bonus qua tang',
  'paw-print': 'pet dog cat thu cung',
  baby: 'family kid child con cai gia dinh',
  briefcase: 'work job salary office cong viec',
  banknote: 'money cash salary income tien luong thu nhap',
  wallet: 'money cash finance budget vi tien',
  coins: 'money savings coin tien tiet kiem',
  'piggy-bank': 'money savings goal tiet kiem',
  'credit-card': 'money card bank payment the ngan hang',
  'trending-up': 'money invest stock profit dau tu thu nhap',
  landmark: 'bank money tax finance ngan hang',
  shield: 'insurance security bao hiem',
  layers: 'other general default khac',
};

const FEATURED_ICON_KEYS: readonly string[] = [
  'utensils',
  'coffee',
  'pizza',
  'cup-soda',
  'shopping-bag',
  'shopping-cart',
  'car',
  'bus',
  'bike',
  'fuel',
  'plane',
  'house',
  'key-round',
  'zap',
  'receipt',
  'pill',
  'heart-pulse',
  'dumbbell',
  'gamepad-2',
  'film',
  'music',
  'ticket',
  'graduation-cap',
  'book-open',
  'laptop',
  'smartphone',
  'shirt',
  'gift',
  'paw-print',
  'baby',
  'briefcase',
  'banknote',
  'wallet',
  'coins',
  'piggy-bank',
  'credit-card',
  'trending-up',
  'landmark',
  'shield',
  'layers',
];

function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function pascalToKebab(pascalName: string): string {
  const exception = PASCAL_TO_KEBAB_EXCEPTIONS[pascalName];
  if (exception) {
    return exception;
  }
  return pascalName
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/([a-zA-Z])([0-9])/g, '$1-$2')
    .replace(/([0-9])([a-zA-Z])/g, '$1-$2')
    .toLowerCase();
}

function kebabToPascal(kebabKey: string): string {
  return kebabKey
    .split('-')
    .map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1)}` : ''))
    .join('');
}

export function formatIconKeyLabel(iconKey: string): string {
  return iconKey
    .split('-')
    .map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1)}` : ''))
    .join(' ');
}

const iconNamespace = LucideIcons as unknown as Record<string, unknown>;
const FALLBACK_ICON = (iconNamespace.Layers ??
  Object.values(iconNamespace)[0]) as LucideIconComponent;

const iconByKey = new Map<string, LucideIconEntry>();
const iconByPascal = new Map<string, LucideIconEntry>();

const featuredRank = new Map<string, number>(
  FEATURED_ICON_KEYS.map((key, index) => [key, index]),
);

const allEntries: LucideIconEntry[] = [];

for (const [pascalName, exported] of Object.entries(iconNamespace)) {
  if (!exported || (typeof exported !== 'object' && typeof exported !== 'function')) {
    continue;
  }
  if (!/^[A-Z]/.test(pascalName)) {
    continue;
  }
  const key = pascalToKebab(pascalName);
  const label = formatIconKeyLabel(key);
  const extraTags = ICON_SEARCH_TAGS[key] ?? '';
  const entry: LucideIconEntry = {
    key,
    pascalName,
    label,
    searchText: stripDiacritics(`${key} ${label} ${extraTags}`),
    Component: exported as LucideIconComponent,
  };
  allEntries.push(entry);
  iconByKey.set(key, entry);
  iconByPascal.set(pascalName, entry);
}

allEntries.sort((a, b) => {
  const rankA = featuredRank.get(a.key);
  const rankB = featuredRank.get(b.key);
  if (rankA !== undefined && rankB !== undefined) {
    return rankA - rankB;
  }
  if (rankA !== undefined) return -1;
  if (rankB !== undefined) return 1;
  return a.key.localeCompare(b.key);
});

export const ALL_LUCIDE_ICONS: readonly LucideIconEntry[] = allEntries;

export function resolveLucideIcon(iconKey: string | null | undefined): LucideIconComponent {
  if (!iconKey) {
    return FALLBACK_ICON;
  }
  const trimmed = iconKey.trim();
  if (!trimmed) {
    return FALLBACK_ICON;
  }

  const lower = trimmed.toLowerCase();
  const aliasedKey = ICON_KEY_ALIASES[lower] ?? lower;

  const byKey = iconByKey.get(aliasedKey);
  if (byKey) {
    return byKey.Component;
  }

  const byPascal = iconByPascal.get(trimmed) ?? iconByPascal.get(kebabToPascal(aliasedKey));
  if (byPascal) {
    return byPascal.Component;
  }

  return FALLBACK_ICON;
}

export function searchLucideIcons(query: string): readonly LucideIconEntry[] {
  const normalized = stripDiacritics(query.trim());
  if (!normalized) {
    return ALL_LUCIDE_ICONS;
  }
  const tokens = normalized.split(/[\s-]+/).filter(Boolean);
  if (tokens.length === 0) {
    return ALL_LUCIDE_ICONS;
  }
  return ALL_LUCIDE_ICONS.filter((entry) =>
    tokens.every((token) => entry.searchText.includes(token)),
  );
}
