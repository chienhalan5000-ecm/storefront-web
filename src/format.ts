import { LOCALE } from './texts.ts';

/** `amount` is an integer in the smallest unit, as in every contract: 150000 VND, or 1250 for 12.50 USD. */
export function formatMoney(amount: number, currency: string): string {
  const format = new Intl.NumberFormat(LOCALE, { style: 'currency', currency });
  return format.format(amount / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 0));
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
