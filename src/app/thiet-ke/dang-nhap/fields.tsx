'use client';
// The parts that logging in and registering share. No field has a `name`, and a form is never sent: the preview runs on
// plain HTTP, so what is typed must stay in the browser. Fields are read when a button is tapped and kept nowhere else.
import CircleAlert from 'lucide-react/icons/circle-alert';
import Eye from 'lucide-react/icons/eye';
import EyeOff from 'lucide-react/icons/eye-off';
import Info from 'lucide-react/icons/info';
import { type ComponentProps, type ReactNode, type SubmitEvent, useId, useState, useSyncExternalStore } from 'react';
import { Button } from '../../../components/ui/button.tsx';
import { authTexts as text } from '../../../texts.ts';

const never = () => () => {};

/** False in the HTML of the server and until the page can answer. */
function useReady(): boolean {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
}

export function ErrorText(props: Omit<ComponentProps<'p'>, 'className'>) {
  const { children, ...others } = props;
  return (
    <p className="mt-1.5 flex items-start gap-1.5 text-small text-destructive" {...others}>
      <CircleAlert className="mt-0.75 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

type FieldProps = Omit<ComponentProps<'input'>, 'className' | 'id' | 'name'> & {
  label: string;
  hint?: string;
  error: string | undefined;
  /** For the code: digits that stand apart. */
  spaced?: boolean;
  children?: ReactNode;
};

export function Field({ label, hint, error, spaced, children, ...input }: FieldProps) {
  const id = useId();
  const below = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-small font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error !== undefined}
          aria-describedby={below ? `${id}-below` : undefined}
          className={`h-12 w-full rounded-box border border-input bg-page placeholder:text-muted aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive ${children ? 'pr-12' : 'pr-3'} ${spaced ? 'pl-3 text-center text-title font-semibold tracking-[0.5em]' : 'pl-3 text-body'}`}
          {...input}
        />
        {children}
      </div>
      {error ? (
        <ErrorText id={`${id}-below`}>{error}</ErrorText>
      ) : (
        hint && (
          <p id={`${id}-below`} className="mt-1.5 text-small text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function PasswordField(props: Omit<FieldProps, 'label' | 'type'>) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <Field
      label={text.password}
      type={visible ? 'text' : 'password'}
      autoCapitalize="none"
      spellCheck={false}
      {...props}
    >
      <button
        type="button"
        aria-label={visible ? text.hidePassword : text.showPassword}
        onClick={() => setVisible(!visible)}
        className="absolute top-0.5 right-0.5 grid size-11 place-items-center rounded-box text-muted hover:text-ink"
      >
        <Icon className="size-5" />
      </button>
    </Field>
  );
}

type FormProps = {
  onSend: () => void;
  button: string;
  /** How the preview answers, because there is no account behind it. */
  note?: string;
  children: ReactNode;
};

/** The button is disabled until the page can answer, which also stops the Enter key: a browser sends no form whose button
 *  is disabled. */
export function LocalForm({ onSend, button, note, children }: FormProps) {
  const ready = useReady();
  const send = (event: SubmitEvent) => {
    event.preventDefault();
    onSend();
  };
  return (
    <form noValidate autoComplete="off" onSubmit={send} className="flex flex-col gap-4">
      {children}
      <Button type="submit" disabled={!ready} className="w-full">
        {button}
      </Button>
      <noscript>
        <p className="rounded-box bg-warn-soft p-3 text-small text-warn">{text.noScript}</p>
      </noscript>
      {note && (
        <p className="flex gap-2 rounded-box bg-soft p-3 text-small text-muted">
          <Info className="mt-0.75 size-4 shrink-0" />
          <span>{note}</span>
        </p>
      )}
    </form>
  );
}
