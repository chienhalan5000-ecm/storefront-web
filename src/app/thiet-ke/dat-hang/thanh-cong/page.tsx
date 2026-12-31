import type { Metadata } from 'next';
import { connection } from 'next/server';
import { orderTexts, placedTexts as text } from '../../../../texts.ts';
import { ORDERS_PATH } from '../../don-mua/orders.ts';
import { Header } from '../../header.tsx';
import { SEARCH_PATH } from '../../search.ts';
import { exampleOrder } from '../states.ts';
import { Placed } from './placed.tsx';

export const metadata: Metadata = { title: text.title };

export default async function PlacedPage() {
  await connection(); // an order belongs to one buyer, so its page is never kept
  return (
    <>
      <Header
        back={{ href: SEARCH_PATH, label: text.back }}
        way={[{ href: ORDERS_PATH, label: orderTexts.title }]}
        here={{ href: '/thiet-ke/dat-hang/thanh-cong', label: text.title }}
        title={text.title}
        // The upper part of the box that `Placed` goes on with; the space above the words is for its icon.
        titleLook="lg:max-w-224 lg:rounded-t-box lg:bg-page lg:pt-25 lg:text-center"
        cart
      />
      <Placed example={exampleOrder} />
    </>
  );
}
