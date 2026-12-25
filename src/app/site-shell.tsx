import type { ReactNode } from 'react';
import { texts } from '../texts.ts';

/** Header with the awning, and footer. The pages under /thiet-ke have their own. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#noi-dung" className="button absolute top-3 left-3 not-focus:sr-only">
        {texts.skipToContent}
      </a>
      <header>
        <div className="bg-brand text-on-brand">
          <div className="page-width flex min-h-16 items-center">
            <a
              href="/"
              aria-label={texts.homeLink}
              translate="no"
              className="py-2 text-title font-bold tracking-wide outline-on-brand"
            >
              {texts.siteName}
            </a>
          </div>
        </div>
        <div className="awning" aria-hidden="true" />
      </header>
      <main id="noi-dung" tabIndex={-1} className="page-width grow py-12 outline-none sm:py-20">
        {children}
      </main>
      <footer className="border-t border-line bg-soft">
        <p className="page-width py-6 text-small text-muted">{texts.footer}</p>
      </footer>
    </>
  );
}
