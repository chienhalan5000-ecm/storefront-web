// Rating, sold count and reviews: not in spec 01, shown for the look only. ECM-10 can leave this file out.
import Star from 'lucide-react/icons/star';
import { formatCount, formatDate, formatRating } from '../../format.ts';
import { designTexts } from '../../texts.ts';
import type { Product, Review } from './catalogue.ts';

export function Rating({ rating }: { rating: number }) {
  const text = formatRating(rating);
  return (
    <span className="inline-flex items-center gap-1">
      <Star className="size-3.5 fill-star text-star" />
      <span className="sr-only">{designTexts.ratingLabel(text)}</span>
      <span aria-hidden="true">{text}</span>
    </span>
  );
}

export function RatingAndSold({ product }: { product: Product }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-small text-muted">
      <Rating rating={product.rating} />
      <span className="border-l border-line pl-2">
        {designTexts.sold} {formatCount(product.soldCount)}
      </span>
    </p>
  );
}

function ReviewItem({ review }: { review: Review }) {
  return (
    <li className="border-t border-line py-3 last:pb-0 lg:rounded-box lg:border lg:p-4 lg:last:pb-4">
      <p className="flex items-center justify-between gap-2 text-small">
        <span className="font-semibold">{review.author}</span>
        <Rating rating={review.rating} />
      </p>
      <p className="text-small text-muted">
        <time dateTime={review.writtenAt.toISOString()}>{formatDate(review.writtenAt)}</time>
        {review.variant && ` · ${review.variant}`}
      </p>
      <p className="mt-1">{review.text}</p>
    </li>
  );
}

export function Reviews({ product }: { product: Product }) {
  return (
    <section aria-labelledby="danh-gia" className="bg-page p-3 lg:rounded-box lg:p-5">
      <h2 id="danh-gia" className="text-body font-bold">
        {designTexts.product.reviews}
      </h2>
      <p className="mb-3 flex items-center gap-2 text-small text-muted">
        <Rating rating={product.rating} />
        <span className="border-l border-line pl-2">
          {designTexts.product.reviewCount(formatCount(product.ratingCount))}
        </span>
      </p>
      <ul className="lg:grid lg:grid-cols-3 lg:gap-4">
        {product.reviews.map((review) => (
          <ReviewItem key={review.text} review={review} />
        ))}
      </ul>
    </section>
  );
}
