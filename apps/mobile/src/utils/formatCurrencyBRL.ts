export function formatCurrencyBRL(value: number | string): string {
  const numericValue = typeof value === 'string' ? Number(value) : value;
  const safeValue = Number.isFinite(numericValue) ? numericValue : 0;

  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
  }).format(safeValue);
}

export function formatCurrencyBRLFromCents(cents: number): string {
  const safeCents = Number.isFinite(cents) ? cents : 0;
  return formatCurrencyBRL(safeCents / 100);
}

export function parseDigitsToCents(inputDigits: string): number {
  const sanitized = inputDigits.replace(/\D/g, '');
  if (!sanitized) {
    return 0;
  }
  const parsed = Number.parseInt(sanitized, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * The amount after an edit in a money box. What is typed counts from the right,
 * wherever the tap left the cursor, as on a card machine.
 */
export function typedCents(text: string, current: number, shown: string): number {
  const added = text.length - shown.length;
  if (added <= 0) {
    return parseDigitsToCents(text);
  }
  let at = 0;
  while (at < shown.length && text[at] === shown[at]) {
    at += 1;
  }
  return parseDigitsToCents(`${current}${text.slice(at, at + added)}`);
}
