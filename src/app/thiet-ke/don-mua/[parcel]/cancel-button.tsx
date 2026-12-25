'use client';
import CircleAlert from 'lucide-react/icons/circle-alert';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Button } from '../../../../components/ui/button.tsx';
import { Sheet, SheetContent, SheetTitle } from '../../../../components/ui/sheet.tsx';
import { cancelTexts as text } from '../../../../texts.ts';
import { usePreview } from '../../preview-provider.tsx';
import { cookieText, type Reason, REASONS } from '../cancellation.ts';

type Props = {
  parcelId: string;
  shop: string;
  summary: string;
  /** No other parcel in the same order. */
  alone: boolean;
  startOpen: boolean;
};

/** "Huỷ đơn" and its sheet: a reason, then the confirmation. The server draws the page again as a cancelled order. */
export function CancelButton({ parcelId, shop, summary, alone, startOpen }: Props) {
  const router = useRouter();
  const { say } = usePreview();
  const [open, setOpen] = useState(startOpen);
  const [reason, setReason] = useState<Reason>();
  const [checked, setChecked] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const reasons = useRef<HTMLFieldSetElement>(null);
  const done = useRef(false);

  const confirm = () => {
    if (!reason) {
      setChecked(true);
      reasons.current!.querySelector('input')!.focus();
      return;
    }
    done.current = true;
    document.cookie = cookieText(parcelId, reason, new Date());
    setOpen(false);
    router.refresh();
    say(text.done(shop));
  };

  return (
    <>
      <Button ref={opener} variant="outline" aria-haspopup="dialog" className="flex-1" onClick={() => setOpen(true)}>
        {text.open}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          closeLabel={text.close}
          finalFocus={() => (done.current ? document.getElementById('trang-thai') : opener.current)}
        >
          <SheetTitle className="border-b border-line px-3 py-2.5 font-bold">{text.open}</SheetTitle>
          <div className="min-h-0 grow overflow-y-auto p-3">
            <p className="font-semibold">{shop}</p>
            <p className="text-small text-muted">{summary}</p>
            <p className="mt-2 text-small">
              {text.free} {!alone && text.othersStay}
            </p>
            <fieldset ref={reasons} className="mt-4">
              <legend className={`mb-1 font-semibold ${checked && !reason ? 'text-destructive' : ''}`}>
                {text.question}
              </legend>
              {REASONS.map((each) => (
                <label
                  key={each}
                  className="flex min-h-12 items-center gap-3 border-t border-line first-of-type:border-0 has-checked:font-semibold hover:text-brand"
                >
                  <input
                    type="radio"
                    name="ly-do"
                    checked={reason === each}
                    onChange={() => setReason(each)}
                    className="size-5 shrink-0 accent-brand"
                  />
                  {text.reasons[each]}
                </label>
              ))}
            </fieldset>
          </div>
          <div className="border-t border-line p-2 pb-[max(--spacing(2),env(safe-area-inset-bottom))]">
            {checked && !reason && (
              <p role="alert" className="mb-2 flex items-center gap-2 px-1 text-small text-destructive">
                <CircleAlert className="size-4 shrink-0" />
                {text.missing}
              </p>
            )}
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setOpen(false)}>
                {text.keep}
              </Button>
              <Button className="flex-1" onClick={confirm}>
                {text.confirm}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
