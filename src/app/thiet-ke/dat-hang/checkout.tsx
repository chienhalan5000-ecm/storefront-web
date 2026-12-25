'use client';
import { type ReactNode, useRef, useState } from 'react';
import Banknote from 'lucide-react/icons/banknote';
import ChevronRight from 'lucide-react/icons/chevron-right';
import CircleAlert from 'lucide-react/icons/circle-alert';
import CreditCard from 'lucide-react/icons/credit-card';
import LoaderCircle from 'lucide-react/icons/loader-circle';
import MapPin from 'lucide-react/icons/map-pin';
import Plus from 'lucide-react/icons/plus';
import QrCode from 'lucide-react/icons/qr-code';
import ShoppingCart from 'lucide-react/icons/shopping-cart';
import Store from 'lucide-react/icons/store';
import TicketPercent from 'lucide-react/icons/ticket-percent';
import { Button, buttonVariants } from '../../../components/ui/button.tsx';
import { formatMoney } from '../../../format.ts';
import { cartTexts, checkoutTexts as text } from '../../../texts.ts';
import {
  agreeToPrices,
  type Cart,
  chosenLines,
  type Line,
  lineId,
  pictureOf,
  priceOf,
  remove,
  soldOut,
} from '../gio-hang/cart.ts';
import { Picture } from '../picture.tsx';
import { usePreview } from '../preview-provider.tsx';
import { store } from '../stored.ts';
import { type Address, addressLine } from './addresses.ts';
import { AddressSheet } from './address-sheet.tsx';
import {
  type Amounts,
  codLimit,
  discount,
  type Order,
  ORDER,
  orderOf,
  priceChanges,
  type Quote,
  quote,
  type Voucher,
  vouchers,
} from './order.ts';
import { voucherName, VoucherSheet } from './voucher-sheet.tsx';

const CART_PATH = '/thiet-ke/gio-hang';
const HAS_DELIVERED_ORDER = true; // the buyer of the preview has bought before
const money = (amount: number) => formatMoney(amount, 'VND');
const backToContent = () => document.getElementById('noi-dung')?.focus();

type NoticeProps = { heading: string; tone: 'warn' | 'bad'; children: ReactNode };

/** Something is in the way of the order: what it is, and the button that solves it. */
function Notice({ heading, tone, children }: NoticeProps) {
  const look = tone === 'bad' ? 'border-destructive bg-page' : 'border-warn/30 bg-warn-soft';
  return (
    <section aria-label={heading} className={`flex gap-2.5 rounded-box border p-3 lg:px-5 lg:py-4 ${look}`}>
      <CircleAlert className={`mt-0.5 size-5 shrink-0 ${tone === 'bad' ? 'text-destructive' : 'text-warn'}`} />
      <div className="min-w-0 grow text-small">
        <h2 className={`text-body leading-normal font-bold ${tone === 'bad' ? 'text-destructive' : 'text-warn'}`}>
          {heading}
        </h2>
        {children}
      </div>
    </section>
  );
}

function OldAndNew({ line }: { line: Line }) {
  return (
    <>
      <span className="sr-only">{cartTexts.oldPrice} </span>
      <s className="text-muted">{money(line.priceSeen)}</s>
      <span className="sr-only">, {cartTexts.newPrice}</span>{' '}
      <span className="font-bold text-brand">{money(priceOf(line))}</span>
    </>
  );
}

function AddressCard({ address, onOpen }: { address: Address | undefined; onOpen: () => void }) {
  return (
    <section aria-labelledby="dia-chi" className="rounded-box bg-page">
      <h2 id="dia-chi" className="px-3 pt-3 font-bold lg:px-5 lg:pt-4">
        {text.address}
      </h2>
      {address ? (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={onOpen}
          className="flex w-full items-center gap-2.5 rounded-box p-3 pt-1.5 text-left hover:bg-soft lg:px-5 lg:pb-4"
        >
          <MapPin className="mt-1 size-5 shrink-0 self-start text-brand" />
          <span className="min-w-0 grow">
            <span className="flex flex-wrap gap-x-2">
              <span className="font-semibold">{address.name}</span>
              <span className="text-muted">{address.phone}</span>
            </span>
            <span className="block text-small">{addressLine(address)}</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted" />
        </button>
      ) : (
        <div className="p-3 pt-1.5 lg:px-5 lg:pb-4">
          <p className="text-small text-muted">{text.addressNeeded}</p>
          <Button variant="outline" className="mt-3 w-full lg:w-auto" aria-haspopup="dialog" onClick={onOpen}>
            <Plus className="size-5" />
            {text.addAddress}
          </Button>
        </div>
      )}
    </section>
  );
}

function Item({ line }: { line: Line }) {
  const gone = soldOut(line);
  return (
    <li className="flex gap-3 py-2 lg:items-center">
      <Picture
        src={pictureOf(line)}
        alt=""
        size={64}
        className={`size-16 shrink-0 rounded-box ${gone ? 'opacity-45' : ''}`}
      />
      <div className="min-w-0 grow text-small lg:flex lg:items-center lg:gap-4">
        <div className="lg:min-w-0 lg:grow">
          <p className={`line-clamp-2 ${gone ? 'text-muted' : ''}`}>{line.goods.name}</p>
          {line.values.length > 0 && <p className="text-muted">{line.values.join(', ')}</p>}
        </div>
        {gone ? (
          <p className="font-semibold text-destructive">{cartTexts.soldOut}</p>
        ) : (
          <p className="flex justify-between gap-2 lg:shrink-0 lg:text-right">
            <span className="lg:w-40">
              {priceOf(line) === line.priceSeen ? money(priceOf(line)) : <OldAndNew line={line} />}
            </span>
            <span className="text-muted lg:w-10">{text.quantity(line.quantity)}</span>
            <span className="hidden font-semibold lg:block lg:w-26">{money(priceOf(line) * line.quantity)}</span>
          </p>
        )}
      </div>
    </li>
  );
}

/** Goods, shipping and voucher, for one parcel or for all. Nothing is said about a voucher that takes nothing off. */
function Sums({ amounts, shippingKnown }: { amounts: Amounts; shippingKnown: boolean }) {
  const rows = [
    [text.goods, money(amounts.goods)],
    [text.shipping, shippingKnown ? money(amounts.shipping) : text.shippingOpen],
    ...(amounts.discount > 0 ? [[text.voucher, money(-amounts.discount)]] : []),
  ];
  return rows.map(([name, value]) => (
    <div key={name} className="flex justify-between gap-2 py-0.5 text-small">
      <dt className="text-muted">{name}</dt>
      <dd>{value}</dd>
    </div>
  ));
}

type ParcelProps = { parcel: Quote['parcels'][number]; position: number; all: number; shippingKnown: boolean };

function Parcel({ parcel, position, all, shippingKnown }: ParcelProps) {
  return (
    <section aria-label={parcel.shop} className="rounded-box bg-page p-3 lg:px-5 lg:py-4">
      <div className="flex items-center gap-2 border-b border-line pb-2.5">
        <Store className="size-5 shrink-0 text-muted" />
        <h2 className="min-w-0 grow truncate font-semibold">{parcel.shop}</h2>
        <p className="shrink-0 text-small text-muted">{text.parcel(position, all)}</p>
      </div>
      <ul className="py-1">
        {parcel.lines.map((line) => (
          <Item key={lineId(line)} line={line} />
        ))}
      </ul>
      <dl className="border-t border-line pt-2 lg:pl-[50%]">
        <Sums amounts={parcel} shippingKnown={shippingKnown} />
        {shippingKnown && (
          <div className="flex justify-between gap-2 pt-1">
            <dt className="text-small font-semibold">{text.parcelTotal}</dt>
            <dd className="font-bold">{money(parcel.total)}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}

function Payment({ parcels, over }: { parcels: number; over: boolean }) {
  const limit = money(codLimit(HAS_DELIVERED_ORDER));
  const methods = [
    { icon: Banknote, name: text.cod, note: over ? text.codOver(limit) : text.codText(parcels), usable: !over },
    { icon: QrCode, name: text.qr, note: text.comingSoon, usable: false },
    { icon: CreditCard, name: text.card, note: text.comingSoon, usable: false },
  ];
  return (
    <fieldset className="rounded-box bg-page px-3 pt-3 lg:px-5">
      <legend className="float-left w-full font-bold">{text.payment}</legend>
      {methods.map(({ icon: Icon, name, note, usable }) => (
        <label
          key={name}
          className="clear-both flex min-h-14 items-center gap-3 border-b border-line py-2 last:border-0 has-disabled:text-muted"
        >
          <Icon className={`size-6 shrink-0 ${usable ? 'text-brand' : 'text-muted'}`} />
          <span className="min-w-0 grow">
            <span className={`block ${usable ? 'font-semibold' : ''}`}>{name}</span>
            <span className="block text-small text-muted">{note}</span>
          </span>
          <input
            type="radio"
            name="payment"
            checked={usable}
            disabled={!usable}
            readOnly
            className="size-5 shrink-0 accent-brand"
          />
        </label>
      ))}
    </fieldset>
  );
}

function Nothing() {
  return (
    <main id="noi-dung" tabIndex={-1} className="shop-width grow py-2 outline-none lg:pt-0 lg:pb-4">
      <div className="flex flex-col items-center rounded-box bg-page px-4 py-12 text-center lg:py-20">
        <ShoppingCart className="size-14 text-field" strokeWidth={1.25} />
        <h2 className="mt-3 text-lead font-bold">{text.emptyHeading}</h2>
        <p className="mt-1 text-muted">{text.emptyText}</p>
        <a href={CART_PATH} className={buttonVariants({ className: 'mt-6 w-full max-w-72' })}>
          {cartTexts.title}
        </a>
      </div>
    </main>
  );
}

type Props = {
  saved: Address[];
  /** A state opened by address has its own goods; otherwise it is what is chosen in the cart. */
  fixedLines: Cart | undefined;
  example: Order;
};

export function Checkout({ saved, fixedLines, example }: Props) {
  const { cart, setCart } = usePreview();
  const [fixed, setFixed] = useState(fixedLines);
  const [addresses, setAddresses] = useState(saved);
  const [address, setAddress] = useState(saved[0]);
  const [voucher, setVoucher] = useState<Voucher | undefined>(vouchers[0]);
  const [sheet, setSheet] = useState<'address' | 'voucher' | null>(null);
  /** What is being ordered right now. It stays on screen although the cart is empty already. */
  const [placing, setPlacing] = useState<Cart | null>(null);
  const started = useRef(false);

  const lines = placing ?? chosenLines(fixed ?? cart);
  if (lines.length === 0) return <Nothing />;
  const change = (next: Cart) => {
    if (fixed) setFixed(next);
    else setCart(next);
    backToContent(); // the button that was tapped goes away
  };

  const amounts = quote(lines, voucher, address?.province);
  const { parcels, total } = amounts;
  const gone = lines.filter(soldOut);
  const changes = priceChanges(lines);
  const limit = codLimit(HAS_DELIVERED_ORDER);
  const over = total > limit;
  let blocked: string | undefined;
  if (over) blocked = text.codFirst;
  if (changes.length > 0) blocked = text.priceFirst;
  if (gone.length > 0) blocked = text.soldOutFirst;

  const order = () => {
    if (!address) {
      setSheet('address');
      return;
    }
    // Not only state: a second tap can come before React has drawn the first one.
    if (started.current) return;
    started.current = true;
    setPlacing(lines);
    // As long as the real order may take. `replace`: "Back" must not lead to an order that is already placed.
    setTimeout(() => {
      store(ORDER, orderOf(amounts, example));
      if (!fixed) setCart(cart.filter(({ chosen }) => !chosen));
      window.location.replace('/thiet-ke/dat-hang/thanh-cong');
    }, 1000);
  };

  return (
    <main
      id="noi-dung"
      tabIndex={-1}
      className="shop-width grid grow content-start gap-2 py-2 outline-none lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-4 lg:pt-0 lg:pb-4 xl:grid-cols-[minmax(0,1fr)_24rem]"
    >
      <div inert={placing !== null} className="flex min-w-0 flex-col gap-2 lg:gap-4">
        {gone.length > 0 && (
          <Notice tone="bad" heading={text.soldOutHeading}>
            <p>{text.soldOutText(gone.map(({ goods }) => goods.name).join(', '))}</p>
            <Button
              variant="outline"
              className="mt-2.5"
              onClick={() => change(gone.reduce((rest, line) => remove(rest, lineId(line)), fixed ?? cart))}
            >
              {text.soldOutRemove}
            </Button>
          </Notice>
        )}
        {changes.length > 0 && (
          <Notice tone="warn" heading={text.priceHeading}>
            <p>{text.priceText}</p>
            <ul className="mt-1.5">
              {changes.map((line) => (
                <li key={lineId(line)}>
                  {line.goods.name}: <OldAndNew line={line} />
                </li>
              ))}
            </ul>
            <Button variant="outline" className="mt-2.5" onClick={() => change(agreeToPrices(fixed ?? cart))}>
              {text.priceAgree}
            </Button>
          </Notice>
        )}
        {over && (
          <Notice tone="warn" heading={text.codHeading}>
            <p>{text.codOverText(money(total), money(limit))}</p>
            <a href={CART_PATH} className={buttonVariants({ variant: 'outline', className: 'mt-2.5' })}>
              {text.editCart}
            </a>
          </Notice>
        )}
        <AddressCard address={address} onOpen={() => setSheet('address')} />
        {parcels.map((parcel, index) => (
          <Parcel
            key={parcel.shop}
            parcel={parcel}
            position={index + 1}
            all={parcels.length}
            shippingKnown={address !== undefined}
          />
        ))}
      </div>

      <div className="flex min-w-0 flex-col gap-2 lg:sticky lg:top-20 lg:gap-3">
        <div inert={placing !== null} className="contents">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setSheet('voucher')}
            className="flex min-h-14 items-center gap-3 rounded-box bg-page px-3 py-2 text-left hover:bg-brand-soft lg:px-5"
          >
            <TicketPercent className="size-6 shrink-0 text-brand" />
            <span className="min-w-0 grow">
              <span className="block font-semibold">{text.voucher}</span>
              {amounts.discount > 0 && voucher && (
                <span className="block text-small text-muted">{voucherName(voucher)}</span>
              )}
            </span>
            <span className="shrink-0 text-small">
              {amounts.discount > 0 ? money(-amounts.discount) : text.chooseVoucher}
            </span>
            <ChevronRight className="-ml-2 size-5 shrink-0 text-muted" />
          </button>
          <Payment parcels={parcels.length} over={over} />
          {/* On a desktop one box with the button below it. */}
          <section
            aria-labelledby="chi-tiet"
            className="rounded-box bg-page p-3 lg:-mb-3 lg:rounded-b-none lg:px-5 lg:pb-0"
          >
            <h2 id="chi-tiet" className="mb-1 font-bold">
              {text.sums}
            </h2>
            <dl>
              <Sums amounts={amounts} shippingKnown={address !== undefined} />
              <div className="mt-2 flex items-baseline justify-between gap-2 border-t border-line pt-2">
                <dt className="font-semibold">{address ? text.total : text.totalOpen}</dt>
                <dd className="text-lead font-bold text-brand">{money(total)}</dd>
              </div>
            </dl>
          </section>
        </div>

        {/* `data-buy-bar`: the layout leaves room for it at the end of the page. */}
        <div
          data-buy-bar
          className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-page pb-[env(safe-area-inset-bottom)] lg:static lg:rounded-b-box lg:border-0"
        >
          <div className="flex items-center gap-3 p-2 lg:flex-col lg:items-stretch lg:gap-2 lg:px-5 lg:pt-3 lg:pb-5">
            {/* A desktop shows the total right above, so only the reason is left. */}
            <p className={`min-w-0 grow text-right leading-tight lg:text-center ${blocked ? '' : 'lg:hidden'}`}>
              <span className={`block text-small leading-tight ${blocked ? 'font-semibold text-warn' : 'text-muted'}`}>
                {blocked ?? (address ? text.total : text.totalOpen)}
              </span>
              <span className="block text-lead leading-tight font-bold text-brand lg:hidden">{money(total)}</span>
            </p>
            <Button
              className="min-w-36 lg:grow"
              disabled={blocked !== undefined}
              aria-disabled={placing !== null}
              onClick={order}
            >
              {placing && <LoaderCircle className="size-5 animate-spin" />}
              {placing ? text.ordering : text.order}
            </Button>
          </div>
        </div>
      </div>

      <AddressSheet
        open={sheet === 'address'}
        onOpenChange={(open) => setSheet(open ? 'address' : null)}
        addresses={addresses}
        current={address}
        onChoose={(next) => {
          if (!addresses.includes(next)) setAddresses([...addresses, next]);
          setAddress(next);
          setSheet(null);
        }}
      />
      <VoucherSheet
        open={sheet === 'voucher'}
        onOpenChange={(open) => setSheet(open ? 'voucher' : null)}
        goods={amounts.goods}
        current={discount(voucher, amounts.goods) > 0 ? voucher : undefined}
        onChoose={(next) => {
          setVoucher(next);
          setSheet(null);
        }}
      />
    </main>
  );
}
