'use client';
import Copy from 'lucide-react/icons/copy';
import { usePreview } from '../../preview-provider.tsx';

type Props = { value: string; text: string; label: string; done: string };

/** `navigator.clipboard` exists only on HTTPS. The preview runs on plain HTTP, so there the old way has to do. */
async function copy(value: string): Promise<void> {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const put = (event: ClipboardEvent) => {
    event.preventDefault();
    event.clipboardData?.setData('text/plain', value);
  };
  document.addEventListener('copy', put, { once: true });
  document.execCommand('copy');
  document.removeEventListener('copy', put);
}

export function CopyButton({ value, text, label, done }: Props) {
  const { say } = usePreview();
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => void copy(value).then(() => say(done))}
      className="flex min-h-11 items-center gap-1.5 text-small font-semibold text-brand hover:underline"
    >
      <Copy className="size-4" />
      {text}
    </button>
  );
}
