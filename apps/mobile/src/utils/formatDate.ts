/** "2026-03-01" -> "01/03/2026". Built from the text: `new Date` would shift
 * a date-only value to the previous day in Brazilian time zones. */
export const formatIsoDate = (value: string) => value.slice(0, 10).split('-').reverse().join('/');

export function formatPeriod(start: string | null, end: string | null): string {
  if (!start || !end) {
    return '';
  }
  return start === end ? formatIsoDate(start) : `${formatIsoDate(start)} a ${formatIsoDate(end)}`;
}
