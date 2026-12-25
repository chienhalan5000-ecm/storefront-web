import type { Metadata } from 'next';
import { texts } from '../texts.ts';
import { SiteShell } from './site-shell.tsx';

export const metadata: Metadata = { title: texts.notFound.heading };

export default function NotFound() {
  return (
    <SiteShell>
      <h1 className="text-display font-bold">{texts.notFound.heading}</h1>
      <p className="mt-5 max-w-text text-lead text-muted">{texts.notFound.text}</p>
      <a href="/" className="button mt-8">
        {texts.backHome}
      </a>
    </SiteShell>
  );
}
