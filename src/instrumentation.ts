/** Next.js calls this once, before it answers the first request. */
export async function register() {
  if (process.env['NEXT_RUNTIME'] === 'nodejs') await import('./instrumentation.node.ts');
}
