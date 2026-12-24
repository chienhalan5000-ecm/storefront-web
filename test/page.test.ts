import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { NOTHING_LISTENS, StubBff, Storefront } from './support.ts';

const OPEN = 'Sàn đang hoạt động';
const CLOSED = 'Sàn tạm thời chưa sẵn sàng';

let bff: StubBff;
let storefront: Storefront;
before(async () => {
  bff = await StubBff.start();
  storefront = await Storefront.start({ BFF_URL: bff.url });
});
after(async () => {
  await storefront.stop();
  bff.stop();
});

async function open(url: string) {
  const start = performance.now();
  const response = await fetch(url);
  return { status: response.status, html: await response.text(), ms: performance.now() - start };
}

test('the page is Vietnamese and says that the shop is available', async () => {
  const { status, html } = await open(storefront.url);
  assert.equal(status, 200);
  assert.match(html, /<html lang="vi"/);
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.ok(html.includes(OPEN));
  assert.ok(!html.includes(CLOSED));
  assert.equal(bff.requests[0]?.url, '/healthz');
});

test('the page still renders, with a clear message, when the bff refuses connections', async () => {
  const lonely = await Storefront.start({ BFF_URL: NOTHING_LISTENS });
  const { status, html } = await open(lonely.url);
  assert.equal(status, 200);
  assert.ok(html.includes(CLOSED));
  assert.ok(!html.includes(OPEN));

  const line = lonely.logs.find(({ level }) => level === 'WARN');
  assert.equal(line?.error?.name, 'BffError');
  assert.match(JSON.stringify(line), /ECONNREFUSED/);
  assert.match(line?.trace_id ?? '', /^[0-9a-f]{32}$/);
  await lonely.stop();
});

test('the page renders within 3 seconds when the bff never answers', async (t) => {
  t.mock.property(bff, 'answer', () => {});
  const { status, html, ms } = await open(storefront.url);
  assert.equal(status, 200);
  assert.ok(html.includes(CLOSED));
  assert.ok(ms < 3000, `${ms} ms`);
});

test('the page renders within 3 seconds when the bff starts an answer and stops in the middle', async (t) => {
  t.mock.property(bff, 'answer', ((_request, response) => {
    response.writeHead(200, { 'content-length': 10 });
    response.write('o');
  }) satisfies StubBff['answer']);
  const { status, html, ms } = await open(storefront.url);
  assert.equal(status, 200);
  assert.ok(html.includes(CLOSED));
  assert.ok(ms < 3000, `${ms} ms`);
});

test('an error or a redirect of the bff counts as not available, and its text stays on the server', async (t) => {
  for (const code of [500, 503, 302]) {
    t.mock.property(bff, 'answer', ((_request, response) => {
      response.writeHead(code, { location: '/elsewhere' }).end('secret-stack-trace');
    }) satisfies StubBff['answer']);
    const { status, html } = await open(storefront.url);
    assert.equal(status, 200);
    assert.ok(html.includes(CLOSED), `bff answered ${code}`);
    assert.ok(!html.includes('secret-stack-trace'));
    t.mock.restoreAll();
  }
});

test('an unknown address gets a Vietnamese 404', async () => {
  const { status, html } = await open(`${storefront.url}/khong-co-trang-nay`);
  assert.equal(status, 404);
  assert.match(html, /<html lang="vi"/);
  assert.ok(html.includes('Không tìm thấy trang'));
});
