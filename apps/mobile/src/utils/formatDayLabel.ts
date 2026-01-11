const monthsShort = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const isSameDay = (left: Date, right: Date) =>
  left.getFullYear() === right.getFullYear() &&
  left.getMonth() === right.getMonth() &&
  left.getDate() === right.getDate();

export function formatDayLabel(date: Date): string {
  const today = new Date();
  if (isSameDay(today, date)) {
    return 'Hoje';
  }

  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (isSameDay(yesterday, date)) {
    return 'Ontem';
  }

  const day = date.getDate();
  const month = monthsShort[date.getMonth()] ?? '';
  return `${day} de ${month}`;
}
