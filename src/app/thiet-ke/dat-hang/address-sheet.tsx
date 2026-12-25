'use client';
// Choosing an address, or typing a new one. What is typed never leaves the page: the fields have no name, nothing is sent and
// nothing is stored, because the preview runs over plain HTTP.
import { type ReactNode, useEffect, useRef, useState } from 'react';
import ChevronDown from 'lucide-react/icons/chevron-down';
import Plus from 'lucide-react/icons/plus';
import { Button, buttonVariants } from '../../../components/ui/button.tsx';
import { Sheet, SheetContent, SheetTitle } from '../../../components/ui/sheet.tsx';
import { checkoutTexts as text } from '../../../texts.ts';
import { type Address, addressLine, checkAddress, type Field, formatPhone } from './addresses.ts';
import { ChoiceRow } from './choice-row.tsx';

const fieldLook =
  'h-11 w-full rounded-box border border-input bg-page px-3 text-body aria-invalid:border-destructive disabled:bg-soft disabled:text-muted';

/** The names of 3,321 wards are loaded when this form opens. */
function useDivision() {
  const [division, setDivision] = useState<typeof import('./wards.ts') | 'failed'>();
  useEffect(() => {
    import('./wards.ts').then(setDivision, () => setDivision('failed'));
  }, []);
  return division;
}

type FieldProps = { field: Field; wrong: boolean; children: ReactNode };

function Labelled({ field, wrong, children }: FieldProps) {
  const { label, error } = text.fields[field];
  return (
    <div>
      <label htmlFor={`dc-${field}`} className="mb-1 block text-small font-semibold">
        {label}
      </label>
      {children}
      {wrong && (
        <p id={`dc-${field}-loi`} className="mt-1 text-small text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function AddressForm({ onSave }: { onSave: (address: Address) => void }) {
  const division = useDivision();
  const [address, setAddress] = useState<Address>({ name: '', phone: '', province: '', ward: '', street: '' });
  const [checked, setChecked] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const wrong = checked ? checkAddress(address) : [];

  const control = (field: Field) => ({
    id: `dc-${field}`,
    value: address[field],
    'aria-invalid': wrong.includes(field),
    'aria-describedby': wrong.includes(field) ? `dc-${field}-loi` : undefined,
  });
  const typed = (field: Field) => ({
    ...control(field),
    maxLength: 120,
    className: fieldLook,
    onChange: (event: { target: { value: string } }) => setAddress({ ...address, [field]: event.target.value }),
  });
  const lists = division === undefined || division === 'failed' ? undefined : division;
  const selects = [
    {
      field: 'province' as const,
      empty: lists ? text.chooseProvince : text.loading,
      options: lists?.provinces ?? [],
      change: (province: string) => setAddress({ ...address, province, ward: '' }),
    },
    {
      field: 'ward' as const,
      empty: address.province ? text.chooseWard : text.provinceFirst,
      options: lists?.wardsOf(address.province) ?? [],
      change: (ward: string) => setAddress({ ...address, ward }),
    },
  ];

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const [first] = checkAddress(address);
        if (first) {
          setChecked(true);
          form.current?.querySelector<HTMLElement>(`#dc-${first}`)?.focus();
          return;
        }
        onSave({
          ...address,
          name: address.name.trim(),
          street: address.street.trim(),
          phone: formatPhone(address.phone),
        });
      }}
      className="flex min-h-0 grow flex-col"
    >
      <div className="flex min-h-0 grow flex-col gap-3 overflow-y-auto p-3">
        <Labelled field="name" wrong={wrong.includes('name')}>
          <input type="text" autoComplete="name" {...typed('name')} />
        </Labelled>
        <Labelled field="phone" wrong={wrong.includes('phone')}>
          <input type="tel" autoComplete="tel" {...typed('phone')} />
        </Labelled>
        {selects.map(({ field, empty, options, change }) => (
          <Labelled key={field} field={field} wrong={wrong.includes(field)}>
            <span className="relative block">
              <select
                {...control(field)}
                disabled={options.length === 0}
                onChange={(event) => change(event.target.value)}
                className={`${fieldLook} appearance-none pr-10`}
              >
                <option value="">{empty}</option>
                {options.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-3 right-3 size-5 text-muted" />
            </span>
          </Labelled>
        ))}
        {division === 'failed' && (
          <p role="alert" className="text-small text-destructive">
            {text.loadFailed}
          </p>
        )}
        <Labelled field="street" wrong={wrong.includes('street')}>
          <input type="text" autoComplete="address-line1" {...typed('street')} />
        </Labelled>
        <p className="text-small text-muted">{text.previewData}</p>
      </div>
      <div className="border-t border-line p-2 pb-[max(--spacing(2),env(safe-area-inset-bottom))]">
        <button type="submit" className={buttonVariants({ className: 'w-full' })}>
          {text.saveAddress}
        </button>
      </div>
    </form>
  );
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  addresses: Address[];
  current: Address | undefined;
  onChoose: (address: Address) => void;
};

export function AddressSheet({ open, onOpenChange, addresses, current, onChoose }: Props) {
  const [wantsNew, setWantsNew] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const adding = wantsNew || addresses.length === 0;
  const close = (next: boolean) => {
    setWantsNew(false);
    onOpenChange(next);
  };
  const choose = (address: Address) => {
    setWantsNew(false);
    onChoose(address);
  };

  return (
    <Sheet open={open} onOpenChange={close}>
      <SheetContent closeLabel={text.close}>
        <SheetTitle ref={title} tabIndex={-1} className="border-b border-line px-3 py-2.5 font-bold outline-none">
          {adding ? text.newAddress : text.address}
        </SheetTitle>
        {adding ? (
          <AddressForm onSave={choose} />
        ) : (
          <div className="flex min-h-0 grow flex-col gap-2 overflow-y-auto p-3 pb-[max(--spacing(3),env(safe-area-inset-bottom))]">
            {addresses.map((address) => (
              <ChoiceRow key={addressLine(address)} chosen={address === current} onClick={() => choose(address)}>
                <span className="flex flex-wrap gap-x-2 text-body leading-normal">
                  <span className="font-semibold">{address.name}</span>
                  <span className="text-muted">{address.phone}</span>
                </span>
                <span className="block">{addressLine(address)}</span>
              </ChoiceRow>
            ))}
            <Button
              variant="outline"
              onClick={() => {
                title.current?.focus(); // this button goes away
                setWantsNew(true);
              }}
            >
              <Plus className="size-5" />
              {text.addNewAddress}
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
