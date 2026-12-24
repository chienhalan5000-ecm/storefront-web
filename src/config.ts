import 'server-only';
import { z } from 'zod';

const environment = z.object({
  APP_ENV: z.enum(['dev', 'production']), // also read in proxy.ts
  BFF_URL: z.url({ protocol: /^https?$/ }),
  // Read by the OpenTelemetry SDK in tracing.ts, checked here.
  OTEL_SERVICE_NAME: z.string().min(1),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.url({ protocol: /^https?$/ }),
});

/** Checked once at start by instrumentation.node.ts. Messages name the setting and never quote its value. */
export function loadConfig(): z.infer<typeof environment> {
  const result = environment.safeParse(process.env);
  if (result.success) return result.data;
  throw new Error(
    'Wrong settings: ' + result.error.issues.map(({ path, message }) => `${path.join('.')}: ${message}`).join('; '),
  );
}
