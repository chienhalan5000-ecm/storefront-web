import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Storefront } from './support.ts';

test('every line is one JSON object, those of Next.js too', async () => {
  const storefront = await Storefront.start();
  await (await fetch(storefront.url)).text();
  await storefront.stop();
  assert.ok(storefront.logs.length > 1);
  for (const { time, level, msg } of storefront.logs) {
    assert.ok(!Number.isNaN(Date.parse(time)));
    assert.match(level, /^(DEBUG|INFO|WARN|ERROR)$/);
    assert.ok(msg.length > 0);
  }
});
