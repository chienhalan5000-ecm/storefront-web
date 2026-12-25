import type { Product } from '../catalogue.ts';
import { Picture } from '../picture.tsx';
import { PriceFrom } from '../price.tsx';
import { RatingAndSold } from '../social-proof.tsx';

/** One place in the grid; the whole card is the link. `eager` for the cards a phone shows first. */
export function ProductCard({ product, eager }: { product: Product; eager: boolean }) {
  return (
    <li id={`sp-${product.id}`} className="scroll-mt-28 lg:scroll-mt-20">
      <a
        href={`/thiet-ke/san-pham/${product.id}`}
        className="flex h-full flex-col overflow-hidden rounded-box border border-line bg-page hover:border-brand lg:transition-shadow lg:hover:shadow-md"
      >
        <Picture
          src={product.pictures[0]!}
          alt=""
          size={400}
          loading={eager ? 'eager' : 'lazy'}
          className="aspect-square w-full"
        />
        <div className="flex grow flex-col gap-1 p-2">
          <h2 className="line-clamp-2 min-h-[2lh] text-small text-wrap">{product.name}</h2>
          <PriceFrom product={product} />
          <div className="mt-auto">
            <RatingAndSold product={product} />
            <p className="truncate text-small text-muted">{product.shop.place}</p>
          </div>
        </div>
      </a>
    </li>
  );
}
