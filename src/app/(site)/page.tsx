import { connection } from 'next/server';
import { BffError, checkHealth } from '../../bff.ts';
import { formatDateTime } from '../../format.ts';
import { texts } from '../../texts.ts';

async function isShopOpen(): Promise<boolean> {
  try {
    await checkHealth();
    return true;
  } catch (error) {
    if (!(error instanceof BffError)) throw error;
    console.warn('The shop is shown as not available', error);
    return false;
  }
}

export default async function HomePage() {
  await connection(); // ask the bff at each visit, not while building
  const open = await isShopOpen();
  const now = new Date();
  const { home } = texts;
  return (
    <>
      <div className="grid gap-x-16 gap-y-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h1 className="text-display font-bold">{home.heading}</h1>
          <p className="mt-5 max-w-text text-lead text-muted">{home.lead}</p>
        </div>

        <div className={`self-start rounded-box p-5 ${open ? 'bg-good-soft text-good' : 'bg-warn-soft text-warn'}`}>
          <p className="font-semibold">{open ? home.open : home.closed}</p>
          {!open && <p>{home.closedAdvice}</p>}
          <p className="text-small">
            {home.checkedAt} <time dateTime={now.toISOString()}>{formatDateTime(now)}</time>
          </p>
          {!open && (
            <a href="/" className="button mt-4">
              {texts.tryAgain}
            </a>
          )}
        </div>
      </div>

      <section aria-labelledby="sap-co" className="mt-16">
        <h2 id="sap-co" className="text-title font-bold">
          {home.plansHeading}
        </h2>
        <ul className="mt-5 grid gap-x-10 gap-y-8 sm:grid-cols-3">
          {home.plans.map(({ title, text }) => (
            <li key={title} className="border-t-4 border-brand pt-4">
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
