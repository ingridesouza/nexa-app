import { normalizeText } from './normalizeText';

// Sober, professional color palette for financial app categories
const colorMap: Record<string, string> = {
  moradia: '#4A5568',     // Slate gray - housing
  alimentacao: '#718096', // Cool gray - food
  transporte: '#2D3748',  // Dark slate - transport
  saude: '#E53E3E',       // Red - health (important)
  educacao: '#3182CE',    // Blue - education
  lazer: '#805AD5',       // Purple - leisure
  contas: '#1A365D',      // Navy - bills
  compras: '#D69E2E',     // Amber - shopping
  outros: '#A0AEC0',      // Light gray - others
  renda: '#38A169',       // Green - income
  freelance: '#2F855A',   // Dark green - freelance
  investimento: '#1A365D', // Navy - investment
  salario: '#38A169',     // Green - salary
  bonus: '#2F855A',       // Dark green - bonus
};

// Fallback palette with professional, muted colors
const fallbackPalette = [
  '#4A5568', // Slate
  '#3182CE', // Blue
  '#38A169', // Green
  '#D69E2E', // Amber
  '#805AD5', // Purple
  '#718096', // Gray
];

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
    return '#38A169'; // Green for income
  }
  if (kind === 'EXPENSE') {
    return '#E53E3E'; // Red for expense
  }
  return fallbackPalette[index % fallbackPalette.length];
}
