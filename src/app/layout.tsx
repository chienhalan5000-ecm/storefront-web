import type { Metadata, Viewport } from 'next';
import { LOCALE, texts } from '../texts.ts';
import './globals.css';

export const metadata: Metadata = {
  title: { default: texts.title, template: `%s | ${texts.siteName}` },
  description: texts.description,
};

export const viewport: Viewport = { themeColor: '#a8145a', viewportFit: 'cover' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang={LOCALE}>
      {/* `relative`: on iOS 26 the dark layer behind a sheet covers the page only with it (Base UI, Quick start). */}
      <body className="relative flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
