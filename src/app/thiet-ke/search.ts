// Search over the invented products. What the address means is the part that ECM-10 can keep.
import { categories, type Product, products } from './catalogue.ts';

export const SEARCH_PATH = '/thiet-ke/tim-kiem';
export const SORTS = ['relevance', 'newest', 'price_asc', 'price_desc'] as const;
type Sort = (typeof SORTS)[number];

export type Query = {
  q: string;
  sort: Sort;
  categories: string[];
  min: number | undefined;
  max: number | undefined;
  page: number;
};

/** "Áo Thun" and "ao thun" become the same text. */
export function fold(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
}

function price(text: string | undefined): number | undefined {
  return Number(text?.replace(/\D/g, '').slice(0, 12)) || undefined; // people write 150.000
}

/** Reads an address. Anything can be in it, so what makes no sense is ignored. */
export function parseQuery(params: Record<string, string | string[] | undefined>): Query {
  const all = (name: string) => [params[name] ?? []].flat();
  let [min, max] = [price(all('min')[0]), price(all('max')[0])];
  if (min && max && min > max) [min, max] = [max, min];
  return {
    q: (all('q')[0] ?? '').trim().slice(0, 100),
    sort: SORTS.find((sort) => sort === all('sort')[0]) ?? 'relevance',
    categories: categories.map(({ id }) => id).filter((id) => all('category').includes(id)),
    min,
    max,
    page: Math.max(1, Math.trunc(Number(all('page')[0])) || 1),
  };
}

/** The address of a search. A change starts again at the first page. */
export function address(query: Query, changes: Partial<Query> = {}): string {
  const { q, sort, categories: chosen, min, max, page } = { ...query, page: 1, ...changes };
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (sort !== 'relevance') params.set('sort', sort);
  for (const id of chosen) params.append('category', id);
  if (min) params.set('min', String(min));
  if (max) params.set('max', String(max));
  if (page > 1) params.set('page', String(page));
  return params.size > 0 ? `${SEARCH_PATH}?${params.toString()}` : SEARCH_PATH;
}

export function priceRange({ variants }: Pick<Product, 'variants'>): [lowest: number, highest: number] {
  const prices = variants.map((variant) => variant.price);
  return [Math.min(...prices), Math.max(...prices)];
}

const words = new Map(
  products.map(({ id, name, category }) => [
    id,
    fold(`${name} ${categories.find((entry) => entry.id === category)?.name}`).split(/[^\p{L}\p{N}]+/u),
  ]),
);

/** Every product that has all the words, in the wanted order. */
export function search({ q, sort, categories: chosen, min = 0, max = Infinity }: Query): Product[] {
  const wanted = fold(q).split(/\s+/).filter(Boolean);
  const found = products.filter(
    ({ id, category, variants }) =>
      wanted.every((part) => words.get(id)!.some((word) => word.startsWith(part))) &&
      (chosen.length === 0 || chosen.includes(category)) &&
      variants.some((variant) => variant.price >= min && variant.price <= max),
  );
  const orders: Record<Sort, (a: Product, b: Product) => number> = {
    relevance: (a, b) => b.soldCount - a.soldCount,
    newest: (a, b) => b.addedAt.getTime() - a.addedAt.getTime(),
    price_asc: (a, b) => priceRange(a)[0] - priceRange(b)[0],
    price_desc: (a, b) => priceRange(b)[0] - priceRange(a)[0],
  };
  return found.toSorted(orders[sort]);
}
