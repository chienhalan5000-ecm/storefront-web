import ArrowLeft from 'lucide-react/icons/arrow-left';
import { texts } from '../../texts.ts';

type Props = { back: { href: string; label: string }; title: string };

/** The plain header of logging in and registering: nothing in it leads away from the form but the logo. */
export function TitleHeader({ back, title }: Props) {
  return (
    <header className="sticky top-0 z-10">
      <div className="bg-brand text-on-brand">
        <div className="shop-width flex h-14 items-center gap-1 lg:h-16 lg:gap-4">
          <a
            href={back.href}
            aria-label={back.label}
            className="grid size-11 shrink-0 place-items-center outline-on-brand lg:hidden"
          >
            <ArrowLeft />
          </a>
          <a
            href="/"
            aria-label={texts.homeLink}
            translate="no"
            className="-mx-2 hidden rounded-box px-2 py-2 text-title font-bold tracking-wide outline-on-brand hover:bg-brand-dark lg:block"
          >
            {texts.siteName}
          </a>
          <h1 className="min-w-0 grow truncate text-lead font-semibold lg:border-l lg:border-on-brand/40 lg:pl-4">
            {title}
          </h1>
        </div>
      </div>
    </header>
  );
}
