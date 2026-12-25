// The cart of the design preview: grouped by shop, holds neither stock nor price (business document, 4.4). Every function
// returns a new cart. ECM-10 replaces the data, the rules on screen stay.
import type { Product, Variant } from '../catalogue.ts';
import { findVariant } from '../variants.ts';

/** What the cart has to know of a product. */
export type Goods = Pick<Product, 'id' | 'name' | 'groups' | 'variants' | 'colourPictures'> & {
  picture: string;
  shop: Pick<Product['shop'], 'name' | 'place'>;
};
export type Line = {
  goods: Goods;
  values: string[];
  quantity: number;
  chosen: boolean;
  /** The price when the buyer added it, or last agreed to it. */
  priceSeen: number;
};
export type Cart = Line[];

export function goodsOf({ id, name, groups, variants, colourPictures, pictures, shop }: Product): Goods {
  const { name: shopName, place } = shop;
  return { id, name, groups, variants, colourPictures, picture: pictures[0]!, shop: { name: shopName, place } };
}

export function variantOf({ goods, values }: Pick<Line, 'goods' | 'values'>): Variant {
  return findVariant(goods.variants, values)!;
}
export const priceOf = (line: Line): number => variantOf(line).price;
export const soldOut = (line: Line): boolean => variantOf(line).stock === 0;
export const lineId = ({ goods, values }: Line): string => [goods.id, ...values].join('/');
export const pictureOf = ({ goods, values }: Line): string => goods.colourPictures[values[0] ?? ''] ?? goods.picture;

export const chosenLines = (cart: Cart): Line[] => cart.filter(({ chosen }) => chosen);
/** Pieces, not lines: the same number as in the header. */
export const countOf = (lines: Line[]): number => lines.reduce((sum, { quantity }) => sum + quantity, 0);
export const valueOf = (lines: Line[]): number => lines.reduce((sum, line) => sum + line.quantity * priceOf(line), 0);

/** In the order in which the shops first appear. */
export function byShop(cart: Cart): { name: string; place: string; lines: Line[] }[] {
  const names = [...new Set(cart.map(({ goods }) => goods.shop.name))];
  return names.map((name) => {
    const lines = cart.filter(({ goods }) => goods.shop.name === name);
    return { ...lines[0]!.goods.shop, lines };
  });
}

const within = (line: Pick<Line, 'goods' | 'values'>, quantity: number) =>
  Math.max(1, Math.min(quantity, variantOf(line).stock));

export function lineOf(goods: Goods, values: string[], quantity: number): Line {
  const line = { goods, values, quantity: within({ goods, values }, quantity), chosen: true, priceSeen: 0 };
  return { ...line, priceSeen: priceOf(line) };
}

const update = (cart: Cart, id: string, change: (line: Line) => Line) =>
  cart.map((line) => (lineId(line) === id ? change(line) : line));

/** New goods come first. What is already there gets more pieces. */
export function addLine(cart: Cart, line: Line): Cart {
  const id = lineId(line);
  if (!cart.some((other) => lineId(other) === id)) return [line, ...cart];
  return update(cart, id, (old) => ({ ...line, quantity: within(line, old.quantity + line.quantity) }));
}

/** Straight to checkout with this line alone; the rest stays in the cart. */
export function buyNow(cart: Cart, line: Line): Cart {
  const id = lineId(line);
  return [line, ...cart.filter((other) => lineId(other) !== id).map((other) => ({ ...other, chosen: false }))];
}

export function choose(cart: Cart, ids: string[], chosen: boolean): Cart {
  return cart.map((line) => (ids.includes(lineId(line)) ? { ...line, chosen: chosen && !soldOut(line) } : line));
}

export function setQuantity(cart: Cart, id: string, quantity: number): Cart {
  return update(cart, id, (line) => ({ ...line, quantity: within(line, quantity) }));
}

/** Keeps its place. When the cart has the new variant already, both become one line. */
export function changeVariant(cart: Cart, id: string, values: string[], quantity: number): Cart {
  const old = cart.find((line) => lineId(line) === id)!;
  const line = { ...lineOf(old.goods, values, quantity), chosen: old.chosen || soldOut(old) };
  if (lineId(line) !== id && cart.some((other) => lineId(other) === lineId(line))) {
    return addLine(remove(cart, id), line);
  }
  return update(cart, id, () => line);
}

export function remove(cart: Cart, id: string): Cart {
  return cart.filter((line) => lineId(line) !== id);
}

/** The buyer has seen the new prices and agrees. */
export function agreeToPrices(cart: Cart): Cart {
  return cart.map((line) => (line.chosen ? { ...line, priceSeen: priceOf(line) } : line));
}
