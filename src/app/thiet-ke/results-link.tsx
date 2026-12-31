'use client';
import { type ComponentProps, useSyncExternalStore } from 'react';

type Props = ComponentProps<'a'> & { href: string; card: string };
const never = () => () => {};

/** A link to the search. In the browser it leads to the results the buyer came from, at the card of this product. The server
 *  cannot know them: the page of a product is built once for everyone. */
export function ResultsLink({ href, card, children, ...props }: Props) {
  const results = useSyncExternalStore(
    never,
    () => {
      const { referrer } = document;
      const { origin } = window.location;
      return referrer.split('?')[0] === origin + href ? `${referrer.slice(origin.length)}#sp-${card}` : href;
    },
    () => href,
  );
  return (
    <a href={results} {...props}>
      {children}
    </a>
  );
}
