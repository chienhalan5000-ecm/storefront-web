import { connection } from 'next/server';

export async function GET() {
  await connection(); // answer now, not while building
  return Response.json({ status: 'ok' });
}
