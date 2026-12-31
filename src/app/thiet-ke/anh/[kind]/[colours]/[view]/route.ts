import { notFound } from 'next/navigation';
import { drawing } from '../../../../drawings.ts';

export async function GET(_request: Request, { params }: RouteContext<'/thiet-ke/anh/[kind]/[colours]/[view]'>) {
  const { kind, colours, view } = await params;
  const svg = drawing(kind, colours, view) ?? notFound();
  return new Response(svg, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=3600' } });
}
