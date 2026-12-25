'use client';
import { useState } from 'react';
import ChevronDown from 'lucide-react/icons/chevron-down';
import Trash2 from 'lucide-react/icons/trash-2';
import { formatMoney, formatMoneyRange } from '../../../format.ts';
import { cartTexts as text } from '../../../texts.ts';
import { Picture } from '../picture.tsx';
import { QuantityStepper } from '../quantity-stepper.tsx';
import { VariantSheet } from '../variant-sheet.tsx';
import type { Choice } from '../variants.ts';
import {
  type Cart,
  changeVariant,
  choose,
  type Line,
  lineId,
  pictureOf,
  priceOf,
  setQuantity,
  soldOut,
  variantOf,
} from './cart.ts';

const money = (amount: number) => formatMoney(amount, 'VND');

/** The chosen variant as a button that opens the sheet of the product page. */
function VariantButton({ line, onConfirm }: { line: Line; onConfirm: (values: string[], quantity: number) => void }) {
  const { goods, values, quantity } = line;
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<Choice>(values);
  const [wanted, setWanted] = useState(quantity);
  const prices = goods.variants.map(({ price }) => price);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={text.variantOf(values.join(', '), goods.name)}
        onClick={() => {
          setChoice(soldOut(line) ? values.map(() => undefined) : values);
          setWanted(quantity);
          setOpen(true);
        }}
        className="group flex min-h-11 max-w-full items-center text-small lg:col-start-3 lg:row-start-2 lg:justify-self-start"
      >
        <span className="flex min-w-0 items-center gap-1 rounded-box bg-soft py-0.5 pr-1.5 pl-2.5 group-hover:bg-line">
          <span className="truncate">{values.join(', ')}</span>
          <ChevronDown className="size-4 shrink-0 text-muted" />
        </span>
      </button>
      <VariantSheet
        open={open}
        onOpenChange={setOpen}
        goods={goods}
        priceText={formatMoneyRange(Math.min(...prices), Math.max(...prices), 'VND')}
        choice={choice}
        onChoice={setChoice}
        wanted={wanted}
        onWanted={setWanted}
        confirmText={text.confirmVariant}
        onConfirm={(next, count) => {
          setOpen(false);
          onConfirm(next, count);
        }}
      />
    </>
  );
}

/** Under the item: why it cannot be bought, that its price is another one now, or that few are left. */
function lineNote(line: Line): string | undefined {
  const { stock, price } = variantOf(line);
  if (stock === 0) return text.soldOutAdvice;
  if (price > line.priceSeen) return text.dearer(money(price - line.priceSeen));
  if (price < line.priceSeen) return text.cheaper(money(line.priceSeen - price));
  return line.quantity >= stock ? text.lastPieces(stock) : undefined;
}

/** The columns of a desktop: choose, picture, product, unit price, quantity, amount, delete. */
export const COLUMNS =
  'lg:grid lg:grid-cols-[2.75rem_4rem_minmax(0,1fr)_5.5rem_8.75rem_6.5rem_2.75rem] lg:items-center lg:gap-x-2 xl:grid-cols-[2.75rem_5rem_minmax(0,1fr)_6.5rem_8.75rem_7rem_2.75rem] xl:gap-x-3';

type Props = { line: Line; cart: Cart; onChange: (cart: Cart) => void; onRemove: () => void };

export function CartLine({ line, cart, onChange, onRemove }: Props) {
  const { goods, values, quantity, chosen, priceSeen } = line;
  const id = lineId(line);
  const gone = soldOut(line);
  const price = priceOf(line);
  const note = lineNote(line);
  return (
    <li className={`relative flex border-b border-line py-3 pr-3 last:border-0 lg:pr-0 ${COLUMNS}`}>
      <label className="grid min-h-20 w-11 shrink-0 cursor-pointer place-items-center self-start lg:row-span-2 lg:row-start-1 lg:self-center lg:rounded-box lg:hover:bg-soft">
        <input
          type="checkbox"
          aria-label={text.chooseLine(goods.name)}
          checked={chosen}
          disabled={gone}
          onChange={() => onChange(choose(cart, [id], !chosen))}
          className="size-5 accent-brand"
        />
      </label>
      <a
        href={`/thiet-ke/san-pham/${goods.id}`}
        tabIndex={-1}
        aria-hidden="true"
        className="relative size-20 shrink-0 overflow-hidden rounded-box lg:row-span-2 lg:row-start-1 lg:size-16 lg:hover:opacity-80 xl:size-20"
      >
        <Picture
          src={pictureOf(line)}
          alt=""
          size={80}
          className={`size-20 lg:size-16 xl:size-20 ${gone ? 'opacity-45' : ''}`}
        />
        {gone && (
          <span className="absolute inset-x-0 bottom-0 bg-ink/80 text-center text-tiny font-semibold text-page">
            {text.soldOut}
          </span>
        )}
      </a>
      <div className="min-w-0 grow pl-3 lg:contents">
        <a
          href={`/thiet-ke/san-pham/${goods.id}`}
          className={`mr-8 flex min-h-11 items-center text-small leading-snug hover:underline lg:col-start-3 lg:row-start-1 lg:mr-0 ${gone ? 'text-muted' : ''} ${values.length > 0 ? '' : 'lg:row-span-2'}`}
        >
          <span className="line-clamp-2">{goods.name}</span>
        </a>
        {values.length > 0 && (
          <VariantButton line={line} onConfirm={(next, count) => onChange(changeVariant(cart, id, next, count))} />
        )}
        <div className={`flex flex-wrap items-center gap-x-2 lg:contents ${gone ? 'py-1' : 'min-h-11'}`}>
          <p
            data-price
            className="flex flex-col leading-tight lg:col-start-4 lg:row-span-2 lg:row-start-1 lg:text-right"
          >
            {price !== priceSeen && (
              <span className="text-small leading-tight text-muted">
                <span className="sr-only">{text.oldPrice} </span>
                <s>{money(priceSeen)}</s>
                <span className="sr-only">, {text.newPrice}</span>
              </span>
            )}
            <span className={`font-bold lg:font-normal ${gone ? 'text-muted' : 'text-brand lg:text-ink'}`}>
              {money(price)}
            </span>
          </p>
          {!gone && (
            // To the right also when a narrow phone has no room for it next to the price.
            <div className="ml-auto lg:col-start-5 lg:row-span-2 lg:row-start-1">
              <QuantityStepper
                label={text.quantityOf(goods.name)}
                quantity={quantity}
                stock={variantOf(line).stock}
                onChange={(next) => onChange(setQuantity(cart, id, next))}
              />
            </div>
          )}
          {!gone && (
            <p
              data-amount
              className="hidden text-right font-bold text-brand lg:col-start-6 lg:row-span-2 lg:row-start-1 lg:block"
            >
              <span className="sr-only">{text.amount} </span>
              {money(price * quantity)}
            </p>
          )}
        </div>
        {note && (
          <p className="mt-2 rounded-box bg-warn-soft px-2.5 py-1 text-small text-warn lg:col-span-4 lg:col-start-3 lg:row-start-3">
            {note}
          </p>
        )}
      </div>
      <button
        type="button"
        aria-label={text.remove(goods.name)}
        onClick={onRemove}
        className="absolute top-3 right-0 grid size-11 place-items-center rounded-box text-muted hover:text-ink lg:static lg:col-start-7 lg:row-span-2 lg:row-start-1 lg:hover:bg-soft"
      >
        <Trash2 className="size-5" />
      </button>
    </li>
  );
}
