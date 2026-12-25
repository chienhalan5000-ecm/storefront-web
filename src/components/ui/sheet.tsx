'use client';
// The sheet of shadcn/ui (style base-nova, a Base UI dialog), only from the bottom. From 1024 pixels on it is a box in the
// middle, because a sheet as wide as a desktop screen is hard to read.
import { Dialog } from '@base-ui/react/dialog';
import X from 'lucide-react/icons/x';

export const Sheet = Dialog.Root;
export const SheetTrigger = Dialog.Trigger;
export const SheetTitle = Dialog.Title;

type Props = Omit<Dialog.Popup.Props, 'className'> & { closeLabel: string };

export function SheetContent({ children, closeLabel, ...props }: Props) {
  return (
    <Dialog.Portal data-slot="sheet-portal">
      <Dialog.Backdrop
        data-slot="sheet-overlay"
        className="fixed inset-0 z-50 min-h-dvh bg-ink/55 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-[-webkit-touch-callout:none]:absolute"
      />
      <Dialog.Popup
        data-slot="sheet-content"
        className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-box bg-popover text-popover-foreground outline-none transition duration-200 ease-out max-lg:data-ending-style:translate-y-full max-lg:data-starting-style:translate-y-full motion-reduce:transition-none lg:inset-auto lg:top-1/2 lg:left-1/2 lg:w-120 lg:-translate-1/2 lg:rounded-box lg:data-ending-style:opacity-0 lg:data-starting-style:opacity-0"
        {...props}
      >
        {children}
        <Dialog.Close
          data-slot="sheet-close"
          aria-label={closeLabel}
          className="absolute top-0.5 right-0.5 grid size-11 place-items-center rounded-box text-muted-foreground hover:bg-soft hover:text-ink"
        >
          <X />
        </Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  );
}
