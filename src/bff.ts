// The only module that calls the bff. `server-only` stops the build when a client component imports it.
import 'server-only';
import { context, propagation, SpanKind, SpanStatusCode, trace } from '@opentelemetry/api';
import { loadConfig } from './config.ts';

// For the whole answer, body included. A page that needs one call is therefore rendered within about two seconds.
const TIMEOUT_MS = 2000;

type Reason = 'timeout' | 'unreachable' | 'status';

/** The bff gave no usable answer. The message holds no address and no text of the bff. */
export class BffError extends Error {
  override readonly name = 'BffError';
  readonly reason: Reason;
  readonly status: number | undefined;

  constructor(route: string, reason: Reason, options: { status?: number; cause?: unknown } = {}) {
    super(`GET ${route}: ${reason} ${options.status ?? ''}`.trimEnd(), { cause: options.cause });
    this.reason = reason;
    this.status = options.status;
  }
}

/** `route` becomes the name of the span, so it must not hold an id or anything a buyer typed. */
async function get(route: `/${string}`): Promise<string> {
  const url = new URL(route, loadConfig().BFF_URL);
  const attributes = {
    'http.request.method': 'GET',
    'server.address': url.hostname,
    'server.port': Number(url.port) || (url.protocol === 'https:' ? 443 : 80),
  };
  return trace.getTracer('bff').startActiveSpan(`GET ${route}`, { kind: SpanKind.CLIENT, attributes }, async (span) => {
    try {
      const headers: Record<string, string> = {};
      propagation.inject(context.active(), headers); // traceparent
      const response = await fetch(url, {
        headers,
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      span.setAttribute('http.response.status_code', response.status);
      const body = await response.text();
      if (!response.ok) throw new BffError(route, 'status', { status: response.status });
      return body;
    } catch (cause) {
      const error =
        cause instanceof BffError
          ? cause
          : new BffError(route, (cause as Error).name === 'TimeoutError' ? 'timeout' : 'unreachable', { cause });
      span.setAttribute('error.type', error.status?.toString() ?? error.reason);
      span.setStatus({ code: SpanStatusCode.ERROR });
      throw error;
    } finally {
      span.end();
    }
  });
}

/** Throws a BffError when the bff does not answer. The contract fixes the status of /healthz, not its body. */
export async function checkHealth(): Promise<void> {
  await get('/healthz');
}
