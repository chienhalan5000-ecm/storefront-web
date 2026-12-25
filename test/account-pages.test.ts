// Logging in and registering, as the server sends them: without JavaScript.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Storefront } from './support.ts';

const pages = ['/thiet-ke/dang-nhap', '/thiet-ke/dang-ky'];

let storefront: Storefront;
before(async () => {
  storefront = await Storefront.start();
});
after(() => storefront.stop());

async function open(path: string) {
  const response = await fetch(storefront.url + path);
  assert.equal(response.status, 200, path);
  return response.text();
}

test('the forms do not exist in production', async () => {
  const production = await Storefront.start({ APP_ENV: 'production' });
  for (const path of pages) {
    await open(path);
    const response = await fetch(production.url + path);
    assert.equal(response.status, 404, path);
    assert.doesNotMatch(await response.text(), /type="(tel|password)"/, path);
  }
  await production.stop();
});

test('a form without JavaScript has nothing it could send', async () => {
  for (const path of pages) {
    const html = await open(path);
    const fields = html.match(/<input[^>]*>/g) ?? [];
    assert.ok(fields.length > 0, path);
    for (const field of fields) assert.doesNotMatch(field, / name=/, path);
    assert.doesNotMatch(html, /<form[^>]*(action|method)=/, path);
    // A disabled button to submit also stops the Enter key.
    const buttons = html.match(/<button[^>]*type="submit"[^>]*>/g) ?? [];
    assert.equal(buttons.length, 1, path);
    assert.match(buttons[0], / disabled=/, path);
    assert.match(html, /<noscript>.*JavaScript.*<\/noscript>/s, path);
  }
});

test('the pages have no inline style, one heading and a main part', async () => {
  for (const path of pages) {
    const html = await open(path);
    assert.doesNotMatch(html, /<[^>]+ style=|<style/, path);
    assert.equal(html.match(/<h1/g)?.length, 1, path);
    assert.match(html, /<main id="noi-dung"/, path);
  }
});

test('a foreign address in `next` does not reach the page as a way to go', async () => {
  for (const path of pages) {
    for (const next of ['//evil.test', '/\\evil.test', 'https://evil.test/thiet-ke/']) {
      const html = await open(`${path}?next=${encodeURIComponent(next)}`);
      assert.doesNotMatch(html, /href="[^"]*evil\.test/, next);
    }
    const html = await open(`${path}?next=${encodeURIComponent('/thiet-ke/gio-hang')}`);
    const other = pages.find((page) => page !== path)!;
    assert.ok(html.includes(`href="${other}?next=%2Fthiet-ke%2Fgio-hang"`), path);
  }
});
