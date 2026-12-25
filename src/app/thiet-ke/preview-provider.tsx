'use client';
// What all pages of the preview share: the cart, which lives in this tab of the browser, and a short message.
import MessageCircle from 'lucide-react/icons/message-circle';
import ShoppingCart from 'lucide-react/icons/shopping-cart';
import { type ComponentProps, createContext, type ReactNode, use, useEffect, useMemo, useState } from 'react';
import { purchaseTexts } from '../../texts.ts';
import { type Cart, countOf } from './gio-hang/cart.ts';
import { store, useStored } from './stored.ts';

type Preview = { cart: Cart; setCart: (cart: Cart) => void; refillCart: () => void; say: (text: string) => void };
const CART = 'ecm-preview-cart';
const setCart = (cart: Cart) => store(CART, cart);
const PreviewContext = createContext<Preview | null>(null);

export function usePreview(): Preview {
  const preview = use(PreviewContext);
  if (!preview) throw new Error('PreviewProvider is missing');
  return preview;
}

/** `startCart` is what the server renders, and what the cart holds until the buyer changes it. */
export function PreviewProvider({ startCart, children }: { startCart: Cart; children: ReactNode }) {
  const cart = (useStored(CART) as Cart | undefined) ?? startCart;
  const [message, setMessage] = useState<{ text: string } | null>(null);
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  const preview = useMemo(
    () => ({
      cart,
      setCart,
      refillCart: () => setCart(startCart),
      say: (text: string) => setMessage({ text }),
    }),
    [cart, startCart],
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
  const cartCount = countOf(usePreview().cart);
  return (
    <a
      href="/thiet-ke/gio-hang"
      aria-label={purchaseTexts.cart(cartCount)}
      className="relative grid size-11 shrink-0 place-items-center rounded-box outline-on-brand lg:hover:bg-brand-dark"
    >
      <ShoppingCart />
      <span className="absolute top-0.5 right-0 min-w-5 rounded-full bg-page px-1 text-center text-tiny font-bold text-brand ring-2 ring-brand">
        {cartCount > 99 ? '99+' : cartCount}
      </span>
    </a>
  );
}

/** For everything that has no page yet, so that a tap is never without an answer. */
export function SoonButton(props: ComponentProps<'button'>) {
  const { say } = usePreview();
  return <button type="button" onClick={() => say(purchaseTexts.soon)} {...props} />;
}

export function ChatButton() {
  return (
    <SoonButton className="flex min-h-11 w-14 shrink-0 flex-col items-center justify-center rounded-box text-tiny text-muted hover:bg-soft">
      <MessageCircle className="size-5" />
      {purchaseTexts.chat}
    </SoonButton>
  );
}
