import { formatMoney } from '../../../format.ts';
import { orderTexts } from '../../../texts.ts';
import { Picture } from '../picture.tsx';
import type { Line } from './orders.ts';

/** The columns of `inColumns`: picture, name, unit price, quantity, amount. */
export const COLUMNS =
  'lg:grid lg:grid-cols-[4rem_minmax(0,1fr)_5.5rem_4.25rem_6rem] lg:items-center lg:gap-x-2 xl:grid-cols-[5rem_minmax(0,1fr)_6.5rem_4.5rem_6.5rem] xl:gap-x-3';

type Props = { line: Line; eager?: boolean; inColumns?: boolean };

/** Picture, name, variant, price and quantity. The same in the list and in an order, where a desktop has columns. */
export function GoodsLine({ line, eager = false, inColumns = false }: Props) {
  return (
    <>
      <Picture
        src={line.picture}
        alt=""
        size={80}
        loading={eager ? 'eager' : 'lazy'}
        className={`size-20 shrink-0 rounded-box border border-line ${inColumns ? 'lg:size-16 xl:size-20' : ''}`}
      />
      <span className={`flex min-w-0 grow flex-col ${inColumns ? 'lg:contents' : ''}`}>
        <span className="flex flex-col">
          <span className="line-clamp-2">{line.name}</span>
          <span className="text-small text-muted">{line.variant}</span>
        </span>
        <span
          className={`mt-auto flex items-baseline justify-between gap-2 ${inColumns ? 'lg:contents' : 'lg:justify-start lg:gap-3'}`}
        >
          <span className={inColumns ? 'lg:text-right' : ''}>{formatMoney(line.price, 'VND')}</span>
          <span className={`text-small text-muted ${inColumns ? 'lg:text-center' : ''}`}>
            {orderTexts.quantity(line.quantity)}
          </span>
          {inColumns && (
            <span className="hidden text-right font-semibold lg:block">
              <span className="sr-only">{orderTexts.columns.amount} </span>
              {formatMoney(line.price * line.quantity, 'VND')}
            </span>
          )}
        </span>
      </span>
    </>
  );
}
