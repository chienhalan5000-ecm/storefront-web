import 'server-only';
import { notFound } from 'next/navigation';
import { loadConfig } from '../../config.ts';

/** Every page and route of the design preview calls this first. A layout is not enough: it does not guard its pages. */
export function previewOnly(): void {
  if (loadConfig().APP_ENV === 'production') notFound();
}
