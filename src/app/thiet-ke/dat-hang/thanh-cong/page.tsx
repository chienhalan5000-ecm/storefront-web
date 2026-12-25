import type { Metadata } from 'next';
import { placedTexts as text } from '../../../../texts.ts';
import { previewOnly } from '../../preview-only.ts';
import { CartButton } from '../../preview-provider.tsx';
import { SEARCH_PATH } from '../../search.ts';
import { TitleHeader } from '../../title-header.tsx';
import { exampleOrder } from '../states.ts';
import { Placed } from './placed.tsx';

export const metadata: Metadata = { title: text.title };

export default function PlacedPage() {
  previewOnly();
  return (
    <>
      <TitleHeader back={{ href: SEARCH_PATH, label: text.back }} title={text.title}>
        <CartButton />
      </TitleHeader>
      <Placed example={exampleOrder} />
    </>
  );
}
