# storefront-web

The web site of the shop, for buyers. Next.js 16 (App Router, server components), React 19, Tailwind CSS 4, on Node.js 26.
It has no database and calls one service, the `bff`. Today it is a skeleton: a home page that shows whether the bff
answers, and under `/thiet-ke` a design preview ([search and product](docs/ui-preview/RESULTS.md), [cart to order placed](docs/ui-preview/RESULTS-buy.md),
[log in and orders](docs/ui-preview/RESULTS-account.md), [desktop layout](docs/ui-preview/RESULTS-desktop.md)) with invented
data. The real pages come with ECM-10. Why each tool was chosen and what was measured is in [RESULTS.md](RESULTS.md).

## Run and test

Everything runs in containers on the PC, in `/opt/ecm/storefront-web`. Nothing needs Node.js on the host. Compose may warn
about orphan containers of other services; ignore it and never add `--remove-orphans`.

    npmc() { docker compose -f test/compose.yaml run --rm storefront-web-test-npm "$@"; }
    npmc ci              # install
    npmc run check       # what CI runs: formatter, linter, type check, build, tests; about 16 s
    npmc run format      # fix the formatting
    docker compose -f test/compose.yaml run --rm storefront-web-test-browser run test:browser   # after a build
    docker compose -f test/compose.yaml run --rm --service-ports storefront-web-test-dev        # hot reload, port 3001

Start it on the shared dev stack, from `/opt/ecm/compose`:

    docker compose -f compose.yaml -f services/storefront-web.yaml --profile storefront-web up -d --build --wait storefront-web

It is on http://100.73.139.102:3000, through Tailscale only. Traces are in Jaeger, http://100.73.139.102:16686.

## Layout

    src/
      app/                     one folder per page; site-shell.tsx has header and footer, globals.css the design tokens
      app/thiet-ke/            design preview with invented data and its own shell, 404 in production
      components/ui/           copied from shadcn/ui and cut down to what is used
      bff.ts                   the only file that calls the bff: timeout, BffError, traceparent
      texts.ts                 every text a buyer reads
      format.ts                money, time and counts, with Intl
      proxy.ts                 runs before every page: Content-Security-Policy, and `noindex` outside production
      config.ts                every environment variable, checked at start
      json-console.ts          makes `console` write JSON lines; loaded by Node.js before Next.js
      instrumentation*.ts, tracing.ts    start, traces, stop
    test/                      starts the built server as a process, with a small bff; support.ts has the helpers
    test/browser/              the main path in Chromium, with an accessibility check
    docs/                      screenshots

## Add a page

1. A test in `test/` that asks for the page and fails. For the main path also a step in `test/browser`.
2. A function in `bff.ts` that calls `get()` and checks the answer with a Zod schema. The first argument of `get` becomes
   the name of a span: when an address holds an id or a search word, pass that part separately.
3. `src/app/<path>/page.tsx`, an `async` server component. Catch `BffError` and show a message; let other errors go to
   `error.tsx`. Call `notFound()` for what does not exist.

Rules that are easy to miss:

- **Wait for the data, then render.** With `<Suspense>` the status 200 is sent before the bff answers, so a missing product
  could no longer be a 404, and without JavaScript the content would not appear.
- **`'use client'` only for what a browser must do**, on the smallest component. Never pass it an object of the bff as it is:
  every property ends up in the page. Settings and `bff.ts` cannot be imported there; the build stops.
- **Links are plain `<a>`.** `next/link` adds 3 kB and asks the server for every link in view before anyone clicks, which on
  a page of 20 products means calls to the bff. Use it where a measurement shows that it helps.
- **Styles:** Tailwind classes with the tokens of `globals.css`. The colours, sizes and radii of Tailwind itself are removed,
  so `bg-red-500` does nothing. No `style={{ }}`: the Content-Security-Policy refuses it.
- **Money** is an integer in the smallest unit plus a currency code: `formatMoney(150000, 'VND')`.
- **Logs:** `console.warn('What failed', error)`. Never log personal data or an answer of the bff.

## A second language

`texts.ts` and `format.ts` are the only files that know the language. The step touches every page once:

1. `en.ts` with the type of `texts`; the compiler lists what is missing.
2. The pages move to `app/[lang]`, and `proxy.ts` rewrites addresses without a prefix to `vi`, so none of them changes.
3. Pages choose `texts` and the formats by `lang` instead of importing them, and get `hreflang` links.

The fewer pages exist, the cheaper this is. A library starts to pay with sentences that have plurals.

## Settings

| Variable                                           | Meaning                                                                     |
| -------------------------------------------------- | --------------------------------------------------------------------------- |
| `APP_ENV`                                          | `dev` or `production`. Search engines may index only `production`           |
| `BFF_URL`                                          | for example `http://bff:8080`                                               |
| `OTEL_SERVICE_NAME`, `OTEL_EXPORTER_OTLP_ENDPOINT` | name in traces, and the collector, for example `http://otel-collector:4318` |

They are read when the server starts, not when it is built, so one image fits every environment. `GET /healthz` and
`GET /readyz` both answer while the process runs. Neither asks the bff: without it this service still has a page to show.
