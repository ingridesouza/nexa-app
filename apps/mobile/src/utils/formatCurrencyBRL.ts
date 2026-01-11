export function formatCurrencyBRL(value: number | string): string {
  const numericValue = typeof value === 'string' ? Number(value) : value;
  const safeValue = Number.isFinite(numericValue) ? numericValue : 0;

  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
  }).format(safeValue);
}
