import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Storefront } from './support.ts';

let storefront: Storefront;
before(async () => {
  storefront = await Storefront.start();
});
after(() => storefront.stop());

for (const path of ['/', '/khong-co-trang-nay']) {
  test(`${path} allows only scripts with the nonce of this one answer`, async () => {
    const nonces = [];
    for (let i = 0; i < 2; i++) {
      const response = await fetch(storefront.url + path);
      const policy = response.headers.get('content-security-policy') ?? '';
      const nonce = /script-src 'nonce-([^']+)' 'strict-dynamic';/.exec(policy)?.[1];
      assert.ok(nonce, policy);
      assert.ok(!policy.includes('unsafe'), policy);
      assert.match(policy, /default-src 'self';.*object-src 'none';.*base-uri 'none';.*frame-ancestors 'none'/);
      // The dev site is opened over plain HTTP; this directive would send the browser to HTTPS, where nothing listens.
      assert.ok(!policy.includes('upgrade-insecure-requests'));

      const scripts = (await response.text()).match(/<script[^>]*>/g) ?? [];
      assert.ok(scripts.length > 0);
      for (const script of scripts) assert.ok(script.includes(`nonce="${nonce}"`), script);
      nonces.push(nonce);
    }
    assert.notEqual(nonces[0], nonces[1]);
  });
}

test('sends the other security headers and does not name the framework', async () => {
  const { headers } = await fetch(storefront.url);
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.equal(headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.match(headers.get('permissions-policy') ?? '', /camera=\(\)/);
  assert.match(headers.get('cache-control') ?? '', /no-store/); // a cached page would carry an old nonce
  assert.equal(headers.get('x-powered-by'), null);
});

test('only production may be indexed by search engines', async () => {
  assert.equal((await fetch(storefront.url)).headers.get('x-robots-tag'), 'noindex, nofollow');
  const production = await Storefront.start({ APP_ENV: 'production' });
  assert.equal((await fetch(production.url)).headers.get('x-robots-tag'), null);
  await production.stop();
});
