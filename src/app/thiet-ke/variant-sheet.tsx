'use client';
// The sheet for choosing a variant and a quantity: on the product page, and in the cart to change an item.
import CircleAlert from 'lucide-react/icons/circle-alert';
import { useRef, useState } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Sheet, SheetContent, SheetTitle } from '../../components/ui/sheet.tsx';
import { formatMoney } from '../../format.ts';
import { purchaseTexts as text } from '../../texts.ts';
import type { Goods } from './gio-hang/cart.ts';
import { Picture } from './picture.tsx';
import { QuantityStepper } from './quantity-stepper.tsx';
import { canChoose, type Choice, findVariant, missingGroups } from './variants.ts';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goods: Goods;
  /** Shown until a variant is chosen. */
  priceText: string;
  choice: Choice;
  onChoice: (choice: Choice) => void;
  wanted: number;
  onWanted: (quantity: number) => void;
  confirmText: string;
  /** Only called with a complete choice. */
  onConfirm: (values: string[], quantity: number) => void;
};

export function VariantSheet({ open, onOpenChange, goods, priceText, choice, onChoice, ...props }: Props) {
  const { picture, groups, variants, colourPictures } = goods;
  const { wanted, onWanted, confirmText, onConfirm } = props;
  const [checked, setChecked] = useState(false);
  const options = useRef<HTMLDivElement>(null);

  const variant = findVariant(variants, choice);
  const missing = missingGroups(groups, choice);
  const chosen = choice.filter((value) => value !== undefined);
  const stock = variant?.stock ?? variants.reduce((sum, each) => sum + each.stock, 0);
  const quantity = Math.min(wanted, stock);

  const changeOpen = (next: boolean) => {
    setChecked(false);
    onOpenChange(next);
  };
  const confirm = () => {
    if (!variant) {
      setChecked(true);
      const first = groups.findIndex(({ name }) => name === missing[0]);
      options.current?.querySelectorAll('fieldset')[first]?.querySelector<HTMLElement>('button:enabled')?.focus();
      return;
    }
    setChecked(false);
    onConfirm(variant.values, quantity);
  };

  return (
    <Sheet open={open} onOpenChange={changeOpen}>
      <SheetContent closeLabel={text.close}>
        <SheetTitle className="sr-only">{text.sheetTitle}</SheetTitle>
        <div className="flex gap-3 border-b border-line p-3 pr-12">
          <Picture
            src={colourPictures[choice[0] ?? ''] ?? picture}
            alt=""
            size={96}
            className="size-24 shrink-0 rounded-box border border-line"
          />
          <div className="flex min-w-0 flex-col justify-end" aria-live="polite">
            <p className="text-lead font-bold text-brand">{variant ? formatMoney(variant.price, 'VND') : priceText}</p>
            <p className="text-small text-muted">{text.stock(stock)}</p>
            {groups.length > 0 && (
              <p className="text-small">{missing.length > 0 ? text.choose(missing) : text.chosen(chosen)}</p>
            )}
          </div>
        </div>

        <div ref={options} className="flex min-h-0 grow flex-col gap-4 overflow-y-auto p-3">
          {groups.map(({ name, values }, group) => (
            <fieldset key={name}>
              <legend className={`mb-2 font-semibold ${checked && missing.includes(name) ? 'text-destructive' : ''}`}>
                {name}
              </legend>
              <div className="flex flex-wrap gap-2">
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
                      className={`flex min-h-11 min-w-14 items-center justify-center gap-2 rounded-box border border-input pr-3 text-small disabled:border-dashed disabled:bg-soft disabled:text-muted disabled:line-through aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:font-semibold aria-pressed:text-brand-dark aria-pressed:ring-1 aria-pressed:ring-brand ${colourPicture ? 'pl-1.5' : 'pl-3'}`}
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
            </fieldset>
          ))}

          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold">{text.quantity}</span>
            <QuantityStepper label={text.quantity} quantity={quantity} stock={stock} onChange={onWanted} />
          </div>
        </div>

        <div className="border-t border-line p-2 pb-[max(--spacing(2),env(safe-area-inset-bottom))]">
          {checked && missing.length > 0 && (
            <p role="alert" className="mb-2 flex items-center gap-2 px-1 text-small text-destructive">
              <CircleAlert className="size-4 shrink-0" />
              {text.missing(missing)}
            </p>
          )}
          <Button className="w-full" onClick={confirm}>
            {confirmText}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
