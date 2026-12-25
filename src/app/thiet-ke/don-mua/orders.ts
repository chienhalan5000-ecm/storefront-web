// Invented orders of one buyer, and the rules that the screens show. A buyer sees parcels: one per shop and order, each with
// its own delivery, amount and state (business document, 4.5 to 4.9). ECM-10 replaces the data with answers of the bff.
// Only for the server: the catalogue is large.
import { products, seeded } from '../catalogue.ts';
import { cancellationOf } from './cancellation.ts';

export type Status = 'waiting' | 'shipping' | 'delivered' | 'cancelled';
export type Step = 'placed' | 'pickedUp' | 'outForDelivery' | 'failedOnce' | 'delivered' | 'cancelled';
export type Event = { step: Step; at: Date };
export type Line = {
  productId: string;
  name: string;
  variant: string;
  picture: string;
  price: number;
  quantity: number;
  /** The part of the voucher of the platform; fixed when the order is placed. */
  voucher: number;
};
export type Parcel = {
  id: string;
  orderId: string;
  shop: string;
  status: Status;
  /** Oldest first. */
  events: Event[];
  lines: Line[];
  shipping: number;
  /** Why it was cancelled: one of the reasons of a buyer, or what happened without him. */
  reason?: string;
};
export type Address = { name: string; phone: string; line: string };
export type Action = 'cancel' | 'return' | 'review' | 'buyAgain';

export const ORDERS_PATH = '/thiet-ke/don-mua';
export const TABS = ['all', 'waiting', 'shipping', 'delivered', 'cancelled'] as const;
export type Tab = (typeof TABS)[number];

/** The moment that the invented orders were made for. */
export const NOW = new Date('2026-12-25T12:00:00+07:00');
export const address: Address = {
  name: 'Trần Minh Anh',
  phone: '0900 000 123',
  line: 'Số 12, ngõ 34 phố Hoa Sen, Phường Cầu Giấy, Hà Nội',
};

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const sum = (list: number[]) => list.reduce((all, each) => all + each, 0);

/** By the value of each line, in whole dong. What is left over goes to the first lines, one each. */
export function split(amount: number, values: number[]): number[] {
  const parts = values.map((value) => Math.floor((amount * value) / sum(values)));
  const left = amount - sum(parts);
  return parts.map((part, index) => part + (index < left ? 1 : 0));
}

export type Amounts = { goods: number; shipping: number; voucher: number; total: number };

export function amountsOf({ lines, shipping }: Pick<Parcel, 'lines' | 'shipping'>): Amounts {
  const goods = sum(lines.map(({ price, quantity }) => price * quantity));
  const voucher = sum(lines.map((line) => line.voucher));
  return { goods, shipping, voucher, total: goods + shipping - voucher };
}

export const countOf = ({ lines }: Pick<Parcel, 'lines'>): number => sum(lines.map(({ quantity }) => quantity));

/** Monday to Friday in Vietnam. Public holidays are not known here. */
export function workingDaysAfter(moment: Date, days: number): Date {
  let at = moment.getTime();
  for (let left = days; left > 0;) {
    at += DAY;
    const weekday = new Date(at + 7 * HOUR).getUTCDay();
    if (weekday !== 0 && weekday !== 6) left--;
  }
  return new Date(at);
}

export const placedAt = ({ events }: Parcel): Date => events[0]!.at;
const deliveredAt = ({ events }: Parcel) => events.find(({ step }) => step === 'delivered')?.at;

/** 4.8: the shop has 2 working days for the handover, and after 4 the parcel is cancelled by itself. */
export const handoverBy = (parcel: Parcel): Date => workingDaysAfter(placedAt(parcel), 2);
export const cancelledAfter = (parcel: Parcel): Date => workingDaysAfter(placedAt(parcel), 4);

/** V2: 7 days from the delivery. `undefined` when nothing was delivered or the time is over. */
export function returnUntil(parcel: Parcel): Date | undefined {
  const until = (deliveredAt(parcel)?.getTime() ?? 0) + 7 * DAY;
  return until > NOW.getTime() ? new Date(until) : undefined;
}

/** What a buyer can do now, besides reading. The strongest one comes last. */
export function actionsOf(parcel: Parcel): Action[] {
  if (parcel.status === 'waiting') return ['cancel']; // 4.9: only before the carrier has it
  if (parcel.status === 'shipping') return [];
  if (parcel.status === 'cancelled') return ['buyAgain'];
  const actions: Action[] = ['buyAgain'];
  if (deliveredAt(parcel)!.getTime() + 30 * DAY > NOW.getTime()) actions.unshift('review'); // 4.12
  if (returnUntil(parcel)) actions.unshift('return');
  return actions;
}

/** `cookie` is what the browser of the buyer remembers of a cancelling in the preview. Anything can be in it. */
export function afterCancelling(parcel: Parcel, cookie: string | undefined): Parcel {
  const cancellation = cancellationOf(cookie);
  if (!cancellation || !actionsOf(parcel).includes('cancel')) return parcel;
  const { reason, at } = cancellation;
  return { ...parcel, status: 'cancelled', reason, events: [...parcel.events, { step: 'cancelled', at }] };
}

type Draft = Omit<Parcel, 'id' | 'orderId' | 'lines'> & { lines: Omit<Line, 'voucher'>[] };

/** One order: the voucher is split over all its lines, then each shop gets its parcel. */
function order(orderId: string, voucher: number, drafts: Draft[]): Parcel[] {
  const parts = split(
    voucher,
    drafts.flatMap(({ lines }) => lines.map(({ price, quantity }) => price * quantity)),
  );
  return drafts.map((draft, index) => ({
    ...draft,
    id: `${orderId}-${index + 1}`,
    orderId,
    lines: draft.lines.map((line) => ({ ...line, voucher: parts.shift()! })),
  }));
}

const picture = (path: string) => `/thiet-ke/anh/${path}/1`;

/** Section 5 of the business document. The same order is on the pages of checkout and of the seller. */
function exampleOrder(): Parcel[] {
  const waiting = {
    status: 'waiting' as const,
    events: [{ step: 'placed' as const, at: new Date('2026-12-25T09:12:00+07:00') }],
  };
  return order('ECM2612250001', 80_000, [
    {
      ...waiting,
      shop: 'Nhà May An Nhiên',
      shipping: 30_000,
      lines: [
        {
          productId: '2001',
          name: 'Áo thun cổ tròn',
          variant: 'Trắng, M',
          picture: picture('ao-thun/trang'),
          price: 150_000,
          quantity: 2,
        },
        {
          productId: '2002',
          name: 'Quần vải ống đứng',
          variant: 'Đen, L',
          picture: picture('quan-jean/den'),
          price: 200_000,
          quantity: 1,
        },
      ],
    },
    {
      ...waiting,
      shop: 'Gốm Mộc Lam',
      shipping: 25_000,
      lines: [
        {
          productId: '2003',
          name: 'Bình gốm men lam',
          variant: '',
          picture: picture('binh-gom/mac-dinh'),
          price: 300_000,
          quantity: 1,
        },
      ],
    },
  ]);
}

/** What happened to a parcel, in hours after the order. `reason` is set when it was cancelled. */
type Course = { status: Status; steps: [Step, hours: number][]; reason?: string };
const COURSES = {
  late: { status: 'waiting', steps: [] },
  onTheWay: {
    status: 'shipping',
    steps: [
      ['pickedUp', 22],
      ['outForDelivery', 46],
    ],
  },
  pickedUp: { status: 'shipping', steps: [['pickedUp', 20]] },
  secondTry: {
    status: 'shipping',
    steps: [
      ['pickedUp', 25],
      ['outForDelivery', 70],
      ['failedOnce', 76],
    ],
  },
  delivered: {
    status: 'delivered',
    steps: [
      ['pickedUp', 21],
      ['outForDelivery', 47],
      ['delivered', 52],
    ],
  },
  byBuyer: { status: 'cancelled', steps: [['cancelled', 3]], reason: 'not-needed' },
  byShop: { status: 'cancelled', steps: [['cancelled', 6 * 24]], reason: 'not-handed-over' },
  notReceived: {
    status: 'cancelled',
    steps: [
      ['pickedUp', 24],
      ['outForDelivery', 50],
      ['failedOnce', 55],
      ['cancelled', 104],
    ],
    reason: 'not-received',
  },
} satisfies Record<string, Course>;

/** One entry per order, newest first: how many days ago, and what became of each parcel. */
const HISTORY: [daysAgo: number, courses: (keyof typeof COURSES)[]][] = [
  [2, ['pickedUp']],
  [3, ['late']],
  [4, ['onTheWay', 'delivered']],
  [5, ['secondTry']],
  [8, ['delivered']],
  [12, ['byBuyer']],
  [15, ['delivered', 'byShop']],
  [21, ['notReceived']],
  [27, ['delivered', 'delivered']],
  [48, ['delivered']],
];

export function createParcels(): Parcel[] {
  const random = seeded(42);
  const between = (from: number, to: number) => from + Math.floor(random() * (to - from + 1));
  const pick = <T>(list: readonly T[]): T => list[between(0, list.length - 1)]!;
  // Without the goods of the example, so that these orders stay the same when the catalogue gets them.
  const goods = products.filter(({ id }) => Number(id) < 2000);

  const others = HISTORY.flatMap(([daysAgo, courses]) => {
    const placed = NOW.getTime() - daysAgo * DAY - between(0, 300) * 60_000;
    const day = new Date(placed + 7 * HOUR).toISOString().slice(2, 10).replaceAll('-', '');
    const shops = new Set<string>();
    while (shops.size < courses.length) shops.add(pick(goods).shop.name);

    const drafts = [...shops].map((shop, index): Draft => {
      const course: Course = COURSES[courses[index]!];
      const own = goods.filter((product) => product.shop.name === shop);
      const chosen = new Set(Array.from({ length: between(1, 3) }, () => pick(own)));
      return {
        shop,
        status: course.status,
        ...(course.reason && { reason: course.reason }),
        events: [
          { step: 'placed', at: new Date(placed) },
          ...course.steps.map(([step, hours]) => ({
            step,
            at: new Date(placed + hours * HOUR + between(-50, 50) * 60_000),
          })),
        ],
        shipping: between(3, 7) * 5000,
        lines: [...chosen].map(({ id, name, variants, pictures, colourPictures }) => {
          const { values, price } = pick(variants);
          return {
            productId: id,
            name,
            variant: values.join(', '),
            picture: colourPictures[values[0] ?? ''] ?? pictures[0]!,
            price,
            quantity: random() < 0.25 ? 2 : 1,
          };
        }),
      };
    });
    const value = sum(
      drafts.map((draft) => amountsOf({ ...draft, lines: draft.lines.map((line) => ({ ...line, voucher: 0 })) }).goods),
    );
    // Every second order or so has a voucher: a tenth, at most 80.000.
    const voucher = random() < 0.5 ? Math.min(80_000, Math.floor(value / 10_000) * 1000) : 0;
    return order(`ECM${day}${String(between(2, 9999)).padStart(4, '0')}`, voucher, drafts);
  });
  return [...exampleOrder(), ...others];
}

export const parcels = createParcels();

export function parseTab(tab: string | string[] | undefined): Tab {
  return TABS.find((known) => known === tab) ?? 'all';
}

export const inTab = (list: Parcel[], tab: Tab): Parcel[] =>
  tab === 'all' ? list : list.filter(({ status }) => status === tab);
