interface FooterProps {
  onSelectCategory: (cat: 'all' | 'home-decor' | 'apparel' | 'fragrance' | 'accessories') => void;
  onOpenAccount: () => void;
  onOpenAdmin: () => void;
}

export function Footer({ onSelectCategory, onOpenAccount, onOpenAdmin }: FooterProps) {
  return (
    <footer className="border-t border-[#E2DFD7] bg-[#18181B] text-[#E4E4E7] py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-3">
          <p className="font-display text-2xl font-bold text-white">আরণ্যক</p>
          <p className="text-sm text-[#A1A1AA] max-w-sm leading-relaxed">
            ঢাকাভিত্তিক কিউরেটেড লাইফস্টাইল, হোম ডেকোর এবং হস্তশিল্প বুটিক। সারাদেশে ক্যাশ অন
            ডেলিভারি ও ডিজিটাল পেমেন্ট সুবিধা।
          </p>
        </div>

        <div className="md:col-span-3 space-y-2.5 text-sm">
          <p className="font-semibold text-white mb-3">সংগ্রহ</p>
          <a
            href="#catalog"
            onClick={() => onSelectCategory('home-decor')}
            className="block text-[#A1A1AA] hover:text-white transition-colors"
          >
            হোম ডেকোর ও লাইটিং
          </a>
          <a
            href="#catalog"
            onClick={() => onSelectCategory('apparel')}
            className="block text-[#A1A1AA] hover:text-white transition-colors"
          >
            হ্যান্ডলুম পোশাক
          </a>
          <a
            href="#catalog"
            onClick={() => onSelectCategory('fragrance')}
            className="block text-[#A1A1AA] hover:text-white transition-colors"
          >
            বোটানিক্যাল সুগন্ধি
          </a>
          <a
            href="#catalog"
            onClick={() => onSelectCategory('accessories')}
            className="block text-[#A1A1AA] hover:text-white transition-colors"
          >
            লেদার অ্যাক্সেসরিজ
          </a>
        </div>

        <div className="md:col-span-4 space-y-2.5 text-sm">
          <p className="font-semibold text-white mb-3">গ্রাহক সেবা</p>
          <button
            type="button"
            onClick={onOpenAccount}
            className="block text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
          >
            অর্ডার ট্র্যাকিং ও অ্যাকাউন্ট
          </button>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="block text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
          >
            স্টোর ম্যানেজমেন্ট (অ্যাডমিন)
          </button>
          <p className="text-xs text-[#71717A] pt-2">
            পেমেন্ট: ক্যাশ অন ডেলিভারি · বিকাশ · নগদ · কার্ড
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-6 border-t border-[#27272A] flex flex-wrap items-center justify-between gap-4 text-xs text-[#71717A]">
        <span>© ২০২৬ আরণ্যক স্টুডিও, ঢাকা। সর্বস্বত্ব সংরক্ষিত।</span>
        <span>প্রোমো কোড: AARONYOK10</span>
      </div>
    </footer>
  );
}
