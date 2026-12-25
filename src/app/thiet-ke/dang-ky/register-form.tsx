'use client';
// Phone number, code, password: one step after the other on the same page, so that no address and no history entry knows
// how far someone is.
import CircleCheck from 'lucide-react/icons/circle-check';
import { type ReactNode, type RefObject, useEffect, useRef, useState } from 'react';
import { buttonVariants } from '../../../components/ui/button.tsx';
import { authTexts as text } from '../../../texts.ts';
import { ErrorText, Field, LocalForm, PasswordField } from '../dang-nhap/fields.tsx';
import { CODE_LENGTH, mobileNumber, PASSWORD_LENGTH, SAMPLE_CODE, writtenNumber } from '../dang-nhap/phone.ts';
import { SoonButton, usePreview } from '../preview-provider.tsx';

const WAIT_SECONDS = 60;

/** Moves to the field when its step appears, but not when the page opens. */
function useFocus(field: RefObject<HTMLElement | null>) {
  useEffect(() => field.current?.focus(), [field]);
}

function PhoneStep({ initial, onDone }: { initial: string; onDone: (number: string) => void }) {
  const phone = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const send = () => {
    const written = phone.current!.value;
    const number = mobileNumber(written);
    if (number) {
      onDone(number);
      return;
    }
    setError(written.trim() ? text.phoneWrong : text.phoneMissing);
    phone.current!.focus();
  };
  return (
    <LocalForm onSend={send} button={text.sendCode} note={text.phoneNote}>
      <Field
        ref={phone}
        label={text.phone}
        type="tel"
        autoComplete="tel"
        defaultValue={initial}
        placeholder={text.phonePlaceholder}
        hint={text.phoneHint}
        error={error}
        onChange={() => setError(undefined)}
      />
    </LocalForm>
  );
}

/** Counts down from the moment it appears; `onAgain` starts it once more. */
function SendAgain({ onAgain }: { onAgain: () => void }) {
  const [until, setUntil] = useState(() => Date.now() + WAIT_SECONDS * 1000);
  const [left, setLeft] = useState(WAIT_SECONDS);
  useEffect(() => {
    const timer = setInterval(() => setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000))), 250);
    return () => clearInterval(timer);
  }, [until]);
  if (left > 0) {
    const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    return <p className="flex min-h-11 items-center text-small text-muted tabular-nums">{text.sendAgainIn(time)}</p>;
  }
  return (
    <button
      type="button"
      onClick={() => {
        setUntil(Date.now() + WAIT_SECONDS * 1000);
        setLeft(WAIT_SECONDS);
        onAgain();
      }}
      className="min-h-11 text-small font-semibold text-brand hover:underline"
    >
      {text.sendAgain}
    </button>
  );
}

function CodeStep({ phone, onBack, onDone }: { phone: string; onBack: () => void; onDone: () => void }) {
  const { say } = usePreview();
  const code = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  useFocus(code);
  const send = () => {
    const { value } = code.current!;
    if (value === SAMPLE_CODE) {
      onDone();
      return;
    }
    setError(value.length < CODE_LENGTH ? text.codeShort : text.codeWrong);
    code.current!.focus();
  };
  return (
    <LocalForm onSend={send} button={text.goOn} note={text.codeNote(SAMPLE_CODE)}>
      <p>
        {text.codeSent} <strong className="whitespace-nowrap">{writtenNumber(phone)}</strong>
      </p>
      <div>
        <Field
          ref={code}
          label={text.code}
          spaced
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={CODE_LENGTH}
          error={error}
          onChange={(event) => {
            event.target.value = event.target.value.replace(/\D/g, '');
            setError(undefined);
          }}
        />
        <div className="mt-1 -mb-2 flex items-center justify-between">
          <SendAgain onAgain={() => say(text.sentAgain)} />
          <button
            type="button"
            onClick={onBack}
            className="min-h-11 text-small font-semibold text-brand hover:underline"
          >
            {text.otherPhone}
          </button>
        </div>
      </div>
    </LocalForm>
  );
}

function PasswordStep({ onDone }: { onDone: () => void }) {
  const password = useRef<HTMLInputElement>(null);
  const terms = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState({ password: false, terms: false });
  useFocus(password);
  const send = () => {
    const wrong = { password: password.current!.value.length < PASSWORD_LENGTH, terms: !terms.current!.checked };
    setErrors(wrong);
    if (wrong.password) password.current!.focus();
    else if (wrong.terms) terms.current!.focus();
    else onDone();
  };
  return (
    <LocalForm onSend={send} button={text.create}>
      <PasswordField
        ref={password}
        autoComplete="new-password"
        hint={text.passwordHint(PASSWORD_LENGTH)}
        error={errors.password ? text.passwordShort(PASSWORD_LENGTH) : undefined}
        onChange={() => setErrors({ ...errors, password: false })}
      />
      <div>
        <label className="flex min-h-11 items-start gap-3 py-1">
          <input
            ref={terms}
            type="checkbox"
            aria-invalid={errors.terms}
            aria-describedby={errors.terms ? 'dong-y-loi' : undefined}
            onChange={() => setErrors({ ...errors, terms: false })}
            className="mt-0.5 size-5 shrink-0 accent-brand"
          />
          <span>{text.agree}</span>
        </label>
        {errors.terms && <ErrorText id="dong-y-loi">{text.agreeMissing}</ErrorText>}
        <div className="flex flex-wrap gap-x-5 pl-8">
          {[text.terms, text.privacy].map((label) => (
            <SoonButton key={label} className="min-h-11 text-small font-semibold text-brand hover:underline">
              {label}
            </SoonButton>
          ))}
        </div>
      </div>
    </LocalForm>
  );
}

function Done({ next }: { next: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useFocus(heading);
  return (
    <div className="flex flex-col items-center py-4 text-center">
      <CircleCheck className="size-14 text-good" strokeWidth={1.5} />
      <h2 ref={heading} tabIndex={-1} className="mt-3 text-title font-bold outline-none">
        {text.createdHeading}
      </h2>
      <p className="mt-1 text-muted">{text.createdText}</p>
      <a href={next} className={buttonVariants({ className: 'mt-6 w-full' })}>
        {text.keepShopping}
      </a>
    </div>
  );
}

/** `next` is checked by the server; `children` is the way to log in instead. */
export function RegisterForm({ next, children }: { next: string; children: ReactNode }) {
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState('');
  const count = text.steps.length;
  if (step > count) return <Done next={next} />;
  return (
    <>
      <p className="text-small text-muted">{text.step(step, count)}</p>
      <div aria-hidden="true" className="mt-1.5 mb-4 flex gap-1.5">
        {text.steps.map((name, index) => (
          <span key={name} className={`h-1 grow rounded-full ${index < step ? 'bg-brand' : 'bg-line'}`} />
        ))}
      </div>
      <h2 className="mb-4 text-title font-bold">{text.steps[step - 1]}</h2>
      {step === 1 && (
        <PhoneStep
          initial={phone}
          onDone={(number) => {
            setPhone(number);
            setStep(2);
          }}
        />
      )}
      {step === 2 && <CodeStep phone={phone} onBack={() => setStep(1)} onDone={() => setStep(3)} />}
      {step === 3 && <PasswordStep onDone={() => setStep(4)} />}
      {children}
    </>
  );
}
