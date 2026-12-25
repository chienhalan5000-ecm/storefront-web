'use client';
// Everything on the product page that depends on a choice: the row with the chosen variant, the bar with the buy buttons,
// and the sheet they open.
import ChevronRight from 'lucide-react/icons/chevron-right';
import { useState } from 'react';
import { Button } from '../../../../components/ui/button.tsx';
import { purchaseTexts as text } from '../../../../texts.ts';
import { addLine, buyNow, type Goods, lineOf } from '../../gio-hang/cart.ts';
import { Picture } from '../../picture.tsx';
import { ChatButton, usePreview } from '../../preview-provider.tsx';
import { VariantSheet } from '../../variant-sheet.tsx';
import { type Choice, findVariant, missingGroups } from '../../variants.ts';

/** `priceText` is shown until a variant is chosen. */
type Props = { goods: Goods; priceText: string };

export function Purchase({ goods, priceText }: Props) {
  const { groups, variants, colourPictures } = goods;
  const { cart, setCart, say } = usePreview();
  const [open, setOpen] = useState(false);
  const [goal, setGoal] = useState<'cart' | 'buy'>('cart');
  const [choice, setChoice] = useState<Choice>(groups.map(() => undefined));
  const [wanted, setWanted] = useState(1);

  const variant = findVariant(variants, choice);
  const missing = missingGroups(groups, choice);

  const start = (next: typeof goal) => {
    setGoal(next);
    setOpen(true);
  };
  const confirm = (values: string[], quantity: number) => {
    const line = lineOf(goods, values, quantity);
    if (goal === 'buy') {
      setCart(buyNow(cart, line));
      window.location.assign('/thiet-ke/dat-hang');
      return;
    }
    setCart(addLine(cart, line));
    say(text.added(quantity));
    setOpen(false);
  };

  return (
    <>
      {groups.length > 0 && (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => start('cart')}
          className="mt-2 flex min-h-14 w-full items-center gap-3 bg-page px-3 text-left lg:mt-0 lg:rounded-box lg:border lg:border-line lg:hover:border-brand"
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
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-page pb-[env(safe-area-inset-bottom)] lg:static lg:mt-4 lg:border-0"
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
        onConfirm={confirm}
      />
    </>
  );
}
