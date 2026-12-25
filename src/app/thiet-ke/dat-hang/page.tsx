import type { Metadata } from 'next';
import { checkoutTexts as text } from '../../../texts.ts';
import { previewOnly } from '../preview-only.ts';
import { TitleHeader } from '../title-header.tsx';
import { addresses } from './addresses.ts';
import { Checkout } from './checkout.tsx';
import { exampleOrder, stateLines, STATES } from './states.ts';

export const metadata: Metadata = { title: text.title };

export default async function CheckoutPage({ searchParams }: PageProps<'/thiet-ke/dat-hang'>) {
  previewOnly();
  const { state: wanted } = await searchParams;
  const state = STATES.find((each) => each === wanted);
  return (
    <>
      <TitleHeader back={{ href: '/thiet-ke/gio-hang', label: text.back }} title={text.title} />
      <Checkout
        saved={state === 'no-address' ? [] : addresses}
        fixedLines={state && stateLines(state)}
        example={exampleOrder}
      />
    </>
  );
}
