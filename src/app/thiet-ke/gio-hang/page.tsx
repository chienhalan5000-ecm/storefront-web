import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { cartTexts as text } from '../../../texts.ts';
import { Header } from '../header.tsx';
import { previewOnly } from '../preview-only.ts';
import { SEARCH_PATH } from '../search.ts';
import { CartView } from './cart-view.tsx';

export const metadata: Metadata = { title: text.title };

/** Back to the results or the product the buyer came from. Only the path of the referring address is used. */
async function cameFrom(): Promise<string> {
  const referer = URL.parse((await headers()).get('referer') ?? '');
  if (referer?.pathname === SEARCH_PATH) return referer.pathname + referer.search;
  return /^\/thiet-ke\/san-pham\/\d+$/.exec(referer?.pathname ?? '')?.[0] ?? SEARCH_PATH;
}

export default async function CartPage() {
  previewOnly();
  return (
    <>
      <Header
        back={{ href: await cameFrom(), label: text.back }}
        here={{ href: '/thiet-ke/gio-hang', label: text.title }}
        title={text.title}
      />
      <CartView />
    </>
  );
}
