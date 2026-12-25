'use client';
import SlidersHorizontal from 'lucide-react/icons/sliders-horizontal';
import type { ReactNode } from 'react';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '../../../components/ui/sheet.tsx';

type Props = {
  label: string;
  heading: string;
  closeLabel: string;
  count: number;
  countLabel: string;
  children: ReactNode;
};

/** The button "Lọc" and its sheet. The form inside comes ready from the server as `children`. Without JavaScript the
 *  button is a link to the same form in the page. */
export function FilterSheet({ label, heading, closeLabel, count, countLabel, children }: Props) {
  return (
    <Sheet>
      <SheetTrigger
        nativeButton={false}
        render={
          <a href="#bo-loc" onClick={(event) => event.preventDefault()}>
            <SlidersHorizontal className="size-4" />
            {label}
            {count > 0 && (
              <span className="min-w-5 rounded-full bg-brand px-1 text-center text-tiny font-bold text-on-brand">
                <span aria-hidden="true">{count}</span>
                <span className="sr-only">{countLabel}</span>
              </span>
            )}
          </a>
        }
        className="flex min-h-11 items-center justify-center gap-1 border-l border-line text-small lg:hidden"
      />
      <SheetContent closeLabel={closeLabel}>
        <SheetTitle className="border-b border-line px-3 py-2.5 font-bold">{heading}</SheetTitle>
        {children}
      </SheetContent>
    </Sheet>
  );
}
