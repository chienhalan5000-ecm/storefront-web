// The button of shadcn/ui (style base-nova), with our sizes: every button is at least 44 pixels high. Server components
// use `buttonVariants` for links too. Nothing merges classes: `className` must not repeat a property that is set here.
import type { ComponentProps } from 'react';

const base =
  'inline-flex min-h-11 shrink-0 touch-manipulation items-center justify-center gap-2 rounded-box px-3 font-semibold select-none disabled:opacity-50';

const variants = {
  default: 'bg-primary text-primary-foreground hover:bg-brand-dark',
  outline: 'border border-primary bg-background text-primary hover:bg-brand-soft',
};

type Look = { variant?: keyof typeof variants; className?: string | undefined };

export function buttonVariants({ variant = 'default', className = '' }: Look = {}): string {
  return `${base} ${variants[variant]} ${className}`;
}

export function Button({ variant = 'default', className, ...props }: ComponentProps<'button'> & Look) {
  return <button type="button" data-slot="button" className={buttonVariants({ variant, className })} {...props} />;
}
