import { formatMoney } from '../../format.ts';
import { designTexts } from '../../texts.ts';
import type { Product } from './catalogue.ts';
import { priceRange } from './search.ts';

/** "từ 150.000 ₫" when the variants differ. */
export function PriceFrom({ product }: { product: Product }) {
  const [lowest, highest] = priceRange(product);
  return (
    <p className="font-bold text-brand">
      {lowest < highest && <span className="text-small font-normal">{designTexts.from} </span>}
      {formatMoney(lowest, 'VND')}
    </p>
  );
}
