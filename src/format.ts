import { LOCALE } from './texts.ts';

/** `amount` is an integer in the smallest unit, as in every contract: 150000 VND, or 1250 for 12.50 USD. */
export function formatMoney(amount: number, currency: string): string {
  const format = new Intl.NumberFormat(LOCALE, { style: 'currency', currency });
  return format.format(amount / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 0));
}

/** `150.000 – 200.000 ₫`, or one price when both are the same. Intl has `formatRange`, but it writes no spaces. */
export function formatMoneyRange(lowest: number, highest: number, currency: string): string {
  if (lowest === highest) return formatMoney(lowest, currency);
  const [from] = formatMoney(lowest, currency).split('\u00a0'); // without the currency
  return `${from} – ${formatMoney(highest, currency)}`;
}

const dateTime = new Intl.DateTimeFormat(LOCALE, {
  hour: '2-digit',
  minute: '2-digit',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh', // servers run in UTC
});

export function formatDateTime(moment: Date): string {
  return dateTime.format(moment);
}

const date = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh',
});

export function formatDate(moment: Date): string {
  return date.format(moment);
}

const oneDecimal = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** 4.8 stars: `4,8`. */
export function formatRating(rating: number): string {
  return oneDecimal.format(rating);
}

/** Short, the way Vietnamese shops write it: 950, then `1,2k`. Rounded down, so it never promises too much. */
export function formatCount(count: number): string {
  if (count < 1000) return String(count);
  return `${(Math.floor(count / 100) / 10).toLocaleString(LOCALE)}k`;
}
