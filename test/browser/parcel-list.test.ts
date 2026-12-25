// The orders of a buyer in Chromium: the tabs, and an empty list.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { type Browser, chromium } from 'playwright-core';
import { inTab, parcels } from '../../src/app/thiet-ke/don-mua/orders.ts';
import { Storefront } from '../support.ts';
import { checkPage, desktop, phone, visit } from './visit.ts';

const LIST = '/thiet-ke/don-mua';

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

for (const [name, options] of Object.entries({ phone, desktop })) {
  test(`a buyer on a ${name} looks through the tabs`, async () => {
    const { context, page, problems } = await visit(browser, options);
    await page.goto(storefront.url + LIST);
    const cards = page.locator('main li[id^=kien-]');
    assert.equal(await cards.count(), parcels.length);
    await checkPage(page);

    const tabs = page.getByRole('navigation', { name: 'Trạng thái đơn' });
    for (const [label, tab] of [
      ['Chờ lấy hàng', 'waiting'],
      ['Đang giao', 'shipping'],
      ['Đã giao', 'delivered'],
      ['Đã huỷ', 'cancelled'],
    ] as const) {
      await tabs.getByRole('link', { name: label }).click();
      await page.waitForURL(`${storefront.url}${LIST}?tab=${tab}`);
      assert.equal(await cards.count(), inTab(parcels, tab).length);
      // Also the last tab is on the screen when its page opens.
      const current = tabs.locator('[aria-current=page]');
      await page.waitForFunction(
        (element) => {
          const { left, right } = element.getBoundingClientRect();
          return left >= 0 && right <= innerWidth;
        },
        await current.elementHandle(),
      );
      assert.match((await current.textContent())!, new RegExp(label));
      await checkPage(page);
    }

    await page.goto(`${storefront.url}${LIST}?state=empty`);
    await page.getByRole('heading', { name: 'Chưa có đơn' }).waitFor();
    await checkPage(page);
    assert.deepEqual(problems, []);
    await context.close();
  });
}
