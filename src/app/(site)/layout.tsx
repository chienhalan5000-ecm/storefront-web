import { SiteShell } from '../site-shell.tsx';

export default function SiteLayout({ children }: LayoutProps<'/'>) {
  return <SiteShell>{children}</SiteShell>;
}
