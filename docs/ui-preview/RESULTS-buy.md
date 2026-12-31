# Design preview: cart, checkout, order placed (ECM-39, ECM-40, ECM-41)

**After the merge with ECM-38, ECM-42 and ECM-43 (2026-12-25):** all buyer screens run on port 3010 from `compose.yaml` as in
[RESULTS.md](RESULTS.md); the override and port 3012 below are history. Merged code: `check` 87 of 87, `test:browser` 26 of 26. The tables of sizes
were measured before the merge. The way from a product to the order was tapped through by hand; the list of orders always shows the
example, so an order with other goods does not appear there.

Three screens of the COD flow with invented data, after `infra/notes/UI-BRIEF.md`, part 2. No request goes to another service and nothing is
stored on the server. Measured 2026-12-25 on the PC, in containers.

| Ticket | Address on http://100.73.139.102:3010                                               | What is there                                                                                                                                                              |
| ------ | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ECM-39 | `/thiet-ke/gio-hang`                                                                | Groups by shop, choice per item, shop and all, quantity, change of variant in the sheet of the product page, delete with undo, sold out, old and new price, empty state    |
| ECM-40 | `/thiet-ke/dat-hang`, `?state=no-address`, `price-changed`, `sold-out`, `cod-limit` | Address list and form in a sheet, parcels with their own shipping, voucher of the platform in a sheet, lines of the total, COD; QR and card as "Sắp có"; one order per tap |
| ECM-41 | `/thiet-ke/dat-hang/thanh-cong`                                                     | Number, amount to pay, the parcels with their own amounts, that each is paid on its own                                                                                    |

The product page now fills the cart, and the cart in the header is a link with the number of pieces.

## Commands

On the PC in `/opt/ecm/ui-ecm37-buy`. The override file lies outside git and sets project, image, container name and port 3012, so the
committed `compose.yaml` still describes the preview on 3010.

    C='docker compose -p ui-ecm37-buy -f docs/ui-preview/compose.yaml -f /opt/ecm/ui-ecm37-buy.override.yaml'
    $C up -d --build --wait web
    $C run --rm npm run check
    $C run --rm browser run test:browser   # after a build
    $C down

## Measured

    $ npm run check          Found 0 warnings and 0 errors.   tests 62, pass 62, fail 0   (38 before)
    $ npm run test:browser   tests 14, pass 14, fail 0        (6 before)

- 0 axe violations, 0 CSP violations, 0 messages in the console, no `<style>`, no page wider than the screen and nothing to tap lower than
  44 px: at 390 px on all three pages, the four states, the empty cart, and with the variant, voucher and address sheet and the address form
  with errors open; at 360 and 1280 px on the three pages and `sold-out`. `proxy.ts` was not touched.
- The amounts are computed from the lines and tested against section 5 of the business document: 480.000, 295.000, 775.000.
- The tests of the rules and of the pages ran red before the code existed. Then five defects made on purpose each turned a test red: no
  guard against the second tap, sold-out items that can be chosen, no COD limit, a new price that needs no consent, no guard in the layout.
- That last test found a real leak: the 404 page of production carried the invented cart. `layout.tsx` then called `previewOnly()` as well; since ECM-75 `proxy.ts` closes the whole preview.
- What is typed as an address: no request, not in the storage, cookie or address of the page (browser test).

| Chromium 161, cache off, 390 px | JavaScript | before (3010) |
| ------------------------------- | ---------- | ------------- |
| Home page                       | 143.8 kB   | 142.1 kB      |
| Search                          | 171.6 kB   | 169.0 kB      |
| Product                         | 173.4 kB   | 170.4 kB      |
| Cart                            | 175.3 kB   |               |
| Checkout                        | 177.5 kB   |               |
| Order placed                    | 150.0 kB   |               |

The form for a new address loads 16.9 kB more when it opens: the names of all wards. The home page grew because it shares `texts.ts`; the
test of its budget counts 140.5 kB of 180 kB. The container uses 84 MiB.

## Changed outside the new folders

- `test/browser/design.test.ts`, two lines: the cart in the header was a button with 2 and then 4 pieces, now it is a link with 6 and then 8.
  The ticket asks for the link and for the example as the start. The checks are as strict as before.
- `purchase.tsx`: the sheet moved to `variant-sheet.tsx`, because the cart uses it too; the stepper to `quantity-stepper.tsx`.
- `catalogue.ts` has three products more (2001 to 2003, from `example.ts`), so 83. They can be found and opened like the others.
- `drawings.ts` has a vase. `title-header.tsx` is a header with a title in place of the search field.
- `purchaseTexts.bought` in `texts.ts` is no longer used. It stays until the merge, to keep that file free of conflicts.

## Decisions where the brief was silent

Cart

- All numbers count pieces, not lines: header, "Mua hàng (n)", parcels. The total is the goods only, and a desktop says so.
- The sold-out and the dearer item come from the generated products. Both start unchosen, so that checkout shows the example.
- New goods come first and are chosen. "Mua ngay" goes straight to checkout with this item alone; the rest stays in the cart, not chosen.
- Undo has no timer: it stays until the next change, and the keyboard is on it.
- "Nạp lại giỏ hàng mẫu" in the empty cart exists only for the review.

Checkout

- Shipping is invented: 25.000 within one province, 30.000 otherwise. That gives the amounts of the example, and it follows the address.
- Three vouchers: 10% up to 80.000 (chosen at the start), 30.000 off, 150.000 off from 1.500.000. A voucher that does not fit says what is missing.
- The COD limit is compared with the amount to pay, shipping and voucher included. The buyer of the preview has bought before, so it is 5.000.000;
  the rule for 2.000.000 is tested, but has no screen. V5 is still a proposal.
- What blocks the order is a box at the top with the button that solves it, and the reason in the bar next to the grey button. Consent to a new
  price is a button of its own, so that a double tap cannot agree and order at once.
- Without an address "Đặt hàng" opens the form.
- Provinces and wards: 34 and 3,321, from the service of the statistics office (danhmuchanhchinh.nso.gov.vn) for 25/12/2026, with the changes of 2026. Native select fields, without a search in the list.
- The person, street and second address are invented: Số 12, ngõ 34 phố Hoa Sen, Phường Cầu Giấy, Hà Nội.
- Ordering takes one second here. The page is replaced, so "Back" leads to the cart and not to an order that is already placed.

Order placed

- An order with other goods gets the number `ECM2612250002` and no links on its parcels, because the pages of the orders know the example only.
- Opened without an order it shows the example.

## Not proven

- Real phones: Safari on iOS, Android, a screen reader. Only Chromium ran.
- The cart lives in the tab, so the server always sends the starting cart, and the browser replaces it when the page has loaded. On a slow
  connection that is visible for a moment, on the cart and in the counter. The real cart will not have this.
- Without JavaScript cart, checkout and order placed can be read and the way to checkout works, but nothing can be changed or ordered.
- The message for a list of wards that does not load was not tried.
- `/thiet-ke/don-mua` and the pages of the parcels answer 404 until the part of ECM-42 and ECM-43 is merged.
