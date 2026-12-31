import type { Ionicons } from '@expo/vector-icons';

type Icon = keyof typeof Ionicons.glyphMap;

export type CategoryVisual = { color: string; icon: Icon };

// One fixed color and drawing per category, so it is recognized at a glance.
const BY_NAME: Record<string, CategoryVisual> = {
  moradia: { color: '#3B45E6', icon: 'home-outline' },
  alimentação: { color: '#F2793A', icon: 'restaurant-outline' },
  mercado: { color: '#5E9E1F', icon: 'cart-outline' },
  transporte: { color: '#E0A100', icon: 'car-outline' },
  contas: { color: '#1F95DB', icon: 'receipt-outline' },
  saúde: { color: '#EF4F6B', icon: 'heart-outline' },
  educação: { color: '#14A376', icon: 'school-outline' },
  lazer: { color: '#C153DC', icon: 'game-controller-outline' },
  outros: { color: '#7C7C8A', icon: 'ellipsis-horizontal' },
  salário: { color: '#14934F', icon: 'cash-outline' },
  freelance: { color: '#0E93A8', icon: 'briefcase-outline' },
  presente: { color: '#D4509C', icon: 'gift-outline' },
};

const OWN = ['#6D4AE8', '#D1478F', '#2F7FE0', '#B57A0B', '#1D9A8A'];
const UNKNOWN: CategoryVisual = { color: '#A6A6B2', icon: 'help-outline' };

const hash = (value: string) =>
  Array.from(value).reduce((total, char) => total + char.charCodeAt(0), 0);

export function categoryVisual(name: string | null | undefined): CategoryVisual {
  const key = (name ?? '').trim().toLowerCase();
  if (!key || key === 'sem categoria') {
    return UNKNOWN;
  }
  return BY_NAME[key] ?? { color: OWN[hash(key) % OWN.length], icon: 'pricetag-outline' };
}

export const categoryColor = (name: string | null | undefined) => categoryVisual(name).color;

/** A stable color for a person or shop not yet in any category. */
export const nameColor = (name: string) => OWN[hash(name.trim().toLowerCase()) % OWN.length];
