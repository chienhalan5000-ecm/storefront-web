'use client';
import { type ReactNode, useState } from 'react';
import ShoppingCart from 'lucide-react/icons/shopping-cart';
import Store from 'lucide-react/icons/store';
import { Button, buttonVariants } from '../../../components/ui/button.tsx';
import { formatMoney } from '../../../format.ts';
import { cartTexts as text } from '../../../texts.ts';
import { usePreview } from '../preview-provider.tsx';
import {
  byShop,
  type Cart,
  choose,
  chosenLines,
  countOf,
  type Line,
  lineId,
  remove,
  soldOut,
  valueOf,
} from './cart.ts';
import { CartLine, COLUMNS } from './cart-line.tsx';

type ChooseProps = {
  lines: Line[];
  label: string;
  onChange: (ids: string[], chosen: boolean) => void;
  className: string;
  children?: ReactNode;
};

/** For a shop or the whole cart: a dash when only some are chosen. Sold-out items do not count. */
function ChooseMany({ lines, label, onChange, className, children }: ChooseProps) {
  const possible = lines.filter((line) => !soldOut(line));
  const count = chosenLines(possible).length;
  const all = count > 0 && count === possible.length;
  return (
    <label className={className}>
      <input
        type="checkbox"
        aria-label={label}
        checked={all}
        disabled={possible.length === 0}
        ref={(input) => {
          if (input) input.indeterminate = count > 0 && !all;
        }}
        onChange={() => onChange(lines.map(lineId), !all)}
        className="size-5 shrink-0 accent-brand"
      />
      {children}
    </label>
  );
}

function EmptyCart() {
  const { refillCart } = usePreview();
  return (
    <div className="flex flex-col items-center rounded-box bg-page px-4 py-12 text-center lg:py-20">
      <ShoppingCart className="size-14 text-field" strokeWidth={1.25} />
      <h2 className="mt-3 text-lead font-bold">{text.emptyHeading}</h2>
      <p className="mt-1 text-muted">{text.emptyText}</p>
      <a href="/thiet-ke/tim-kiem" className={buttonVariants({ className: 'mt-6 w-full max-w-72' })}>
        {text.shop}
      </a>
      <Button variant="outline" className="mt-2 w-full max-w-72" onClick={refillCart}>
        {text.refill}
      </Button>
    </div>
  );
}

/** "Tất cả" lies over the left end of the bar of a phone. On a desktop it starts the row with the names of the columns. */
function Heading({ cart, onChoose }: { cart: Cart; onChoose: ChooseProps['onChange'] }) {
  return (
    <div
      // As high as the two lines of the amount in the bar, so that both have the same middle.
      className={`fixed bottom-[max(--spacing(2),env(safe-area-inset-bottom))] left-2 z-20 flex h-[calc(1.6*0.875rem+1.25*1.1875rem)] items-center text-small lg:static lg:h-auto lg:rounded-box lg:bg-page lg:text-muted ${COLUMNS}`}
    >
      <ChooseMany
        lines={cart}
        label={text.chooseAllLabel}
        onChange={onChoose}
        className="flex min-h-11 items-center gap-2 pl-1 lg:justify-center lg:rounded-box lg:pl-0 lg:hover:bg-soft"
      >
        <span aria-hidden="true" className="lg:hidden">
          {text.chooseAll}
        </span>
      </ChooseMany>
      {/* Each amount below says its name itself. */}
      <div aria-hidden="true" className="hidden lg:contents">
        <span className="col-span-2">{text.product}</span>
        <span className="text-right">{text.unitPrice}</span>
        <span className="text-center">{text.quantity}</span>
        <span className="text-right">{text.amount}</span>
      </div>
    </div>
  );
}

function Summary({ cart }: { cart: Cart }) {
  const chosen = chosenLines(cart);
  const buy = text.buy(countOf(chosen));
  return (
    // `data-buy-bar`: the layout leaves room for it at the end of the page.
    <section
      data-buy-bar
      aria-label={text.summary}
      className="fixed inset-x-0 bottom-0 z-10 flex items-center gap-2 border-t border-line bg-page p-2 pb-[max(--spacing(2),env(safe-area-inset-bottom))] lg:sticky lg:top-20 lg:flex-col lg:items-stretch lg:rounded-box lg:border-0 lg:p-5"
    >
      <h2 className="hidden font-bold lg:block">{text.summary}</h2>
      <p
        aria-live="polite"
        className="min-w-0 grow text-right leading-tight lg:flex lg:items-baseline lg:justify-between lg:py-2"
      >
        <span className="block text-small text-muted">{text.goodsValue}</span>
        <span className="block text-lead leading-tight font-bold whitespace-nowrap text-brand lg:text-title">
          {formatMoney(valueOf(chosen), 'VND')}
        </span>
      </p>
      <p className="hidden text-small text-muted lg:mb-3 lg:block">{text.shippingLater}</p>
      {chosen.length > 0 ? (
        <a href="/thiet-ke/dat-hang" className={buttonVariants({ className: 'min-w-32' })}>
          {buy}
        </a>
      ) : (
        <Button disabled className="min-w-32">
          {buy}
        </Button>
      )}
    </section>
  );
}

export function CartView() {
  const { cart, setCart } = usePreview();
  /** The cart as it was before the last item was removed. Any other change ends the chance to undo. */
  const [removed, setRemoved] = useState<{ name: string; before: Cart } | null>(null);
  const change = (next: Cart) => {
    setRemoved(null);
    setCart(next);
  };
  const onChoose = (ids: string[], chosen: boolean) => change(choose(cart, ids, chosen));
  const onRemove = (line: Line) => {
    setRemoved({ name: line.goods.name, before: cart });
    setCart(remove(cart, lineId(line)));
  };

  return (
    <main
      id="noi-dung"
      tabIndex={-1}
      className={`shop-width flex grow flex-col gap-2 py-2 outline-none lg:py-0 lg:pb-4 ${cart.length > 0 ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_16rem] lg:content-start lg:items-start lg:gap-4 xl:grid-cols-[minmax(0,1fr)_19rem]' : ''}`}
    >
      <div className="flex min-w-0 flex-col gap-2 lg:gap-3">
        {cart.length === 0 ? <EmptyCart /> : <Heading cart={cart} onChoose={onChoose} />}
        {byShop(cart).map(({ name, lines }) => (
          <section key={name} aria-label={name} className="rounded-box bg-page">
            <div className="flex items-center border-b border-line pr-3">
              <ChooseMany
                lines={lines}
                label={text.chooseShop(name)}
                onChange={onChoose}
                className="grid size-11 shrink-0 place-items-center lg:rounded-box lg:hover:bg-soft"
              />
              <Store className="mr-2 size-5 shrink-0 text-muted" />
              <h2 className="truncate font-semibold">{name}</h2>
            </div>
            <ul>
              {lines.map((line) => (
                <CartLine
                  key={lineId(line)}
                  line={line}
                  cart={cart}
                  onChange={change}
                  onRemove={() => onRemove(line)}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>

      {cart.length > 0 && <Summary cart={cart} />}

      {removed && (
        <output className="fixed inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] z-20 mx-auto flex max-w-112 items-center gap-2 rounded-box bg-ink pl-4 text-small text-page lg:bottom-6">
          <span className="min-w-0 grow truncate">{text.removed(removed.name)}</span>
          <button
            type="button"
            // The button that was tapped is gone, so the keyboard goes on here.
            ref={(button) => button?.focus()}
            onClick={() => {
              change(removed.before);
              document.getElementById('noi-dung')?.focus();
            }}
            className="min-h-11 shrink-0 px-4 font-semibold underline underline-offset-4 -outline-offset-3 outline-page hover:no-underline"
          >
            {text.undo}
          </button>
        </output>
      )}
    </main>
  );
}
