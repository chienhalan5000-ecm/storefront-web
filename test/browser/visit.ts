// What the browser tests of the account pages share: a page that remembers complaints, and the checks of every state.
import assert from 'node:assert/strict';
import { AxeBuilder } from '@axe-core/playwright';
import type { Browser, BrowserContextOptions, Page } from 'playwright-core';

export const phone: BrowserContextOptions = {
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
};
export const desktop: BrowserContextOptions = { viewport: { width: 1280, height: 800 } };

/** The Content-Security-Policy is the real one of the server. `problems` must be empty at the end. */
export async function visit(browser: Browser, options: BrowserContextOptions) {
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

export async function checkPage(page: Page) {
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
  // A label above its field is no target of its own, one around a box to tick is.
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('a, button, label:has(input), input:not([type=checkbox], [type=radio])')]
      .filter((element) => element.checkVisibility() && !element.matches('.sr-only, .not-focus\\:sr-only'))
      .filter((element) => element.getBoundingClientRect().height < 43.9)
      .map((element) => element.outerHTML.slice(0, 120)),
  );
  assert.deepEqual(small, [], 'lower than 44 pixels');
}
