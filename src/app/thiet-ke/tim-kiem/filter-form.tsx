import { buttonVariants } from '../../../components/ui/button.tsx';
import { formatMoney, formatMoneyRange } from '../../../format.ts';
import { designTexts } from '../../../texts.ts';
import { categories } from '../catalogue.ts';
import { address, type Query, SEARCH_PATH } from '../search.ts';
import { PriceFields } from './price-fields.tsx';

const text = designTexts.search;
const money = (amount: number) => formatMoney(amount, 'VND');

const QUICK_RANGES: { min?: number; max?: number; label: string }[] = [
  { max: 100_000, label: text.under(money(100_000)) },
  { min: 100_000, max: 200_000, label: formatMoneyRange(100_000, 200_000, 'VND') },
  { min: 200_000, max: 500_000, label: formatMoneyRange(200_000, 500_000, 'VND') },
  { min: 500_000, label: text.over(money(500_000)) },
];

/** A plain form that asks for a new address. The same one is in the column of a desktop and in the sheet of a phone. */
export function FilterForm({ query }: { query: Query }) {
  return (
    <form action={SEARCH_PATH} className="@container flex min-h-0 grow flex-col">
      {query.q && <input type="hidden" name="q" value={query.q} />}
      {query.sort !== 'relevance' && <input type="hidden" name="sort" value={query.sort} />}
      <div className="flex min-h-0 grow flex-col gap-5 overflow-y-auto p-3 lg:gap-4 lg:[scrollbar-width:thin]">
        <fieldset>
          <legend className="mb-2 font-semibold lg:mb-1">{text.category}</legend>
          <div className="grid gap-2 @min-[20rem]:grid-cols-2 lg:gap-0">
            {categories.map(({ id, name }) => (
              <label
                key={id}
                className="flex min-h-11 items-center gap-2 rounded-box border border-line px-2 text-small leading-tight has-checked:border-brand has-checked:bg-brand-soft has-checked:font-semibold lg:cursor-pointer lg:border-transparent lg:hover:bg-soft"
              >
                <input
                  type="checkbox"
                  name="category"
                  value={id}
                  defaultChecked={query.categories.includes(id)}
                  className="size-5 shrink-0 accent-brand"
                />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
        <PriceFields
          legend={text.priceRange}
          minLabel={text.min}
          maxLabel={text.max}
          min={query.min}
          max={query.max}
          ranges={QUICK_RANGES.map(({ min, max, label }) => ({
            min,
            max,
            label,
            href: address(query, { min, max }),
          }))}
        />
      </div>
      <div className="flex gap-2 border-t border-line p-2 pb-[max(--spacing(2),env(safe-area-inset-bottom))]">
        <a
          href={address(query, { categories: [], min: undefined, max: undefined })}
          className={buttonVariants({ variant: 'outline', className: 'flex-1' })}
        >
          {text.clear}
        </a>
        <button type="submit" className={buttonVariants({ className: 'flex-1' })}>
          {text.apply}
        </button>
      </div>
    </form>
  );
}
