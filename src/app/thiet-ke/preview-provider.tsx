'use client';
// What the preview has instead of a cart, a chat and a shop page: a counter that lives as long as the page, and a message.
import MessageCircle from 'lucide-react/icons/message-circle';
import ShoppingCart from 'lucide-react/icons/shopping-cart';
import { type ComponentProps, createContext, type ReactNode, use, useEffect, useMemo, useState } from 'react';
import { purchaseTexts } from '../../texts.ts';

type Preview = { cartCount: number; addToCart: (count: number) => void; say: (text: string) => void };
const PreviewContext = createContext<Preview | null>(null);

export function usePreview(): Preview {
  const preview = use(PreviewContext);
  if (!preview) throw new Error('PreviewProvider is missing');
  return preview;
}

export function PreviewProvider({ children }: { children: ReactNode }) {
  const [cartCount, setCartCount] = useState(2);
  const [message, setMessage] = useState<{ text: string } | null>(null);
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  const preview = useMemo(
    () => ({
      cartCount,
      addToCart: (count: number) => setCartCount((before) => before + count),
      say: (text: string) => setMessage({ text }),
    }),
    [cartCount],
  );

  return (
    <PreviewContext value={preview}>
      {children}
      <output className="pointer-events-none fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-60 flex justify-center">
        {message && (
          <span className="rounded-box bg-ink px-4 py-3 text-center text-small font-semibold text-page">
            {message.text}
          </span>
        )}
      </output>
    </PreviewContext>
  );
}

export function CartButton() {
  const { cartCount, say } = usePreview();
  return (
    <button
      type="button"
      aria-label={purchaseTexts.cart(cartCount)}
      onClick={() => say(purchaseTexts.soon)}
      className="relative grid size-11 shrink-0 place-items-center outline-on-brand"
    >
      <ShoppingCart />
      <span className="absolute top-0.5 right-0 min-w-5 rounded-full bg-page px-1 text-center text-tiny font-bold text-brand ring-2 ring-brand">
        {cartCount > 99 ? '99+' : cartCount}
      </span>
    </button>
  );
}

/** For everything that has no page yet, so that a tap is never without an answer. */
export function SoonButton(props: ComponentProps<'button'>) {
  const { say } = usePreview();
  return <button type="button" onClick={() => say(purchaseTexts.soon)} {...props} />;
}

export function ChatButton() {
  return (
    <SoonButton className="flex min-h-11 w-14 shrink-0 flex-col items-center justify-center text-tiny text-muted">
      <MessageCircle className="size-5" />
      {purchaseTexts.chat}
    </SoonButton>
  );
}
