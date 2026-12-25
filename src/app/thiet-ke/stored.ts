'use client';
// Values of the preview that outlive a page: the cart and the last order. They stay in this tab of the browser.
import { useMemo, useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('pageshow', listener); // a page that comes back with "Back" keeps its old state
  return () => {
    listeners.delete(listener);
    window.removeEventListener('pageshow', listener);
  };
}

/** `undefined` on the server, for the first moment in the browser, and when nothing was stored. */
export function useStored(key: string): unknown {
  const text = useSyncExternalStore(
    subscribe,
    () => sessionStorage.getItem(key),
    () => null,
  );
  return useMemo(() => (text === null ? undefined : (JSON.parse(text) as unknown)), [text]);
}

export function store(key: string, value: unknown): void {
  sessionStorage.setItem(key, JSON.stringify(value));
  for (const listener of listeners) listener();
}
