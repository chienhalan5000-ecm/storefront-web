'use client';
// Everything on the product page that depends on a choice. A phone has a row with the chosen variant, a bar with the buy
// buttons, and the sheet they open; a desktop has the choice and the buttons on the page. There is one choice for both.
import ChevronRight from 'lucide-react/icons/chevron-right';
import { useRef, useState } from 'react';
import { Button } from '../../../../components/ui/button.tsx';
import { formatMoney } from '../../../../format.ts';
import { purchaseTexts as text } from '../../../../texts.ts';
import { addLine, buyNow, type Goods, lineOf } from '../../gio-hang/cart.ts';
import { Picture } from '../../picture.tsx';
import { ChatButton, usePreview } from '../../preview-provider.tsx';
import { focusMissing, offer, VariantOptions } from '../../variant-options.tsx';
import { VariantSheet } from '../../variant-sheet.tsx';
import { type Choice, missingGroups } from '../../variants.ts';

/** `priceText` is shown until a variant is chosen. */
type Props = { goods: Goods; priceText: string };
type Goal = 'cart' | 'buy';

export function Purchase({ goods, priceText }: Props) {
  const { groups, colourPictures } = goods;
  const { cart, setCart, say } = usePreview();
  const [open, setOpen] = useState(false);
  const [goal, setGoal] = useState<Goal>('cart');
  const [choice, setChoice] = useState<Choice>(groups.map(() => undefined));
  const [wanted, setWanted] = useState(1);
  const [checked, setChecked] = useState(false);
  const options = useRef<HTMLDivElement>(null);

  const { variant, quantity } = offer(goods, choice, wanted);
  const missing = missingGroups(groups, choice);

  const confirm = (to: Goal, values: string[], count: number) => {
    const line = lineOf(goods, values, count);
    if (to === 'buy') {
      setCart(buyNow(cart, line));
      window.location.assign('/thiet-ke/dat-hang');
      return;
    }
    setCart(addLine(cart, line));
    say(text.added(count));
    setOpen(false);
  };
  const start = (to: Goal) => {
    // The stylesheet decides whether the choice is on the page, so nothing here has to know the width.
    if (options.current!.offsetHeight === 0) {
      setGoal(to);
      setOpen(true);
      return;
    }
    setChecked(!variant);
    if (variant) confirm(to, variant.values, quantity);
    else focusMissing(options.current, goods, choice);
  };

  return (
    <>
      <div className="hidden lg:block">
        <div
          aria-live="polite"
          className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 rounded-box bg-soft px-4 py-3"
        >
          <p className="text-title font-bold text-brand">{variant ? formatMoney(variant.price, 'VND') : priceText}</p>
          {groups.length > 0 && (
            <p className="text-small text-muted">{variant ? text.chosen(variant.values) : text.choose(missing)}</p>
          )}
        </div>
        <VariantOptions
          ref={options}
          goods={goods}
          choice={choice}
          onChoice={setChoice}
          wanted={wanted}
          onWanted={setWanted}
          checked={checked}
          inPage
        />
      </div>

      {groups.length > 0 && (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => start('cart')}
          className="mt-2 flex min-h-14 w-full items-center gap-3 bg-page px-3 text-left lg:hidden"
        >
          <span className="shrink-0 text-small text-muted">{variant ? text.rowChosen : text.rowEmpty}</span>
          <span className="min-w-0 grow">{variant ? variant.values.join(', ') : missing.join(', ')}</span>
          {!variant && (
            <span className="flex shrink-0 gap-1">
              {Object.values(colourPictures)
                .slice(0, 3)
                .map((src) => (
                  <Picture key={src} src={src} alt="" size={32} className="size-8 rounded-box" />
                ))}
            </span>
          )}
          <ChevronRight className="size-5 shrink-0 text-muted" />
        </button>
      )}

      {/* `data-buy-bar`: the layout leaves room for it at the end of the page. */}
      <div
        data-buy-bar
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-page pb-[env(safe-area-inset-bottom)] lg:static lg:mt-6 lg:border-0"
      >
        <div className="flex items-center gap-2 p-2 lg:p-0">
          <ChatButton />
          <Button variant="outline" className="flex-1" onClick={() => start('cart')}>
            {text.addToCart}
          </Button>
          <Button className="flex-1" onClick={() => start('buy')}>
            {text.buyNow}
          </Button>
        </div>
      </div>

      <VariantSheet
        open={open}
        onOpenChange={setOpen}
        goods={goods}
        priceText={priceText}
        choice={choice}
        onChoice={setChoice}
        wanted={wanted}
        onWanted={setWanted}
        confirmText={goal === 'buy' ? text.buyNow : text.addToCart}
        onConfirm={(values, count) => confirm(goal, values, count)}
      />
    </>
  );
}
