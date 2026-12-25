import type { Metadata } from 'next';
import PackageOpen from 'lucide-react/icons/package-open';
import Store from 'lucide-react/icons/store';
import { buttonVariants } from '../../../components/ui/button.tsx';
import { formatDate, formatMoney } from '../../../format.ts';
import { orderTexts as text } from '../../../texts.ts';
import { TitleHeader } from '../title-header.tsx';
import { previewOnly } from '../preview-only.ts';
import { CartButton } from '../preview-provider.tsx';
import { SEARCH_PATH } from '../search.ts';
import { GoodsLine } from './goods-line.tsx';
import { loadParcels } from './load.ts';
import {
  actionsOf,
  amountsOf,
  countOf,
  handoverBy,
  inTab,
  NOW,
  ORDERS_PATH,
  type Parcel,
  parseTab,
  type Tab,
  TABS,
} from './orders.ts';
import { StatusLabel } from './status.tsx';
import { TabRow } from './tab-row.tsx';

export const metadata: Metadata = { title: text.title };

/** The one sentence that matters now. */
function news(parcel: Parcel): string {
  const last = parcel.events.at(-1)!;
  if (parcel.status === 'waiting') {
    const by = handoverBy(parcel);
    return by < NOW ? text.shopLate : text.handoverBy(formatDate(by));
  }
  if (parcel.status === 'shipping' && last.step !== 'cancelled') return text.steps[last.step];
  if (parcel.status === 'delivered') return text.deliveredOn(formatDate(last.at));
  return text.cancelledShort(parcel.reason!);
}

function ParcelCard({ parcel, eager }: { parcel: Parcel; eager: boolean }) {
  const { id, shop, status, lines } = parcel;
  const href = `${ORDERS_PATH}/${id}`;
  const actions = actionsOf(parcel);
  const second = buttonVariants({ variant: 'outline', className: 'text-small' });
  return (
    <li id={`kien-${id}`} className="flex flex-col rounded-box border border-line bg-page">
      <div className="flex min-h-11 items-center gap-2 border-b border-line px-3">
        <Store className="size-4 shrink-0 text-muted" />
        <h2 className="min-w-0 grow truncate font-semibold">{shop}</h2>
        <StatusLabel status={status} />
      </div>
      <a href={href} className="flex gap-3 p-3 hover:bg-soft">
        <GoodsLine line={lines[0]!} eager={eager} />
      </a>
      <div className="mt-auto px-3 pb-3">
        <p className="flex items-baseline justify-between gap-2 border-t border-line pt-2">
          <span className="text-small text-muted">
            {text.count(countOf(parcel))}
            {lines.length > 1 && ` (${text.kinds(lines.length)})`}
          </span>
          <span className="shrink-0 text-small">
            {text.totalLabel[status]}{' '}
            <strong className={`text-body ${status === 'cancelled' ? 'text-muted' : 'text-brand'}`}>
              {formatMoney(amountsOf(parcel).total, 'VND')}
            </strong>
          </span>
        </p>
        <div className="mt-2 flex items-center gap-2">
          <p className="min-w-0 grow text-small text-muted">{news(parcel)}</p>
          {actions.includes('cancel') && (
            <a href={`${href}?cancel=1`} className={second}>
              {text.cancel}
            </a>
          )}
          {actions.includes('buyAgain') && (
            <a href={`/thiet-ke/san-pham/${lines[0]!.productId}`} className={second}>
              {text.buyAgain}
            </a>
          )}
          <a href={href} className={second}>
            {text.open}
          </a>
        </div>
      </div>
    </li>
  );
}

function Empty({ tab }: { tab: Tab }) {
  return (
    <div className="flex flex-col items-center rounded-box bg-page px-4 py-12 text-center">
      <PackageOpen className="size-14 text-field" strokeWidth={1.25} />
      <h2 className="mt-3 text-lead font-bold">{text.emptyHeading[tab]}</h2>
      <p className="mt-1 max-w-text text-muted">{text.emptyText}</p>
      <a href={SEARCH_PATH} className={buttonVariants({ className: 'mt-5' })}>
        {text.goShopping}
      </a>
    </div>
  );
}

export default async function OrdersPage({ searchParams }: PageProps<'/thiet-ke/don-mua'>) {
  previewOnly();
  const params = await searchParams;
  const tab = parseTab(params['tab']);
  // `?state=empty` shows someone who has never ordered.
  const empty = params['state'] === 'empty';
  const all = empty ? [] : await loadParcels();
  const shown = inTab(all, tab);
  const address = (to: Tab) => {
    const query = new URLSearchParams({ ...(empty && { state: 'empty' }), ...(to !== 'all' && { tab: to }) });
    return query.size > 0 ? `${ORDERS_PATH}?${query.toString()}` : ORDERS_PATH;
  };

  return (
    <>
      <TitleHeader back={{ href: SEARCH_PATH, label: text.backToSearch }} title={text.title} action={<CartButton />}>
        <div className="border-b border-line bg-page">
          <TabRow label={text.tabsLabel}>
            {TABS.map((each) => (
              <a
                key={each}
                href={address(each)}
                aria-current={each === tab ? 'page' : undefined}
                className="flex min-h-11 shrink-0 items-center gap-1 border-b-2 border-transparent px-3.5 text-small whitespace-nowrap focus-visible:-outline-offset-3 aria-[current=page]:border-brand aria-[current=page]:font-semibold aria-[current=page]:text-brand lg:px-6"
              >
                {text.tabs[each]} <span className="text-tiny">({inTab(all, each).length})</span>
              </a>
            ))}
          </TabRow>
        </div>
      </TitleHeader>
      <main id="noi-dung" tabIndex={-1} className="shop-width grow py-2 outline-none lg:py-4">
        {shown.length === 0 ? (
          <Empty tab={tab} />
        ) : (
          <ul className="grid gap-2 md:grid-cols-2 lg:gap-4">
            {shown.map((parcel, index) => (
              <ParcelCard key={parcel.id} parcel={parcel} eager={index < 4} />
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
