'use client';
import { Sheet, SheetContent, SheetTitle } from '../../../components/ui/sheet.tsx';
import { formatMoney } from '../../../format.ts';
import { checkoutTexts as text } from '../../../texts.ts';
import { ChoiceRow } from './choice-row.tsx';
import { type Voucher, vouchers } from './order.ts';

const money = (amount: number) => formatMoney(amount, 'VND');

export function voucherName({ percent, most }: Voucher): string {
  return percent ? text.voucherPercent(percent, money(most)) : text.voucherAmount(money(most));
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Value of the goods, which decides what can be used. */
  goods: number;
  current: Voucher | undefined;
  onChoose: (voucher: Voucher | undefined) => void;
};

export function VoucherSheet({ open, onOpenChange, goods, current, onChoose }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent closeLabel={text.close}>
        <SheetTitle className="border-b border-line px-3 py-2.5 font-bold">{text.voucher}</SheetTitle>
        <div className="flex min-h-0 grow flex-col gap-2 overflow-y-auto p-3 pb-[max(--spacing(3),env(safe-area-inset-bottom))]">
          <p className="text-small text-muted">{text.voucherHint}</p>
          {vouchers.map((voucher) => (
            <ChoiceRow
              key={voucher.id}
              chosen={voucher === current}
              disabled={goods < voucher.from}
              onClick={() => onChoose(voucher)}
            >
              <span className="block text-body leading-normal font-semibold">{voucherName(voucher)}</span>
              <span className="block">
                {goods < voucher.from
                  ? text.voucherMissing(money(voucher.from - goods))
                  : text.voucherFrom(money(voucher.from))}
              </span>
            </ChoiceRow>
          ))}
          <ChoiceRow chosen={!current} onClick={() => onChoose(undefined)}>
            {text.noVoucher}
          </ChoiceRow>
        </div>
      </SheetContent>
    </Sheet>
  );
}
