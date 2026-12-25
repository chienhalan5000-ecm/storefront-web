// Cart, checkout and order placed in Chromium (ECM-39 to ECM-41), on a phone: from the product to the placed order.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { AxeBuilder } from '@axe-core/playwright';
import { type Browser, type BrowserContextOptions, chromium, type Page } from 'playwright-core';
import { Storefront } from '../support.ts';

const CART = '/thiet-ke/gio-hang';
const CHECKOUT = '/thiet-ke/dat-hang';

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

const phone: BrowserContextOptions = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const narrow: BrowserContextOptions = { ...phone, viewport: { width: 360, height: 640 } };
const desktop: BrowserContextOptions = { viewport: { width: 1280, height: 800 } };

/** Remembers every complaint of the browser, everything it asks for, and each order that is written down. */
async function visit(options: BrowserContextOptions) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const problems: string[] = [];
  const requests: string[] = [];
  const orders: string[] = [];
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('request', (request) => requests.push(`${request.method()} ${request.url()} ${request.postData() ?? ''}`));
  await page.exposeFunction('violated', (text: string) => problems.push(text));
  await page.exposeFunction('ordered', (text: string) => orders.push(text));
  await page.addInitScript(() => {
    const report = window as unknown as Record<'violated' | 'ordered', (text: string) => void>;
    document.addEventListener('securitypolicyviolation', (event) => report.violated(`CSP: ${event.violatedDirective}`));
    type Write = (this: Storage, key: string, value: string) => void;
    const write = Object.getOwnPropertyDescriptor(Storage.prototype, 'setItem')!.value as Write;
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
      if (key === 'ecm-preview-order') report.ordered(value);
      write.call(this, key, value);
    };
  });
  return { context, page, problems, requests, orders };
}

async function checkPage(page: Page) {
  await page.waitForTimeout(300); // a sheet that is still moving is half transparent
  const { violations } = await new AxeBuilder({ page }).analyze();
  assert.deepEqual(
    violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)]),
    [],
  );
  assert.equal(await page.locator('style').count(), 0, 'an inline style sheet');
  const { width } = page.viewportSize()!;
  const found = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(found <= width, `the page is ${found} pixels wide`);
  const small = await page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        'a, button, summary, label:has(input), select, input:not([type=checkbox], [type=radio])',
      ),
    ]
      .filter((element) => element.checkVisibility() && !element.matches('.not-focus\\:sr-only'))
      .filter((element) => element.getBoundingClientRect().height < 43.9)
      .map((element) => element.outerHTML.slice(0, 120)),
  );
  assert.deepEqual(small, [], 'lower than 44 pixels');
}

const total = (page: Page) => page.getByRole('region', { name: 'Tóm tắt giỏ hàng' });

test('from the product through the cart to the placed order', async () => {
  const { context, page, problems, orders } = await visit(phone);
  await page.goto(`${storefront.url}/thiet-ke/san-pham/2003`);
  await page.getByRole('button', { name: 'Thêm vào giỏ' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Thêm vào giỏ' }).click();
  await page.getByRole('link', { name: 'Giỏ hàng, 7 sản phẩm' }).click();
  await page.waitForURL(`**${CART}`);
  await total(page).getByText('1.100.000').waitFor();
  await checkPage(page);

  await page.getByRole('group', { name: 'Số lượng Bình gốm men lam' }).getByRole('button', { name: 'Bớt một' }).click();
  await total(page).getByText('800.000').waitFor();
  await page.getByRole('link', { name: 'Mua hàng (4)' }).click();
  await page.waitForURL(`**${CHECKOUT}`);
  await page.getByText('775.000').first().waitFor();
  await checkPage(page);

  // Two taps in the same moment, and one more while the order is on its way.
  await page.getByRole('button', { name: 'Đặt hàng', exact: true }).evaluate((button: HTMLElement) => {
    button.click();
    button.click();
  });
  await page.getByRole('button', { name: 'Đang đặt hàng…' }).click({ force: true }); // it says that it is disabled
  await page.waitForURL(`**${CHECKOUT}/thanh-cong`);
  await page.getByText('ECM2612250001', { exact: true }).waitFor();
  await page.waitForTimeout(1200); // a second order would come now
  assert.equal(orders.length, 1);
  assert.equal((JSON.parse(orders[0]!) as { total: number }).total, 775_000);
  await checkPage(page);

  // What was ordered is out of the cart, and "Back" does not lead to checkout.
  await page.getByRole('link', { name: 'Giỏ hàng, 2 sản phẩm' }).waitFor();
  await page.goBack();
  await page.waitForURL(`**${CART}`);
  await page.getByRole('button', { name: 'Mua hàng (0)' }).waitFor();
  assert.deepEqual(problems, []);
  await context.close();
});

test('"Mua ngay" leads straight to checkout with this item alone', async () => {
  const { context, page, problems } = await visit(phone);
  await page.goto(`${storefront.url}/thiet-ke/san-pham/2001`);
  await page.getByRole('button', { name: 'Mua ngay' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: 'Đen', exact: true }).click();
  await sheet.getByRole('button', { name: 'L', exact: true }).click();
  await sheet.getByRole('button', { name: 'Mua ngay' }).click();
  await page.waitForURL(`**${CHECKOUT}`);
  await page.getByText('Đen, L').waitFor();
  await page.getByText('Kiện 1/1').waitFor();
  await page.getByRole('button', { name: 'Đặt hàng', exact: true }).click();
  await page.waitForURL(`**/thanh-cong`);
  // 150.000 is below the least amount of the voucher.
  await page.getByText('ECM2612250002', { exact: true }).waitFor();
  assert.equal(await page.getByText('180.000').count(), 2);
  assert.deepEqual(problems, []);
  await context.close();
});

test('the cart: choose, change the variant, delete, undo and empty it', async () => {
  const { context, page, problems } = await visit(phone);
  await page.goto(`${storefront.url}${CART}`);
  await checkPage(page);

  const all = page.getByLabel('Tất cả sản phẩm trong giỏ');
  assert.ok(await all.evaluate((input: HTMLInputElement) => input.indeterminate));
  await page.getByLabel('Chọn cả shop Nhà May An Nhiên').click();
  await total(page).getByText('300.000').waitFor();
  await page.getByLabel('Chọn Bình gốm men lam').click();
  assert.ok(await page.getByRole('button', { name: 'Mua hàng (0)' }).isDisabled());
  await all.click();
  await page.getByRole('link', { name: 'Mua hàng (5)' }).waitFor();
  const soldOut = page.locator('main li', { hasText: 'Hết hàng' });
  assert.ok(await soldOut.getByRole('checkbox').isDisabled());
  assert.equal(await soldOut.getByRole('checkbox').isChecked(), false);

  // The sold-out item becomes one that can be bought.
  await soldOut.getByRole('button', { name: /đổi phân loại/ }).click();
  const sheet = page.getByRole('dialog');
  await sheet.waitFor();
  await checkPage(page);
  for (const group of await sheet.locator('fieldset:has(legend)').all())
    await group.locator('button:enabled').first().click();
  await sheet.getByRole('button', { name: 'Xác nhận' }).click();
  await sheet.waitFor({ state: 'detached' });
  await page.getByRole('link', { name: 'Mua hàng (6)' }).waitFor();
  assert.equal(await soldOut.count(), 0);

  await page.getByRole('button', { name: 'Xoá Quần vải ống đứng' }).click();
  await page.getByRole('link', { name: 'Mua hàng (5)' }).waitFor();
  await page.getByText('Đã xoá Quần vải ống đứng').waitFor();
  await checkPage(page);
  await page.keyboard.press('Enter'); // the keyboard is on "Hoàn tác"
  await page.getByRole('link', { name: 'Mua hàng (6)' }).waitFor();
  await page.reload();
  await page.getByRole('link', { name: 'Mua hàng (6)' }).waitFor();

  for (let left = await page.locator('main li').count(); left > 0; left--) {
    await page.getByRole('button', { name: /^Xoá / }).first().click();
  }
  await page.getByText('Giỏ hàng đang trống').waitFor();
  await checkPage(page);
  await page.goto(`${storefront.url}${CHECKOUT}`);
  await page.getByText('Chưa có món nào để đặt').waitFor();
  await checkPage(page);
  assert.deepEqual(problems, []);
  await context.close();
});

test('checkout: another voucher, another address, and a new one that stays on the page', async () => {
  const { context, page, problems, requests } = await visit(phone);
  await page.goto(`${storefront.url}${CHECKOUT}`);
  const sheet = page.getByRole('dialog');
  await page.getByRole('button', { name: /^Voucher sàn/ }).click();
  await sheet.waitFor();
  await checkPage(page);
  assert.ok(await sheet.getByRole('button', { name: /Mua thêm 700.000/ }).isDisabled());
  await sheet.getByRole('button', { name: 'Không dùng voucher' }).click();
  await page.getByText('855.000').first().waitFor();

  const opener = page.getByRole('button', { name: /Trần Minh Anh/ });
  await opener.click();
  await sheet.waitFor();
  await checkPage(page);
  await sheet.getByRole('button', { name: /Hồ Chí Minh/ }).click();
  await sheet.waitFor({ state: 'detached' });
  await page.getByRole('button', { name: /Bến Thành/ }).click();
  await sheet.getByRole('button', { name: 'Thêm địa chỉ mới' }).click();
  await sheet.getByRole('button', { name: 'Lưu và dùng địa chỉ này' }).click();
  await sheet.getByText('Bạn chưa nhập họ và tên').waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'dc-name');
  await checkPage(page);

  await sheet.getByLabel('Họ và tên').fill('Lê Bí Mật');
  await sheet.getByLabel('Số điện thoại').fill('0900000789');
  await sheet.getByLabel('Tỉnh, thành phố').selectOption('Huế');
  await sheet.getByLabel('Phường, xã').selectOption('Phường Thuận Hóa');
  await sheet.getByLabel('Số nhà, tên đường').fill('1 Ngõ Kín');
  const asked = requests.length;
  await sheet.getByLabel('Số nhà, tên đường').press('Enter');
  await sheet.waitFor({ state: 'detached' });
  await page.getByRole('button', { name: /Lê Bí Mật.*0900 000 789.*1 Ngõ Kín, Phường Thuận Hóa, Huế/ }).waitFor();
  await page.getByText('860.000').first().waitFor(); // both shops are in another province now
  await page.waitForTimeout(300);
  assert.deepEqual(requests.slice(asked), []);
  const kept = await page.evaluate(() =>
    JSON.stringify([Object.entries(sessionStorage), Object.entries(localStorage), document.cookie, location.href]),
  );
  for (const text of [kept, ...requests]) assert.doesNotMatch(decodeURIComponent(text), /Bí Mật|0900000789|Ngõ Kín/);
  assert.deepEqual(problems, []);
  await context.close();
});

test('each state of checkout keeps the order back until it is solved', async () => {
  const { context, page, problems, orders } = await visit(phone);
  const order = page.getByRole('button', { name: 'Đặt hàng', exact: true });

  await page.goto(`${storefront.url}${CHECKOUT}?state=no-address`);
  await checkPage(page);
  await order.click();
  await page.getByRole('dialog', { name: 'Địa chỉ mới' }).waitFor();
  await checkPage(page);

  await page.goto(`${storefront.url}${CHECKOUT}?state=cod-limit`);
  assert.ok(await order.isDisabled());
  assert.ok(await page.getByRole('radio', { name: /COD/ }).isDisabled());
  await checkPage(page);

  await page.goto(`${storefront.url}${CHECKOUT}?state=sold-out`);
  await checkPage(page);
  assert.ok(await order.isDisabled());
  await page.getByRole('button', { name: 'Bỏ món đã hết' }).click();
  await page.getByText('Kiện 1/1').waitFor();
  assert.ok(await order.isEnabled());

  await page.goto(`${storefront.url}${CHECKOUT}?state=price-changed`);
  await checkPage(page);
  assert.ok(await order.isDisabled());
  assert.deepEqual(orders, []);
  await page.getByRole('button', { name: 'Đồng ý giá mới' }).click();
  await order.click();
  await page.waitForURL('**/thanh-cong');
  await page.getByText('795.000').waitFor();
  assert.equal(orders.length, 1);
  assert.deepEqual(problems, []);
  await context.close();
});

for (const [name, options] of Object.entries({ 'a narrow phone': narrow, 'a desktop': desktop })) {
  test(`the three pages fit on ${name}`, async () => {
    const { context, page, problems } = await visit(options);
    for (const path of [CART, CHECKOUT, `${CHECKOUT}?state=sold-out`, `${CHECKOUT}/thanh-cong`]) {
      await page.goto(storefront.url + path);
      await checkPage(page);
    }
    assert.deepEqual(problems, []);
    await context.close();
  });
}

test('only with the keyboard: choose, order', async () => {
  const { context, page, problems } = await visit(desktop);
  await page.goto(`${storefront.url}${CART}`);
  await page.getByLabel('Chọn Quần vải ống đứng').focus();
  await page.keyboard.press('Space');
  const buy = page.getByRole('link', { name: 'Mua hàng (3)' });
  for (let presses = 0; presses < 60 && !(await buy.evaluate((link) => link === document.activeElement)); presses++) {
    await page.keyboard.press('Tab');
  }
  await page.keyboard.press('Enter');
  await page.waitForURL(`**${CHECKOUT}`);
  const opener = page.getByRole('button', { name: /Trần Minh Anh/ });
  await opener.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'detached' });
  assert.ok(await opener.evaluate((button) => button === document.activeElement));
  await page.getByRole('button', { name: 'Đặt hàng', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/thanh-cong');
  assert.deepEqual(problems, []);
  await context.close();
});
