// Rules of the design preview that need no server: the invented products, search, and what a buyer can choose.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { categories, createProducts, products } from '../src/app/thiet-ke/catalogue.ts';
import { address, fold, parseQuery, search } from '../src/app/thiet-ke/search.ts';
import { canChoose, findVariant, missingGroups } from '../src/app/thiet-ke/variants.ts';

const find = (params: Record<string, string | string[]>) => search(parseQuery(params));
const lowest = (product: (typeof products)[number]) => Math.min(...product.variants.map(({ price }) => price));

test('the invented products are always the same and cover the difficult cases', () => {
  assert.deepEqual(createProducts(), products);
  assert.ok(products.length >= 60);
  assert.ok(new Set(products.map(({ category }) => category)).size >= 5);
  assert.equal(new Set(products.map(({ name }) => name)).size, products.length);
  assert.ok(products.some(({ name }) => name.length > 80));
  assert.ok(products.some(({ groups }) => groups.length === 0));
  assert.ok(products.some(({ groups }) => groups.length === 2));
  for (const { name, groups, variants } of products) {
    assert.equal(
      variants.length,
      groups.reduce((count, { values }) => count * values.length, 1),
      name,
    );
    assert.ok(variants.every(({ price }) => Number.isInteger(price) && price > 0));
    assert.ok(variants.some(({ stock }) => stock > 0));
  }
  assert.ok(products.some(({ variants }) => variants.some(({ stock }) => stock === 0)));
});

test('search ignores accents, capitals and the order of the words', () => {
  assert.equal(fold('Áo Thun ĐẸP'), 'ao thun dep');
  const plain = find({ q: 'ao thun' });
  assert.ok(plain.length > 0);
  assert.ok(plain.every(({ name }) => /áo thun/i.test(name)));
  for (const q of ['áo thun', 'ÁO THUN', '  thun   ao ']) {
    assert.deepEqual(new Set(find({ q })), new Set(plain), q);
  }
  assert.deepEqual(find({ q: 'xe tang' }), []);
  assert.equal(find({}).length, products.length);
});

test('filters by several categories and by price', () => {
  const [first, second] = categories;
  assert.ok(first && second);
  const both = find({ category: [first.id, second.id] });
  assert.equal(both.length, find({ category: first.id }).length + find({ category: second.id }).length);

  // As in spec 01: sizes of 150.000 and 160.000, a filter up to 155.000 finds the product.
  const cheap = find({ max: '155000' });
  assert.ok(cheap.length > 0 && cheap.length < products.length);
  assert.ok(cheap.every((product) => lowest(product) <= 155_000));
  const between = find({ min: '200000', max: '300000' });
  assert.ok(between.every(({ variants }) => variants.some(({ price }) => price >= 200_000 && price <= 300_000)));
  assert.deepEqual(find({ min: '300.000', max: '200.000' }), between, 'dots, and from and to the wrong way round');
});

test('sorts by newest and by price', () => {
  const up = find({ sort: 'price_asc' }).map(lowest);
  assert.deepEqual(
    up,
    up.toSorted((a, b) => a - b),
  );
  assert.deepEqual(find({ sort: 'price_desc' }).map(lowest), up.toReversed());
  const added = find({ sort: 'newest' }).map(({ addedAt }) => addedAt.getTime());
  assert.deepEqual(
    added,
    added.toSorted((a, b) => b - a),
  );
});

test('nonsense in the address is ignored, and an address keeps only what is set', () => {
  const query = parseQuery({ q: ['a', 'b'], sort: 'x', category: 'x', min: 'x', max: '', page: '-1' });
  assert.deepEqual(query, { q: 'a', sort: 'relevance', categories: [], min: undefined, max: undefined, page: 1 });
  assert.equal(address(query, { q: '' }), '/thiet-ke/tim-kiem');
  const filtered = parseQuery({ q: 'áo & quần', sort: 'newest', max: '100000', page: '3' });
  assert.equal(address(filtered), '/thiet-ke/tim-kiem?q=%C3%A1o+%26+qu%E1%BA%A7n&sort=newest&max=100000');
  assert.match(address(filtered, { page: 2 }), /&page=2$/);
});

test('a combination that is sold out cannot be chosen, and what is missing has a name', () => {
  const groups = [
    { name: 'Màu', values: ['Đen', 'Trắng'] },
    { name: 'Size', values: ['M', 'L'] },
  ];
  const variants = [
    { values: ['Đen', 'M'], price: 150_000, stock: 3 },
    { values: ['Đen', 'L'], price: 160_000, stock: 0 },
    { values: ['Trắng', 'M'], price: 150_000, stock: 1 },
    { values: ['Trắng', 'L'], price: 160_000, stock: 2 },
  ];
  assert.ok(canChoose(variants, [], 1, 'L'));
  assert.ok(!canChoose(variants, ['Đen'], 1, 'L'));
  assert.ok(canChoose(variants, ['Đen', 'M'], 0, 'Trắng'), 'a choice can be changed');
  assert.deepEqual(missingGroups(groups, [undefined, 'M']), ['Màu']);
  assert.equal(findVariant(variants, [undefined, 'M']), undefined);
  assert.equal(findVariant(variants, ['Trắng', 'L'])?.price, 160_000);
  assert.equal(findVariant([{ values: [], price: 1, stock: 1 }], [])?.price, 1);
});
