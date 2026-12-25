import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import ChevronRight from 'lucide-react/icons/chevron-right';
import MapPin from 'lucide-react/icons/map-pin';
import MessageCircle from 'lucide-react/icons/message-circle';
import Store from 'lucide-react/icons/store';
import type { ReactNode } from 'react';
import { buttonVariants } from '../../../../components/ui/button.tsx';
import { formatDate, formatDateTime, formatMoney } from '../../../../format.ts';
import { cancelTexts, orderTexts as text } from '../../../../texts.ts';
import { Header } from '../../header.tsx';
import { products } from '../../catalogue.ts';
import { SoonButton } from '../../preview-provider.tsx';
import { previewOnly } from '../../preview-only.ts';
import { AccountMenu } from '../account-menu.tsx';
import { COLUMNS, GoodsLine } from '../goods-line.tsx';
import { loadParcels } from '../load.ts';
import {
  actionsOf,
  address,
  amountsOf,
  cancelledAfter,
  countOf,
  handoverBy,
  type Line,
  NOW,
  ORDERS_PATH,
  type Parcel,
  parseTab,
  placedAt,
  returnUntil,
} from '../orders.ts';
import { looks, StatusLabel } from '../status.tsx';
import { CancelButton } from './cancel-button.tsx';
import { CopyButton } from './copy-button.tsx';

type Props = PageProps<'/thiet-ke/don-mua/[parcel]'>;

async function load({ params }: Props): Promise<{ parcel: Parcel; others: Parcel[] }> {
  previewOnly();
  const { parcel: id } = await params;
  const all = await loadParcels();
  const parcel = all.find((each) => each.id === id) ?? notFound();
  return { parcel, others: all.filter((each) => each.orderId === parcel.orderId && each !== parcel) };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: text.orderTitle((await load(props)).parcel.id) };
}

/** Back to the tab the buyer came from. Only the name of a known tab is taken from the referring address. */
async function backToList(): Promise<string> {
  const referer = URL.parse((await headers()).get('referer') ?? '');
  const tab = parseTab(referer?.pathname === ORDERS_PATH ? (referer.searchParams.get('tab') ?? undefined) : undefined);
  return tab === 'all' ? ORDERS_PATH : `${ORDERS_PATH}?tab=${tab}`;
}

function advice(parcel: Parcel): string {
  const { status, reason } = parcel;
  if (status === 'waiting') {
    const [by, after] = [handoverBy(parcel), formatDate(cancelledAfter(parcel))];
    return by < NOW ? text.lateAdvice(after) : text.waitingAdvice(formatDate(by), after);
  }
  if (status === 'shipping') return text.shippingAdvice(formatMoney(amountsOf(parcel).total, 'VND'));
  if (status === 'delivered') {
    const until = returnUntil(parcel);
    return until ? text.returnAdvice(formatDate(until)) : text.returnOver;
  }
  const own = Object.entries(cancelTexts.reasons).find(([name]) => name === reason)?.[1];
  return own ? text.cancelledAdvice(own) : text.cancelledWithout(reason!);
}

const WAY = ['pickedUp', 'outForDelivery', 'delivered'] as const;

/** What has happened, then in grey what is still to come. */
function Timeline({ parcel }: { parcel: Parcel }) {
  const { events, status, reason } = parcel;
  const open = status === 'waiting' || status === 'shipping';
  const rows = [
    ...events.map(({ step, at }) => ({
      name: step === 'cancelled' ? text.cancelledBy(reason!) : text.steps[step],
      at,
    })),
    ...WAY.filter((step) => open && events.every((event) => event.step !== step)).map((step) => ({
      name: text.nextSteps[step],
      at: undefined,
    })),
  ];
  return (
    <ol className="p-3 lg:flex lg:p-5">
      {rows.map(({ name, at }, index) => {
        const current = index === events.length - 1;
        return (
          <li key={name} className="group flex gap-3 lg:min-w-0 lg:flex-1 lg:flex-col lg:gap-2">
            <span aria-hidden="true" className="flex w-3 shrink-0 flex-col items-center lg:w-full lg:flex-row">
              <span
                className={`mt-1.5 size-3 shrink-0 lg:mt-0 rounded-full border-2 ${current ? 'border-brand bg-brand ring-3 ring-brand-soft' : at ? 'border-brand bg-page' : 'border-field bg-page'}`}
              />
              <span
                className={`-mb-1.5 w-0.5 grow group-last:hidden lg:mb-0 lg:h-0.5 ${index < events.length - 1 ? 'bg-brand' : 'bg-line'}`}
              />
            </span>
            <span
              className={`pb-3 group-last:pb-0 lg:pr-3 lg:pb-0 lg:text-small ${at ? '' : 'text-muted'} ${current ? 'font-semibold' : ''}`}
            >
              {name}
              {at && (
                <time dateTime={at.toISOString()} className="block text-small font-normal text-muted">
                  {formatDateTime(at)}
                </time>
              )}
              {!at && <span className="sr-only"> ({text.notYet})</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Card({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="bg-page p-3 lg:rounded-box lg:p-5">
      <h2 id={id} className="font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function StatusCard({ parcel }: { parcel: Parcel }) {
  const { Icon, text: colour, background } = looks[parcel.status];
  return (
    <section aria-labelledby="trang-thai" className="overflow-hidden bg-page lg:col-span-2 lg:rounded-box">
      <div className={`flex gap-3 border-b border-line p-3 lg:px-5 lg:py-4 ${background}`}>
        <Icon className={`mt-0.5 size-6 shrink-0 ${colour}`} />
        <div>
          <h2 id="trang-thai" tabIndex={-1} className={`text-lead font-bold outline-none ${colour}`}>
            {text.status[parcel.status]}
          </h2>
          <p className="text-small">{advice(parcel)}</p>
        </div>
      </div>
      <Timeline parcel={parcel} />
    </section>
  );
}

function Goods({ line }: { line: Line }) {
  // Goods that are no longer sold have no page.
  const sold = products.some(({ id }) => id === line.productId);
  const look = `flex gap-3 py-3 ${COLUMNS}`;
  return (
    <li className="border-t border-line last:-mb-3">
      {sold ? (
        <a href={`/thiet-ke/san-pham/${line.productId}`} className={`${look} hover:bg-soft`}>
          <GoodsLine line={line} eager inColumns />
        </a>
      ) : (
        <div className={look}>
          <GoodsLine line={line} eager inColumns />
        </div>
      )}
    </li>
  );
}

function Sums({ parcel }: { parcel: Parcel }) {
  const { goods, shipping, voucher, total } = amountsOf(parcel);
  const rows: [string, number][] = [
    [text.goods(countOf(parcel)), goods],
    [text.shipping, shipping],
  ];
  if (voucher > 0) rows.push([text.voucher, -voucher]);
  return (
    <Card id="thanh-toan" title={text.payment}>
      <dl className="mt-2 text-small">
        {rows.map(([name, amount]) => (
          <div key={name} className="flex justify-between gap-3 py-1">
            <dt className="text-muted">{name}</dt>
            <dd>{formatMoney(amount, 'VND')}</dd>
          </div>
        ))}
        <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-line pt-2">
          <dt className="font-semibold">{text.totalLabel[parcel.status]}</dt>
          <dd className={`text-lead font-bold ${parcel.status === 'cancelled' ? 'text-muted' : 'text-brand'}`}>
            {formatMoney(total, 'VND')}
          </dd>
        </div>
      </dl>
    </Card>
  );
}

function OtherParcel({ parcel }: { parcel: Parcel }) {
  return (
    <li className="border-t border-line last:-mb-3">
      <a
        href={`${ORDERS_PATH}/${parcel.id}`}
        className="flex min-h-14 items-center gap-3 py-3 hover:bg-soft lg:flex-wrap lg:gap-y-1"
      >
        <span className="min-w-0 grow lg:basis-full">
          <span className="block truncate font-semibold">{parcel.shop}</span>
          <span className="block text-small text-muted">
            {text.count(countOf(parcel))}, {formatMoney(amountsOf(parcel).total, 'VND')}
          </span>
        </span>
        <StatusLabel status={parcel.status} />
        <ChevronRight className="size-5 shrink-0 text-muted lg:ml-auto" />
      </a>
    </li>
  );
}

/** Stuck to the bottom of a phone, below the amounts on a desktop. The strongest action is filled; cancelling never is. */
function Actions({ parcel, alone, startOpen }: { parcel: Parcel; alone: boolean; startOpen: boolean }) {
  const actions = actionsOf(parcel);
  if (actions.length === 0) return null;
  const outline = buttonVariants({ variant: 'outline', className: 'flex-1' });
  return (
    <div
      data-buy-bar
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-page pb-[env(safe-area-inset-bottom)] lg:static lg:-mt-6 lg:rounded-b-box lg:border-0"
    >
      <div className="flex gap-2 p-2 lg:flex-wrap lg:p-5 lg:pt-2 lg:*:basis-[40%]">
        {actions.includes('cancel') && (
          <CancelButton
            parcelId={parcel.id}
            shop={parcel.shop}
            summary={`${text.count(countOf(parcel))}, ${formatMoney(amountsOf(parcel).total, 'VND')}`}
            alone={alone}
            startOpen={startOpen}
          />
        )}
        {actions.includes('return') && <SoonButton className={outline}>{text.return}</SoonButton>}
        {actions.includes('review') && <SoonButton className={outline}>{text.review}</SoonButton>}
        {actions.includes('buyAgain') && (
          <a
            href={`/thiet-ke/san-pham/${parcel.lines[0]!.productId}`}
            className={buttonVariants({ className: 'flex-1' })}
          >
            {text.buyAgain}
          </a>
        )}
      </div>
    </div>
  );
}

export default async function OrderPage(props: Props) {
  const { parcel, others } = await load(props);
  const list = await backToList();
  // The list links here with `?cancel=1`, so that its "Huỷ đơn" asks right away.
  const startOpen = (await props.searchParams)['cancel'] === '1';
  return (
    <>
      <Header
        back={{ href: list, label: text.backToList }}
        way={[{ href: list, label: text.title }]}
        here={{ href: `${ORDERS_PATH}/${parcel.id}`, label: parcel.id }}
        title={text.detailTitle}
        cart
      />
      <main
        id="noi-dung"
        tabIndex={-1}
        className="flex w-full max-w-page grow flex-col gap-2 pb-2 outline-none sm:mx-auto lg:shop-width lg:grid lg:grid-cols-[11.5rem_minmax(0,1fr)_17rem] lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-4 lg:pb-4 xl:grid-cols-[13rem_minmax(0,1fr)_19rem]"
      >
        <AccountMenu className="lg:row-span-3" />
        <div className="flex min-w-0 flex-col gap-2 lg:contents">
          <StatusCard parcel={parcel} />
          <Card id="dia-chi" title={text.address}>
            <div className="mt-1 flex gap-3">
              <MapPin className="mt-0.5 size-5 shrink-0 text-muted" />
              <p>
                <span className="font-semibold">{address.name}</span>{' '}
                <span className="whitespace-nowrap text-muted">{address.phone}</span>
                <br />
                {address.line}
              </p>
            </div>
          </Card>
          <section aria-labelledby="hang" className="bg-page p-3 pt-1 lg:col-start-2 lg:rounded-box lg:px-5 lg:pt-2">
            <div className="flex min-h-11 items-center gap-2">
              <Store className="size-4 shrink-0 text-muted" />
              <h2 id="hang" className="min-w-0 grow truncate font-bold">
                {parcel.shop}
              </h2>
              <SoonButton className="flex min-h-11 items-center gap-1.5 text-small font-semibold text-brand hover:underline">
                <MessageCircle className="size-4" />
                {text.chat}
              </SoonButton>
            </div>
            <div aria-hidden="true" className={`hidden border-t border-line py-2 text-small text-muted ${COLUMNS}`}>
              <span className="col-span-2">{text.columns.product}</span>
              <span className="text-right">{text.columns.price}</span>
              <span className="text-center">{text.columns.quantity}</span>
              <span className="text-right">{text.columns.amount}</span>
            </div>
            <ul>
              {parcel.lines.map((line) => (
                <Goods key={`${line.productId} ${line.variant}`} line={line} />
              ))}
            </ul>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-2 lg:col-start-3 lg:row-span-2 lg:row-start-2 lg:gap-4">
          <Sums parcel={parcel} />
          <Actions parcel={parcel} alone={others.length === 0} startOpen={startOpen} />
          <Card id="thong-tin" title={text.info}>
            <dl className="text-small">
              <div className="flex items-center justify-between gap-3 lg:flex-wrap lg:gap-y-0">
                <dt className="text-muted">{text.number}</dt>
                <dd className="flex items-center gap-3 lg:ml-auto lg:whitespace-nowrap">
                  {parcel.id}
                  <CopyButton value={parcel.id} text={text.copy} label={text.copyLabel} done={text.copied} />
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-1">
                <dt className="text-muted">{text.placedAt}</dt>
                <dd>{formatDateTime(placedAt(parcel))}</dd>
              </div>
              <div className="flex justify-between gap-3 py-1">
                <dt className="text-muted">{text.method}</dt>
                <dd>{text.cod}</dd>
              </div>
            </dl>
          </Card>
          {others.length > 0 && (
            <Card id="kien-khac" title={text.others}>
              <p className="mb-2 text-small text-muted">{text.othersText}</p>
              <ul>
                {others.map((other) => (
                  <OtherParcel key={other.id} parcel={other} />
                ))}
              </ul>
            </Card>
          )}
        </div>
      </main>
    </>
  );
}
