# Design preview: the desktop layout of the buyer pages (ECM-49)

The nine buyer pages have a layout of their own from 1024 px on. Below that nothing changed. Invented data as before, nothing calls the bff.
Measured 2026-12-25 on the PC, in containers. Spec: `infra/notes/UI-BRIEF.md`, part 3. Preview: http://100.73.139.102:3010; port 3012 below was used while it was
built.

## What changed per page

| Page         | Address under `/thiet-ke`                | From 1024 px on                                                                                                                                                                                                |
| ------------ | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| All but two  |                                          | Logo, search field, "Đơn mua", "Đăng nhập" (leads back to this page), cart. The bar stays, breadcrumbs and title scroll away. No back arrow                                                                    |
| Search       | `/tim-kiem`                              | Filter column that stays in view, number of results and sort row on one line, 5 cards in a row from 1200 px, 4 below                                                                                           |
| Product      | `/san-pham/1001`, `/1013` without groups | Gallery left; price, groups, quantity, stock and both buy buttons right, without the sheet. A missing choice is told at the first group without one. Below: shop, attributes and description, reviews in a row |
| Cart         | `/gio-hang`                              | One heading row; product, unit price, quantity, amount, delete. Summary at the right stays in view                                                                                                             |
| Checkout     | `/dat-hang`, `?state=` as before         | Goods with unit price, quantity and amount; summary with "Đặt hàng" at the right stays in view                                                                                                                 |
| Order placed | `/dat-hang/thanh-cong`                   | One box in the middle, parcels side by side                                                                                                                                                                    |
| Orders       | `/don-mua`                               | Account menu, tabs, one parcel per row: goods, amount, state, actions in fixed places                                                                                                                          |
| Order        | `/don-mua/ECM2612250001-1`               | Account menu, steps side by side, goods as a table, amounts with the actions at the right                                                                                                                      |
| Log in       | `/dang-nhap`, `/dang-ky`                 | Plain header with the logo, card in the middle. The rules about typed data and their tests are untouched                                                                                                       |

There is one HTML for both sizes, arranged by CSS. The choice of a variant is one component (`variant-options.tsx`) with one state: in the sheet of
a phone, on the page of a desktop. The buttons ask the page whether the choice is visible, so no script knows a width.

## Commands

On the PC in `/opt/ecm/ui-ecm49`. The override lies outside git and sets project, image, container name and port 3012.

    C='docker compose -p ui-ecm49 -f docs/ui-preview/compose.yaml -f /opt/ecm/ui-ecm49.override.yaml'
    $C up -d --build --wait web
    $C run --rm npm run check
    $C run --rm browser run test:browser   # after a build
    $C down

## Measured

    $ npm run check          Found 0 warnings and 0 errors.   tests 87, pass 87, fail 0   (87 before)
    $ npm run test:browser   tests 38, pass 38, fail 0        (26 before)

- 0 axe violations, 0 CSP violations, 0 messages in the console and no `<style>` on the nine pages and eight more states at 1280 px.
- No page is wider than the screen and no text is cut off without "…" at 1024, 1280, 1440 and 1920 px. The content is at most 1200 px wide.
- Every target is at least 44 px high, also on a desktop. 182 things to click were tried with the pointer: all answer, except what is
  chosen already (the sort order, the tab, the only way to pay) and the box of an item that is sold out.
- `test/browser/desktop.test.ts` was written first: 6 of its 12 tests were red on the old build, the other 6 guard what was right already.
  Eight defects made on purpose each turned a test red: amount without the quantity, no message at the group, sold out but usable, an id used
  twice, a `style=` from the server, a header that is too wide, a summary that does not stay (checkout, cart). The last one was missed at first,
  and the test was made stricter.
- The pages still answer 404 with `APP_ENV=production` (existing tests).

| Chromium, cache off   | JavaScript before | JavaScript now | HTML before | HTML now |
| --------------------- | ----------------- | -------------- | ----------- | -------- |
| Home page             | 145.6 kB          | 145.6 kB       | 5.3 kB      | 5.3 kB   |
| Search                | 173.4 kB          | 173.5 kB       | 14.4 kB     | 15.9 kB  |
| Product               | 175.2 kB          | 175.7 kB       | 12.4 kB     | 14.2 kB  |
| Cart                  | 177.1 kB          | 177.9 kB       | 8.6 kB      | 10.8 kB  |
| Checkout              | 179.3 kB          | 179.5 kB       | 8.5 kB      | 10.5 kB  |
| Order placed          | 151.8 kB          | 152.0 kB       | 7.3 kB      | 9.1 kB   |
| Orders                | 149.9 kB          | 150.0 kB       | 13.2 kB     | 16.5 kB  |
| Order                 | 174.2 kB          | 174.2 kB       | 11.0 kB     | 13.9 kB  |
| Log in                | 151.7 kB          | 151.8 kB       | 7.2 kB      | 7.3 kB   |
| Register              | 152.8 kB          | 152.9 kB       | 6.9 kB      | 7.0 kB   |
| CSS, one file for all | 8.5 kB            | 9.9 kB         |             |          |

## The phone did not change

Full-page pictures of the old and the new build, compared pixel by pixel without tolerance: 79 pages and states at 390x844 (all pages, every order,
the filter, variant, voucher, address and cancel sheets, the states of checkout, the empty cart, errors of the forms, without JavaScript), and those
that need no tap also at 360, 768 and 1023 px, 214 pictures in all. Two runs of the old build were identical, so the comparison is reliable.

- **390, 360 and 1023 px: 0 differences.**
- 768 px: in some runs one picture (delivered orders) differs in 20 pixels at the round corners of two product pictures, by 1 of 255. Other runs
  of the same layout were identical.
- Hidden from view: only the time of day on the home page. The clock was stopped for the steps of registering.
- Not visible in a picture: on a phone the Tab key now reaches "delete" in the cart after the quantity, and "Tất cả" before the goods.

## Lines changed in existing tests

Only `test/browser/design.test.ts`, "chooses a variant and adds it to the cart", and only where it runs at 1280 px. The assertions are the same.

- The sheet is not opened; `sheet` is the main part of the page there. `opener` and `sheet` are `let` for the last point.
- After adding, "no dialog" is asked of the page and not of `sheet`.
- "Đã chọn Trắng, M" was the name of the row that opens the sheet; a desktop shows "Đã chọn: Trắng, M" next to the price.
- "Stay inside the sheet, Escape, back at the button" runs on the sheet of the cart, because the product page has none any more.

## Decisions where the brief was silent

- `--container-shop` (77.5rem) is new: 1200 px of content and 20 px at each side. The home page keeps its width.
- "Đăng nhập" stands in the header also on the pages of an account, as the brief asks; the preview has no session. After logging in one is back.
- Breadcrumbs of a product: the results the buyer came from, then its category. They replace the way back of the arrow.
- The sort row comes before the filter for the Tab key, because it stays in the header of a phone.
- "Tất cả" of the cart stands in the heading row. An item that is sold out has a price, but neither quantity nor amount.
- The shop card is a strip right below the product; attributes and description stand side by side.
- Account menu: "Thông tin cá nhân", "Sổ địa chỉ" and "Voucher của tôi" say that they have no page yet.
- The actions of an order stand below its amounts, not at the end of the column. With three of them the filled one gets its own line.
- "Xem đơn" and "Huỷ đơn" in the list stand one below the other. Controls stay 44 px high; the 36 px that the brief allows were not needed.
- Buttons and boxes to tick show a hand as pointer, on all pages; Tailwind 4 leaves the arrow.
- Between 1024 and 1279 px the columns are narrower and pictures in tables 64 px.

No new package, no change of the CSP, the CI or a limit, no constant with the word for password.

## Not proven

- Safari, Firefox and real tablets. Only Chromium ran. A tablet from 1024 px on gets this layout.
- A screen reader. The heading rows of cart and order are hidden from it; each amount says its name itself, unit prices do not.
- Without JavaScript a desktop shows the groups and the buttons, but choosing does nothing. Before, the sheet did not open either.
- The large picture does not follow the chosen colour; the button of the colour shows it. That needs a gallery in the browser.
- A product without groups leaves room free next to the gallery.
- "Mua lại" still opens the product and does not fill the cart.
