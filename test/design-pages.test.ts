// The design preview under /thiet-ke, as the server sends it: without JavaScript.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { products } from '../src/app/thiet-ke/catalogue.ts';
import { Storefront } from './support.ts';

const SEARCH = '/thiet-ke/tim-kiem';
const withGroups = products.find(({ groups }) => groups.length === 2)!;

let storefront: Storefront;
before(async () => {
  storefront = await Storefront.start();
});
after(() => storefront.stop());

async function open(path: string, headers: Record<string, string> = {}) {
  const response = await fetch(storefront.url + path, { headers });
  const html = await response.text();
  return { status: response.status, html, ids: [...html.matchAll(/<li id="sp-(\d+)"/g)].map(([, id]) => id) };
}

const pages = [SEARCH, `/thiet-ke/san-pham/${withGroups.id}`, withGroups.pictures[0]!];

test('the preview does not exist in production', async () => {
  const production = await Storefront.start({ APP_ENV: 'production' });
  for (const path of pages) {
    assert.equal((await fetch(storefront.url + path)).status, 200, path);
    const response = await fetch(production.url + path);
    const text = await response.text();
    assert.equal(response.status, 404, path);
    assert.ok(!text.includes(withGroups.name) && !text.includes('<svg xmlns'), path);
  }
  await production.stop();
});

test('what the server sends has no inline style and is no page for search engines', async () => {
  for (const path of pages.slice(0, 2)) {
    const { status, html } = await open(path);
    assert.equal(status, 200);
    assert.doesNotMatch(html, /<[^>]+ style=|<style/);
    assert.equal(html.match(/<h1/g)?.length, 1);
    assert.match(html, /<main id="noi-dung"/);
  }
  assert.equal((await fetch(storefront.url + SEARCH)).headers.get('x-robots-tag'), 'noindex, nofollow');
});

test('search, filter and sort work through the address', async () => {
  const plain = await open(`${SEARCH}?q=ao+thun`);
  assert.ok(plain.ids.length > 0);
  assert.deepEqual((await open(`${SEARCH}?q=%C3%A1o%20thun`)).ids, plain.ids);
  assert.match(plain.html, /<input[^>]*value="ao thun"/);

  const cheapest = products.toSorted((a, b) => a.variants[0]!.price - b.variants[0]!.price)[0]!;
  assert.equal((await open(`${SEARCH}?sort=price_asc`)).ids[0], cheapest.id);
  const { category } = cheapest;
  const filtered = await open(`${SEARCH}?category=${category}&max=${cheapest.variants[0]!.price}`);
  assert.ok(filtered.ids.includes(cheapest.id));
  assert.ok(filtered.ids.every((id) => products.find((product) => product.id === id)?.category === category));
});

test('"Xem thêm" adds the next products to the same list', async () => {
  const first = await open(SEARCH);
  const more = /href="([^"]*page=2[^"]*)"/.exec(first.html)?.[1];
  assert.ok(more);
  const second = await open(more.replaceAll('&amp;', '&'));
  assert.equal(second.ids.length, first.ids.length * 2);
  assert.deepEqual(second.ids.slice(0, first.ids.length), first.ids);
  assert.ok(second.html.includes(`id="sp-${second.ids[first.ids.length]}"`));
});

test('words of a buyer are shown as text, and an empty result gives advice', async () => {
  const { status, html, ids } = await open(`${SEARCH}?q=${encodeURIComponent('<script>alert(1)</script>')}`);
  assert.equal(status, 200);
  assert.deepEqual(ids, []);
  assert.ok(!html.includes('<script>alert(1)'));
  assert.ok(html.includes('Không tìm thấy sản phẩm nào'));
});

test('the product page shows everything to read without JavaScript, and an unknown product is a 404', async () => {
  const { html } = await open(`/thiet-ke/san-pham/${withGroups.id}`);
  for (const text of [withGroups.name, withGroups.shop.name, ...withGroups.groups.flatMap(({ values }) => values)]) {
    assert.ok(html.includes(text), text);
  }
  for (const path of ['/thiet-ke/san-pham/1', '/thiet-ke/san-pham/x', '/thiet-ke/anh/ao-thun/khong-co/1']) {
    assert.equal((await open(path)).status, 404, path);
  }
});

test('the way back leads to the same results, and never to another site', async () => {
  const path = `/thiet-ke/san-pham/${withGroups.id}`;
  const back = async (referer: string) =>
    /<a href="([^"]*)"[^>]*aria-label="Quay lại/.exec((await open(path, { referer })).html)?.[1];
  assert.equal(
    await back(`${storefront.url}${SEARCH}?q=ao&sort=newest`),
    `${SEARCH}?q=ao&amp;sort=newest#sp-${withGroups.id}`,
  );
  assert.equal(await back('https://example.com/thiet-ke/tim-kiem-gia?q=x'), SEARCH);
  assert.equal(await back('not an address'), SEARCH);
});
