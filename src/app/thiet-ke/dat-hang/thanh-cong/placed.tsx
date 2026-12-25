'use client';
// Only in the browser because the order is kept there. Without one, and without JavaScript, it is the example.
import ChevronRight from 'lucide-react/icons/chevron-right';
import CircleCheck from 'lucide-react/icons/circle-check';
import Package from 'lucide-react/icons/package';
import { buttonVariants } from '../../../../components/ui/button.tsx';
import { formatMoney } from '../../../../format.ts';
import { placedTexts as text } from '../../../../texts.ts';
import { useStored } from '../../stored.ts';
import { EXAMPLE_NUMBER, type Order, ORDER } from '../order.ts';

const money = (amount: number) => formatMoney(amount, 'VND');

function Parcel({ parcel }: { parcel: Order['parcels'][number] }) {
  return (
    <>
      <Package className="size-6 shrink-0 text-muted" />
      <span className="min-w-0 grow">
        <span className="block truncate font-semibold">{parcel.shop}</span>
        <span className="block text-small text-muted">{parcel.number}</span>
        <span className="block text-small text-muted">{text.count(parcel.count)}</span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-small text-muted">{text.parcelTotal}</span>
        <span className="block font-bold text-brand">{money(parcel.total)}</span>
      </span>
    </>
  );
}

export function Placed({ example }: { example: Order }) {
  const { number, total, parcels } = (useStored(ORDER) as Order | undefined) ?? example;
  return (
    <main
      id="noi-dung"
      tabIndex={-1}
      className="shop-width flex grow flex-col gap-2 py-2 outline-none lg:max-w-text lg:gap-4 lg:px-0 lg:py-8"
    >
      <section
        aria-label={text.number}
        className="flex flex-col items-center rounded-box bg-page px-4 py-6 text-center"
      >
        <CircleCheck className="size-14 text-good" strokeWidth={1.5} />
        <p className="mt-3 text-muted">
          {text.number} <span className="font-semibold text-ink">{number}</span>
        </p>
        <p className="mt-4 text-small text-muted">{text.toPay}</p>
        <p className="text-display font-bold text-brand">{money(total)}</p>
      </section>

      <section aria-labelledby="kien-hang" className="rounded-box bg-page">
        <h2 id="kien-hang" className="px-3 pt-3 font-bold">
          {text.parcels(parcels.length)}
        </h2>
        <p className="px-3 pt-1 pb-3 text-small text-muted">{parcels.length > 1 ? text.separate : text.single}</p>
        <ul>
          {parcels.map((parcel) => (
            <li key={parcel.number} className="border-t border-line">
              {number === EXAMPLE_NUMBER ? (
                <a href={`/thiet-ke/don-mua/${parcel.number}`} className="flex items-center gap-3 p-3 hover:bg-soft">
                  <Parcel parcel={parcel} />
                  <ChevronRight className="-ml-1 size-5 shrink-0 text-muted" />
                </a>
              ) : (
                <div className="flex items-center gap-3 p-3">
                  <Parcel parcel={parcel} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <p className="rounded-box bg-page p-3 text-small">{text.next}</p>

      <div className="mt-2 flex flex-col gap-2 sm:flex-row-reverse">
        <a href="/thiet-ke/don-mua" className={buttonVariants({ className: 'sm:flex-1' })}>
          {text.orders}
        </a>
        <a href="/thiet-ke/tim-kiem" className={buttonVariants({ variant: 'outline', className: 'sm:flex-1' })}>
          {text.more}
        </a>
      </div>
    </main>
  );
}
