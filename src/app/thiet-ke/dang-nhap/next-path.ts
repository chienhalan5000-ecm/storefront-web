// Where a buyer goes after logging in. The address comes from outside, so it is never used as it is.
import { SEARCH_PATH } from '../search.ts';

export const LOGIN_PATH = '/thiet-ke/dang-nhap';
export const REGISTER_PATH = '/thiet-ke/dang-ky';

/** `next` when it is a page of the preview, otherwise the search. It is read the way a browser reads it: `\\` counts as
 *  `/`, and `..` is resolved, before anything is compared. */
export function nextPath(next: string | string[] | undefined): string {
  if (typeof next !== 'string' || !next.startsWith('/thiet-ke/')) return SEARCH_PATH;
  const url = URL.parse(next, 'http://preview.invalid');
  if (url?.host !== 'preview.invalid' || !url.pathname.startsWith('/thiet-ke/')) return SEARCH_PATH;
  if ([LOGIN_PATH, REGISTER_PATH].includes(url.pathname)) return SEARCH_PATH;
  return url.pathname + url.search + url.hash;
}

/** The other form with the same page to go to. `next` is already checked. */
export function withNext(path: string, next: string): string {
  return next === SEARCH_PATH ? path : `${path}?${new URLSearchParams({ next }).toString()}`;
}
