// The states of checkout that can be opened by address, for the review: `?state=sold-out`. Only for the server.
import { type Cart, chosenLines, type Line, setQuantity, lineId } from '../gio-hang/cart.ts';
import { startCart } from '../gio-hang/start-cart.ts';
import { addresses } from './addresses.ts';
import { orderOf, quote, vouchers } from './order.ts';

export const STATES = ['no-address', 'price-changed', 'sold-out', 'cod-limit'] as const;
export type State = (typeof STATES)[number];

const example = chosenLines(startCart);
const [shirt, , vase] = example as [Line, Line, Line];

export const exampleOrder = orderOf(quote(example, vouchers[0], addresses[0]!.province));

const changed = (line: Line, change: { price?: number; stock?: number }): Cart =>
  example.map((each) => {
    if (each !== line) return each;
    const variants = each.goods.variants.map((variant) => ({ ...variant, ...change }));
    return { ...each, goods: { ...each.goods, variants } };
  });

/** What is being ordered in this state. */
export function stateLines(state: State): Cart {
  if (state === 'price-changed') return changed(shirt, { price: 160_000 }); // the example of 4.3
  if (state === 'sold-out') return changed(vase, { stock: 0 }); // the example of 4.5
  if (state === 'cod-limit') return setQuantity(example, lineId(vase), 16);
  return example;
}
