import ClipboardList from 'lucide-react/icons/clipboard-list';
import MapPin from 'lucide-react/icons/map-pin';
import TicketPercent from 'lucide-react/icons/ticket-percent';
import User from 'lucide-react/icons/user';
import { accountTexts as text, orderTexts } from '../../../texts.ts';
import { SoonButton } from '../preview-provider.tsx';
import { address, ORDERS_PATH } from './orders.ts';

const look = 'flex min-h-11 w-full items-center gap-2.5 rounded-box px-3 text-left text-small';
const later = [
  { Icon: User, label: text.profile },
  { Icon: MapPin, label: text.addresses },
  { Icon: TicketPercent, label: text.vouchers },
];

/** At the left of the pages of an account, on a desktop only: a phone has no room for it, and no page behind it yet. */
export function AccountMenu({ className = '' }: { className?: string }) {
  return (
    <nav aria-label={text.menu} className={`hidden rounded-box bg-page p-2 lg:sticky lg:top-20 lg:block ${className}`}>
      <p className="mb-2 flex items-center gap-2.5 border-b border-line px-2 pt-2 pb-3">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft font-bold text-brand"
        >
          {address.name.split(' ').at(-1)?.[0]}
        </span>
        <span className="min-w-0 truncate font-semibold max-xl:text-small">{address.name}</span>
      </p>
      {/* `true` and not `page`: an order is below the list. */}
      <a href={ORDERS_PATH} aria-current="true" className={`${look} bg-brand-soft font-semibold text-brand-dark`}>
        <ClipboardList className="size-5 shrink-0" />
        {orderTexts.title}
      </a>
      {later.map(({ Icon, label }) => (
        <SoonButton key={label} className={`${look} hover:bg-soft`}>
          <Icon className="size-5 shrink-0 text-muted" />
          {label}
        </SoonButton>
      ))}
    </nav>
  );
}
