import 'server-only';
import { cookies } from 'next/headers';
import { cookieName } from './cancellation.ts';
import { afterCancelling, type Parcel, parcels } from './orders.ts';

/** The invented parcels, and what this buyer has cancelled in the last minutes. */
export async function loadParcels(): Promise<Parcel[]> {
  const jar = await cookies();
  return parcels.map((parcel) => afterCancelling(parcel, jar.get(cookieName(parcel.id))?.value));
}
