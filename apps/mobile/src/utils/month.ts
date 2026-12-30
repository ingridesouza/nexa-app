const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

const parts = (value: string) => {
  const [year, month] = value.split('-').map(Number);
  return { year, name: MONTHS[month - 1] ?? '' };
};

/** "2026-03" -> "março" */
export const monthName = (value: string) => parts(value).name;

/** "2026-03" -> "Março de 2026" */
export function monthTitle(value: string): string {
  const { year, name } = parts(value);
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} de ${year}`;
}

/** "2026-03" -> "mar" */
export const shortMonth = (value: string) => parts(value).name.slice(0, 3);

/** "2026-03-09" -> "09/03" */
export const shortDay = (value: string) => `${value.slice(8, 10)}/${value.slice(5, 7)}`;

export function currentMonth(): string {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
}
