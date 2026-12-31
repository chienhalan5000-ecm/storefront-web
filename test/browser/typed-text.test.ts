// What people type is shown as they typed it. The Content-Security-Policy lets inline scripts run, so escaping is the only
// thing that stops one (ADR 0030).
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { type Browser, chromium } from 'playwright-core';
import { products } from '../../src/app/thiet-ke/catalogue.ts';
import { Storefront } from '../support.ts';
import { desktop, visit } from './visit.ts';

const typed = products.find(({ name }) => name.includes('<script>'))!;

let storefront: Storefront;
let browser: Browser;
before(async () => {
  storefront = await Storefront.start();
  browser = await chromium.launch();
});
after(async () => {
  await browser.close();
  await storefront.stop();
});

test('a script typed into the name or the description of a product is text on every page that shows it', async () => {
  assert.ok(typed.description.some((paragraph) => paragraph.includes('<script>')));
  const { context, page, problems } = await visit(browser, desktop);
  const nothingRan = async () => {
    assert.equal(await page.evaluate(() => 'injected' in window), false, page.url());
    assert.equal(await page.locator('img[src=x]').count(), 0, page.url());
  };

  await page.goto(`${storefront.url}/thiet-ke/san-pham/${typed.id}`);
  assert.equal(await page.locator('h1').textContent(), typed.name);
  assert.ok((await page.title()).startsWith(typed.name));
  assert.deepEqual(
    await page.getByRole('region', { name: 'Mô tả sản phẩm' }).locator('p').allTextContents(),
    typed.description,
  );
  await nothingRan();

  // The browser itself writes the name into the cart.
  for (const { values } of typed.groups) {
    await page.getByRole('button', { name: values[0]!, exact: true }).click();
  }
  await page.getByRole('button', { name: 'Thêm vào giỏ' }).click();
  await page.getByText('Đã thêm 1 sản phẩm vào giỏ hàng').waitFor();
  await page.goto(`${storefront.url}/thiet-ke/gio-hang`);
  await page.getByRole('link', { name: typed.name, exact: true }).waitFor();
  await nothingRan();

  await page.goto(`${storefront.url}/thiet-ke/dat-hang`);
  await page.getByRole('main').getByText(typed.name, { exact: true }).waitFor();
  await nothingRan();

  await page.goto(`${storefront.url}/thiet-ke/tim-kiem?q=script`);
  assert.equal(await page.locator(`#sp-${typed.id} h2`).textContent(), typed.name);
  await nothingRan();
  assert.deepEqual(problems, []);
  await context.close();
});
