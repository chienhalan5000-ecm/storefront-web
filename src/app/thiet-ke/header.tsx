import ArrowLeft from 'lucide-react/icons/arrow-left';
import Search from 'lucide-react/icons/search';
import type { ReactNode } from 'react';
import { designTexts, texts } from '../../texts.ts';
import { CartButton } from './preview-provider.tsx';
import { SEARCH_PATH } from './search.ts';

type Props = { back: { href: string; label: string }; q?: string; children?: ReactNode };

/** Stays at the top. `children` is a second row that stays with it. */
export function Header({ back, q = '', children }: Props) {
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
          <search className="grow lg:max-w-text">
            <form action={SEARCH_PATH} className="relative">
              <input
                type="search"
                name="q"
                defaultValue={q}
                aria-label={designTexts.searchLabel}
                placeholder={designTexts.searchPlaceholder}
                enterKeyHint="search"
                maxLength={100}
                className="h-11 w-full appearance-none rounded-box bg-page pr-11 pl-3 text-body text-ink outline-on-brand placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
              />
              <button
                type="submit"
                aria-label={designTexts.searchLabel}
                className="absolute top-0 right-0 grid size-11 place-items-center text-brand"
              >
                <Search className="size-5" />
              </button>
            </form>
          </search>
          <div className="lg:ml-auto">
            <CartButton />
          </div>
        </div>
      </div>
      {children}
    </header>
  );
}
