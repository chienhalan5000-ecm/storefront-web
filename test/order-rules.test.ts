// Rules of placing an order in the design preview (ECM-40, ECM-41), checked against section 5 of the business document.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { priceOf, remove, lineId, chosenLines } from '../src/app/thiet-ke/gio-hang/cart.ts';
import { startCart } from '../src/app/thiet-ke/gio-hang/start-cart.ts';
import { addresses, checkAddress, formatPhone } from '../src/app/thiet-ke/dat-hang/addresses.ts';
import {
  codLimit,
  discount,
  EXAMPLE_NUMBER,
  orderOf,
  priceChanges,
  quote,
  split,
  vouchers,
} from '../src/app/thiet-ke/dat-hang/order.ts';
import { exampleOrder, stateLines, STATES } from '../src/app/thiet-ke/dat-hang/states.ts';
import { provinces, wardsOf } from '../src/app/thiet-ke/dat-hang/wards.ts';

const example = chosenLines(startCart);
const [voucher] = vouchers;
const HOME = addresses[0]!.province;

test('the example costs what the table of the business document says', () => {
  const { parcels, ...together } = quote(example, voucher, HOME);
  assert.deepEqual(
    parcels.map(({ shop, goods, discount: off, shipping, total }) => [shop, goods, off, shipping, total]),
    [
      ['Nhà May An Nhiên', 500_000, 50_000, 30_000, 480_000],
      ['Gốm Mộc Lam', 300_000, 30_000, 25_000, 295_000],
    ],
  );
  assert.deepEqual(together, { goods: 800_000, discount: 80_000, shipping: 55_000, total: 775_000 });
});

test('the voucher is split by value in whole dong, the rest goes to the first lines', () => {
  assert.deepEqual(split(80_000, [300_000, 200_000, 300_000]), [30_000, 20_000, 30_000]);
  assert.deepEqual(split(10_000, [100_000, 100_000, 100_000]), [3334, 3333, 3333]);
  assert.deepEqual(split(0, [100_000]), [0]);
});

test('a voucher needs its least amount, has a ceiling and is never more than the goods', () => {
  assert.equal(discount(voucher, voucher!.from - 1), 0);
  assert.equal(discount(voucher, 500_000), 50_000);
  assert.equal(discount(voucher, 5_000_000), 80_000);
  assert.equal(discount(undefined, 800_000), 0);
  for (const each of vouchers) assert.ok(discount(each, each.from) < each.from);
});

test('shipping depends on where the shop and the receiver are, and is open without an address', () => {
  assert.equal(quote(example, voucher, undefined).shipping, 0);
  const elsewhere = quote(example, voucher, addresses[1]!.province).parcels.map(({ shipping }) => shipping);
  assert.deepEqual(elsewhere, [25_000, 30_000]);
});

test('COD ends at 5.000.000, and at 2.000.000 before the first delivered order', () => {
  assert.equal(codLimit(true), 5_000_000);
  assert.equal(codLimit(false), 2_000_000);
  const { total } = quote(stateLines('cod-limit'), voucher, HOME);
  assert.ok(total > codLimit(true), String(total));
  assert.ok(quote(example, voucher, HOME).total <= codLimit(false));
});

test('a changed price is named with the old and the new amount', () => {
  assert.deepEqual(priceChanges(example), []);
  const lines = stateLines('price-changed');
  const [change, ...others] = priceChanges(lines);
  assert.deepEqual(others, []);
  assert.deepEqual([change!.goods.name, change!.priceSeen, priceOf(change!)], ['Áo thun cổ tròn', 150_000, 160_000]);
  assert.equal(quote(lines, voucher, HOME).goods, 820_000);
  assert.ok(STATES.includes('sold-out'));
});

test('without the sold-out item the rest can be ordered and is counted again', () => {
  const lines = stateLines('sold-out');
  const gone = lines.find(({ goods }) => goods.name === 'Bình gốm men lam')!;
  assert.equal(quote(remove(lines, lineId(gone)), voucher, HOME).total, 480_000);
});

test('one order has one parcel for each shop, and only the example has its number', () => {
  assert.equal(exampleOrder.number, 'ECM2612250001');
  assert.deepEqual(
    exampleOrder.parcels.map(({ number, count, total }) => [number, count, total]),
    [
      ['ECM2612250001-1', 3, 480_000],
      ['ECM2612250001-2', 1, 295_000],
    ],
  );
  assert.equal(exampleOrder.total, 775_000);
  assert.deepEqual(orderOf(quote(example, voucher, HOME), exampleOrder), exampleOrder);
  assert.notEqual(orderOf(quote(example, undefined, HOME), exampleOrder).number, EXAMPLE_NUMBER);
});

test('an address needs every field and a Vietnamese mobile number', () => {
  const good = { name: 'Lê Thu', phone: '0900 000 456', province: 'Huế', ward: 'Phường Thuận Hóa', street: '1 Lê Lợi' };
  assert.deepEqual(checkAddress(good), []);
  assert.deepEqual(checkAddress({ name: ' ', phone: '', province: '', ward: '', street: '' }), [
    'name',
    'phone',
    'province',
    'ward',
    'street',
  ]);
  for (const phone of ['+84 900 000 456', '84900000456', '0900.000.456']) {
    assert.deepEqual(checkAddress({ ...good, phone }), [], phone);
    assert.equal(formatPhone(phone), '0900 000 456');
  }
  for (const phone of ['090000045', '09000004567', '0200000456', 'abc']) {
    assert.deepEqual(checkAddress({ ...good, phone }), ['phone'], phone);
  }
});

test('the division of Viet Nam: 34 provinces, 3,321 wards, no districts', () => {
  assert.equal(provinces.length, 34);
  const all = provinces.flatMap(wardsOf);
  assert.equal(all.length, 3321);
  assert.ok(all.every((ward) => /^(Phường|Xã|Đặc khu) \S/.test(ward)));
  assert.equal(wardsOf('TP. Hồ Chí Minh').length, 168);
  assert.deepEqual(wardsOf('Hà Tây'), []);
  for (const { province, ward } of addresses) assert.ok(wardsOf(province).includes(ward), ward);
});
