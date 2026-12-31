/** The same day some months ahead, as "2027-03-09", without time zone shifts. */
export function monthsFromNow(months: number): string {
  const today = new Date();
  const target = new Date(today.getFullYear(), today.getMonth() + months, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const day = Math.min(today.getDate(), last);
  const two = (value: number) => String(value).padStart(2, '0');
  return `${target.getFullYear()}-${two(target.getMonth() + 1)}-${two(day)}`;
}
