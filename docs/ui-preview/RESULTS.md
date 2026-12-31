# Design preview for buyers (ECM-35)

Two screens with invented data, for a review of the design on a phone. Nothing is stored and nothing calls the bff.
Measured 2026-12-24 on the PC, in containers. Spec: `infra/notes/UI-BRIEF.md`.

| Screen  | Address                                                                                              |
| ------- | ---------------------------------------------------------------------------------------------------- |
| Search  | http://100.73.139.102:3010/thiet-ke/tim-kiem, for example `?q=ao+thun&sort=price_asc`                |
| Empty   | http://100.73.139.102:3010/thiet-ke/tim-kiem?q=xe+tang&max=100000                                    |
| Product | http://100.73.139.102:3010/thiet-ke/san-pham/1001 (sold-out size in white), `/1013` without variants |

## Start and stop

On the PC, in `/opt/ecm/ui-ecm35` (compose project `ui-ecm35`, port 3010 on the Tailscale address only, limit 384 MB):

    C='docker compose -f docs/ui-preview/compose.yaml'
    $C up -d --build --wait web          # start, or update after a change
    $C down                              # stop and remove; `stop web` only stops
    $C run --rm npm ci
    $C run --rm npm run check
    $C run --rm browser run test:browser # after a build

## Measured

    $ npm run check          Found 0 warnings and 0 errors.   tests 38, pass 38, fail 0   (23 before)
    $ npm run test:browser   tests 6, pass 6, fail 0          (2 before)

The browser tests open both screens at 390 and 1280 px; the way through the filter runs at 390 px only. In every state (list, filter open, empty,
product, sheet with an error, sheet with a choice, after adding) they check: 0 axe violations, 0 CSP violations, 0 messages in the console, no
`<style>` element, no page wider than the screen, nothing to tap lower than 44 px. Also: keyboard only, and without JavaScript.

The tests were written first. The page tests ran red against the old build: 6 of 7 failed, and the seventh passed because it did
not check the status; it does now. The unit tests first ran together with their code. Five defects made on purpose each turned a
test red: no production check on the pictures, none on the product page, stock ignored, a `<style>` in the sheet, a `style=` from
the server. No existing test was changed; `format.test.ts` got two new ones.

| Chromium 161, cache off, 390 px | JavaScript          | HTML    | Pictures       |
| ------------------------------- | ------------------- | ------- | -------------- |
| Home page before this change    | 141.1 kB            |         | none           |
| Home page now                   | 142.1 kB in 6 files | 5.3 kB  | none           |
| Search                          | 169.0 kB in 8 files | 13.4 kB | 25.4 kB for 20 |
| Product                         | 170.4 kB in 8 files | 11.4 kB | 9.3 kB for 7   |

The 27 to 28 kB more are the dialog of Base UI, the icon wrapper of lucide-react and our own components. The home page grew by 1.0 kB
because its error page shares the module `texts.ts` with the sheet. CSS is one file for all pages, 7.2 kB (3.4 kB before).
The home page and the 404 page are pixel for pixel the same as before, at 390 and 1280 px (time of day masked).
The container uses 61 MiB when idle.

## Component choice, and the Content-Security-Policy

**shadcn/ui, style `base-nova`: the sheet is the dialog of Base UI 1.10.0.** `proxy.ts` was not touched. Under the real header
(`style-src 'self'`) both sheets were opened, scrolled and closed: 0 violations, 0 `<style>` elements added. The only inline style
that changed was `overflow` on `<body>`, set by script, which the policy allows. The page behind did not scroll, and scrolled again
after closing. Counter-check: a `<style>` added by hand was reported at once (`style-src-elem`).
`CSPProvider` is not used: by its documentation it matters for the scroll area and the select only, and neither is here.

Copied and cut down to what is used: `components/ui/sheet.tsx` and `button.tsx`. Differences from the original:

- Only from the bottom; from 1024 px on a box in the middle. Overlay and body follow the advice of Base UI for iOS 26.
- 44 px high instead of 32. A plain `<button>`, so that it also works in server components.
- No `cn`, `clsx`, `tailwind-merge` or `class-variance-authority`. Merging does not know our sizes (`text-small`), and two variants need no
  library. The price: a `className` must not repeat a property that the component sets.

Two packages came in: `@base-ui/react` 1.10.0 and `lucide-react` 1.96.0. `next/image` is not used, because it writes a `style` attribute.

## Tokens

New: `brand-soft` #fbeaf2 (behind what is chosen), `field` #8c7784 (border of a field), `bad` #b3261e (errors), `star` #c97a00,
`text-tiny` 12 px (badges), and the utility `shop-width` (8 px at the sides of a phone).

Names of shadcn/ui on our tokens, the same list as in `seller` at the time of writing:

| shadcn/ui                          | ours       | shadcn/ui           | ours    |
| ---------------------------------- | ---------- | ------------------- | ------- |
| `background`, `popover`            | `page`     | `muted-foreground`  | `muted` |
| `foreground`, `popover-foreground` | `ink`      | `destructive`       | `bad`   |
| `primary`, `ring`                  | `brand`    | `border`            | `line`  |
| `primary-foreground`               | `on-brand` | `input`             | `field` |
| `accent`                           | `soft`     | `accent-foreground` | `ink`   |

`muted` has no mapping: in shadcn/ui it is a background, here a text colour. A copied `bg-muted` has to become `bg-soft`.

## Decisions where the brief was silent

Search

- Header in brand colour, like the home page. On the phone it holds back, search and cart; the name ECM appears from 1024 px.
- Several categories at once. The filter counts each category as one and the price as one.
- Quick price ranges fill the two fields; nothing is applied before "Áp dụng". Without JavaScript they are links that apply at once.
- A product matches a price range when one of its variants does, as in the example of spec 01. Sorting uses the lowest price.
- From and to the wrong way round are swapped; anything senseless in the address is ignored.
- Every word must begin a word of the name or the category. "Liên quan" is the sold count; real relevance comes from the search service.
- "Xem thêm" shows the list from the start plus 20 more and jumps to the first new product. A new search drops the filters.
- Addresses: `q`, `sort` (`newest`, `price_asc`, `price_desc`), `category` (repeatable), `min`, `max`, `page`.

Product

- The header stays solid instead of round buttons on the picture: that change on scroll would need JavaScript.
- "1/5" is part of each picture, so swiping needs no JavaScript. On a desktop small pictures below lead to each one.
- Back leads to the same results, at the same card. It uses the `Referer` header, and only its search part.
- A chosen value can be tapped again to release it; otherwise two sold-out combinations could lock each other.
- Sold out: dashed border, grey, crossed out, and "(hết hàng)" for screen readers.
- The row "Chọn Màu, Size" opens the sheet with "Thêm vào giỏ". Stock without a choice is the sum. Quantity by buttons only.
- "Mua ngay" also raises the counter, and says that there is no order page. The counter starts at 2, so that it can be judged.
- Chat, cart and "Xem shop" have no page: a tap says so.
- Description: folded on the phone, whole on a desktop. Prices as `150.000 ₫`, from the existing `formatMoney`, not `150.000đ`.

Data and code

- 80 products of 16 kinds in 7 categories, from a small generator with seed 35. Faker was not used, because the pages run it in production
  code. The word lists are ours. Pictures are SVG drawings made by a route on our own host, in the colour of the variant.
- Rating, sold count and reviews are in `social-proof.tsx`; cart, chat and messages in `preview-provider.tsx`; both can be dropped.
- The root layout has no header any more; `site-shell.tsx` has it, for the home page and the 404.
- In production `proxy.ts` answers 404 for the whole preview (since ECM-75; before, each page checked it while rendering).

## Not proven

- Real phones: Safari on iOS (sheet above the browser bar, keyboard in the filter), Android, a screen reader. Only Chromium ran.
- The sheet closes with X, Escape or a tap beside it, not by swiping down. Base UI has a drawer for that; its size was not measured.
- There is no own error page under `/thiet-ke`; what a defect there looks like was not tried.
- Without JavaScript the variant sheet does not open; colours, sizes and price range are readable in the page.
- Speed with real data, and whether the filter addresses fit the API of ECM-10. "Xem thêm" asks for all earlier products again.
