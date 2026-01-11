const stripPhoneSeparators = (value: string) => value.replace(/[()\s-]/g, '');

const formatBrazilLocal = (digits: string) => {
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return digits;
};

export function normalizePhoneNumber(value: string): string {
  if (!value) {
    return '';
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return '';
  }
  return stripPhoneSeparators(trimmed);
}

export function formatPhoneNumber(value?: string | null): string {
  if (!value) {
    return '';
  }
  const cleaned = normalizePhoneNumber(value);
  if (!cleaned) {
    return '';
  }
  const hasPlus = cleaned.startsWith('+');
  const digits = hasPlus ? cleaned.slice(1) : cleaned;
  if (!digits) {
    return cleaned;
  }
  if (digits.startsWith('55') && digits.length >= 12) {
    const local = digits.slice(2);
    return `+55 ${formatBrazilLocal(local)}`;
  }
  const formatted = formatBrazilLocal(digits);
  return hasPlus ? `+${formatted}` : formatted;
}
