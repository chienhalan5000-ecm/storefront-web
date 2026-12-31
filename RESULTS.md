# Results

Measured 2026-12-24 on the PC (16 vCPU, 15 GB RAM, Docker 29.8). Other agents used the machine at the same time, so times
and throughput are rough. Versions are the newest on the npm registry on that day. Next.js documentation was read in
`node_modules/next/dist/docs` of the installed version.

| Node.js     | Next.js | React  | TypeScript | Tailwind CSS | Zod   | OpenTelemetry SDK | Playwright | axe    |
| ----------- | ------- | ------ | ---------- | ------------ | ----- | ----------------- | ---------- | ------ |
| 26.15.1 LTS | 16.5.3  | 19.3.1 | 7.1.2      | 4.3.5        | 4.6.7 | 3.2.0             | 1.66.1     | 4.14.1 |

## Tests

First run against an empty Next.js application: 23 tests, 20 failed. Two of the three that passed were the checks of the
browser files, which had nothing to find yet. Now:

    $ npm run check
    Found 0 warnings and 0 errors.
    7 files, 137614 bytes with gzip
    ℹ tests 23   ℹ pass 23   ℹ fail 0
    $ npm run test:browser
    ✔ a buyer opens the shop on a phone, loses it, and tries again
    ✔ a buyer opens the shop on a desktop, loses it, and tries again

`npm audit`: 0 vulnerabilities. `actionlint` accepts `ci.yml`.

**Do the tests notice a defect?** 20 were made on purpose, one at a time. In the end 17 turn a test red: no timeout,
errors of the bff ignored, production not indexed, framework named, `traceparent` not sent, the visited address in a span,
last spans not sent, idle connections kept, no limit for a hanging client, readiness that depends on the bff, the address of
the bff in a client component, plain text log, wrong time zone, money in the wrong unit, text too pale, an inline style, a
page wider than a phone (this one passed at first; the test was wrong and is fixed). Two stop the build: a home page built in
advance, and `config.ts` in a client component. The last one was about the policy of that day, which is gone (ECM-75).

**The fixed policy and the page built in advance (ECM-75, 2026-12-31).** 11 more defects, one at a time. 10 turn a test red: the
preview open in production, the order page or the product page rendered at the wrong moment, a directive missing, no `noindex`,
a way back to the address of another site, no way back to the results, and the name (product page, search) or the description of a
product written without escaping. The home page without `connection()` stops the build.

**A defect the tests missed.** The first image did not start: `json-console.ts` imported a file that the standalone output
does not contain. The tests ran it next to the full `node_modules`. They now start exactly the folder the image gets.

## On the shared stack

The bff does not exist, so the running site shows "Sàn tạm thời chưa sẵn sàng": [desktop](docs/desktop.png),
[phone](docs/phone.png).

    $ curl -i 'http://100.73.139.102:3000/?q=ao+thun+0912345678'
    200, content-security-policy: (the policy of that day; the one since ECM-75 is under Choices)
    x-robots-tag: noindex, nofollow

    $ GET http://100.73.139.102:16686/api/traces/2f10cf94294323b52d119cf78147aa7e     (13 spans, some left out here)
    GET                                 http.request.method=GET http.status_code=200
      middleware GET
      GET /                             http.route=/
        render route (app) /
          build component tree
          GET /healthz                  server.address=bff error.type=unreachable

The search word and the phone number of the address are nowhere in the trace. With a bff, the `traceparent` it receives
is this trace and the span `GET /healthz`; the test proves it with the small bff.

| Measured                                    | Value                                                      |
| ------------------------------------------- | ---------------------------------------------------------- |
| Image                                       | 269 MB on disk, of which 248 MB is the Node.js base image  |
| Start until `/healthz` answers              | 0.3 s                                                      |
| `up --build --wait`                         | 6 s; 16 s when the packages have to be installed           |
| Memory (`docker stats`)                     | 53 to 75 MiB idle, 148 MiB after the load below; limit 384 |
| Load: 50 connections, 20 s, bff missing     | 268 pages per second, p50 182 ms, p95 221 ms, 0 failed     |
| `docker stop`                               | 0.3 s, exit code 0                                         |
| Page when the bff refuses, or never answers | under 0.1 s once warm, or 2.0 s (the limit in `bff.ts`)    |
| Files Next.js writes at run time            | none; the root file system is read-only without a `tmpfs`  |

## What the browser downloads

Chromium, cache off: HTML 5.1 kB, CSS 3.4 kB, JavaScript 141 kB in 6 files. No font and no image.

**All of the JavaScript is React and the Next.js router; 0.4 kB is ours** (`error.tsx`, which Next.js wants as a client
component). A page without any client component still gets it, and there is no supported switch. The page is complete without
it: with JavaScript turned off all texts and the "Thử lại" link are there. A test fails above 180 kB.

## Choices

**One fixed Content-Security-Policy, so that a page can be built in advance** (ADR 0030, ECM-75, 2026-12-31). Next.js writes the
data of a page into inline scripts, and the policy allows them with `'unsafe-inline'`. A policy that tells its own scripts from
injected ones needs a new code in each answer, and then no page can be kept.

- **Gain:** the product page of the design preview gives about 6 times as many pages per second on one core, and one visitor waits
  1 to 2 ms instead of about 8. Measured on this code against the version before it, with invented data and no call to a bff:
  [labs/csp](https://github.com/chienhalan5000-ecm/infra/blob/main/labs/csp/RESULTS.md).
- **Price:** an injected inline script runs. Escaping is the only layer against it. Scripts from another host, forms to another
  host, tracking pictures and inline styles stay blocked.
- **Only pages that are the same for everyone gain.** Home, search, cart, checkout and orders are still rendered for each visit.
- **The hashes of Next.js (`experimental.sri`) are no way out:** they cover files, not the inline scripts.
- **The way back to the results** is found in the browser (`results-link.tsx`), because a page built in advance cannot read who
  asks for it. Without JavaScript the link leads to the empty search.
- **The design preview is closed in `proxy.ts`,** the one place that still runs at each visit.

**Tailwind CSS, not CSS Modules.** Both ship no JavaScript and work with the policy. For a shop with many pages by several
authors: Tailwind has one stylesheet that stops growing when the classes repeat, and with its own palette removed the design
tokens are the only values there are. It costs two packages at build time and long `className`s. CSS Modules need no package
and keep the markup clean, but each page brings new CSS, and nothing stops a value that is not a token. This is
reasoning, not a measurement: the page was not built twice.

**Fonts of the device.** Nothing to download. `system-ui` was dropped after the first screenshot: on Linux it can be a font
without Vietnamese letters, and single letters then came from another font.

**No `@vercel/otel`**, which Next.js recommends: version 2.3.0 wants OpenTelemetry SDK 2, and the project uses 3. The packages
are the ones of `pricing`, without instrumentations: Next.js makes its own spans, and `bff.ts` makes one per call. The span of
Next.js for `fetch` is off, because it has the full URL in its name and does not send `traceparent`.

**`console` is the logger.** Next.js logs through it as well, so replacing its methods before Next.js loads is the one way
to get only JSON lines. No package.

**Stop.** Next.js finishes the running requests and then calls `process.exit()` without a place for own work, so
`tracing.ts` replaces that call to send the last spans. This depends on how Next.js 16.5.3 stops; a test guards it.

**`node:test` with `playwright-core`**, so there is one test runner. oxlint, Prettier and TypeScript as in `pricing`.

**Image optimisation is off** until a page has images. It takes `sharp` out of the image and a public address that spends
CPU. When it is turned on, Next.js wants to write to `.next/cache/images`, which then needs a `tmpfs`.

## Not proven

- `ci.yml` has not run on GitHub. Its commands ran on the PC, in the same browser image.
- The real bff, TLS, Cloudflare in front, and `Strict-Transport-Security`, which belongs to the place that ends TLS.
- Safari, Firefox and real phones. A screen reader; axe finds only part of the problems.
- A defect in a page (tried by hand): the answer is 500 and the text of `error.tsx` appears in the browser, but not without
  JavaScript, because Next.js renders it there. No detail of the error reaches the browser.
- Stack traces in the log point into the built files, not into `src`.
- One visit with a slow bff holds a request for 2 s. There is no circuit breaker: many visits then wait at the same time.
