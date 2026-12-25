import type { Metadata } from 'next';
import { accountTexts as text, authTexts } from '../../../texts.ts';
import { TitleHeader } from '../title-header.tsx';
import { LOGIN_PATH, nextPath, withNext } from '../dang-nhap/next-path.ts';
import { previewOnly } from '../preview-only.ts';
import { RegisterForm } from './register-form.tsx';

export const metadata: Metadata = { title: authTexts.register };

export default async function RegisterPage({ searchParams }: PageProps<'/thiet-ke/dang-ky'>) {
  previewOnly();
  const next = nextPath((await searchParams)['next']);
  const login = withNext(LOGIN_PATH, next);
  return (
    <>
      <TitleHeader back={{ href: login, label: text.backToLogin }} title={authTexts.register} />
      <main id="noi-dung" tabIndex={-1} className="mx-auto w-full max-w-112 grow outline-none sm:py-8 lg:py-12">
        <div className="bg-page px-4 py-6 sm:rounded-box sm:border sm:border-line sm:px-6 lg:px-8 lg:py-8">
          <RegisterForm next={next}>
            <p className="mt-4 flex items-center justify-center gap-1 text-small text-muted">
              {text.haveAccount}
              <a href={login} className="flex min-h-11 items-center px-1 font-semibold text-brand hover:underline">
                {authTexts.logIn}
              </a>
            </p>
          </RegisterForm>
        </div>
      </main>
    </>
  );
}
