// Cancelling in the preview. No service is told: a cookie remembers it for a few minutes in the browser, so that the list and
// the order agree, and then the example is as before. It holds a reason and a time, nothing about the buyer.
export const REASONS = ['address', 'change-goods', 'better-price', 'too-slow', 'not-needed', 'other'] as const;
export type Reason = (typeof REASONS)[number];

const SECONDS = 10 * 60;

export const cookieName = (parcelId: string): string => `huy-${parcelId}`;

/** For `document.cookie`. */
export function cookieText(parcelId: string, reason: Reason, at: Date): string {
  const value = `${reason}.${Math.floor(at.getTime() / 1000)}`;
  return `${cookieName(parcelId)}=${value}; Path=/thiet-ke; Max-Age=${SECONDS}; SameSite=Lax`;
}

/** Reads the value back. Anything else than what `cookieText` writes is ignored. */
export function cancellationOf(cookie: string | undefined): { reason: Reason; at: Date } | undefined {
  const [, name, seconds] = /^([a-z-]+)\.(\d{10})$/.exec(cookie ?? '') ?? [];
  const reason = REASONS.find((known) => known === name);
  return reason && { reason, at: new Date(Number(seconds) * 1000) };
}
