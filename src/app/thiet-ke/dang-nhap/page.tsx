import type { Metadata } from 'next';
import { buttonVariants } from '../../../components/ui/button.tsx';
import { accountTexts as text, authTexts } from '../../../texts.ts';
import { TitleHeader } from '../title-header.tsx';
import { previewOnly } from '../preview-only.ts';
import { LoginForm } from './login-form.tsx';
import { nextPath, REGISTER_PATH, withNext } from './next-path.ts';

export const metadata: Metadata = { title: authTexts.logIn };

export default async function LoginPage({ searchParams }: PageProps<'/thiet-ke/dang-nhap'>) {
  previewOnly();
  const next = nextPath((await searchParams)['next']);
  return (
    <>
      <TitleHeader back={{ href: next, label: text.backToShop }} title={authTexts.logIn} />
      <main id="noi-dung" tabIndex={-1} className="mx-auto w-full max-w-112 grow outline-none sm:py-8 lg:py-12">
        <div className="bg-page px-4 py-6 sm:rounded-box sm:border sm:border-line sm:px-6 lg:px-8 lg:py-8">
          <h2 className="text-title font-bold">{text.loginHeading}</h2>
          <p className="mt-1 mb-5 text-muted">{text.loginLead}</p>
          <LoginForm next={next} />
          <p className="mt-6 mb-2 text-center text-small text-muted">{text.noAccount}</p>
          <a
            href={withNext(REGISTER_PATH, next)}
            className={buttonVariants({ variant: 'outline', className: 'w-full' })}
          >
            {authTexts.register}
          </a>
        </div>
      </main>
    </>
  );
}
