'use client';
// Only so that the chosen tab is on the screen when its page opens. Without JavaScript the row still scrolls sideways.
import { type ReactNode, useEffect, useRef } from 'react';

export function TabRow({ label, children }: { label: string; children: ReactNode }) {
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = row.current!;
    const current = nav.querySelector<HTMLElement>('[aria-current]');
    if (current) nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
  }, []);
  return (
    <nav
      ref={row}
      aria-label={label}
      className="relative mx-auto flex w-full max-w-page overflow-x-auto [scrollbar-width:none] lg:px-5"
    >
      {children}
    </nav>
  );
}
