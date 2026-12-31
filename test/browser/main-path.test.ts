import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { AxeBuilder } from '@axe-core/playwright';
import { type Browser, chromium } from 'playwright-core';
import { StubBff, Storefront } from '../support.ts';

let bff: StubBff;
let storefront: Storefront;
let browser: Browser;
before(async () => {
  bff = await StubBff.start();
  storefront = await Storefront.start({ BFF_URL: bff.url });
  browser = await chromium.launch();
});
after(async () => {
  await browser.close();
  await storefront.stop();
  bff.stop();
});

const screens = {
  phone: { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1280, height: 800 } },
};

for (const [name, screen] of Object.entries(screens)) {
  test(`a buyer opens the shop on a ${name}, loses it, and tries again`, async () => {
    const context = await browser.newContext(screen);
    const page = await context.newPage();
    const problems: string[] = [];
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) problems.push(message.text()); // refused by the CSP, for example
    });
    page.on('pageerror', (error) => problems.push(error.message));

    const checkPage = async () => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      assert.deepEqual(
        violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)]),
        [],
      );
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(width <= screen.viewport.width, `the page is ${width} pixels wide`);
    };

    await page.goto(storefront.url);
    await page.getByText('Sàn đang hoạt động').waitFor();
    await checkPage();

    const working = bff.answer;
    bff.answer = (_request, response) => response.writeHead(503).end();
    await page.reload();
    await page.getByText('Sàn tạm thời chưa sẵn sàng').waitFor();
    await checkPage();

    bff.answer = working;
    await page.getByRole('link', { name: 'Thử lại' }).click();
    await page.getByText('Sàn đang hoạt động').waitFor();

    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Đi tới nội dung chính');
    await page.keyboard.press('Enter');
    await page.waitForURL(/#noi-dung$/); // a busy browser changes the address some time after the key

    assert.deepEqual(problems, []);
    await context.close();
  });
}
