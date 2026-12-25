// Logging in and registering in Chromium. The main point: what is typed never leaves the browser.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { type Browser, chromium, type Page } from 'playwright-core';
import { seeded } from '../../src/app/thiet-ke/catalogue.ts';
import { SAMPLE_CODE, SAMPLE_PHONE, writtenNumber } from '../../src/app/thiet-ke/dang-nhap/phone.ts';
import { Storefront } from '../support.ts';
import { checkPage, desktop, phone, visit } from './visit.ts';

const LOGIN = '/thiet-ke/dang-nhap';
const REGISTER = '/thiet-ke/dang-ky';
const PRODUCT = '/thiet-ke/san-pham/1001';

const random = seeded(38);
const digits = (count: number) => Array.from({ length: count }, () => Math.floor(random() * 10)).join('');
const otherPhone = `09${digits(8)}`;
const wrongCode = digits(6);
const password = `mk-${digits(12)}`;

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

/** Everything the browser sends, and every address it shows, from now on. */
function listen(page: Page) {
  const sent: string[] = [];
  page.on('request', (request) => {
    sent.push([request.method(), request.url(), JSON.stringify(request.headers()), request.postData()].join(' '));
  });
  page.on('websocket', (socket) => socket.on('framesent', ({ payload }) => sent.push(String(payload))));
  page.on('framenavigated', (frame) => sent.push(frame.url()));
  return sent;
}

/** What stays in the browser: address, history, cookies and every kind of storage. */
async function kept(page: Page): Promise<string> {
  const inPage = await page.evaluate(async () => ({
    address: location.href,
    title: document.title,
    name: window.name,
    history: JSON.stringify(history.state),
    referrer: document.referrer,
    local: JSON.stringify(localStorage),
    session: JSON.stringify(sessionStorage),
    databases: JSON.stringify(await indexedDB.databases()),
    caches: 'caches' in window ? JSON.stringify(await caches.keys()) : '',
  }));
  return JSON.stringify([inPage, await page.context().storageState({ indexedDB: true })]);
}

function assertAbsent(text: string, typed: string[], where: string) {
  const plain = decodeURIComponent(
    text
      .replaceAll('+', ' ')
      .replaceAll('%', '%25')
      .replaceAll(/%25([0-9A-F]{2})/gi, '%$1'),
  );
  for (const value of typed) {
    for (const form of [value, writtenNumber(value), value.replace(/^0/, '84'), btoa(value)]) {
      assert.ok(!text.includes(form) && !plain.includes(form), `${where} has something that was typed`);
    }
  }
}

for (const [name, options] of Object.entries({ phone, desktop })) {
  test(`a buyer on a ${name} logs in and is back on the page before`, async () => {
    const { context, page, problems } = await visit(browser, options);
    const sent = listen(page);
    await page.goto(`${storefront.url}${LOGIN}?next=${encodeURIComponent(PRODUCT)}`);
    await checkPage(page);

    const number = page.getByLabel('Số điện thoại');
    const secret = page.getByLabel('Mật khẩu', { exact: true });
    const submit = page.getByRole('button', { name: 'Đăng nhập' });
    await submit.click();
    await page.getByText('Bạn chưa nhập số điện thoại').waitFor();
    await page.getByText('Bạn chưa nhập mật khẩu').waitFor();
    assert.ok(await number.evaluate((element) => element === document.activeElement), 'the first wrong field');
    await checkPage(page);

    // An unknown number and a wrong password get the same answer.
    const answers: string[] = [];
    for (const [phoneNumber, tried] of [
      [otherPhone, password],
      [SAMPLE_PHONE, 'sai'],
    ] as const) {
      await number.fill(phoneNumber);
      await secret.fill(tried);
      assert.equal(await page.locator('form [role=alert]').count(), 0, 'the old message is gone');
      await secret.press('Enter');
      answers.push((await page.locator('form [role=alert]').textContent())!);
    }
    assert.equal(answers[0], 'Số điện thoại hoặc mật khẩu không đúng.');
    assert.equal(answers[1], answers[0]);
    await checkPage(page);

    assert.equal(await secret.getAttribute('type'), 'password');
    await page.getByRole('button', { name: 'Hiện mật khẩu' }).click();
    assert.equal(await secret.getAttribute('type'), 'text');
    await page.getByRole('button', { name: 'Ẩn mật khẩu' }).click();
    assert.equal(await secret.getAttribute('type'), 'password');

    await secret.fill(password);
    assertAbsent(await kept(page), [otherPhone, SAMPLE_PHONE, password], 'the browser');
    await submit.click();
    await page.waitForURL(storefront.url + PRODUCT);
    assertAbsent(await kept(page), [otherPhone, SAMPLE_PHONE, password], 'the browser');
    assertAbsent(sent.join('\n'), [otherPhone, SAMPLE_PHONE, password], 'a request');
    assert.ok(sent.every((line) => !/^(POST|PUT|PATCH)/.test(line)));
    await page.goBack().catch(() => null);
    assert.ok(!page.url().includes(LOGIN), 'back does not lead to the form again');

    assert.deepEqual(problems, []);
    await context.close();
  });
}

test('a buyer on a phone registers with a code that can be sent again after a minute', async () => {
  const { context, page, problems } = await visit(browser, phone);
  const sent = listen(page);
  await page.clock.install();
  await page.goto(`${storefront.url}${REGISTER}?next=${encodeURIComponent(PRODUCT)}`);
  await page.getByText('Bước 1/3').waitFor();
  await checkPage(page);

  const next = page.getByRole('button', { name: 'Gửi mã' });
  await page.getByLabel('Số điện thoại').fill('0123');
  await next.click();
  await page.getByText('Số di động có 10 số').waitFor();
  await page.getByLabel('Số điện thoại').fill(otherPhone);
  await next.click();

  await page.getByText('Bước 2/3').waitFor();
  await page.getByText(writtenNumber(otherPhone)).waitFor();
  const code = page.getByLabel('Mã xác minh');
  assert.ok(await code.evaluate((element) => element === document.activeElement), 'the field of the next step');
  assert.equal(await code.getAttribute('autocomplete'), 'one-time-code');
  await page.getByText(/Gửi lại mã sau (1:00|0:5\d)/).waitFor();
  const again = page.getByRole('button', { name: 'Gửi lại mã' });
  assert.equal(await again.count(), 0);
  await checkPage(page);
  await page.clock.fastForward(61_000);
  await again.click();
  await page.getByText('Đã gửi lại mã').waitFor();
  await page.getByText(/Gửi lại mã sau (1:00|0:5\d)/).waitFor();

  await code.fill('12');
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await page.getByText('Mã có 6 số').waitFor();
  await code.fill(wrongCode);
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await page.getByText('Mã không đúng').waitFor();
  await checkPage(page);
  await code.fill(SAMPLE_CODE);
  await code.press('Enter');

  await page.getByText('Bước 3/3').waitFor();
  const secret = page.getByLabel('Mật khẩu', { exact: true });
  const create = page.getByRole('button', { name: 'Tạo tài khoản' });
  await secret.fill('ngan');
  await create.click();
  await page.getByText('Mật khẩu cần ít nhất 8 ký tự').waitFor();
  await page.getByText('Bạn cần đồng ý').waitFor();
  assert.equal(await page.getByRole('checkbox').isChecked(), false, 'nobody agrees by default');
  await checkPage(page);
  await secret.fill(password);
  await page.getByRole('checkbox').check();
  await create.click();

  await page.getByRole('heading', { name: 'Đã tạo tài khoản' }).waitFor();
  await checkPage(page);
  const typed = [otherPhone, wrongCode, SAMPLE_CODE, password];
  assertAbsent(await kept(page), typed, 'the browser');
  await page.getByRole('link', { name: 'Tiếp tục mua sắm' }).click();
  await page.waitForURL(storefront.url + PRODUCT);
  assertAbsent(await kept(page), typed, 'the browser');
  assertAbsent(sent.join('\n'), typed, 'a request');
  assert.deepEqual(problems, []);
  await context.close();
});

for (const reason of ['switched off', 'that never arrives']) {
  test(`with JavaScript ${reason} nothing can be sent`, async () => {
    const { context, page } = await visit(browser, { ...phone, javaScriptEnabled: reason !== 'switched off' });
    if (reason !== 'switched off') await page.route('**/*.js', (route) => route.abort());
    for (const path of [LOGIN, REGISTER]) {
      await page.goto(storefront.url + path);
      const address = page.url();
      const sent = listen(page);
      await page.getByLabel('Số điện thoại').fill(otherPhone);
      await page.keyboard.press('Enter');
      if (path === LOGIN) {
        await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
        await page.keyboard.press('Enter');
      }
      const submit = page.locator('button[type=submit]');
      assert.ok(await submit.isDisabled());
      await submit.click({ force: true });
      if (reason === 'switched off') {
        await page.locator('noscript p').getByText('cần JavaScript').waitFor();
      }
      await page.waitForTimeout(300);
      assert.equal(page.url(), address);
      assertAbsent(sent.join('\n'), [otherPhone, password], 'a request');
      assert.ok(sent.every((line) => !line.includes(' POST') && !line.includes('?')));
    }
    await context.close();
  });
}
