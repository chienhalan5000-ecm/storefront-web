import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { buttonVariants } from '../../../../components/ui/button.tsx';
import { formatMoneyRange } from '../../../../format.ts';
import { designTexts } from '../../../../texts.ts';
import { categories, type Product, products } from '../../catalogue.ts';
import { goodsOf } from '../../gio-hang/cart.ts';
import { Header } from '../../header.tsx';
import { Picture } from '../../picture.tsx';
import { SoonButton } from '../../preview-provider.tsx';
import { previewOnly } from '../../preview-only.ts';
import { address, parseQuery, priceRange, SEARCH_PATH } from '../../search.ts';
import { Rating, RatingAndSold, Reviews } from '../../social-proof.tsx';
import { Purchase } from './purchase.tsx';

type Props = PageProps<'/thiet-ke/san-pham/[id]'>;
const text = designTexts.product;

async function load({ params }: Props): Promise<Product> {
  previewOnly();
  const { id } = await params;
  return products.find((product) => product.id === id) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await load(props)).name };
}

/** Back to the results the buyer came from, at the same card. Only the search words of the referring address are used. */
async function backToResults(id: string): Promise<string> {
  const referer = URL.parse((await headers()).get('referer') ?? '');
  return referer?.pathname === SEARCH_PATH ? `${SEARCH_PATH}${referer.search}#sp-${id}` : SEARCH_PATH;
}

/** Swiped sideways. Each picture carries its own "1/5", so this needs no JavaScript. */
function Gallery({ product }: { product: Product }) {
  const { pictures, name } = product;
  return (
    <div className="sm:max-lg:mx-auto sm:max-lg:max-w-112 lg:w-104 lg:shrink-0 xl:w-112">
      <section
        aria-label={text.pictures}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- so that the arrow keys can scroll it
        tabIndex={0}
        className="flex snap-x snap-mandatory overflow-x-auto bg-page [scrollbar-width:none] focus-visible:-outline-offset-3 lg:rounded-box"
      >
        {pictures.map((src, index) => (
          <div key={src} id={`anh-${index + 1}`} className="relative w-full shrink-0 snap-center scroll-mt-40">
            <Picture
              src={src}
              alt={text.picture(index + 1, name)}
              size={400}
              loading={index === 0 ? 'eager' : 'lazy'}
              className="aspect-square w-full"
            />
            <span className="absolute right-3 bottom-3 rounded-full bg-ink/75 px-2.5 py-0.5 text-tiny font-semibold text-page">
              {index + 1}/{pictures.length}
            </span>
          </div>
        ))}
      </section>
      <ul className="mt-2 hidden gap-2 lg:flex">
        {pictures.map((src, index) => (
          <li key={src} className="flex-1">
            <a href={`#anh-${index + 1}`} className="block rounded-box border border-line hover:border-brand">
              <Picture src={src} alt={text.picture(index + 1, name)} size={80} className="w-full rounded-box" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ShopCard({ shop }: Pick<Product, 'shop'>) {
  return (
    <section
      aria-label={shop.name}
      className="flex items-center gap-3 bg-page p-3 lg:gap-4 lg:rounded-box lg:px-5 lg:py-4"
    >
      <span
        aria-hidden="true"
        className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-soft text-lead font-bold text-brand"
      >
        {shop.name.split(' ').at(-2)?.[0]}
      </span>
      <div className="min-w-0 grow lg:flex lg:items-center lg:gap-8">
        <div className="min-w-0">
          <h2 className="truncate font-semibold">{shop.name}</h2>
          <p className="truncate text-small text-muted">{shop.place}</p>
        </div>
        <p className="flex items-center gap-2 text-small text-muted lg:border-l lg:border-line lg:py-2 lg:pl-8">
          <Rating rating={shop.rating} />
          <span className="border-l border-line pl-2">{text.productCount(shop.productCount)}</span>
        </p>
      </div>
      <SoonButton className={buttonVariants({ variant: 'outline', className: 'text-small' })}>
        {text.openShop}
      </SoonButton>
    </section>
  );
}

function Attributes({ attributes }: Pick<Product, 'attributes'>) {
  return (
    <section aria-labelledby="thong-tin" className="bg-page p-3 lg:rounded-box lg:p-5">
      <h2 id="thong-tin" className="font-bold">
        {text.attributes}
      </h2>
      <dl className="mt-1">
        {attributes.map(([name, value]) => (
          <div key={name} className="flex gap-3 border-t border-line py-2 text-small first:border-0 last:pb-0">
            <dt className="w-28 shrink-0 text-muted">{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Folded with CSS: the empty `<details>` is only the switch, so the whole text is always in the page. */
function Description({ description }: Pick<Product, 'description'>) {
  return (
    <section aria-labelledby="mo-ta" className="group bg-page p-3 max-lg:pb-0 lg:rounded-box lg:p-5">
      <h2 id="mo-ta" className="font-bold">
        {text.description}
      </h2>
      <div className="relative mt-1 max-h-[5lh] overflow-hidden group-has-open:max-h-none after:absolute after:inset-x-0 after:bottom-0 after:h-[2lh] after:bg-linear-to-t after:from-page group-has-open:after:hidden lg:max-h-none lg:after:hidden">
        {description.map((paragraph) => (
          <p key={paragraph} className="not-first:mt-2">
            {paragraph}
          </p>
        ))}
      </div>
      <details className="mt-2 border-t border-line lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center text-small font-semibold text-brand">
          <span className="group-has-open:hidden">{text.unfold}</span>
          <span className="hidden group-has-open:inline">{text.fold}</span>
        </summary>
      </details>
    </section>
  );
}

export default async function ProductPage(props: Props) {
  const product = await load(props);
  const priceText = formatMoneyRange(...priceRange(product), 'VND');
  const results = await backToResults(product.id);
  const category = categories.find(({ id }) => id === product.category)!;
  return (
    <>
      <Header
        back={{ href: results, label: designTexts.backToResults }}
        way={[
          { href: results, label: designTexts.search.title },
          { href: address(parseQuery({ category: product.category })), label: category.name },
        ]}
        here={{ href: `/thiet-ke/san-pham/${product.id}`, label: product.name }}
      />
      <main
        id="noi-dung"
        tabIndex={-1}
        className="flex w-full max-w-page grow flex-col gap-2 outline-none sm:mx-auto lg:max-w-shop lg:gap-4 lg:px-5 lg:pb-4"
      >
        <div className="lg:flex lg:gap-8 lg:rounded-box lg:bg-page lg:p-5">
          <Gallery product={product} />
          <div className="min-w-0 grow">
            <div className="flex flex-col gap-1 bg-page p-3 lg:p-0">
              {/* A desktop has the price of the choice, next to it. */}
              <p className="text-title font-bold text-brand lg:hidden">{priceText}</p>
              <h1 className="text-body font-semibold text-wrap lg:text-title">{product.name}</h1>
              <RatingAndSold product={product} />
            </div>
            <Purchase goods={goodsOf(product)} priceText={priceText} />
          </div>
        </div>
        <ShopCard shop={product.shop} />
        <div className="grid gap-2 lg:grid-cols-2 lg:gap-4">
          <Attributes attributes={product.attributes} />
          <Description description={product.description} />
        </div>
        <Reviews product={product} />
      </main>
    </>
  );
}
