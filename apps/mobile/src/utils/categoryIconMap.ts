import type { MaterialIcons } from '@expo/vector-icons';

import { normalizeText } from './normalizeText';

type IconName = keyof typeof MaterialIcons.glyphMap;

const iconMap: Record<string, IconName> = {
  moradia: 'home',
  alimentacao: 'restaurant',
  transporte: 'directions-car',
  saude: 'local-hospital',
  educacao: 'school',
  lazer: 'movie',
  contas: 'receipt-long',
  compras: 'shopping-bag',
  outros: 'category',
  renda: 'savings',
  freelance: 'work',
};

export function getCategoryIcon(name: string, fallback: IconName = 'category'): IconName {
  const normalized = normalizeText(name);
  const match = Object.keys(iconMap).find((key) => normalized.includes(key));
  return match ? iconMap[match] : fallback;
}
