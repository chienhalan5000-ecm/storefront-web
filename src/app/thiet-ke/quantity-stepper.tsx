'use client';
import Minus from 'lucide-react/icons/minus';
import Plus from 'lucide-react/icons/plus';
import { purchaseTexts as text } from '../../texts.ts';

type Props = { label: string; quantity: number; stock: number; onChange: (quantity: number) => void };

export function QuantityStepper({ label, quantity, stock, onChange }: Props) {
  return (
    <fieldset aria-label={label} className="flex rounded-box border border-input">
      <button
        type="button"
        aria-label={text.less}
        disabled={quantity <= 1}
        onClick={() => onChange(quantity - 1)}
        className="grid size-11 place-items-center rounded-l-box enabled:hover:bg-soft disabled:text-line"
      >
        <Minus className="size-4" />
      </button>
      <output className="grid min-w-12 place-items-center border-x border-input font-semibold">{quantity}</output>
      <button
        type="button"
        aria-label={text.more}
        disabled={quantity >= stock}
        onClick={() => onChange(quantity + 1)}
        className="grid size-11 place-items-center rounded-r-box enabled:hover:bg-soft disabled:text-line"
      >
        <Plus className="size-4" />
      </button>
    </fieldset>
  );
}
