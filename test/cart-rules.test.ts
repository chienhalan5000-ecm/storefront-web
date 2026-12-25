// Rules of the cart in the design preview (ECM-39). They need no server.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addLine,
  buyNow,
  byShop,
  type Cart,
  changeVariant,
  choose,
  chosenLines,
  countOf,
  goodsOf,
  lineId,
  lineOf,
  priceOf,
  remove,
  setQuantity,
  soldOut,
  valueOf,
} from '../src/app/thiet-ke/gio-hang/cart.ts';
import { startCart } from '../src/app/thiet-ke/gio-hang/start-cart.ts';
import { products } from '../src/app/thiet-ke/catalogue.ts';

const idsOf = (cart: Cart) => cart.map(lineId);
const find = (name: string) => startCart.find(({ goods }) => goods.name === name)!;
const shirt = find('Áo thun cổ tròn');
const trousers = find('Quần vải ống đứng');
const vase = find('Bình gốm men lam');
const gone = startCart.find(soldOut)!;
const dearer = startCart.find((line) => !soldOut(line) && line.priceSeen !== priceOf(line))!;

test('the cart starts with the example, one sold-out item and one with a new price', () => {
  assert.deepEqual(
    chosenLines(startCart).map((line) => [line.goods.shop.name, line.values, line.quantity, priceOf(line)]),
    [
      ['Nhà May An Nhiên', ['Trắng', 'M'], 2, 150_000],
      ['Nhà May An Nhiên', ['Đen', 'L'], 1, 200_000],
      ['Gốm Mộc Lam', [], 1, 300_000],
    ],
  );
  assert.equal(valueOf(chosenLines(startCart)), 800_000);
  assert.ok(gone && dearer);
  assert.equal(startCart.length, 5);
  for (const { goods } of startCart) assert.ok(products.some(({ id }) => id === goods.id));
});

test('one item, a whole shop or everything can be chosen, and the total follows', () => {
  const none = choose(startCart, idsOf(startCart), false);
  assert.equal(valueOf(chosenLines(none)), 0);
  assert.equal(valueOf(chosenLines(choose(none, [lineId(shirt)], true))), 300_000);
  const shop = byShop(startCart).find(({ name }) => name === 'Nhà May An Nhiên')!;
  assert.equal(valueOf(chosenLines(choose(none, idsOf(shop.lines), true))), 500_000);
  const all = chosenLines(choose(none, idsOf(startCart), true));
  assert.equal(valueOf(all), 800_000 + priceOf(dearer), 'at the new price, without the sold-out item');
});

test('a sold-out item cannot be chosen, not even together with everything', () => {
  const all = choose(startCart, idsOf(startCart), true);
  assert.equal(all.find((line) => lineId(line) === lineId(gone))!.chosen, false);
  assert.equal(chosenLines(all).length, startCart.length - 1);
});

test('the quantity stays between 1 and the stock', () => {
  const quantity = (wanted: number) =>
    setQuantity(startCart, lineId(vase), wanted).find(({ goods }) => goods === vase.goods)!.quantity;
  assert.equal(quantity(3), 3);
  assert.equal(quantity(0), 1);
  assert.equal(quantity(1_000_000), vase.goods.variants[0]!.stock);
});

test('another variant takes the place of the old one, and two equal lines become one', () => {
  const changed = changeVariant(startCart, lineId(shirt), ['Trắng', 'L'], 1);
  assert.deepEqual(changed[startCart.indexOf(shirt)]!.values, ['Trắng', 'L']);
  assert.equal(changed.length, startCart.length);

  const two = addLine(startCart, lineOf(shirt.goods, ['Đen', 'L'], 1));
  const merged = changeVariant(two, lineId(lineOf(shirt.goods, ['Đen', 'L'], 1)), ['Trắng', 'M'], 1);
  assert.equal(merged.length, startCart.length);
  assert.equal(merged.find((line) => lineId(line) === lineId(shirt))!.quantity, 3);

  const free = gone.goods.variants.find(({ stock }) => stock > 0)!;
  const back = changeVariant(startCart, lineId(gone), free.values, 1);
  assert.ok(chosenLines(back).some(({ goods, values }) => goods === gone.goods && values === free.values));
});

test('adding puts new goods first and chosen, and raises the quantity of what is there', () => {
  const other = goodsOf(products.find(({ id }) => !startCart.some(({ goods }) => goods.id === id))!);
  const line = lineOf(other, other.variants.find(({ stock }) => stock > 1)!.values, 2);
  const cart = addLine(startCart, line);
  assert.equal(lineId(cart[0]!), lineId(line));
  assert.ok(cart[0]!.chosen);
  assert.equal(countOf(cart), countOf(startCart) + 2);
  const again = addLine(cart, line);
  assert.equal(again.length, cart.length);
  assert.equal(again[0]!.quantity, Math.min(4, other.variants.find(({ values }) => values === line.values)!.stock));
});

test('"Mua ngay" chooses this one line with exactly this quantity', () => {
  const cart = buyNow(startCart, lineOf(shirt.goods, shirt.values, 1));
  assert.deepEqual(
    chosenLines(cart).map((line) => [lineId(line), line.quantity]),
    [[lineId(shirt), 1]],
  );
  assert.equal(cart.length, startCart.length);
});

test('removing takes out one line only', () => {
  const cart = remove(startCart, lineId(trousers));
  assert.deepEqual(
    idsOf(cart),
    idsOf(startCart).filter((id) => id !== lineId(trousers)),
  );
});
