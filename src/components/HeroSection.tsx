import { ArrowDownRight } from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/catalog';

interface HeroSectionProps {
  onExploreCatalog: () => void;
  onOpenAccount: () => void;
}

export function HeroSection({ onExploreCatalog, onOpenAccount }: HeroSectionProps) {
  return (
    <section id="top" className="border-b border-[#E2DFD7] bg-[#F8F7F4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#7A542E] mb-4">
                ঢাকা স্টুডিও · শরৎ-শীত সংগ্রহ ২০২৬
              </p>
              <h1
                className="font-display font-semibold text-[#18181B] tracking-tight leading-[1.15] mb-6"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', textWrap: 'balance' }}
              >
                দৈনন্দিন জীবনে পরিমিত কারুশিল্পের প্রশান্তি
              </h1>
              <p className="text-base text-[#52525B] leading-relaxed max-w-lg mb-8">
                রাজশাহীর মৃৎশিল্প, টাঙ্গাইলের অর্গানিক হ্যান্ডলুম লিনেন, সলিড ব্রাস লাইটিং ও বোটানিক্যাল
                সুগন্ধির নির্বাচিত সম্ভার—দীর্ঘস্থায়ী ব্যবহার ও প্রাকৃতিক নান্দনিকতার জন্য তৈরি।
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onExploreCatalog}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#18181B] text-[#F8F7F4] text-sm font-medium rounded-lg hover:bg-[#27272A] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
                >
                  <span>সংগ্রহ দেখুন</span>
                  <ArrowDownRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="px-5 py-3 text-sm font-medium text-[#18181B] border border-[#D4CFC4] rounded-lg hover:bg-[#ECE8DF] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
                >
                  অর্ডার ট্র্যাক করুন
                </button>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-[#E2DFD7] flex items-center gap-6 text-xs text-[#52525B]">
              <span>সারাদেশে ক্যাশ অন ডেলিভারি</span>
              <span aria-hidden="true">·</span>
              <span>বিকাশ ও নগদ পেমেন্ট</span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="w-full h-full min-h-[320px] lg:min-h-[460px] rounded-xl overflow-hidden bg-[#ECE8DF] border border-[#E2DFD7]">
              <img
                src={HERO_IMAGE_URL}
                alt="আরণ্যক আর্কিটেকচারাল লিভিং ও কারুশিল্প সংগ্রহ"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column store value strip */}
        <div className="mt-10 pt-8 border-t border-[#E2DFD7] grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="font-display text-lg font-semibold text-[#18181B] tabular-nums">৪২+ কারিগর</p>
            <p className="text-xs text-[#52525B] mt-1">টাঙ্গাইল, সোনারগাঁও ও রাজশাহীর নিজস্ব ওয়ার্কশপ</p>
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-[#18181B] tabular-nums">২৪ ঘণ্টায় ডেলিভারি</p>
            <p className="text-xs text-[#52525B] mt-1">ঢাকা মেট্রোর ভেতরে দ্রুত হোম ডেলিভারি সুবিধা</p>
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-[#18181B] tabular-nums">৭ দিনে সহজ বদল</p>
            <p className="text-xs text-[#52525B] mt-1">অব্যবহৃত পণ্যে ঝামেলামুক্ত রিটার্ন ও এক্সচেঞ্জ</p>
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-[#18181B] tabular-nums">নিরাপদ পেমেন্ট</p>
            <p className="text-xs text-[#52525B] mt-1">ক্যাশ অন ডেলিভারি, বিকাশ, নগদ ও কার্ড সাপোর্ট</p>
          </div>
        </div>
      </div>
    </section>
  );
}
