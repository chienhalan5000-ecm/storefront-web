// The list of orders in the design preview, as the server sends them: without JavaScript.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { amountsOf, inTab, parcels, TABS } from '../src/app/thiet-ke/don-mua/orders.ts';
import { formatMoney } from '../src/format.ts';
import { Storefront } from './support.ts';

const LIST = '/thiet-ke/don-mua';

let storefront: Storefront;
before(async () => {
  storefront = await Storefront.start();
});
after(() => storefront.stop());

async function open(path: string) {
  const response = await fetch(storefront.url + path);
  const html = await response.text();
  return { status: response.status, html, ids: [...html.matchAll(/<li id="kien-([\w-]+)"/g)].map(([, id]) => id) };
}

test('the list does not exist in production', async () => {
  const production = await Storefront.start({ APP_ENV: 'production' });
  assert.equal((await open(LIST)).status, 200);
  const response = await fetch(production.url + LIST);
  assert.equal(response.status, 404);
  assert.ok(!(await response.text()).includes(parcels[0]!.shop));
  await production.stop();
});

test('the list has no inline style, one heading and a main part', async () => {
  for (const path of [LIST, `${LIST}?state=empty`]) {
    const { status, html } = await open(path);
    assert.equal(status, 200, path);
    assert.doesNotMatch(html, /<[^>]+ style=|<style/, path);
    assert.equal(html.match(/<h1/g)?.length, 1, path);
    assert.match(html, /<main id="noi-dung"/, path);
  }
});

test('each tab has its parcels and says how many', async () => {
  for (const tab of TABS) {
    const expected = inTab(parcels, tab).map(({ id }) => id);
    const { html, ids } = await open(`${LIST}?tab=${tab}`);
    assert.deepEqual(ids, expected, tab);
    const current = /<a[^>]*aria-current="page"[^>]*>(.*?)<\/a>/s.exec(html)![1]!;
    assert.equal(current.replace(/<[^>]*>|\D/g, ''), String(expected.length), tab);
  }
  assert.deepEqual((await open(`${LIST}?tab=x`)).ids.length, parcels.length);
});

test('a card shows its amount, its state and what can be done now', async () => {
  const { html } = await open(LIST);
  const cards = html
    .split('<li id="kien-')
    .slice(1)
    .map((rest) => rest.split('</li>')[0]!); // without the scripts at the end
  for (const [index, parcel] of parcels.entries()) {
    const card = cards[index]!;
    assert.ok(card.includes(formatMoney(amountsOf(parcel).total, 'VND')), parcel.id);
    assert.ok(card.includes(parcel.shop) && card.includes(parcel.lines[0]!.name), parcel.id);
    assert.equal(card.includes('Huỷ đơn'), parcel.status === 'waiting', `${parcel.id}: cancel`);
    assert.equal(
      card.includes('Mua lại'),
      ['delivered', 'cancelled'].includes(parcel.status),
      `${parcel.id}: buy again`,
    );
  }
});

test('a buyer without orders sees why the list is empty and where to go', async () => {
  for (const tab of TABS) {
    const { html, ids } = await open(`${LIST}?state=empty&tab=${tab}`);
    assert.deepEqual(ids, []);
    assert.match(html, /Chưa có đơn/);
    assert.match(html, /href="\/thiet-ke\/tim-kiem"/);
  }
});
