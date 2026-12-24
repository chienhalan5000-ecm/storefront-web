'use client';
// Everything on the product page that depends on a choice: the row with the chosen variant, the bar with the buy buttons,
// and the sheet they open.
import ChevronRight from 'lucide-react/icons/chevron-right';
import CircleAlert from 'lucide-react/icons/circle-alert';
import Minus from 'lucide-react/icons/minus';
import Plus from 'lucide-react/icons/plus';
import { useRef, useState } from 'react';
import { Button } from '../../../../components/ui/button.tsx';
import { Sheet, SheetContent, SheetTitle } from '../../../../components/ui/sheet.tsx';
import { formatMoney } from '../../../../format.ts';
import { purchaseTexts as text } from '../../../../texts.ts';
import type { Group, Variant } from '../../catalogue.ts';
import { Picture } from '../../picture.tsx';
import { ChatButton, usePreview } from '../../preview-provider.tsx';
import { canChoose, type Choice, findVariant, missingGroups } from '../../variants.ts';

type Props = {
  picture: string;
  groups: Group[];
  variants: Variant[];
  /** One picture for each value of the first group, when that is a colour. */
  colourPictures: Record<string, string>;
  /** Shown until a variant is chosen. */
  priceText: string;
};

export function Purchase({ picture, groups, variants, colourPictures, priceText }: Props) {
  const { addToCart, say } = usePreview();
  const [open, setOpen] = useState(false);
  const [goal, setGoal] = useState<'cart' | 'buy'>('cart');
  const [choice, setChoice] = useState<Choice>(groups.map(() => undefined));
  const [wanted, setWanted] = useState(1);
  const [checked, setChecked] = useState(false);
  const options = useRef<HTMLDivElement>(null);

  const variant = findVariant(variants, choice);
  const missing = missingGroups(groups, choice);
  const chosen = choice.filter((value) => value !== undefined);
  const stock = variant?.stock ?? variants.reduce((sum, each) => sum + each.stock, 0);
  const quantity = Math.min(wanted, stock);
  const goalText = goal === 'buy' ? text.buyNow : text.addToCart;

  const start = (next: typeof goal) => {
    setGoal(next);
    setChecked(false);
    setOpen(true);
  };
  const confirm = () => {
    if (!variant) {
      setChecked(true);
      const first = groups.findIndex(({ name }) => name === missing[0]);
      options.current?.querySelectorAll('fieldset')[first]?.querySelector<HTMLElement>('button:enabled')?.focus();
      return;
    }
    addToCart(quantity);
    say(goal === 'buy' ? text.bought : text.added(quantity));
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

      <Sheet open={open} onOpenChange={setOpen}>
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
              <p className="text-lead font-bold text-brand">
                {variant ? formatMoney(variant.price, 'VND') : priceText}
              </p>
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
                        onClick={() => setChoice(choice.with(group, selected ? undefined : value))}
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
              <fieldset aria-label={text.quantity} className="flex rounded-box border border-input">
                <button
                  type="button"
                  aria-label={text.less}
                  disabled={quantity <= 1}
                  onClick={() => setWanted(quantity - 1)}
                  className="grid size-11 place-items-center disabled:text-line"
                >
                  <Minus className="size-4" />
                </button>
                <output className="grid min-w-12 place-items-center border-x border-input font-semibold">
                  {quantity}
                </output>
                <button
                  type="button"
                  aria-label={text.more}
                  disabled={quantity >= stock}
                  onClick={() => setWanted(quantity + 1)}
                  className="grid size-11 place-items-center disabled:text-line"
                >
                  <Plus className="size-4" />
                </button>
              </fieldset>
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
              {goalText}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
