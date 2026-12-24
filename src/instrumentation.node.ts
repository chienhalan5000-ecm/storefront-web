import { loadConfig } from './config.ts';

try {
  loadConfig();
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
await import('./tracing.ts');
