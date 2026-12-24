// The logger is `console`. Node.js loads this file before Next.js (`node --import`), so every line on stdout is one JSON
// object, those of Next.js too: console.warn('What failed', error). Never log personal data or an answer of the bff.
import { createRequire } from 'node:module';
import { format, stripVTControlCharacters } from 'node:util';

// `require`, like Next.js: its build copies only the files it has seen in use, and the ES module is not among them.
const { trace } = createRequire(import.meta.url)('@opentelemetry/api') as typeof import('@opentelemetry/api');

const LEVELS = { debug: 'DEBUG', log: 'INFO', info: 'INFO', warn: 'WARN', error: 'ERROR' } as const;

const describe = (error: Error): object => ({
  name: error.name,
  stack: error.stack,
  cause: Error.isError(error.cause) ? describe(error.cause) : undefined,
});

for (const [method, level] of Object.entries(LEVELS)) {
  console[method as keyof typeof LEVELS] = (...values: unknown[]) => {
    const error = values.find((value) => Error.isError(value));
    // Next.js puts a coloured symbol before its messages and prints empty lines.
    const text = stripVTControlCharacters(format(...values.filter((value) => value !== error)));
    const msg = text.replace(/^[\s▲✓⨯⚠○»-]+/, '').trim();
    if (!msg && !error) return;
    const span = trace.getActiveSpan()?.spanContext();
    const line = {
      time: new Date().toISOString(),
      level,
      msg: msg || 'Unexpected error',
      trace_id: span?.traceId,
      span_id: span?.spanId,
      error: error && describe(error),
    };
    process.stdout.write(JSON.stringify(line) + '\n');
  };
}
