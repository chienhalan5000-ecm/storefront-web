import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Collector, StubBff, Storefront } from './support.ts';

test('sends one trace from the page to the bff, without personal data', async () => {
  const collector = await Collector.start();
  const bff = await StubBff.start();
  const storefront = await Storefront.start({ BFF_URL: bff.url, OTEL_EXPORTER_OTLP_ENDPOINT: collector.url });
  await fetch(`${storefront.url}/readyz`);
  const headers = { 'user-agent': 'someone', cookie: 'session=abc123' };
  await (await fetch(`${storefront.url}/?phone=0912345678`, { headers })).text();
  await (await fetch(`${storefront.url}/nguyen-van-a`, { headers })).text();
  await storefront.stop(); // sends the spans that are still in memory

  const page = collector.spans.find(({ attributes }) => attributes['http.route'] === '/');
  assert.ok(page, 'no span of the page');
  assert.equal(page.name, 'GET /');
  assert.equal(page.attributes['http.request.method'], 'GET');
  assert.equal(page.attributes['http.response.status_code'], 200);

  const call = collector.spans.find(({ name }) => name === 'GET /healthz');
  assert.ok(call, 'no span of the call to the bff');
  assert.equal(call.kind, 3); // client
  assert.equal(call.traceId, page.traceId);
  assert.equal(call.attributes['http.response.status_code'], 200);
  assert.equal(bff.requests.length, 1);
  assert.equal(bff.requests[0]?.headers['traceparent'], `00-${call.traceId}-${call.spanId}-01`);

  // The health checks of the storefront leave no trace: one trace for the page, one for the 404.
  assert.equal(new Set(collector.spans.map(({ traceId }) => traceId)).size, 2);

  const everything = JSON.stringify(collector.spans);
  for (const personal of ['0912345678', 'someone', 'abc123', 'nguyen-van-a']) {
    assert.ok(!everything.includes(personal), `${personal} is in a span`);
  }
  collector.stop();
  bff.stop();
});
