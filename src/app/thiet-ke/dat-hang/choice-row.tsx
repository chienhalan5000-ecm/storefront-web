'use client';
import type { ComponentProps } from 'react';

/** One of several in a sheet: a tap takes it and closes the sheet, so it is a button and not a radio. */
export function ChoiceRow({ chosen, children, ...props }: ComponentProps<'button'> & { chosen: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={chosen}
      className="group flex min-h-14 w-full items-center gap-3 rounded-box border border-line p-3 text-left text-small hover:border-brand disabled:border-dashed disabled:bg-soft disabled:text-muted disabled:hover:border-line aria-pressed:border-brand aria-pressed:bg-brand-soft"
      {...props}
    >
      <span className="min-w-0 grow">{children}</span>
      <span className="grid size-5 shrink-0 place-items-center rounded-full border-2 border-input bg-page group-disabled:border-line group-aria-pressed:border-brand">
        <span className="hidden size-2.5 rounded-full bg-brand group-aria-pressed:block" />
      </span>
    </button>
  );
}
