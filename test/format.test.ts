import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatDateTime, formatMoney } from '../src/format.ts';

// Intl puts a no-break space (U+00A0) before the currency, so a price never breaks over two lines.
test('formats money, an integer in the smallest unit, the Vietnamese way', () => {
  assert.equal(formatMoney(150000, 'VND'), '150.000\u00a0₫');
  assert.equal(formatMoney(123450, 'USD'), '1.234,50\u00a0US$');
});

test('formats a moment in Vietnamese time, whatever the time zone of the server', () => {
  assert.equal(formatDateTime(new Date('2026-12-24T17:05:00Z')), '00:05 25/12/2026');
});
