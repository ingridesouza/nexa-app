// One fixed pastel per category, so it is recognized from screen to screen.
const BY_NAME: Record<string, string> = {
  moradia: '#5EC4B6',
  alimentação: '#7AA7F0',
  mercado: '#7AA7F0',
  transporte: '#F2C14E',
  saúde: '#F29B7F',
  educação: '#A48BE0',
  lazer: '#E88BC0',
  salário: '#57B881',
};

const OTHERS = ['#6FC3DF', '#C3B25A', '#9BC27A', '#D99AE0', '#E0A072'];
const UNKNOWN = '#B8C2CF';

export function categoryColor(name: string | null | undefined): string {
  const key = (name ?? '').trim().toLowerCase();
  if (!key || key === 'sem categoria') {
    return UNKNOWN;
  }
  const fixed = BY_NAME[key];
  if (fixed) {
    return fixed;
  }
  const sum = Array.from(key).reduce((total, char) => total + char.charCodeAt(0), 0);
  return OTHERS[sum % OTHERS.length];
}
