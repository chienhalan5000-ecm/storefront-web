import type { Metadata, Viewport } from 'next';
import { connection } from 'next/server';
import { LOCALE, texts } from '../texts.ts';
import './globals.css';

export const metadata: Metadata = {
  title: { default: texts.title, template: `%s | ${texts.siteName}` },
  description: texts.description,
};

export const viewport: Viewport = { themeColor: '#a8145a', viewportFit: 'cover' };

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  // Every page is rendered per request: one built in advance has no nonce, and the browser would refuse its scripts.
  await connection();
  return (
    <html lang={LOCALE}>
      <body className="flex min-h-dvh flex-col">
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
      </body>
    </html>
  );
}
