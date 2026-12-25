// What is in the cart of the preview before the buyer has changed anything. Only for the server: the catalogue is large.
import { type Product, products } from '../catalogue.ts';
import { type Cart, goodsOf, lineOf } from './cart.ts';

const byId = (id: string): Product => products.find((product) => product.id === id)!;
/** The first product from `from` on with such a variant, so that both come from the generator. */
const line = (kind: string, inStock: boolean) => {
  const has = ({ stock }: { stock: number }) => stock > 0 === inStock;
  const product = products.find(({ pictures, variants }) => pictures[0]!.includes(`/${kind}/`) && variants.some(has))!;
  return { ...lineOf(goodsOf(product), product.variants.find(has)!.values, 1), chosen: false };
};
const dearer = line('den', true);

export const startCart: Cart = [
  lineOf(goodsOf(byId('2001')), ['Trắng', 'M'], 2),
  lineOf(goodsOf(byId('2002')), ['Đen', 'L'], 1),
  lineOf(goodsOf(byId('2003')), [], 1),
  { ...dearer, priceSeen: dearer.priceSeen - 20_000 },
  line('op-lung', false),
];
