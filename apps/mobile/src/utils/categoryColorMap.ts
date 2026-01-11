import { normalizeText } from './normalizeText';

const colorMap: Record<string, string> = {
  moradia: '#60a5fa',
  alimentacao: '#a78bfa',
  transporte: '#34d399',
  saude: '#fb7185',
  educacao: '#38bdf8',
  lazer: '#f59e0b',
  contas: '#94a3b8',
  compras: '#f472b6',
  outros: '#a1a1aa',
  renda: '#2dd4bf',
  freelance: '#22c55e',
};

const fallbackPalette = ['#8b5cf6', '#60a5fa', '#22c55e', '#f472b6', '#f59e0b'];

export function getCategoryColor(
  name: string,
  index: number,
  kind?: 'INCOME' | 'EXPENSE',
): string {
  const normalized = normalizeText(name);
  const match = Object.keys(colorMap).find((key) => normalized.includes(key));
  if (match) {
    return colorMap[match];
  }
  if (kind === 'INCOME') {
    return '#14b8a6';
  }
  return fallbackPalette[index % fallbackPalette.length];
}
