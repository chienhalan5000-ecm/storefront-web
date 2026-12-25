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
        className="group flex min-h-11 max-w-full items-center text-small"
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

type Props = { line: Line; cart: Cart; onChange: (cart: Cart) => void; onRemove: () => void };

export function CartLine({ line, cart, onChange, onRemove }: Props) {
  const { goods, values, quantity, chosen, priceSeen } = line;
  const id = lineId(line);
  const gone = soldOut(line);
  const price = priceOf(line);
  const note = lineNote(line);
  return (
    <li className="flex border-b border-line py-3 pr-3 last:border-0">
      <label className="grid min-h-20 w-11 shrink-0 cursor-pointer place-items-center self-start">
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
        className="relative size-20 shrink-0 overflow-hidden rounded-box"
      >
        <Picture src={pictureOf(line)} alt="" size={80} className={`size-20 ${gone ? 'opacity-45' : ''}`} />
        {gone && (
          <span className="absolute inset-x-0 bottom-0 bg-ink/80 text-center text-tiny font-semibold text-page">
            {text.soldOut}
          </span>
        )}
      </a>
      <div className="min-w-0 grow pl-3">
        <div className="flex">
          <a
            href={`/thiet-ke/san-pham/${goods.id}`}
            className={`flex min-h-11 min-w-0 grow items-center text-small leading-snug hover:underline ${gone ? 'text-muted' : ''}`}
          >
            <span className="line-clamp-2">{goods.name}</span>
          </a>
          <button
            type="button"
            aria-label={text.remove(goods.name)}
            onClick={onRemove}
            className="-mr-3 grid size-11 shrink-0 place-items-center text-muted hover:text-ink"
          >
            <Trash2 className="size-5" />
          </button>
        </div>
        {values.length > 0 && (
          <VariantButton line={line} onConfirm={(next, count) => onChange(changeVariant(cart, id, next, count))} />
        )}
        <div className={`flex flex-wrap items-center gap-x-2 ${gone ? 'py-1' : 'min-h-11'}`}>
          <p className="flex flex-col leading-tight">
            {price !== priceSeen && (
              <span className="text-small leading-tight text-muted">
                <span className="sr-only">{text.oldPrice} </span>
                <s>{money(priceSeen)}</s>
                <span className="sr-only">, {text.newPrice}</span>
              </span>
            )}
            <span className={`font-bold ${gone ? 'text-muted' : 'text-brand'}`}>{money(price)}</span>
          </p>
          {!gone && (
            // To the right also when a narrow phone has no room for it next to the price.
            <div className="ml-auto">
              <QuantityStepper
                label={text.quantityOf(goods.name)}
                quantity={quantity}
                stock={variantOf(line).stock}
                onChange={(next) => onChange(setQuantity(cart, id, next))}
              />
            </div>
          )}
        </div>
        {note && <p className="mt-2 rounded-box bg-warn-soft px-2.5 py-1 text-small text-warn">{note}</p>}
      </div>
    </li>
  );
}
