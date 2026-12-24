// Next.js makes the spans itself; this file decides which ones leave the process, and sends them.
import 'server-only';
import { subscribe } from 'node:diagnostics_channel';
import type { Server } from 'node:http';
import { type Attributes, context, diag, DiagLogLevel, propagation, trace } from '@opentelemetry/api';
import { AsyncLocalStorageContextManager } from '@opentelemetry/context-async-hooks';
import { W3CTraceContextPropagator } from '@opentelemetry/core';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { defaultResource, detectResources, envDetector } from '@opentelemetry/resources';
import {
  BatchSpanProcessor,
  ParentBasedSampler,
  type ReadableSpan,
  type Sampler,
  SamplingDecision,
  TracerProvider,
} from '@opentelemetry/sdk-trace';

const HEALTH_CHECKS = ['/healthz', '/readyz'];

// A trace starts with a request of a visitor: not with a health check, and not with Next.js loading its own modules.
const visits: Sampler = {
  shouldSample(_context, _traceId, _name, _kind, attributes) {
    const target = attributes['http.target'];
    const isVisit = typeof target === 'string' && !HEALTH_CHECKS.includes(target);
    return { decision: isVisit ? SamplingDecision.RECORD_AND_SAMPLED : SamplingDecision.NOT_RECORD };
  },
  toString: () => 'visits',
};

// Next.js still uses the old names of these two; the collector knows only the current ones.
const RENAMED: Record<string, string> = {
  'http.method': 'http.request.method',
  'http.status_code': 'http.response.status_code',
};
// Nothing else leaves the process: `http.target` for example holds what a buyer searched for.
const ALLOWED = new Set([...Object.values(RENAMED), 'http.route', 'server.address', 'server.port', 'error.type']);

class PrivateBatchSpanProcessor extends BatchSpanProcessor {
  override onEnd(span: ReadableSpan): void {
    const attributes: Attributes = span.attributes;
    for (const [key, value] of Object.entries(attributes)) {
      const name = RENAMED[key] ?? key;
      if (name !== key) delete attributes[key];
      if (ALLOWED.has(name)) attributes[name] = value;
      else delete attributes[key];
    }
    super.onEnd(span);
  }
}

const ignore = () => {};
diag.setLogger(
  {
    error: (message) => console.warn(`OpenTelemetry: ${message}`),
    warn: ignore,
    info: ignore,
    debug: ignore,
    verbose: ignore,
  },
  DiagLogLevel.ERROR,
);
context.setGlobalContextManager(new AsyncLocalStorageContextManager());
propagation.setGlobalPropagator(new W3CTraceContextPropagator());

const tracing = new TracerProvider({
  resource: defaultResource().merge(detectResources({ detectors: [envDetector] })), // OTEL_SERVICE_NAME
  sampler: new ParentBasedSampler({ root: visits }),
  // Reads OTEL_EXPORTER_OTLP_ENDPOINT. The timeout includes retries, and shutdown waits for it.
  spanProcessors: [new PrivateBatchSpanProcessor({ exporter: new OTLPTraceExporter({ timeoutMillis: 2000 }) })],
});
trace.setGlobalTracerProvider(tracing);

// On a signal Next.js takes no new connections, waits for the running requests and then calls process.exit(), without a
// place for our own work in between. So this replaces that last step: send the spans still in memory, then exit.
function stop(): void {
  const exit = process.exit.bind(process);
  setTimeout(() => {
    console.error('A request did not end in time');
    exit(1);
  }, 8000).unref();
  // Without this a visitor's connection stays open for 5 more seconds after its last answer.
  subscribe('http.server.response.finish', (message) => {
    const { server } = message as { server: Server };
    setImmediate(() => server.closeIdleConnections());
  });
  process.exit = (() => {
    void tracing
      .shutdown()
      .catch(ignore) // the collector may be away; diag has logged it
      .then(() => exit(0));
  }) as typeof process.exit;
}
process.once('SIGTERM', stop);
process.once('SIGINT', stop);
