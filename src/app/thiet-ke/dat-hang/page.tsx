import type { Metadata } from 'next';
import { cartTexts, checkoutTexts as text } from '../../../texts.ts';
import { Header } from '../header.tsx';
import { previewOnly } from '../preview-only.ts';
import { addresses } from './addresses.ts';
import { Checkout } from './checkout.tsx';
import { exampleOrder, stateLines, STATES } from './states.ts';

const CART_PATH = '/thiet-ke/gio-hang';

export const metadata: Metadata = { title: text.title };

export default async function CheckoutPage({ searchParams }: PageProps<'/thiet-ke/dat-hang'>) {
  previewOnly();
  const { state: wanted } = await searchParams;
  const state = STATES.find((each) => each === wanted);
  return (
    <>
      <Header
        back={{ href: CART_PATH, label: text.back }}
        way={[{ href: CART_PATH, label: cartTexts.title }]}
        here={{ href: '/thiet-ke/dat-hang', label: text.title }}
        title={text.title}
      />
      <Checkout
        saved={state === 'no-address' ? [] : addresses}
        fixedLines={state && stateLines(state)}
        example={exampleOrder}
      />
    </>
  );
}
