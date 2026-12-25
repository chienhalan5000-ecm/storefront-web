'use client';
// The groups of a product (colour, size) and the quantity. A phone has them in the sheet, a desktop on the product page; what
// is chosen is kept by the component around them.
import CircleAlert from 'lucide-react/icons/circle-alert';
import type { RefObject } from 'react';
import { purchaseTexts as text } from '../../texts.ts';
import type { Goods } from './gio-hang/cart.ts';
import { Picture } from './picture.tsx';
import { QuantityStepper } from './quantity-stepper.tsx';
import { canChoose, type Choice, findVariant, missingGroups } from './variants.ts';

/** What can be bought with this choice. Without a complete one the stock is that of all variants. */
export function offer({ variants }: Goods, choice: Choice, wanted: number) {
  const variant = findVariant(variants, choice);
  const stock = variant?.stock ?? variants.reduce((sum, each) => sum + each.stock, 0);
  return { variant, stock, quantity: Math.min(wanted, stock) };
}

/** Moves to the first value that can be chosen in the first group without a choice. */
export function focusMissing(options: HTMLElement | null, { groups }: Goods, choice: Choice) {
  const first = groups.findIndex(({ name }) => name === missingGroups(groups, choice)[0]);
  options?.querySelectorAll('fieldset')[first]?.querySelector<HTMLElement>('button:enabled')?.focus();
}

export function MissingText({ missing, className }: { missing: string[]; className: string }) {
  return (
    <p role="alert" className={`flex items-center gap-2 text-small text-destructive ${className}`}>
      <CircleAlert className="size-4 shrink-0" />
      {text.missing(missing)}
    </p>
  );
}

type Props = {
  ref: RefObject<HTMLDivElement | null>;
  goods: Goods;
  choice: Choice;
  onChoice: (choice: Choice) => void;
  wanted: number;
  onWanted: (quantity: number) => void;
  /** The buyer has tried to go on: mark the groups without a choice. */
  checked: boolean;
  /** On the page: names at the left, the message at the group, the stock next to the quantity. */
  inPage?: boolean;
};

export function VariantOptions({ ref, goods, choice, onChoice, wanted, onWanted, checked, inPage = false }: Props) {
  const { groups, variants, colourPictures } = goods;
  const { stock, quantity } = offer(goods, choice, wanted);
  const missing = checked ? missingGroups(groups, choice) : [];
  return (
    <div ref={ref} className={`flex flex-col ${inPage ? 'mt-5 gap-5' : 'min-h-0 grow gap-4 overflow-y-auto p-3'}`}>
      {groups.map(({ name, values }, group) => (
        <fieldset key={name}>
          <legend
            className={`${inPage ? 'float-left w-28 pt-2.5 text-small' : 'mb-2 font-semibold'} ${missing.includes(name) ? 'text-destructive' : inPage ? 'text-muted' : ''}`}
          >
            {name}
          </legend>
          <div className={`flex flex-wrap gap-2 ${inPage ? 'ml-28' : ''}`}>
            {values.map((value) => {
              const possible = canChoose(variants, choice, group, value);
              const selected = choice[group] === value;
              const colourPicture = group === 0 ? colourPictures[value] : undefined;
              return (
                <button
                  key={value}
                  type="button"
                  disabled={!possible}
                  aria-pressed={selected}
                  onClick={() => onChoice(choice.with(group, selected ? undefined : value))}
                  className={`flex min-h-11 min-w-14 items-center justify-center gap-2 rounded-box border border-input pr-3 text-small enabled:hover:border-brand disabled:border-dashed disabled:bg-soft disabled:text-muted disabled:line-through aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:font-semibold aria-pressed:text-brand-dark aria-pressed:ring-1 aria-pressed:ring-brand ${colourPicture ? 'pl-1.5' : 'pl-3'}`}
                >
                  {colourPicture && (
                    <Picture
                      src={colourPicture}
                      alt=""
                      size={32}
                      className={`size-8 rounded-box ${possible ? '' : 'opacity-40'}`}
                    />
                  )}
                  {value}
                  {!possible && <span className="sr-only">({text.soldOut})</span>}
                </button>
              );
            })}
          </div>
          {inPage && name === missing[0] && <MissingText missing={missing} className="mt-2 ml-28" />}
        </fieldset>
      ))}

      <div className={`flex items-center ${inPage ? '' : 'justify-between gap-2'}`}>
        <span className={inPage ? 'w-28 text-small text-muted' : 'font-semibold'}>{text.quantity}</span>
        <QuantityStepper label={text.quantity} quantity={quantity} stock={stock} onChange={onWanted} />
        {inPage && (
          <span aria-live="polite" className="ml-4 text-small text-muted">
            {text.stock(stock)}
          </span>
        )}
      </div>
    </div>
  );
}
