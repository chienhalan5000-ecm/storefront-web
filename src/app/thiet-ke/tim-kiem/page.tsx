import type { Metadata } from 'next';
import ArrowDown from 'lucide-react/icons/arrow-down';
import ArrowUp from 'lucide-react/icons/arrow-up';
import ChevronsUpDown from 'lucide-react/icons/chevrons-up-down';
import SearchX from 'lucide-react/icons/search-x';
import X from 'lucide-react/icons/x';
import { buttonVariants } from '../../../components/ui/button.tsx';
import { formatMoney, formatMoneyRange } from '../../../format.ts';
import { designTexts } from '../../../texts.ts';
import { categories } from '../catalogue.ts';
import { Header } from '../header.tsx';
import { previewOnly } from '../preview-only.ts';
import { address, parseQuery, type Query, search } from '../search.ts';
import { FilterForm } from './filter-form.tsx';
import { FilterSheet } from './filter-sheet.tsx';
import { ProductCard } from './product-card.tsx';

export const metadata: Metadata = { title: designTexts.search.title };

const text = designTexts.search;
const PAGE_SIZE = 20; // full rows with 2, 4 and 5 columns

function SortRow({ query, filterCount }: { query: Query; filterCount: number }) {
  const { sort } = query;
  const PriceIcon = sort === 'price_asc' ? ArrowUp : sort === 'price_desc' ? ArrowDown : ChevronsUpDown;
  const priceLabel = sort === 'price_asc' ? text.priceUp : sort === 'price_desc' ? text.priceDown : text.price;
  const links = [
    { label: text.relevance, current: sort === 'relevance', next: 'relevance' as const },
    { label: text.newest, current: sort === 'newest', next: 'newest' as const },
    {
      label: text.price,
      current: sort === 'price_asc' || sort === 'price_desc',
      next: sort === 'price_asc' ? ('price_desc' as const) : ('price_asc' as const),
    },
  ];
  return (
    // On a desktop it stands right of the number of results, which begins the main part: hence the negative margin.
    <div className="border-b border-line bg-page lg:pointer-events-none lg:z-1 lg:-mb-11 lg:border-0 lg:bg-transparent">
      <div className="shop-width grid grid-cols-4 lg:flex lg:justify-end">
        <nav aria-label={text.sortLabel} className="contents lg:pointer-events-auto lg:flex lg:items-center lg:gap-2">
          <span aria-hidden="true" className="mr-1 hidden text-small text-muted lg:block">
            {text.sortLabel}
          </span>
          {links.map(({ label, current, next }) => (
            <a
              key={next}
              href={address(query, { sort: next })}
              aria-current={current ? 'true' : undefined}
              aria-label={label === text.price ? priceLabel : undefined}
              className="flex min-h-11 items-center justify-center gap-0.5 border-b-2 border-transparent text-small aria-[current=true]:border-brand aria-[current=true]:font-semibold aria-[current=true]:text-brand lg:rounded-box lg:border lg:border-line lg:bg-page lg:px-4 lg:hover:border-brand"
            >
              {label}
              {label === text.price && <PriceIcon className="size-3.5" />}
            </a>
          ))}
        </nav>
        <FilterSheet
          label={text.filter}
          heading={text.filterHeading}
          closeLabel={text.close}
          count={filterCount}
          countLabel={text.filterCount(filterCount)}
        >
          <FilterForm query={query} />
        </FilterSheet>
      </div>
    </div>
  );
}

/** One chip per filter; a tap removes that one. */
function activeFilters(query: Query): { label: string; href: string }[] {
  const { min, max } = query;
  const chips = categories
    .filter(({ id }) => query.categories.includes(id))
    .map(({ id, name }) => ({
      label: name,
      href: address(query, { categories: query.categories.filter((other) => other !== id) }),
    }));
  if (min || max) {
    const label =
      min && max
        ? formatMoneyRange(min, max, 'VND')
        : min
          ? text.over(formatMoney(min, 'VND'))
          : text.under(formatMoney(max!, 'VND'));
    chips.push({ label, href: address(query, { min: undefined, max: undefined }) });
  }
  return chips;
}

function EmptyResult({ query, filtered }: { query: Query; filtered: boolean }) {
  return (
    <div className="flex flex-col items-center rounded-box bg-page px-4 py-10 text-center">
      <SearchX className="size-14 text-field" strokeWidth={1.25} />
      <h2 className="mt-3 text-lead font-bold">{text.emptyHeading}</h2>
      <ul className="mt-3 flex max-w-text list-disc flex-col gap-1 pl-5 text-left text-muted">
        {text.emptyAdvice.map((advice) => (
          <li key={advice}>{advice}</li>
        ))}
      </ul>
      {filtered && (
        <a
          href={address(query, { categories: [], min: undefined, max: undefined })}
          className={buttonVariants({ variant: 'outline', className: 'mt-5' })}
        >
          {text.clearFilters}
        </a>
      )}
      <p className="mt-6 text-small text-muted">{text.tryThese}</p>
      <ul className="mt-2 flex flex-wrap justify-center gap-2">
        {text.suggestions.map((q) => (
          <li key={q}>
            <a
              href={address(parseQuery({ q }))}
              className="flex min-h-11 items-center rounded-full bg-soft px-4 hover:bg-line"
            >
              {q}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function SearchPage({ searchParams }: PageProps<'/thiet-ke/tim-kiem'>) {
  previewOnly();
  const query = parseQuery(await searchParams);
  const found = search(query);
  const shown = found.slice(0, query.page * PAGE_SIZE);
  const next = found.slice(shown.length, shown.length + PAGE_SIZE);
  const chips = activeFilters(query);

  return (
    <>
      <Header
        back={{ href: '/', label: designTexts.backHome }}
        here={{ href: address(query), label: text.title }}
        q={query.q}
      >
        <SortRow query={query} filterCount={chips.length} />
      </Header>
      <main
        id="noi-dung"
        tabIndex={-1}
        className="shop-width grow py-2 outline-none lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-5 lg:pt-0 lg:pb-4"
      >
        <aside
          id="bo-loc"
          aria-label={text.filterHeading}
          className="mb-2 hidden scroll-mt-28 rounded-box border border-line bg-page target:block lg:sticky lg:top-20 lg:mb-0 lg:flex lg:max-h-[calc(100dvh-8rem)]"
        >
          <FilterForm query={query} />
        </aside>

        <div className="min-w-0 grow">
          <h1 className="px-1 py-1 text-small text-muted lg:mb-3 lg:flex lg:min-h-11 lg:items-center lg:p-0 lg:pr-110 lg:wrap-anywhere lg:text-lead lg:font-bold lg:text-ink">
            {text.found(found.length, query.q)}
          </h1>
          {chips.length > 0 && (
            <ul aria-label={text.activeFilters} className="flex flex-wrap gap-x-2">
              {chips.map(({ label, href }) => (
                <li key={label}>
                  <a href={href} className="group flex min-h-11 items-center text-small">
                    <span className="sr-only">{text.remove}</span>
                    <span className="flex items-center gap-1 rounded-full border border-brand bg-brand-soft py-1 pr-2 pl-3 group-hover:border-brand-dark">
                      {label}
                      <X className="size-4" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}

          {found.length === 0 ? (
            <EmptyResult query={query} filtered={chips.length > 0} />
          ) : (
            <ul className="mt-1 grid grid-cols-2 gap-2 min-[36rem]:grid-cols-3 md:grid-cols-4 min-[75rem]:grid-cols-5">
              {shown.map((product, index) => (
                <ProductCard key={product.id} product={product} eager={index < 6} />
              ))}
            </ul>
          )}

          {next.length > 0 && (
            <div className="mt-4 flex flex-col items-center gap-2">
              <p className="text-small text-muted">{text.shown(shown.length, found.length)}</p>
              <a
                href={`${address(query, { page: query.page + 1 })}#sp-${next[0]!.id}`}
                className={buttonVariants({ variant: 'outline', className: 'w-full sm:w-auto' })}
              >
                {text.more(next.length)}
              </a>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
