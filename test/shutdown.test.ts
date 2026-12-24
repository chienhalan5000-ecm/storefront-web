import assert from 'node:assert/strict';
import { once } from 'node:events';
import { connect } from 'node:net';
import { test } from 'node:test';
import { sleep, StubBff, Storefront } from './support.ts';

test('finishes the running request on SIGTERM and takes no new one', async () => {
  const bff = await StubBff.start();
  bff.answer = (_request, response) => setTimeout(() => response.end('ok'), 1000);
  const storefront = await Storefront.start({ BFF_URL: bff.url });

  const running = fetch(storefront.url);
  await sleep(400);
  const start = performance.now();
  const stopped = storefront.stop();
  await sleep(200);
  await assert.rejects(fetch(`${storefront.url}/healthz`));

  const response = await running;
  assert.equal(response.status, 200);
  assert.match(await response.text(), /<\/html>/);
  assert.equal(await stopped, 0);
  assert.ok(performance.now() - start < 4000, 'it waits for connections nobody uses');
  bff.stop();
});

test('stops within 10 seconds when a client never finishes its request', async () => {
  const storefront = await Storefront.start();
  const { hostname, port } = new URL(storefront.url);
  const client = connect(Number(port), hostname);
  client.on('error', () => {}); // the server cuts it
  await once(client, 'connect');
  client.write('POST / HTTP/1.1\r\nHost: shop\r\nContent-Length: 10\r\n\r\nhalf');
  await sleep(300);

  const start = performance.now();
  await storefront.stop();
  assert.ok(performance.now() - start < 10_000);
  client.destroy();
});
