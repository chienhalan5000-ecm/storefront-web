import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Storefront } from './support.ts';

let storefront: Storefront;
before(async () => {
  storefront = await Storefront.start();
});
after(() => storefront.stop());

const POLICY =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self'; img-src 'self' data:; " +
  "object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const PRODUCT = '/thiet-ke/san-pham/1001';
/** The home page asks the bff at each visit; the others differ between addresses or buyers. */
const PER_VISIT = [
  '/',
  '/thiet-ke/tim-kiem',
  '/thiet-ke/gio-hang',
  '/thiet-ke/dat-hang',
  '/thiet-ke/dat-hang/thanh-cong',
  '/thiet-ke/don-mua',
  '/thiet-ke/don-mua/ECM2612250001-1',
];

test('every page has the same Content-Security-Policy', async () => {
  for (const path of [...PER_VISIT, PRODUCT, '/thiet-ke/dang-nhap', '/thiet-ke/dang-ky', '/khong-co-trang-nay']) {
    assert.equal((await fetch(storefront.url + path)).headers.get('content-security-policy'), POLICY, path);
  }
});

test('the product page is built in advance and may be kept', async () => {
  const { status, headers } = await fetch(storefront.url + PRODUCT);
  assert.equal(status, 200);
  assert.ok(headers.has('x-nextjs-prerender'));
  assert.match(headers.get('cache-control') ?? '', /s-maxage=/);
  assert.doesNotMatch(headers.get('cache-control') ?? '', /no-store/);
  assert.equal(headers.get('x-robots-tag'), 'noindex, nofollow');
});

test('a page that differs between addresses, buyers or moments is rendered for each visit and never kept', async () => {
  for (const path of PER_VISIT) {
    const { status, headers } = await fetch(storefront.url + path);
    assert.equal(status, 200, path);
    assert.match(headers.get('cache-control') ?? '', /no-store/, path);
  }
});

test('sends the other security headers and does not name the framework', async () => {
  const { headers } = await fetch(storefront.url);
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.equal(headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.match(headers.get('permissions-policy') ?? '', /camera=\(\)/);
  assert.match(headers.get('cache-control') ?? '', /no-store/); // the home page asks the bff at each visit
  assert.equal(headers.get('x-powered-by'), null);
});

test('only production may be indexed by search engines', async () => {
  assert.equal((await fetch(storefront.url)).headers.get('x-robots-tag'), 'noindex, nofollow');
  const production = await Storefront.start({ APP_ENV: 'production' });
  assert.equal((await fetch(production.url)).headers.get('x-robots-tag'), null);
  await production.stop();
});
