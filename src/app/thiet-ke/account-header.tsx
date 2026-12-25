import ArrowLeft from 'lucide-react/icons/arrow-left';
import type { ReactNode } from 'react';
import { texts } from '../../texts.ts';
import { CartButton } from './preview-provider.tsx';

type Props = { back: { href: string; label: string }; title: string; cart?: boolean; children?: ReactNode };

/** The header of pages that are not for searching: their title instead of the search field. */
export function AccountHeader({ back, title, cart = true, children }: Props) {
  return (
    <header className="sticky top-0 z-10">
      <div className="bg-brand text-on-brand">
        <div className="shop-width flex h-14 items-center gap-1 lg:gap-4">
          <a
            href={back.href}
            aria-label={back.label}
            className="grid size-11 shrink-0 place-items-center outline-on-brand"
          >
            <ArrowLeft />
          </a>
          <a
            href="/"
            aria-label={texts.homeLink}
            translate="no"
            className="hidden py-2 text-title font-bold tracking-wide outline-on-brand lg:block"
          >
            {texts.siteName}
          </a>
          <h1 className="min-w-0 grow truncate text-lead font-semibold lg:border-l lg:border-on-brand/40 lg:pl-4">
            {title}
          </h1>
          {cart && <CartButton />}
        </div>
      </div>
      {children}
    </header>
  );
}
