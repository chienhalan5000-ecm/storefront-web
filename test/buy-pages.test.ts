// Cart, checkout and order placed (ECM-39 to ECM-41), as the server sends them: without JavaScript.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Storefront } from './support.ts';

const CART = '/thiet-ke/gio-hang';
const CHECKOUT = '/thiet-ke/dat-hang';
const PLACED = '/thiet-ke/dat-hang/thanh-cong';
const states = ['no-address', 'price-changed', 'sold-out', 'cod-limit'].map((state) => `${CHECKOUT}?state=${state}`);

let storefront: Storefront;
before(async () => {
  storefront = await Storefront.start();
});
after(() => storefront.stop());

/** The visible text of a page, with ordinary spaces. */
async function open(path: string) {
  const response = await fetch(storefront.url + path);
  const html = await response.text();
  const text = html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replaceAll('<!-- -->', '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/(\s|\u00a0|&nbsp;)+/g, ' ');
  return { status: response.status, html, text };
}

/** Can the button of the order be tapped? */
const placeable = (html: string) => !/<button[^>]*disabled=""[^>]*>Đặt hàng<\/button>/.test(html);

test('cart, checkout and order placed do not exist in production', async () => {
  const production = await Storefront.start({ APP_ENV: 'production' });
  for (const path of [
    CART,
    CHECKOUT,
    PLACED,
    ...states,
    '/thiet-ke/san-pham/2001',
    '/thiet-ke/anh/binh-gom/mac-dinh/1',
  ]) {
    assert.equal((await fetch(storefront.url + path)).status, 200, path);
    const response = await fetch(production.url + path);
    assert.equal(response.status, 404, path);
    const html = await response.text();
    assert.ok(!html.includes('An Nhiên') && !html.includes('Trần Minh Anh') && !html.includes('<svg xmlns'), path);
  }
  await production.stop();
});

test('the pages have no inline style, one heading and a way to the content', async () => {
  for (const path of [CART, CHECKOUT, PLACED, ...states]) {
    const { status, html } = await open(path);
    assert.equal(status, 200, path);
    assert.doesNotMatch(html, /<[^>]+ style=|<style/, path);
    assert.equal(html.match(/<h1/g)?.length, 1, path);
    assert.match(html, /<main[^>]* id="noi-dung"/, path);
  }
});

test('the starting cart can be read and bought without JavaScript', async () => {
  const { html, text } = await open(CART);
  for (const part of ['Nhà May An Nhiên', 'Gốm Mộc Lam', 'Trắng, M', '800.000 ₫', 'Hết hàng', 'Mua hàng (4)']) {
    assert.ok(text.includes(part), part);
  }
  assert.match(html, /<a[^>]*href="\/thiet-ke\/dat-hang"/);
  const product = await open('/thiet-ke/san-pham/2001');
  assert.match(product.html, /<a[^>]*href="\/thiet-ke\/gio-hang"[^>]*aria-label="Giỏ hàng, 6 sản phẩm"/);
});

test('checkout shows the amounts of the example', async () => {
  const { text } = await open(CHECKOUT);
  for (const part of [
    'Trần Minh Anh',
    '0900 000 123',
    '30.000 ₫',
    '25.000 ₫',
    '480.000 ₫',
    '295.000 ₫',
    '-80.000 ₫',
    '55.000 ₫',
    '775.000 ₫',
    'Sắp có',
  ]) {
    assert.ok(text.includes(part), part);
  }
});

test('each state of checkout says what is wrong, and an unknown one is ignored', async () => {
  const [address, price, stock, cod] = await Promise.all(states.map((path) => open(path)));
  assert.ok(!address!.text.includes('Trần Minh Anh') && address!.text.includes('Thêm địa chỉ nhận hàng'));
  for (const part of ['150.000 ₫', '160.000 ₫', 'Đồng ý giá mới']) assert.ok(price!.text.includes(part), part);
  assert.match(stock!.text, /Bình gốm men lam.{0,40}hết hàng/);
  assert.match(cod!.text, /5\.000\.000 ₫/);
  assert.ok(placeable((await open(CHECKOUT)).html) && placeable(address!.html), 'a tap without address opens the form');
  for (const page of [price, stock, cod]) assert.ok(!placeable(page!.html));
  assert.ok((await open(`${CHECKOUT}?state=x&state=sold-out`)).text.includes('775.000 ₫'));
});

test('order placed names the order, both parcels and that each is paid on its own', async () => {
  const { html, text } = await open(PLACED);
  for (const part of [
    'ECM2612250001',
    '775.000 ₫',
    'ECM2612250001-1',
    '480.000 ₫',
    'ECM2612250001-2',
    '295.000 ₫',
    'thu tiền riêng',
  ]) {
    assert.ok(text.includes(part), part);
  }
  for (const link of ['/thiet-ke/don-mua', '/thiet-ke/don-mua/ECM2612250001-1', '/thiet-ke/tim-kiem']) {
    assert.ok(html.includes(`href="${link}"`), link);
  }
});
