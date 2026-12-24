import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { StubBff, Storefront } from './support.ts';

let bff: StubBff;
let storefront: Storefront;
let html: string;
before(async () => {
  bff = await StubBff.start();
  storefront = await Storefront.start({ BFF_URL: bff.url });
  html = await (await fetch(storefront.url)).text();
});
after(async () => {
  await storefront.stop();
  bff.stop();
});

test('nothing the browser gets names the bff, the settings or other server code', () => {
  const files = readdirSync('.next/static', { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
  assert.ok(files.length > 0);
  const sent = [html, ...files.map(({ parentPath, name }) => readFileSync(join(parentPath, name), 'utf8'))];
  for (const secret of ['BFF_URL', 'BffError', '//bff', new URL(bff.url).host, 'OTEL_', 'opentelemetry', 'APP_ENV']) {
    assert.ok(!sent.some((text) => text.includes(secret)), `${secret} is sent to the browser`);
  }
});

test('the JavaScript of the home page stays within its budget', async () => {
  const urls = [...new Set(html.match(/\/_next\/static\/[^"\\]+\.js/g))];
  assert.ok(urls.length > 0);
  let bytes = 0;
  for (const url of urls) {
    // Old browsers only: every browser that knows modules skips it.
    if (new RegExp(`<script[^>]*src="${url}"[^>]*noModule`, 'i').test(html)) continue;
    bytes += gzipSync(await (await fetch(storefront.url + url)).bytes()).length;
  }
  console.log(`${urls.length} files, ${bytes} bytes with gzip`);
  assert.ok(bytes < 180_000, `${bytes} bytes`);
});
