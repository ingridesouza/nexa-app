import type { MaterialIcons } from '@expo/vector-icons';

type Icon = keyof typeof MaterialIcons.glyphMap;

export type CategoryVisual = { color: string; icon: Icon };

// One fixed color and drawing per category, so it is recognized at a glance.
const BY_NAME: Record<string, CategoryVisual> = {
  moradia: { color: '#0FA3A3', icon: 'home' },
  alimentação: { color: '#F4663F', icon: 'restaurant' },
  mercado: { color: '#5C9E12', icon: 'shopping-cart' },
  transporte: { color: '#E39400', icon: 'directions-car' },
  contas: { color: '#1E8FD6', icon: 'receipt-long' },
  saúde: { color: '#E5446D', icon: 'favorite' },
  educação: { color: '#7C5CFC', icon: 'school' },
  lazer: { color: '#D9469B', icon: 'celebration' },
  outros: { color: '#7A6A58', icon: 'category' },
  salário: { color: '#149A5B', icon: 'payments' },
  freelance: { color: '#0E8C9E', icon: 'work' },
  presente: { color: '#C0509E', icon: 'redeem' },
};

const OWN = ['#2F7FE0', '#B07D12', '#6B9A2E', '#A855C7', '#D2691E'];
const UNKNOWN: CategoryVisual = { color: '#7D93A0', icon: 'help-outline' };

const hash = (value: string) =>
  Array.from(value).reduce((total, char) => total + char.charCodeAt(0), 0);

export function categoryVisual(name: string | null | undefined): CategoryVisual {
  const key = (name ?? '').trim().toLowerCase();
  if (!key || key === 'sem categoria') {
    return UNKNOWN;
  }
  return BY_NAME[key] ?? { color: OWN[hash(key) % OWN.length], icon: 'label' };
}

export const categoryColor = (name: string | null | undefined) => categoryVisual(name).color;

/** A stable color for a person or shop not yet in any category. */
export const nameColor = (name: string) => OWN[hash(name.trim().toLowerCase()) % OWN.length];
