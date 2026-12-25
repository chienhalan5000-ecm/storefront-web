# Design preview: log in, orders, order (ECM-38, ECM-42, ECM-43)

**After the merge with ECM-39 to ECM-41 (2026-12-25):** these screens run on port 3010 from `compose.yaml` as in [RESULTS.md](RESULTS.md); the
override and port 3013 below are history. Merged code: `check` 87 of 87, `test:browser` 26 of 26. `account-header.tsx` went into
`title-header.tsx`, and `split()` exists once, in `dat-hang/order.ts`. "Mua lại" still opens the product and does not fill the cart.

Three more buyer screens with invented data. Nothing calls the bff. Measured 2026-12-25 on the PC, in containers.
Spec: `infra/notes/UI-BRIEF.md`, part 2. The first two screens are in [RESULTS.md](RESULTS.md).

| Ticket | Screen         | Address on http://100.73.139.102:3010                                                     |
| ------ | -------------- | ----------------------------------------------------------------------------------------- |
| ECM-38 | Log in         | `/thiet-ke/dang-nhap?next=/thiet-ke/san-pham/1001`; 0900 000 123 and 8 characters get in  |
| ECM-38 | Register       | `/thiet-ke/dang-ky`; any mobile number, the code is 123456                                |
| ECM-42 | Orders         | `/thiet-ke/don-mua`, `?tab=waiting`, `shipping`, `delivered`, `cancelled`; `?state=empty` |
| ECM-43 | Order          | `/thiet-ke/don-mua/ECM2612250001-1`; the list leads to every other state                  |
| ECM-43 | Cancel at once | `/thiet-ke/don-mua/ECM2612250001-1?cancel=1`                                              |

## Run it again

`compose.yaml` here belongs to ECM-35, so an override outside git gives project, port, names and image of this part. On the PC:

    C=/opt/ecm/ui-ecm37-account-run/c.sh     # docker compose -p ui-ecm37-account -f compose.yaml -f <override>
    $C run --rm npm run check
    $C run --rm browser run test:browser     # after a build
    $C up -d --build --wait web              # port 3013; `$C stop web` stops it

## Measured

    $ npm run check          Found 0 warnings and 0 errors.   tests 63, pass 63, fail 0   (38 before)
    $ npm run test:browser   tests 18, pass 18, fail 0        (6 before)

Every state of the browser tests, at 390 and 1280 px (registering, the way from the list and the other states of an order at 390 px
only), with the sheet closed, open, and with an error: 0 axe violations, 0 CSP violations, 0 messages in the console, no `<style>`
element, no page wider than the screen, nothing to tap lower than 44 px.

**What is typed stays in the browser.** The test types a phone number, code and password and looks for each of them, also written
with spaces, with 84 and in base64, in: every request (address, headers, body), the address, the history, the title, cookies, local and
session storage, IndexedDB and caches. Without JavaScript, and with scripts that never arrive, Enter and a tap send nothing: no field
has a `name`, and the button is disabled in the HTML, which also stops Enter.

The page tests ran red before the pages existed; the unit tests first ran together with their code. Each of these defects, made on
purpose, turned at least one test red: a `name` on the fields, a button that is never disabled, `next` used as it is, `next` not checked
after `..` is resolved, the phone number in the storage, in the address, no production check on the log-in, the list or the order,
cancelling while shipping, the voucher left out of the total, a `style=` from the server. No existing test was changed.

| Chromium, cache off, 390 px  | JavaScript          | HTML    | Pictures       |
| ---------------------------- | ------------------- | ------- | -------------- |
| Home page before (port 3010) | 142.1 kB in 6 files | 5.3 kB  | none           |
| Home page now                | 144.1 kB in 7 files | 5.3 kB  | none           |
| Log in                       | 149.3 kB in 8 files | 6.1 kB  | none           |
| Register                     | 150.3 kB in 8 files | 5.8 kB  | none           |
| Orders                       | 147.5 kB in 8 files | 12.2 kB | 16.4 kB for 13 |
| Order                        | 171.7 kB in 9 files | 9.9 kB  | 2.6 kB for 2   |

The home page grew by 2.0 kB because its error page shares `texts.ts` with the new forms. Its budget test counts 140,205 of 180,000
bytes (138,772 before). The order page carries the dialog of the sheet. CSS is 7.8 kB for all pages (7.2 kB before).

## Decisions where the brief was silent

Log in and register

- The button stands right under the fields, not at the bottom of the screen, because the keyboard covers that place.
- The sample number gets in with any password of 8 characters or more. Everything else gives the one message. A number that is not a
  mobile number is told at its field, because that says nothing about accounts.
- A box says how the preview answers and asks for no real password. It goes away with ECM-10.
- `next` may not lead back to one of the two forms. Without a usable `next` the search follows.
- After logging in the form is replaced in the history, so "back" does not lead to it.
- Three steps on one page: number, code, password with the terms. The box for the terms is empty at the start. The code can be sent again
  after 60 seconds. A password needs 8 characters and nothing else. **60 seconds and 8 characters are proposals**, no document has them.
- "Quên mật khẩu?", the terms and the policy have no page yet: a tap says so.
- Nothing links to the log-in yet, because the preview has no session.

Orders

- One card per parcel, newest first; from 768 px two columns. The word, icon and colour of a state are the same on both screens.
- A delivery that failed 3 times, and a shop that did not send within 4 working days, are both "Đã huỷ" for a buyer; the reason is on the card.
- "Huỷ đơn" in the list opens the order with the sheet, so the list needs no dialog (24 kB less).
- "Mua lại" leads to the page of the first product. Putting the whole parcel into the cart needs the cart of ECM-39.
- 15 parcels: the example and 13 from the generator with seed 42 and the products of ECM-35. The dates belong to 25/12/2026, 12:00.

Order

- The coming steps are in grey under the past ones. Working days are Monday to Friday; public holidays are not known.
- "Trả hàng" for 7 days (V2) and "Đánh giá" for 30 days (4.12) after the delivery, both still `ĐỀ XUẤT` there.
- Six reasons, none with a text field. Cancelling is remembered for 10 minutes in a cookie with a reason and a time, so that the list, the
  counts and the order agree; then the example is as before. The cookie goes to the preview server with each request and is not stored there.
- "Trả khi nhận" is the amount of this parcel. The sum of the whole order is not shown, because each parcel is paid on its own.
- "Chép" also works on plain HTTP, where browsers have no clipboard API, by `document.execCommand('copy')`, which is deprecated.
- Goods without a page in the catalogue are no link.

No new package, token or component of shadcn/ui, and no change of the CSP, the CI or a limit.

## For the merge with the branch of the cart

Tried with its commit `994c679`: no conflict, `check` 87 of 87 and `test:browser` 26 of 26. To tidy afterwards: `account-header.tsx`
and `title-header.tsx` look the same, `split()` exists twice, and "Mua lại" can fill the cart. The drawing of the vase is identical on both
branches. Before the merge "Mua lại" on a cancelled parcel of the example answers 404, because its products (2001 to 2003) are there.

## Not proven

- Real phones: Safari on iOS, Android, a code filled in from an SMS, password managers, a screen reader. Only Chromium ran.
- One of 32 runs of the whole browser suite failed: the server of the list test stopped answering after 2.4 seconds. The cause is not known. A
  possible one is `freePort()` in `test/support.ts`: two test files can get the same port, and one then talks to the server of the other.
- When scripts do not arrive although JavaScript is on, the button stays disabled without an explanation. Without JavaScript "Huỷ đơn" in an
  order does nothing.
- Limits for wrong passwords and codes, leaked passwords and the session belong to `identity` and `bff`.
