// The invented orders and their rules: amounts, times, and what a buyer can do in which state. No server needed.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { split } from '../src/app/thiet-ke/dat-hang/order.ts';
import { cookieText, REASONS } from '../src/app/thiet-ke/don-mua/cancellation.ts';
import {
  actionsOf,
  afterCancelling,
  amountsOf,
  cancelledAfter,
  createParcels,
  handoverBy,
  inTab,
  NOW,
  type Parcel,
  parcels,
  parseTab,
  returnUntil,
  TABS,
  workingDaysAfter,
} from '../src/app/thiet-ke/don-mua/orders.ts';

const find = (id: string) => parcels.find((parcel) => parcel.id === id)!;
const DAY = 24 * 60 * 60 * 1000;
const daysSince = ({ events }: Parcel) => (NOW.getTime() - events.at(-1)!.at.getTime()) / DAY;
/** In Vietnam. */
const day = (date: Date) => new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

test('the example order costs what section 5 of the business document says', () => {
  const [first, second] = [find('ECM2612250001-1'), find('ECM2612250001-2')];
  assert.deepEqual(amountsOf(first), { goods: 500_000, voucher: 50_000, shipping: 30_000, total: 480_000 });
  assert.deepEqual(amountsOf(second), { goods: 300_000, voucher: 30_000, shipping: 25_000, total: 295_000 });
  assert.equal(amountsOf(first).total + amountsOf(second).total, 775_000);
  assert.deepEqual(
    [...first.lines, ...second.lines].map(({ quantity, price, voucher }) => [quantity, price, voucher]),
    [
      [2, 150_000, 30_000],
      [1, 200_000, 20_000],
      [1, 300_000, 30_000],
    ],
  );
  assert.equal(parcels.filter(({ orderId }) => orderId === 'ECM2612250001').length, 2);
});

test('a voucher is split in whole dong, and the first lines get what is left over', () => {
  assert.deepEqual(split(10_000, [100_000, 100_000, 100_000]), [3334, 3333, 3333]); // the example of 4.5
  assert.deepEqual(split(0, [1, 2]), [0, 0]);
});

test('every invented order is always the same and makes sense', () => {
  assert.deepEqual(createParcels(), parcels);
  assert.equal(new Set(parcels.map(({ id }) => id)).size, parcels.length);
  for (const tab of TABS) assert.ok(inTab(parcels, tab).length > 0, tab);
  assert.equal(
    TABS.slice(1).reduce((count, tab) => count + inTab(parcels, tab).length, 0),
    parcels.length,
  );
  for (const { id, orderId, events, lines, status, reason, ...rest } of parcels) {
    assert.match(id, /^ECM\d{10}-\d$/);
    assert.ok(id.startsWith(orderId));
    const times = events.map(({ at }) => at.getTime());
    assert.deepEqual(
      times,
      times.toSorted((a, b) => a - b),
      id,
    );
    assert.ok(times.at(-1)! <= NOW.getTime(), id);
    assert.equal(events[0]!.step, 'placed');
    assert.equal(status === 'cancelled', reason !== undefined, id);
    assert.ok(lines.length > 0);
    const { total } = amountsOf({ lines, ...rest });
    assert.ok(total > 0 && total <= 5_000_000, 'V5');
  }
  const placed = parcels.map(({ events }) => events[0]!.at.getTime());
  assert.deepEqual(
    placed,
    placed.toSorted((a, b) => b - a),
    'newest first',
  );
});

test('each state allows only what the rules allow', () => {
  const delivered = inTab(parcels, 'delivered');
  for (const parcel of inTab(parcels, 'waiting')) assert.deepEqual(actionsOf(parcel), ['cancel']);
  for (const parcel of inTab(parcels, 'shipping')) assert.deepEqual(actionsOf(parcel), []);
  for (const parcel of inTab(parcels, 'cancelled')) assert.deepEqual(actionsOf(parcel), ['buyAgain']);
  for (const parcel of delivered) {
    const days = daysSince(parcel);
    assert.equal(actionsOf(parcel).includes('return'), days < 7, `${parcel.id}: return`);
    assert.equal(actionsOf(parcel).includes('review'), days < 30, `${parcel.id}: review`);
    assert.equal(returnUntil(parcel) !== undefined, days < 7);
    assert.equal(actionsOf(parcel).at(-1), 'buyAgain');
  }
  // The data shows all three cases.
  assert.deepEqual(new Set(delivered.map((parcel) => actionsOf(parcel).length)), new Set([1, 2, 3]));
});

test('a cancelled parcel cannot be cancelled again, and only a waiting one can be cancelled at all', () => {
  const at = new Date('2026-12-25T13:00:00+07:00');
  const value = (id: string) => /=([^;]*)/.exec(cookieText(id, 'address', at))![1];
  const waiting = find('ECM2612250001-1');
  const cancelled = afterCancelling(waiting, value(waiting.id));
  assert.equal(cancelled.status, 'cancelled');
  assert.equal(cancelled.reason, 'address');
  assert.deepEqual(cancelled.events.at(-1), { step: 'cancelled', at });
  assert.deepEqual(actionsOf(cancelled), ['buyAgain']);
  assert.deepEqual(amountsOf(cancelled), amountsOf(waiting), 'the split of the voucher stays');
  assert.equal(waiting.status, 'waiting', 'the original is untouched');

  for (const parcel of parcels.filter(({ status }) => status !== 'waiting')) {
    assert.equal(afterCancelling(parcel, value(parcel.id)), parcel, parcel.id);
  }
  for (const nonsense of [
    undefined,
    '',
    'address',
    'x.1798190000',
    'address.17',
    '<b>.1798190000',
    'not-received.1798190000',
  ]) {
    assert.equal(afterCancelling(waiting, nonsense), waiting, nonsense);
  }
  for (const reason of REASONS) assert.match(cookieText('a', reason, at), /^huy-a=[a-z-]+\.\d{10}; Path=\/thiet-ke; /);
});

test('the shop has 2 working days, and after 4 the parcel is cancelled', () => {
  const example = find('ECM2612250001-1'); // placed on a Friday
  assert.equal(day(handoverBy(example)), '2026-12-29');
  assert.equal(day(cancelledAfter(example)), '2026-12-31');
  // Sunday evening in London is Monday in Vietnam.
  assert.equal(day(workingDaysAfter(new Date('2026-12-27T18:00:00Z'), 1)), '2026-12-29');
  assert.ok(
    inTab(parcels, 'waiting').some((parcel) => handoverBy(parcel) < NOW && cancelledAfter(parcel) > NOW),
    'one shop is late',
  );
});

test('an unknown tab is the first one', () => {
  assert.equal(parseTab('shipping'), 'shipping');
  for (const tab of [undefined, '', 'x', ['shipping', 'x'], 'constructor']) assert.equal(parseTab(tab), 'all');
});
