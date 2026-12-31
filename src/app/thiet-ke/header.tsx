import ArrowLeft from 'lucide-react/icons/arrow-left';
import ChevronRight from 'lucide-react/icons/chevron-right';
import ClipboardList from 'lucide-react/icons/clipboard-list';
import Search from 'lucide-react/icons/search';
import User from 'lucide-react/icons/user';
import type { ComponentProps, ReactNode } from 'react';
import { authTexts, designTexts, orderTexts, texts } from '../../texts.ts';
import { LOGIN_PATH, nextPath, withNext } from './dang-nhap/next-path.ts';
import { ORDERS_PATH } from './don-mua/orders.ts';
import { CartButton } from './preview-provider.tsx';
import { ResultsLink } from './results-link.tsx';
import { SEARCH_PATH } from './search.ts';

/** `card`: the id of a product. The link then leads back to the results it was opened from. */
type Place = { href: string; label: string; card?: string };
type Props = {
  /** The arrow of a phone. A desktop has breadcrumbs instead: `way`, then `here`. */
  back: Place;
  way?: Place[];
  /** This page. The log-in leads back to it. */
  here: Place;
  q?: string;
  /** In place of the search field on a phone, above the content on a desktop. */
  title?: string;
  /** Classes around the title, for a desktop. */
  titleLook?: string;
  /** Whether a phone shows the cart next to a title. */
  cart?: boolean;
  /** A second row that stays with the bar of a phone. */
  children?: ReactNode;
};

type PlaceLinkProps = { to: Place } & Omit<ComponentProps<'a'>, 'href'>;

function PlaceLink({ to: { href, card }, children, ...props }: PlaceLinkProps) {
  return card ? (
    <ResultsLink href={href} card={card} {...props}>
      {children}
    </ResultsLink>
  ) : (
    <a href={href} {...props}>
      {children}
    </a>
  );
}

/** The coloured bar stays at the top. On a desktop the header is no box of its own (`contents`), so that the bar can stay
 *  while the breadcrumbs and the title scroll away. */
export function Header({ back, way = [], here, q = '', title, titleLook = 'lg:mb-3', cart = false, children }: Props) {
  const account = [
    { Icon: ClipboardList, label: orderTexts.title, href: ORDERS_PATH },
    { Icon: User, label: authTexts.logIn, href: withNext(LOGIN_PATH, nextPath(here.href)) },
  ];
  return (
    <header className="sticky top-0 z-10 lg:contents">
      <div className="bg-brand text-on-brand lg:sticky lg:top-0 lg:z-10">
        <div className="shop-width flex h-14 items-center gap-1 lg:h-16 lg:gap-5">
          <PlaceLink
            to={back}
            aria-label={back.label}
            className="grid size-11 shrink-0 place-items-center outline-on-brand lg:hidden"
          >
            <ArrowLeft />
          </PlaceLink>
          <a
            href="/"
            aria-label={texts.homeLink}
            translate="no"
            className="-mx-2 hidden rounded-box px-2 py-2 text-title font-bold tracking-wide outline-on-brand hover:bg-brand-dark lg:block"
          >
            {texts.siteName}
          </a>
          <search className={`grow lg:max-w-160 ${title ? 'max-lg:hidden' : ''}`}>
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
                className="absolute top-0 right-0 grid size-11 place-items-center rounded-box text-brand lg:hover:bg-brand-soft"
              >
                <Search className="size-5" />
              </button>
            </form>
          </search>
          <div className="ml-auto hidden lg:flex">
            {account.map(({ Icon, label, href }) => (
              <a
                key={label}
                href={href}
                className="flex min-h-11 items-center gap-2 rounded-box px-3 text-small font-semibold whitespace-nowrap outline-on-brand hover:bg-brand-dark"
              >
                <Icon className="size-5" />
                {label}
              </a>
            ))}
          </div>
          <div className={title ? `max-lg:ml-auto ${cart ? '' : 'max-lg:hidden'}` : ''}>
            <CartButton />
          </div>
        </div>
      </div>

      <nav aria-label={designTexts.way} className="hidden lg:block">
        <ol className="shop-width flex h-12 items-center text-small text-muted">
          {[{ href: '/', label: designTexts.home }, ...way].map((place) => (
            <li key={place.label} className="flex shrink-0 items-center">
              <PlaceLink to={place} className="flex min-h-11 items-center hover:text-brand hover:underline">
                {place.label}
              </PlaceLink>
              <ChevronRight className="mx-1.5 size-4" />
            </li>
          ))}
          <li aria-current="page" className="truncate text-ink">
            {here.label}
          </li>
        </ol>
      </nav>

      {title && (
        // On a phone it lies over the bar, between the arrow and the cart, and lets taps through.
        <div
          className={`shop-width max-lg:pointer-events-none max-lg:absolute max-lg:inset-x-0 max-lg:top-0 max-lg:flex max-lg:h-14 max-lg:items-center max-lg:text-on-brand ${titleLook}`}
        >
          <h1
            className={`min-w-0 grow truncate text-lead font-semibold max-lg:ml-12 lg:text-title lg:font-bold ${cart ? 'max-lg:mr-12' : ''}`}
          >
            {title}
          </h1>
        </div>
      )}
      {children}
    </header>
  );
}
