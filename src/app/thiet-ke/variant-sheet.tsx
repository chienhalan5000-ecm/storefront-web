'use client';
// The sheet for choosing a variant and a quantity: on the product page of a phone, and in the cart to change an item.
import { useRef, useState } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Sheet, SheetContent, SheetTitle } from '../../components/ui/sheet.tsx';
import { formatMoney } from '../../format.ts';
import { purchaseTexts as text } from '../../texts.ts';
import type { Goods } from './gio-hang/cart.ts';
import { Picture } from './picture.tsx';
import { focusMissing, MissingText, offer, VariantOptions } from './variant-options.tsx';
import { type Choice, missingGroups } from './variants.ts';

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
  const { picture, groups, colourPictures } = goods;
  const { wanted, onWanted, confirmText, onConfirm } = props;
  const [checked, setChecked] = useState(false);
  const options = useRef<HTMLDivElement>(null);

  const { variant, stock, quantity } = offer(goods, choice, wanted);
  const missing = missingGroups(groups, choice);
  const chosen = choice.filter((value) => value !== undefined);

  const changeOpen = (next: boolean) => {
    setChecked(false);
    onOpenChange(next);
  };
  const confirm = () => {
    setChecked(!variant);
    if (variant) onConfirm(variant.values, quantity);
    else focusMissing(options.current, goods, choice);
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

        <VariantOptions
          ref={options}
          goods={goods}
          choice={choice}
          onChoice={onChoice}
          wanted={wanted}
          onWanted={onWanted}
          checked={checked}
        />

        <div className="border-t border-line p-2 pb-[max(--spacing(2),env(safe-area-inset-bottom))]">
          {checked && missing.length > 0 && <MissingText missing={missing} className="mb-2 px-1" />}
          <Button className="w-full" onClick={confirm}>
            {confirmText}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
