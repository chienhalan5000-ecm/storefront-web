import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NOTHING_LISTENS, Storefront } from './support.ts';

test('is healthy and ready without the bff and without the collector', async () => {
  const storefront = await Storefront.start({ BFF_URL: NOTHING_LISTENS });
  for (const path of ['/healthz', '/readyz']) {
    const response = await fetch(storefront.url + path);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
    assert.equal((await fetch(storefront.url + path, { method: 'POST' })).status, 405);
  }
  await storefront.stop();
});
