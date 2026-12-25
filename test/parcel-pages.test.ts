// One order in the design preview, as the server sends them: without JavaScript.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cookieText } from '../src/app/thiet-ke/don-mua/cancellation.ts';
import { address, parcels } from '../src/app/thiet-ke/don-mua/orders.ts';
import { formatMoney } from '../src/format.ts';
import { Storefront } from './support.ts';

const LIST = '/thiet-ke/don-mua';
const [EXAMPLE, SIBLING] = ['ECM2612250001-1', 'ECM2612250001-2'];

let storefront: Storefront;
before(async () => {
  storefront = await Storefront.start();
});
after(() => storefront.stop());

async function open(path: string, headers: Record<string, string> = {}) {
  const response = await fetch(storefront.url + path, { headers });
  const html = await response.text();
  return { status: response.status, html, ids: [...html.matchAll(/<li id="kien-([\w-]+)"/g)].map(([, id]) => id) };
}
const cancelled = { cookie: cookieText(EXAMPLE, 'too-slow', new Date()).split(';')[0]! };

test('an order does not exist in production, and an unknown one nowhere', async () => {
  const production = await Storefront.start({ APP_ENV: 'production' });
  const path = `${LIST}/${EXAMPLE}`;
  assert.equal((await open(path)).status, 200);
  const response = await fetch(production.url + path);
  assert.equal(response.status, 404);
  assert.ok(!(await response.text()).includes('Nhà May An Nhiên'));
  await production.stop();
  for (const id of ['ECM2612250001', 'ECM2612250001-3', 'x', '1001', 'constructor']) {
    const { status, html } = await open(`${LIST}/${id}`);
    assert.equal(status, 404, id);
    assert.ok(!html.includes(address.phone), id);
  }
});

test('every order has no inline style, one heading and a main part', async () => {
  for (const path of parcels.map(({ id }) => `${LIST}/${id}`)) {
    const { status, html } = await open(path);
    assert.equal(status, 200, path);
    assert.doesNotMatch(html, /<[^>]+ style=|<style/, path);
    assert.equal(html.match(/<h1/g)?.length, 1, path);
    assert.match(html, /<main id="noi-dung"/, path);
  }
});

test('an order shows the amounts, the address, the number and the other parcel', async () => {
  const { html } = await open(`${LIST}/${EXAMPLE}`);
  const text = html.replace(/<script.*?<\/script>/gs, '');
  for (const amount of [500_000, 30_000, 480_000]) assert.ok(text.includes(formatMoney(amount, 'VND')), String(amount));
  assert.ok(text.includes(formatMoney(-50_000, 'VND')));
  for (const part of [address.name, address.phone, address.line, EXAMPLE, 'Gốm Mộc Lam', 'Chờ lấy hàng', 'Huỷ đơn']) {
    assert.ok(text.includes(part), part);
  }
  assert.ok(text.includes(`href="${LIST}/${SIBLING}"`));
  assert.ok(!text.includes(`href="${LIST}/${EXAMPLE}"`), 'no link to itself');
});

test('after cancelling, the list and the order agree, and there is no way to cancel again', async () => {
  const { html } = await open(`${LIST}/${EXAMPLE}?cancel=1`, cancelled);
  assert.ok(html.includes('Đã huỷ') && html.includes('Bạn đã huỷ đơn'));
  assert.ok(!html.includes('Huỷ đơn<'), 'the button is gone');
  assert.ok((await open(`${LIST}?tab=cancelled`, cancelled)).ids.includes(EXAMPLE));
  assert.ok(!(await open(`${LIST}?tab=waiting`, cancelled)).ids.includes(EXAMPLE));
  // The other parcel of the same order goes on.
  assert.ok((await open(`${LIST}?tab=waiting`, cancelled)).ids.includes(SIBLING));
});

test('back leads to the tab the buyer came from, and never to another site', async () => {
  const back = async (referer: string) =>
    /<a href="([^"]*)"[^>]*aria-label="Quay lại/.exec((await open(`${LIST}/${EXAMPLE}`, { referer })).html)?.[1];
  assert.equal(await back(`${storefront.url}${LIST}?tab=waiting`), `${LIST}?tab=waiting`);
  assert.equal(await back(`${storefront.url}${LIST}`), LIST);
  assert.equal(await back('https://evil.test/thiet-ke/don-mua?tab=//evil.test'), LIST);
  assert.equal(await back(`${storefront.url}/thiet-ke/tim-kiem?tab=waiting`), LIST);
});
