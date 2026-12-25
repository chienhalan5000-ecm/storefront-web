// Rules of logging in and registering in the design preview that need no server.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextPath, withNext } from '../src/app/thiet-ke/dang-nhap/next-path.ts';
import { mobileNumber, writtenNumber } from '../src/app/thiet-ke/dang-nhap/phone.ts';

const SEARCH = '/thiet-ke/tim-kiem';

test('after logging in only a page of the preview can follow', () => {
  for (const next of ['/thiet-ke/gio-hang', '/thiet-ke/san-pham/1001', `${SEARCH}?q=%C3%A1o&sort=newest#sp-1001`]) {
    assert.equal(nextPath(next), next);
  }
  const refused = [
    undefined,
    '',
    '//evil.test',
    '/\\evil.test',
    '\\\\evil.test',
    '/\t/evil.test',
    'https://evil.test/thiet-ke/gio-hang',
    '//evil.test/thiet-ke/gio-hang',
    '/\\evil.test/thiet-ke/gio-hang',
    'javascript:alert(1)//thiet-ke/',
    'thiet-ke/gio-hang',
    '/thiet-ke',
    '/thiet-ke-gia/gio-hang',
    '/',
    '/thiet-ke/..//evil.test',
    '/thiet-ke/../',
    '/thiet-ke/%2e%2e/%2e%2e/',
    '/thiet-ke/..\\..\\evil.test',
    // Back to the form that was just filled in.
    '/thiet-ke/dang-nhap',
    '/thiet-ke/dang-ky?next=/thiet-ke/gio-hang',
  ];
  for (const next of refused) assert.equal(nextPath(next), SEARCH, String(next));
  assert.equal(nextPath(['/thiet-ke/gio-hang', '//evil.test']), SEARCH, 'twice in the address');
});

test('whatever is accepted stays on the own host for a browser', () => {
  for (const next of ['/thiet-ke//evil.test', '/thiet-ke/\\evil.test', '/thiet-ke/@evil.test', '/thiet-ke/a\nb']) {
    const { origin, pathname } = new URL(nextPath(next), 'http://own.test');
    assert.equal(origin, 'http://own.test', next);
    assert.ok(pathname.startsWith('/thiet-ke/'), next);
  }
});

test('the way between logging in and registering keeps the page to go to', () => {
  const path = withNext('/thiet-ke/dang-ky', '/thiet-ke/tim-kiem?q=a&sort=newest');
  assert.equal(new URL(path, 'http://own.test').searchParams.get('next'), '/thiet-ke/tim-kiem?q=a&sort=newest');
  assert.equal(withNext('/thiet-ke/dang-ky', SEARCH), '/thiet-ke/dang-ky', 'the default is not written');
});

test('a mobile number is understood the way people write it', () => {
  for (const text of [
    '0900000123',
    '0900 000 123',
    '0900.000.123',
    '+84 900 000 123',
    '84900000123',
    ' 0900-000-123 ',
  ]) {
    assert.equal(mobileNumber(text), '0900000123', text);
  }
  for (const text of ['', '090000012', '09000001234', '0100000123', '+1 900 000 1234', 'abc', '0900 000 12x']) {
    assert.equal(mobileNumber(text), undefined, text);
  }
  assert.equal(writtenNumber('0900000123'), '0900 000 123');
});
