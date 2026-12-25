// The design preview in Chromium: a buyer searches, filters, opens a product, chooses a variant and adds it to the cart.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { AxeBuilder } from '@axe-core/playwright';
import { type Browser, type BrowserContextOptions, chromium, type Page } from 'playwright-core';
import { products } from '../../src/app/thiet-ke/catalogue.ts';
import { Storefront } from '../support.ts';

const SEARCH = '/thiet-ke/tim-kiem';
// Colour and size, and the first colour is sold out in one size.
const product = products.find(({ groups, variants }) => {
  const sizes = groups[1]?.values.length ?? 0;
  return variants[1]!.stock > 1 && variants.slice(0, sizes).some(({ stock }) => stock === 0);
})!;
const [colours, sizes] = product.groups.map(({ values }) => values) as [string[], string[]];
const soldOut = sizes[product.variants.findIndex(({ stock }) => stock === 0)]!;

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
const desktop: BrowserContextOptions = { viewport: { width: 1280, height: 800 } };

/** A page that remembers every complaint of the browser. The Content-Security-Policy is the real one of the server. */
async function visit(options: BrowserContextOptions) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const problems: string[] = [];
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  await page.exposeFunction('violated', (text: string) => problems.push(text));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      (window as unknown as { violated: (text: string) => void }).violated(`CSP: ${event.violatedDirective}`);
    });
  });
  return { context, page, problems };
}

async function checkPage(page: Page, width: number) {
  await page.waitForTimeout(300); // a sheet that is still moving is half transparent
  const { violations } = await new AxeBuilder({ page }).analyze();
  assert.deepEqual(
    violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)]),
    [],
  );
  assert.equal(await page.locator('style').count(), 0, 'an inline style sheet');
  const found = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(found <= width, `the page is ${found} pixels wide`);
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('a, button, summary, label, input:not([type=checkbox], [type=hidden])')]
      .filter((element) => element.checkVisibility() && !element.matches('.sr-only, .not-focus\\:sr-only'))
      .filter((element) => element.getBoundingClientRect().height < 43.9)
      .map((element) => element.outerHTML.slice(0, 120)),
  );
  assert.deepEqual(small, [], 'lower than 44 pixels');
}

test('a buyer on a phone filters the results and opens a product', async () => {
  const { context, page, problems } = await visit(phone);
  await page.goto(`${storefront.url}${SEARCH}`);
  await checkPage(page, 390);

  await page.getByRole('searchbox').fill('ao thun');
  await page.keyboard.press('Enter');
  await page.waitForURL(/q=ao\+thun/);
  const count = await page.locator('main li[id^=sp-]').count();
  assert.ok(count > 0);

  const trigger = page.getByRole('button', { name: /^Lọc/ });
  await trigger.click();
  const sheet = page.getByRole('dialog', { name: 'Bộ lọc' });
  await sheet.getByLabel('Thời trang nam').check();
  await sheet.getByText(/^100.000.*200.000/).click();
  assert.equal(await sheet.getByLabel('Giá đến').inputValue(), '200.000');
  await checkPage(page, 390);
  await sheet.getByLabel('Giá từ').press('Enter');
  await page.waitForURL(/q=ao\+thun&category=thoi-trang-nam&min=100.000&max=200.000$/);
  await page.getByRole('button', { name: /^Lọc 2/ }).waitFor();

  await page.getByRole('link', { name: /^Bỏ lọc.*Thời trang nam/ }).click();
  await page.getByRole('button', { name: /^Lọc 1/ }).waitFor();
  const card = page.locator('main li[id^=sp-]').first();
  const id = await card.getAttribute('id');
  await card.getByRole('link').click();
  await page.waitForURL(/\/san-pham\/\d+$/);
  await page.getByRole('link', { name: 'Quay lại kết quả' }).click();
  await page.waitForURL(new RegExp(`q=ao\\+thun&min=100000&max=200000#${id}$`));

  await page.goto(`${storefront.url}${SEARCH}?q=xe+tang&max=100000`);
  await page.getByText('Không tìm thấy sản phẩm nào').waitFor();
  await checkPage(page, 390);
  assert.deepEqual(problems, []);
  await context.close();
});

for (const [name, options] of Object.entries({ phone, desktop })) {
  test(`a buyer on a ${name} chooses a variant and adds it to the cart`, async () => {
    const { context, page, problems } = await visit(options);
    const { width } = options.viewport!;
    await page.goto(`${storefront.url}${SEARCH}`);
    await checkPage(page, width);
    await page.goto(`${storefront.url}/thiet-ke/san-pham/${product.id}`);
    await checkPage(page, width);
    await page.getByRole('link', { name: 'Giỏ hàng, 6 sản phẩm' }).waitFor();

    // A phone chooses in the sheet, a desktop on the page itself (ECM-49).
    const inPage = name === 'desktop';
    let opener = page.getByRole('button', { name: 'Thêm vào giỏ' });
    if (!inPage) await opener.click();
    let sheet = inPage ? page.getByRole('main') : page.getByRole('dialog');
    const confirm = sheet.getByRole('button', { name: 'Thêm vào giỏ' });
    await confirm.click();
    await sheet.getByRole('alert').getByText('Bạn chưa chọn Màu và Size').waitFor();
    assert.match((await page.evaluate(() => document.activeElement?.textContent)) ?? '', new RegExp(colours[0]!));
    await checkPage(page, width);

    await sheet.getByRole('button', { name: colours[0]!, exact: true }).click();
    await confirm.click();
    await sheet.getByRole('alert').getByText('Bạn chưa chọn Size').waitFor();
    assert.ok(await sheet.getByRole('button', { name: `${soldOut} (hết hàng)`, exact: true }).isDisabled());
    await sheet.getByRole('button', { name: sizes[1]!, exact: true }).click();
    await sheet.getByText(`Kho: ${product.variants[1]!.stock}`).waitFor();
    await sheet.getByRole('button', { name: 'Thêm một' }).click();
    await page.mouse.wheel(0, 300);
    await checkPage(page, width);
    await confirm.click();

    await page.getByRole('dialog').waitFor({ state: 'detached' });
    await page.getByText('Đã thêm 2 sản phẩm vào giỏ hàng').waitFor();
    await page.getByRole('link', { name: 'Giỏ hàng, 8 sản phẩm' }).waitFor();
    if (inPage) await page.getByText(`Đã chọn: ${colours[0]}, ${sizes[1]}`).waitFor();
    else await page.getByRole('button', { name: `Đã chọn ${colours[0]}, ${sizes[1]}` }).waitFor();
    await checkPage(page, width);

    // Only with the keyboard: open, stay inside, close, and be back where it started. A desktop has this sheet in the cart.
    if (inPage) {
      await page.goto(`${storefront.url}/thiet-ke/gio-hang`);
      opener = page.getByRole('button', { name: /đổi phân loại/ }).first();
      sheet = page.getByRole('dialog');
    }
    await opener.focus();
    await page.keyboard.press('Enter');
    await sheet.waitFor();
    for (let presses = 0; presses < 20; presses++) {
      await page.keyboard.press('Tab');
      assert.ok(await sheet.evaluate((element) => element.parentElement!.contains(document.activeElement)));
    }
    await page.keyboard.press('Escape');
    await sheet.waitFor({ state: 'detached' });
    assert.ok(await opener.evaluate((element) => element === document.activeElement));

    assert.deepEqual(problems, []);
    await context.close();
  });
}

test('without JavaScript the filter works, and a product can be read', async () => {
  const { context, page } = await visit({ ...phone, javaScriptEnabled: false });
  await page.goto(`${storefront.url}${SEARCH}?q=ao`);
  await page.getByRole('button', { name: /^Lọc/ }).click();
  const form = page.getByRole('complementary', { name: 'Bộ lọc' });
  await form.getByLabel('Thời trang nam').check();
  await form.getByLabel('Giá đến').fill('150000');
  await form.getByRole('button', { name: 'Áp dụng' }).click();
  await page.waitForURL(/category=thoi-trang-nam&min=&max=150000/);
  assert.ok((await page.locator('main li[id^=sp-]').count()) > 0);

  await page.locator('main li[id^=sp-] a').first().click();
  await page.getByText('Xem thêm').click();
  await page.getByText('Thu gọn').waitFor();
  await context.close();
});
