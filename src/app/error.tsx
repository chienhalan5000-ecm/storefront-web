'use client'; // Next.js requires it here. Nothing else in the skeleton is a client component.

import { texts } from '../texts.ts';

/** For defects. A bff that does not answer is expected, and the page itself handles it. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <>
      <h1 className="text-display font-bold">{texts.error.heading}</h1>
      <p className="mt-5 max-w-text text-lead text-muted">{texts.error.text}</p>
      <button type="button" onClick={retry} className="button mt-8">
        {texts.tryAgain}
      </button>
    </>
  );
}
