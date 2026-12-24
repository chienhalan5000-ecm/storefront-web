// Tests run the built server as its own process, the way the image does. The bff is a small server in the test process.
import { type ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer, type IncomingMessage, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createInterface } from 'node:readline';

// Above the range from which Linux gives out ports. Not a low number: `fetch` refuses many of those by itself.
export const NOTHING_LISTENS = 'http://127.0.0.1:65535';

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function listen(server: Server): Promise<string> {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

/** Next.js cannot listen on port 0, so ask the system for a free one first. */
async function freePort(): Promise<string> {
  const server = createServer();
  const { port } = new URL(await listen(server));
  server.close();
  return port;
}

export class StubBff {
  readonly requests: IncomingMessage[] = [];
  url = '';
  /** What it answers; a test may replace it. */
  answer: RequestListener = (_request, response) => response.end('ok');
  readonly #server = createServer((request, response) => {
    this.requests.push(request);
    this.answer(request, response);
  });

  static async start(): Promise<StubBff> {
    const bff = new StubBff();
    bff.url = await listen(bff.#server);
    return bff;
  }

  stop(): void {
    this.#server.close();
    this.#server.closeAllConnections();
  }
}

type LogLine = { time: string; level: string; msg: string; trace_id?: string; error?: { name: string; stack: string } };

export class Storefront {
  readonly output: string[] = [];
  readonly child: ChildProcess;
  readonly exited: Promise<number | null>;
  url = '';

  private constructor(env: Record<string, string>) {
    this.child = spawn(process.execPath, ['--import', './json-console.ts', 'server.js'], {
      cwd: '.next/standalone', // all that the image gets
      env: {
        NODE_ENV: 'production',
        NEXT_OTEL_FETCH_DISABLED: '1', // as in the image
        HOSTNAME: '127.0.0.1',
        APP_ENV: 'dev',
        BFF_URL: NOTHING_LISTENS,
        OTEL_SERVICE_NAME: 'storefront-web',
        OTEL_EXPORTER_OTLP_ENDPOINT: NOTHING_LISTENS, // tests run without a collector
        ...env,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    process.on('exit', () => this.child.kill('SIGKILL')); // a failed test must not leave it running
    this.exited = once(this.child, 'close').then(([code]) => code as number | null);
    for (const stream of [this.child.stdout!, this.child.stderr!]) {
      createInterface(stream).on('line', (line) => this.output.push(line));
    }
  }

  /** Starts the server and waits until it answers. */
  static async start(env: Record<string, string> = {}): Promise<Storefront> {
    const PORT = await freePort();
    const storefront = new Storefront({ PORT, ...env });
    storefront.url = `http://127.0.0.1:${PORT}`;
    for (let tries = 0; tries < 100; tries++) {
      if (storefront.child.exitCode !== null) break;
      const response = await fetch(`${storefront.url}/healthz`).catch(() => null);
      if (response?.ok) return storefront;
      await sleep(100);
    }
    storefront.child.kill('SIGKILL');
    throw new Error(`The server does not answer:\n${storefront.output.join('\n')}`);
  }

  /** Starts the server with settings it must refuse. */
  static async refuse(env: Record<string, string>): Promise<{ code: number | null; output: string }> {
    const storefront = new Storefront({ PORT: await freePort(), ...env });
    const timer = setTimeout(() => storefront.child.kill('SIGKILL'), 5000);
    const code = await storefront.exited;
    clearTimeout(timer);
    return { code, output: storefront.output.join('\n') };
  }

  get logs(): LogLine[] {
    return this.output.map((line) => JSON.parse(line) as LogLine);
  }

  async stop(): Promise<number | null> {
    this.child.kill('SIGTERM');
    return this.exited;
  }
}

type Attribute = { key: string; value: { stringValue?: string; intValue?: number } };
type OtlpSpan = { traceId: string; spanId: string; parentSpanId?: string; name: string; kind: number };
export type Span = OtlpSpan & { attributes: Record<string, unknown> };
type OtlpBody = { resourceSpans: { scopeSpans: { spans: (OtlpSpan & { attributes: Attribute[] })[] }[] }[] };

/** Receives spans the way the OpenTelemetry Collector does. */
export class Collector {
  readonly spans: Span[] = [];
  url = '';
  readonly #server = createServer((request, response) => {
    let body = '';
    request.on('data', (chunk: Buffer) => (body += chunk.toString()));
    request.on('end', () => {
      for (const { scopeSpans } of (JSON.parse(body) as OtlpBody).resourceSpans) {
        for (const { attributes, ...span } of scopeSpans.flatMap(({ spans }) => spans)) {
          const values = attributes.map(({ key, value }) => [key, value.stringValue ?? Number(value.intValue)]);
          this.spans.push({ ...span, attributes: Object.fromEntries(values) });
        }
      }
      response.setHeader('content-type', 'application/json').end('{}');
    });
  });

  static async start(): Promise<Collector> {
    const collector = new Collector();
    collector.url = await listen(collector.#server);
    return collector;
  }

  stop(): void {
    this.#server.close();
    this.#server.closeAllConnections();
  }
}
