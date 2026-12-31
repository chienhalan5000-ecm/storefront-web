// The way back from a product, which the browser finds: the page itself is built in advance and the same for everyone.
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { type Browser, chromium } from 'playwright-core';
import { Storefront } from '../support.ts';
import { desktop, phone, visit } from './visit.ts';

const SEARCH = '/thiet-ke/tim-kiem';
const PRODUCT = '/thiet-ke/san-pham/1001';

let storefront: Storefront;
let browser: Browser;
let other: Server; // another web site, which sends its whole address along and copies the path of our search
before(async () => {
  storefront = await Storefront.start();
  browser = await chromium.launch();
  other = createServer((_request, response) => {
    response.setHeader('content-type', 'text/html').setHeader('referrer-policy', 'unsafe-url');
    response.end(`<a href="${storefront.url}${PRODUCT}">product</a>`);
  }).listen(0, '127.0.0.1');
});
after(async () => {
  await browser.close();
  await storefront.stop();
  other.close();
});

test('someone from another web site gets the empty search', async () => {
  const { context, page, problems } = await visit(browser, phone);
  await page.goto(`http://127.0.0.1:${(other.address() as AddressInfo).port}${SEARCH}?q=x`);
  await page.getByRole('link').click();
  await page.waitForURL(`**${PRODUCT}`);
  await page.getByRole('link', { name: 'Giỏ hàng, 6 sản phẩm' }).waitFor();
  assert.match(await page.evaluate(() => document.referrer), /\/thiet-ke\/tim-kiem\?q=x$/);
  await page.getByRole('button', { name: 'Thêm vào giỏ' }).click(); // it answers, so the scripts have run
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('link', { name: 'Quay lại kết quả' }).getAttribute('href'), SEARCH);
  assert.deepEqual(problems, []);
  await context.close();
});

test('the breadcrumbs of a desktop lead to the results the buyer came from', async () => {
  const { context, page, problems } = await visit(browser, desktop);
  await page.goto(`${storefront.url}${SEARCH}?q=ao+thun&sort=newest`);
  const card = page.locator('main li[id^=sp-]').first();
  const id = await card.getAttribute('id');
  await card.getByRole('link').click();
  await page.waitForURL(/\/san-pham\/\d+$/);
  await page.getByRole('navigation', { name: 'Đường dẫn' }).getByRole('link', { name: 'Tìm kiếm' }).click();
  await page.waitForURL(`**${SEARCH}?q=ao+thun&sort=newest#${id}`);
  assert.deepEqual(problems, []);
  await context.close();
});
