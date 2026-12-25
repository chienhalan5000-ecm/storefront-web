import { designTexts, texts } from '../../texts.ts';
import { startCart } from './gio-hang/start-cart.ts';
import { previewOnly } from './preview-only.ts';
import { PreviewProvider } from './preview-provider.tsx';

/** The shell of the design preview: no awning and no footer, because a phone needs the room for products. */
export default function PreviewLayout({ children }: LayoutProps<'/thiet-ke'>) {
  previewOnly(); // the pages do this too; here it keeps the cart out of the 404 page
  return (
    <PreviewProvider startCart={startCart}>
      <div className="isolate flex grow flex-col bg-soft max-lg:has-data-buy-bar:pb-[calc(4rem+env(safe-area-inset-bottom))]">
        <a href="#noi-dung" className="button absolute top-1 left-1 z-20 not-focus:sr-only">
          {texts.skipToContent}
        </a>
        {children}
        <footer className="shop-width py-4 text-center lg:mt-auto text-small text-muted">{designTexts.note}</footer>
      </div>
    </PreviewProvider>
  );
}
