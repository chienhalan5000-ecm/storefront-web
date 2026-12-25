import type { ComponentProps } from 'react';

/** A square picture. Not `next/image`: it writes a `style` attribute, which the Content-Security-Policy refuses. */
export function Picture({ size, alt, ...props }: ComponentProps<'img'> & { src: string; alt: string; size: number }) {
  // oxlint-disable-next-line nextjs/no-img-element
  return <img alt={alt} width={size} height={size} {...props} />;
}
