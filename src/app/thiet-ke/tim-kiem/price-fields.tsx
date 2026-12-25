'use client';
// Only so that a quick range fills the two fields and keeps the rest of the form. Without JavaScript it is a link that
// applies the range at once.
import { useState } from 'react';

type Range = { min: number | undefined; max: number | undefined };
type Props = Range & {
  legend: string;
  minLabel: string;
  maxLabel: string;
  ranges: (Range & { label: string; href: string })[];
};

const digits = (text: string) => text.replace(/\D/g, '').slice(0, 12);
/** With dots between the thousands: 1.500.000. */
const dotted = (text: string) => digits(text).replace(/\B(?=(\d{3})+$)/g, '.');

export function PriceFields({ legend, minLabel, maxLabel, ranges, ...initial }: Props) {
  const [min, setMin] = useState(dotted(String(initial.min ?? '')));
  const [max, setMax] = useState(dotted(String(initial.max ?? '')));
  const fields = [
    { name: 'min', label: minLabel, value: min, set: setMin },
    { name: 'max', label: maxLabel, value: max, set: setMax },
  ];
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className="flex items-center gap-2">
        {fields.map(({ name, label, value, set }) => (
          <input
            key={name}
            name={name}
            value={value}
            onChange={(event) => set(event.target.value)}
            onBlur={() => set(dotted(value))} // not while typing, that would move the cursor
            aria-label={label}
            placeholder={label}
            inputMode="numeric"
            autoComplete="off"
            className="h-11 w-0 grow rounded-box border border-input bg-page px-3 text-body placeholder:text-muted"
          />
        ))}
      </div>
      <ul className="mt-2 grid gap-2 @min-[20rem]:grid-cols-2 lg:gap-0">
        {ranges.map((range) => {
          const [from, to] = [String(range.min ?? ''), String(range.max ?? '')];
          return (
            <li key={range.label}>
              <a
                href={range.href}
                aria-current={digits(min) === from && digits(max) === to}
                onClick={(event) => {
                  event.preventDefault();
                  setMin(dotted(from));
                  setMax(dotted(to));
                }}
                className="flex min-h-11 items-center justify-center rounded-box border border-line px-2 text-small aria-[current=true]:border-brand aria-[current=true]:bg-brand-soft aria-[current=true]:font-semibold lg:justify-start lg:border-transparent lg:hover:bg-soft"
              >
                {range.label}
              </a>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
