'use client';
import { useRef, useState } from 'react';
import { authTexts as text } from '../../../texts.ts';
import { SoonButton } from '../preview-provider.tsx';
import { ErrorText, Field, LocalForm, PasswordField } from './fields.tsx';
import { mobileNumber, PASSWORD_LENGTH, SAMPLE_PHONE } from './phone.ts';

type Errors = { phone?: string | undefined; password?: string | undefined; both?: string };

/** `next` is checked by the server. */
export function LoginForm({ next }: { next: string }) {
  const phone = useRef<HTMLInputElement>(null);
  const password = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<Errors>({});

  const send = () => {
    const [written, secret] = [phone.current!.value, password.current!.value];
    const number = mobileNumber(written);
    const wrong = {
      phone: written.trim() ? (number ? undefined : text.phoneWrong) : text.phoneMissing,
      password: secret ? undefined : text.passwordMissing,
    };
    if (wrong.phone || wrong.password) {
      setErrors(wrong);
      (wrong.phone ? phone : password).current!.focus();
    } else if (number === SAMPLE_PHONE && secret.length >= PASSWORD_LENGTH) {
      location.replace(next); // so that "back" does not lead to this form again
    } else {
      setErrors({ both: text.refused });
      password.current!.focus();
    }
  };
  const typing = () => setErrors({});

  return (
    <LocalForm onSend={send} button={text.logIn} note={text.loginNote}>
      <Field
        ref={phone}
        label={text.phone}
        type="tel"
        autoComplete="username"
        placeholder={text.phonePlaceholder}
        error={errors.phone}
        onChange={typing}
      />
      <div>
        <PasswordField ref={password} autoComplete="current-password" error={errors.password} onChange={typing} />
        <SoonButton className="-mb-3 ml-auto flex min-h-11 items-center text-small font-semibold text-brand hover:underline">
          {text.forgotten}
        </SoonButton>
      </div>
      {errors.both && (
        <div role="alert" className="rounded-box bg-destructive/8 px-3 pt-1 pb-2.5">
          <ErrorText>{errors.both}</ErrorText>
        </div>
      )}
    </LocalForm>
  );
}
