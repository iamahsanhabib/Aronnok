import { ShoppingBag, X } from 'lucide-react';
import { toBengaliDigits } from '../lib/format';

interface NavbarProps {
  cartCount: number;
  showPromoBar: boolean;
  onDismissPromoBar: () => void;
  onOpenCart: () => void;
  onOpenAccount: () => void;
  onOpenAdmin: () => void;
  onSelectCategoryNav: (category: 'all' | 'home-decor' | 'apparel') => void;
  isAdmin: boolean;
}

export function Navbar({
  cartCount,
  showPromoBar,
  onDismissPromoBar,
  onOpenCart,
  onOpenAccount,
  onOpenAdmin,
  onSelectCategoryNav,
  isAdmin,
}: NavbarProps) {
  return (
    <>
      {showPromoBar && (
        <div className="bg-[#18181B] text-[#F8F7F4] text-xs py-2 px-4 flex items-center justify-center relative">
          <p className="text-center pr-6 truncate">
            ৳৩,০০০+ অর্ডারে সারাদেশে ফ্রি ডেলিভারি · প্রোমো কোড:{' '}
            <span className="font-mono font-medium tracking-wide">AARONYOK10</span> (১০% ছাড়)
          </p>
          <button
            type="button"
            onClick={onDismissPromoBar}
            aria-label="প্রোমো বার বন্ধ করুন"
            className="absolute right-3 p-1 text-[#A1A1AA] hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="sticky top-0 z-30 bg-[#F8F7F4]/95 backdrop-blur-sm border-b border-[#E2DFD7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#top"
            className="font-display text-2xl font-bold tracking-tight text-[#18181B] whitespace-nowrap shrink-0"
          >
            আরণ্যক
          </a>

          {/* Zone 2: 4-5 concise single-line text links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#52525B]">
            <a
              href="#catalog"
              onClick={() => onSelectCategoryNav('all')}
              className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              সংগ্রহ
            </a>
            <a
              href="#catalog"
              onClick={() => onSelectCategoryNav('home-decor')}
              className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              হোম ডেকোর
            </a>
            <a
              href="#craft-story"
              className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              কারুশিল্প
            </a>
            <button
              type="button"
              onClick={onOpenAccount}
              className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              অর্ডার ও অ্যাকাউন্ট
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAdmin ? 'স্টোর অ্যাডমিন' : 'অ্যাডমিন'}
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#18181B] text-[#F8F7F4] text-sm font-medium rounded-lg hover:bg-[#27272A] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>শপিং ব্যাগ</span>
              <span className="font-mono text-xs tabular-nums">({toBengaliDigits(cartCount)})</span>
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
