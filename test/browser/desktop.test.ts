// The desktop layout of the buyer pages in Chromium (ECM-49), from 1024 px on.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { type Browser, chromium, type Page } from 'playwright-core';
import { products } from '../../src/app/thiet-ke/catalogue.ts';
import { priceOf, soldOut } from '../../src/app/thiet-ke/gio-hang/cart.ts';
import { startCart } from '../../src/app/thiet-ke/gio-hang/start-cart.ts';
import { formatMoney } from '../../src/format.ts';
import { Storefront } from '../support.ts';
import { checkPage, desktop, visit } from './visit.ts';

const SEARCH = '/thiet-ke/tim-kiem';
const CART = '/thiet-ke/gio-hang';
const CHECKOUT = '/thiet-ke/dat-hang';
const ORDERS = '/thiet-ke/don-mua';
const EXAMPLE = `${ORDERS}/ECM2612250001-1`;
// Colour and size, and the first colour is sold out in one size.
const product = products.find(({ groups, variants }) => {
  const sizes = groups[1]?.values.length ?? 0;
  return variants[1]!.stock > 1 && variants.slice(0, sizes).some(({ stock }) => stock === 0);
})!;
const [colours, sizes] = product.groups.map(({ values }) => values) as [string[], string[]];
const missingSize = sizes[product.variants.findIndex(({ stock }) => stock === 0)]!;
const PRODUCT = `/thiet-ke/san-pham/${product.id}`;

const shopPages = [SEARCH, PRODUCT, CART, CHECKOUT, `${CHECKOUT}/thanh-cong`, ORDERS, EXAMPLE];
const formPages = ['/thiet-ke/dang-nhap', '/thiet-ke/dang-ky'];
const states = [
  `${SEARCH}?q=ao&category=thoi-trang-nam&max=200000`,
  `${SEARCH}?q=xe+tang`,
  '/thiet-ke/san-pham/1013', // no groups
  ...['no-address', 'price-changed', 'sold-out', 'cod-limit'].map((state) => `${CHECKOUT}?state=${state}`),
  `${ORDERS}?state=empty`,
];
const money = (amount: number) => formatMoney(amount, 'VND').replaceAll('\u00a0', ' ');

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

/** The accessible names of what the Tab key reaches, from `from` on. */
async function tabThrough(page: Page, count: number): Promise<string[]> {
  const names: string[] = [];
  for (let presses = 0; presses < count; presses++) {
    names.push(
      await page.evaluate(() => {
        const element = document.activeElement as HTMLElement;
        return element.getAttribute('aria-label') ?? element.innerText.replace(/\s+/g, ' ').trim();
      }),
    );
    await page.keyboard.press('Tab');
  }
  return names;
}

test('a variant is chosen on the page itself and added to the cart', async () => {
  const { context, page, problems } = await visit(browser, desktop);
  await page.goto(storefront.url + PRODUCT);
  const add = page.getByRole('button', { name: 'Thêm vào giỏ' });
  const colour = page.getByRole('group', { name: 'Màu' });
  const size = page.getByRole('group', { name: 'Size' });

  // Both groups are missing: said at the first one, and the keyboard is there.
  await add.click();
  assert.equal(await page.getByRole('dialog').count(), 0, 'no sheet');
  await colour.getByRole('alert').getByText('Bạn chưa chọn Màu và Size').waitFor();
  assert.ok(await colour.evaluate((group) => group.contains(document.activeElement)));
  await checkPage(page);

  await colour.getByRole('button', { name: colours[0]!, exact: true }).click();
  await page.getByRole('button', { name: 'Mua ngay' }).click();
  await size.getByRole('alert').getByText('Bạn chưa chọn Size').waitFor();
  assert.equal(new URL(page.url()).pathname, PRODUCT);
  assert.equal(await colour.getByRole('alert').count(), 0);

  const gone = size.getByRole('button', { name: `${missingSize} (hết hàng)`, exact: true });
  assert.ok(await gone.isDisabled());
  assert.match(await gone.evaluate((button) => getComputedStyle(button).textDecorationLine), /line-through/);

  await size.getByRole('button', { name: sizes[1]!, exact: true }).click();
  assert.equal(await page.getByRole('alert').getByText('Bạn chưa chọn').count(), 0);
  const { price, stock } = product.variants[1]!;
  await page.getByText(money(price), { exact: true }).waitFor();
  await page.getByText(`Kho: ${stock}`).waitFor();
  await page.getByRole('button', { name: 'Thêm một' }).click();
  await add.click();
  await page.getByText('Đã thêm 2 sản phẩm vào giỏ hàng').waitFor();
  await page.getByRole('link', { name: 'Giỏ hàng, 8 sản phẩm' }).waitFor();
  assert.equal(await page.getByRole('dialog').count(), 0, 'no sheet');
  await checkPage(page);

  await page.getByRole('button', { name: 'Mua ngay' }).click();
  await page.waitForURL(`**${CHECKOUT}`);
  await page.getByText(`${colours[0]}, ${sizes[1]}`).waitFor();
  await page.getByText('Kiện 1/1').waitFor();
  assert.deepEqual(problems, []);
  await context.close();
});

test('the cart has the unit price and the amount of each row under one heading row', async () => {
  const { context, page, problems } = await visit(browser, desktop);
  await page.goto(storefront.url + CART);
  const headings = page.locator('main div[aria-hidden=true]').filter({ hasText: 'Đơn giá' });
  assert.equal(await headings.count(), 1);
  for (const heading of ['Sản phẩm', 'Đơn giá', 'Số lượng', 'Số tiền']) {
    assert.ok(await headings.getByText(heading, { exact: true }).isVisible(), heading);
  }
  const row = (name: string) => page.locator('main li', { hasText: name });
  for (const line of startCart.filter((each) => !soldOut(each))) {
    await row(line.goods.name)
      .getByText(`Số tiền ${money(line.quantity * priceOf(line))}`)
      .waitFor();
  }
  const shirt = row('Áo thun cổ tròn');
  await shirt.getByRole('button', { name: 'Thêm một' }).click();
  await shirt.getByText('Số tiền 450.000 ₫').waitFor();
  await page.getByRole('region', { name: 'Tóm tắt giỏ hàng' }).getByText('950.000 ₫').waitFor();

  // Everything of a row is on one line: price, quantity, amount, delete.
  const middles = await shirt.evaluate((element) =>
    [...element.querySelectorAll('fieldset, button[aria-label^="Xoá"], [data-amount], [data-price]')].map((cell) => {
      const { top, height } = cell.getBoundingClientRect();
      return Math.round(top + height / 2);
    }),
  );
  assert.equal(middles.length, 4);
  assert.ok(Math.max(...middles) - Math.min(...middles) <= 2, String(middles));
  assert.deepEqual(problems, []);
  await context.close();
});

test('the header leads to the search, the orders, the log-in and the cart; breadcrumbs replace the arrow', async () => {
  const { context, page, problems } = await visit(browser, desktop);
  for (const path of shopPages) {
    await page.goto(storefront.url + path);
    const header = page.getByRole('banner');
    assert.equal(await header.getByRole('link', { name: 'Đơn mua' }).first().getAttribute('href'), ORDERS, path);
    const login = await header.getByRole('link', { name: 'Đăng nhập' }).getAttribute('href');
    const next = path === SEARCH ? null : path; // the search is where the log-in leads anyway
    assert.equal(new URL(login!, storefront.url).searchParams.get('next'), next, path);
    await header.getByRole('searchbox').waitFor();
    await header.getByRole('link', { name: 'Giỏ hàng, 6 sản phẩm' }).waitFor();
    assert.equal(await page.getByRole('link', { name: /^Quay lại|^Về trang tìm kiếm/ }).count(), 0, path);
    const crumbs = page.getByRole('navigation', { name: 'Đường dẫn' });
    assert.ok((await crumbs.getByRole('link').count()) > 0, path);
    assert.equal(await crumbs.locator('[aria-current=page]').count(), 1, path);
  }
  for (const path of formPages) {
    await page.goto(storefront.url + path);
    await page.getByRole('link', { name: 'ECM, về trang chủ' }).waitFor();
    assert.equal(await page.getByRole('searchbox').count(), 0, path);
    assert.equal(await page.getByRole('link', { name: /^Quay lại/ }).count(), 0, path);
  }
  assert.deepEqual(problems, []);
  await context.close();
});

test('no page is there twice: one heading, one main part, one cart, no id used again', async () => {
  const { context, page } = await visit(browser, desktop);
  for (const path of [...shopPages, ...formPages, ...states]) {
    await page.goto(storefront.url + path);
    const found = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('body [id]')].map(({ id }) => id);
      return {
        twice: ids.filter((id, index) => ids.indexOf(id) !== index),
        headings: document.querySelectorAll('h1').length,
        mains: document.querySelectorAll('main').length,
        carts: document.querySelectorAll('header a[aria-label^="Giỏ hàng"]').length,
      };
    });
    const carts = formPages.includes(path) ? 0 : 1;
    assert.deepEqual(found, { twice: [], headings: 1, mains: 1, carts }, path);
    assert.ok(await page.locator('h1').isVisible(), path);
  }
  await context.close();
});

test('the Tab key follows what the eye sees: product, cart, list of orders', async () => {
  const { context, page, problems } = await visit(browser, desktop);
  await page.goto(storefront.url + PRODUCT);
  await page.getByRole('button', { name: colours[0]!, exact: true }).focus();
  const choices = [...colours, ...sizes, 'Thêm một', 'Chat', 'Thêm vào giỏ', 'Mua ngay'];
  assert.deepEqual(await tabThrough(page, choices.length), choices);

  await page.goto(storefront.url + CART);
  await page.getByRole('link', { name: 'Áo thun cổ tròn' }).focus();
  assert.deepEqual(await tabThrough(page, 5), [
    'Áo thun cổ tròn',
    'Trắng, M, đổi phân loại của Áo thun cổ tròn',
    'Bớt một',
    'Thêm một',
    'Xoá Áo thun cổ tròn',
  ]);

  await page.goto(storefront.url + ORDERS);
  await page.getByRole('navigation', { name: 'Tài khoản' }).getByRole('link', { name: 'Đơn mua' }).focus();
  const names = await tabThrough(page, 12);
  const places = ['Đơn mua', 'Tất cả', 'Đã huỷ', 'Áo thun cổ tròn', 'Huỷ đơn', 'Xem đơn'].map((start) =>
    names.findIndex((name) => name.startsWith(start)),
  );
  assert.ok(!places.includes(-1), names.join(' | '));
  assert.deepEqual(
    places,
    places.toSorted((a, b) => a - b),
  );
  assert.deepEqual(problems, []);
  await context.close();
});

test('the account menu says that an entry has no page yet, and the steps of an order stand side by side', async () => {
  const { context, page, problems } = await visit(browser, desktop);
  await page.goto(storefront.url + EXAMPLE);
  const menu = page.getByRole('navigation', { name: 'Tài khoản' });
  assert.equal(await menu.locator('[aria-current]').textContent(), 'Đơn mua');
  await menu.getByRole('button').first().click();
  await page.getByText('Phần này chưa có trong bản mẫu').waitFor();
  const tops = await page
    .locator('main ol li')
    .evaluateAll((steps) => steps.map((step) => Math.round(step.getBoundingClientRect().top)));
  assert.equal(tops.length, 4);
  assert.equal(new Set(tops).size, 1);
  assert.deepEqual(problems, []);
  await context.close();
});

test('the button to buy stays in view while the page scrolls', async () => {
  const { context, page } = await visit(browser, desktop);
  for (const [path, name, first] of [
    [CART, 'Mua hàng (4)', page.getByRole('heading', { name: 'Tóm tắt giỏ hàng' })],
    [CHECKOUT, 'Đặt hàng', page.getByRole('button', { name: /^Voucher sàn/ })],
  ] as const) {
    await page.goto(storefront.url + path);
    const button = page.locator('main').getByText(name, { exact: true });
    for (const place of ['top', 'end']) {
      if (place === 'end') await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      const box = (await button.boundingBox())!;
      assert.ok(box.y >= 0 && box.y + box.height <= 800, `${path} at the ${place}: ${box.y}`);
    }
    // The page has moved further than the start of the summary, which is still there, below the header.
    assert.ok((await page.evaluate(() => scrollY)) > 100, path);
    const top = (await first.boundingBox())!.y;
    assert.ok(top >= 64, `${path}: the summary begins at ${top}`);
  }
  // What is in the way of an order can be read without scrolling, and so can the reason at the button.
  for (const [state, heading, reason] of [
    ['price-changed', 'Giá vừa thay đổi', 'Cần đồng ý giá mới'],
    ['sold-out', 'Chưa đặt được đơn hàng', 'Có món đã hết hàng'],
    ['cod-limit', 'Đơn vượt mức trả tiền khi nhận', 'Vượt mức COD'],
    ['no-address', 'Địa chỉ nhận hàng', 'Tạm tính, chưa có phí vận chuyển'],
  ] as const) {
    await page.goto(`${storefront.url}${CHECKOUT}?state=${state}`);
    for (const text of [heading, reason]) {
      const box = (await page.getByText(text, { exact: true }).filter({ visible: true }).first().boundingBox())!;
      assert.ok(box.y >= 0 && box.y + box.height <= 800, `${state}: ${text} at ${box.y}`);
    }
  }
  await context.close();
});

test('every page and state is free of axe and CSP violations at 1280 px', async () => {
  const { context, page, problems } = await visit(browser, desktop);
  for (const path of [...shopPages, ...formPages, ...states]) {
    await page.goto(storefront.url + path);
    await checkPage(page);
  }
  assert.deepEqual(problems, []);
  await context.close();
});

for (const width of [1024, 1280, 1440, 1920]) {
  test(`nothing is wider than ${width} px, and the content not wider than 1200`, async () => {
    const { context, page } = await visit(browser, { viewport: { width, height: 800 } });
    for (const path of [...shopPages, ...formPages, ...states]) {
      await page.goto(storefront.url + path);
      const found = await page.evaluate(() => {
        const { paddingLeft, paddingRight } = getComputedStyle(document.querySelector('main')!);
        const main = document.querySelector('main')!.clientWidth;
        return {
          page: document.documentElement.scrollWidth,
          content: main - parseFloat(paddingLeft) - parseFloat(paddingRight),
          // Text that is cut off without "…", or that leaves its own box.
          cut: [...document.querySelectorAll<HTMLElement>('main a, main button, main h2, main dd, main p')]
            .filter((element) => element.checkVisibility() && element.scrollWidth > element.clientWidth + 1)
            .filter((element) => getComputedStyle(element).display !== 'inline')
            .filter((element) => !element.closest('.truncate, .sr-only') && !element.querySelector('.truncate'))
            .map((element) => element.outerHTML.slice(0, 120)),
        };
      });
      assert.ok(found.page <= width, `${path} is ${found.page} pixels wide`);
      assert.ok(found.content <= 1200, `${path}: ${found.content}`);
      assert.deepEqual(found.cut, [], path);
    }
    await context.close();
  });
}
