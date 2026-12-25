import CircleCheck from 'lucide-react/icons/circle-check';
import CircleX from 'lucide-react/icons/circle-x';
import Package from 'lucide-react/icons/package';
import Truck from 'lucide-react/icons/truck';
import { orderTexts } from '../../../texts.ts';
import type { Status } from './orders.ts';

/** Every state has a word, an icon and a colour. Red stays for errors, and a cancelled order is none. */
export const looks = {
  waiting: { Icon: Package, text: 'text-warn', background: 'bg-warn-soft' },
  shipping: { Icon: Truck, text: 'text-brand-dark', background: 'bg-brand-soft' },
  delivered: { Icon: CircleCheck, text: 'text-good', background: 'bg-good-soft' },
  cancelled: { Icon: CircleX, text: 'text-muted', background: 'bg-page' },
};

export function StatusLabel({ status, className = '' }: { status: Status; className?: string }) {
  const { Icon, text } = looks[status];
  return (
    <span className={`flex shrink-0 items-center gap-1.5 text-small font-semibold ${text} ${className}`}>
      <Icon className="size-4" />
      {orderTexts.status[status]}
    </span>
  );
}
