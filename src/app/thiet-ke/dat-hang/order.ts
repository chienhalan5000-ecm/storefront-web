// What an order costs: one parcel for each shop, one voucher of the platform for all (business document, 4.5 to 4.8 and 5).
// The services `pricing` and `shipping` will do this; here it is computed so that no amount is typed in.
import { byShop, countOf, type Line, priceOf, valueOf } from '../gio-hang/cart.ts';

export type Voucher = { id: string; percent?: number; most: number; from: number };
/** Invented. `most` is the ceiling, or the whole amount when there is no percentage. */
export const vouchers: Voucher[] = [
  { id: 'SAN10', percent: 10, most: 80_000, from: 200_000 },
  { id: 'SAN30K', most: 30_000, from: 250_000 },
  { id: 'SAN150K', most: 150_000, from: 1_500_000 },
];

export type Amounts = { goods: number; discount: number; shipping: number; total: number };
export type Quote = Amounts & { parcels: (Amounts & { shop: string; lines: Line[] })[] };
export type Order = {
  number: string;
  total: number;
  parcels: { number: string; shop: string; count: number; total: number }[];
};

export function discount(voucher: Voucher | undefined, goods: number): number {
  if (!voucher || goods < voucher.from) return 0;
  return voucher.percent ? Math.min(voucher.most, Math.floor((goods * voucher.percent) / 100)) : voucher.most;
}

/** By the value of each line, in whole dong. What is left over goes to the first lines, one each. */
export function split(amount: number, values: number[]): number[] {
  const all = values.reduce((sum, value) => sum + value, 0);
  const parts = values.map((value) => Math.floor((amount * value) / all));
  const left = amount - parts.reduce((sum, part) => sum + part, 0);
  return parts.map((part, index) => part + (index < left ? 1 : 0));
}

/** Invented: cheaper within one province. Without an address nobody knows it yet. */
function shippingFee(from: string, to: string | undefined): number {
  if (!to) return 0;
  return from === to ? 25_000 : 30_000;
}

const sum = (list: Amounts[], field: keyof Amounts) => list.reduce((all, amounts) => all + amounts[field], 0);

/** `province` is where the receiver lives. */
export function quote(lines: Line[], voucher: Voucher | undefined, province: string | undefined): Quote {
  const ordered = byShop(lines).flatMap((shop) => shop.lines); // the split goes through the lines as they are shown
  const parts = split(
    discount(voucher, valueOf(ordered)),
    ordered.map((line) => valueOf([line])),
  );
  const parcels = byShop(lines).map(({ name, place, lines: own }) => {
    const goods = valueOf(own);
    const off = own.reduce((all, line) => all + parts[ordered.indexOf(line)]!, 0);
    const shipping = shippingFee(place, province);
    return { shop: name, lines: own, goods, discount: off, shipping, total: goods - off + shipping };
  });
  return {
    parcels,
    goods: sum(parcels, 'goods'),
    discount: sum(parcels, 'discount'),
    shipping: sum(parcels, 'shipping'),
    total: sum(parcels, 'total'),
  };
}

/** V5 of the business document, still a proposal: the most that one order may cost with COD. */
export const codLimit = (hasDeliveredOrder: boolean): number => (hasDeliveredOrder ? 5_000_000 : 2_000_000);

export const priceChanges = (lines: Line[]): Line[] => lines.filter((line) => priceOf(line) !== line.priceSeen);

/** Under this name the last order is kept in the tab. */
export const ORDER = 'ecm-preview-order';
export const EXAMPLE_NUMBER = 'ECM2612250001';
const OTHER_NUMBER = 'ECM2612250002';

/** The order as it is kept for the next page. Only the example gets the number that the pages of the orders know. */
export function orderOf({ parcels, total }: Quote, example?: Order): Order {
  const withNumber = (number: string): Order => ({
    number,
    total,
    parcels: parcels.map(({ shop, lines, total: own }, index) => ({
      number: `${number}-${index + 1}`,
      shop,
      count: countOf(lines),
      total: own,
    })),
  });
  const order = withNumber(EXAMPLE_NUMBER);
  return !example || JSON.stringify(order) === JSON.stringify(example) ? order : withNumber(OTHER_NUMBER);
}
