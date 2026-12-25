import { formatMoney } from '../../../format.ts';
import { orderTexts } from '../../../texts.ts';
import { Picture } from '../picture.tsx';
import type { Line } from './orders.ts';

/** Picture, name, variant, price and quantity. The same in the list and in an order. */
export function GoodsLine({ line, eager = false }: { line: Line; eager?: boolean }) {
  return (
    <>
      <Picture
        src={line.picture}
        alt=""
        size={80}
        loading={eager ? 'eager' : 'lazy'}
        className="size-20 shrink-0 rounded-box border border-line"
      />
      <span className="flex min-w-0 grow flex-col">
        <span className="line-clamp-2">{line.name}</span>
        <span className="text-small text-muted">{line.variant}</span>
        <span className="mt-auto flex items-baseline justify-between gap-2">
          <span>{formatMoney(line.price, 'VND')}</span>
          <span className="text-small text-muted">{orderTexts.quantity(line.quantity)}</span>
        </span>
      </span>
    </>
  );
}
