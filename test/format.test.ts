import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatCount, formatDate, formatDateTime, formatMoney, formatMoneyRange, formatRating } from '../src/format.ts';

// Intl puts a no-break space (U+00A0) before the currency, so a price never breaks over two lines.
test('formats money, an integer in the smallest unit, the Vietnamese way', () => {
  assert.equal(formatMoney(150000, 'VND'), '150.000\u00a0₫');
  assert.equal(formatMoney(123450, 'USD'), '1.234,50\u00a0US$');
});

test('formats a moment in Vietnamese time, whatever the time zone of the server', () => {
  assert.equal(formatDateTime(new Date('2026-12-24T17:05:00Z')), '00:05 25/12/2026');
});

test('formats a day, a rating and a count', () => {
  assert.equal(formatDate(new Date('2026-12-24T17:05:00Z')), '25/12/2026');
  assert.equal(formatRating(5), '5,0');
  assert.deepEqual([999, 1000, 1299, 25_990].map(formatCount), ['999', '1k', '1,2k', '25,9k']);
});

test('formats a range of prices with the currency once', () => {
  assert.equal(formatMoneyRange(150_000, 200_000, 'VND'), '150.000 – 200.000\u00a0₫');
  assert.equal(formatMoneyRange(150_000, 150_000, 'VND'), formatMoney(150_000, 'VND'));
});
