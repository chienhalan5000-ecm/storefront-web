// One order in Chromium: read it, copy its number, cancel it.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { type Browser, chromium } from 'playwright-core';
import { parcels, type Status } from '../../src/app/thiet-ke/don-mua/orders.ts';
import { Storefront } from '../support.ts';
import { checkPage, desktop, phone, visit } from './visit.ts';

const LIST = '/thiet-ke/don-mua';
const EXAMPLE = 'ECM2612250001-1';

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

const one = (status: Status) => parcels.filter((parcel) => parcel.status === status).slice(0, 2);

for (const [name, options] of Object.entries({ phone, desktop })) {
  test(`a buyer on a ${name} cancels a parcel: a reason, a confirmation, and no way to do it twice`, async () => {
    const { context, page, problems } = await visit(browser, options);
    const sent: string[] = [];
    page.on('request', (request) => sent.push(request.method()));
    await page.goto(`${storefront.url}${LIST}/${EXAMPLE}`);
    await checkPage(page);

    const opener = page.getByRole('button', { name: 'Huỷ đơn' });
    await opener.click();
    const sheet = page.getByRole('dialog', { name: 'Huỷ đơn' });
    await checkPage(page);
    const confirm = sheet.getByRole('button', { name: 'Xác nhận huỷ' });
    await confirm.click();
    await sheet.getByRole('alert').getByText('Bạn chưa chọn lý do').waitFor();
    assert.equal(await page.evaluate(() => (document.activeElement as HTMLInputElement).type), 'radio');
    await checkPage(page);

    // Changing one's mind: nothing happens, and the keyboard is back at the button.
    await sheet.getByRole('button', { name: 'Giữ đơn' }).click();
    await sheet.waitFor({ state: 'detached' });
    assert.ok(await opener.evaluate((element) => element === document.activeElement));
    await page.reload();
    await opener.waitFor();

    // Only with the keyboard.
    await opener.focus();
    await page.keyboard.press('Enter');
    await sheet.waitFor();
    await sheet.getByRole('radio').first().focus();
    await page.keyboard.press('ArrowDown');
    assert.ok(await sheet.getByRole('radio').nth(1).isChecked());
    await checkPage(page);
    await confirm.focus();
    await page.keyboard.press('Enter');
    await sheet.waitFor({ state: 'detached' });

    await page.getByRole('heading', { name: 'Đã huỷ' }).waitFor();
    await page.getByText('Đã huỷ đơn của Nhà May An Nhiên').waitFor();
    assert.equal(await opener.count(), 0);
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'trang-thai');
    await checkPage(page);

    await page.getByRole('link', { name: /Gốm Mộc Lam/ }).click();
    await page.waitForURL(`${storefront.url}${LIST}/ECM2612250001-2`);
    await opener.waitFor();
    await page.goto(`${storefront.url}${LIST}?tab=cancelled`);
    await page.locator(`#kien-${EXAMPLE}`).waitFor();
    assert.deepEqual([...new Set(sent)], ['GET'], 'nothing is sent that would change data');
    assert.deepEqual(problems, []);
    await context.close();
  });
}

test('from the list to an order and back, and "Huỷ đơn" in the list asks right away', async () => {
  const { context, page, problems } = await visit(browser, phone);
  const [first] = one('cancelled');
  await page.goto(`${storefront.url}${LIST}?tab=cancelled`);
  await page.locator('main li').first().getByRole('link', { name: 'Xem đơn' }).click();
  await page.waitForURL(`${storefront.url}${LIST}/${first!.id}`);
  await page.getByRole('link', { name: /^Quay lại/ }).click();
  await page.waitForURL(`${storefront.url}${LIST}?tab=cancelled`);

  await page.goto(`${storefront.url}${LIST}?tab=waiting`);
  await page.locator(`#kien-${EXAMPLE}`).getByRole('link', { name: 'Huỷ đơn' }).click();
  const sheet = page.getByRole('dialog', { name: 'Huỷ đơn' });
  await sheet.waitFor();
  await page.keyboard.press('Escape');
  await sheet.waitFor({ state: 'detached' });
  assert.deepEqual(problems, []);
  await context.close();
});

test('every state can be read on a phone', async () => {
  const { context, page, problems } = await visit(browser, phone);
  for (const { id } of [...one('shipping'), ...one('delivered'), ...one('cancelled')]) {
    await page.goto(`${storefront.url}${LIST}/${id}`);
    await checkPage(page);
  }
  assert.deepEqual(problems, []);
  await context.close();
});

test('the number is copied, also on plain HTTP where the clipboard has no API', async () => {
  for (const api of [true, false]) {
    const { context, page, problems } = await visit(browser, desktop);
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: storefront.url });
    await page.addInitScript((keep) => {
      Object.assign(window, { realClipboard: navigator.clipboard });
      if (!keep) Object.defineProperty(navigator, 'clipboard', { value: undefined });
    }, api);
    await page.goto(`${storefront.url}${LIST}/${EXAMPLE}`);
    const copied = () =>
      page.evaluate(() => (window as unknown as { realClipboard: Clipboard }).realClipboard.readText());
    await page.evaluate(() => (window as unknown as { realClipboard: Clipboard }).realClipboard.writeText('old'));
    await page.getByRole('button', { name: 'Chép mã đơn' }).click();
    await page.getByText('Đã chép mã đơn').waitFor();
    assert.equal(await copied(), EXAMPLE);
    assert.deepEqual(problems, []);
    await context.close();
  }
});
