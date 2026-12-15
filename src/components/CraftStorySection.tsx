export function CraftStorySection() {
  return (
    <section id="craft-story" className="border-t border-[#E2DFD7] bg-[#F1EFEA] py-16 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-5 space-y-4">
          <p className="text-xs font-medium tracking-wide text-[#7A542E]">
            ০১. আমাদের কারুশিল্প দর্শন
          </p>
          <h2
            className="font-display text-3xl font-semibold text-[#18181B] leading-snug"
            style={{ textWrap: 'balance' }}
          >
            মৌসুমী চাকচিক্যের বদলে টেকসই ও সময়ের পরীক্ষায় উত্তীর্ণ নির্মাণ
          </h2>
          <p className="text-sm text-[#52525B] leading-relaxed">
            আরণ্যকের প্রতিটি পণ্য ক্ষুদ্র ব্যাচে তৈরি হয়। টাঙ্গাইলের তাঁতশিল্পী, রাজশাহীর মৃৎশিল্পী
            এবং ঢাকার চর্মকারদের সরাসরি ন্যায্য পারিশ্রমিক নিশ্চিত করে আমরা প্রাকৃতিক উপাদানে তৈরি
            সামগ্রী আপনার ঘরে পৌঁছে দিই।
          </p>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <blockquote className="bg-white border border-[#E2DFD7] rounded-xl p-6 space-y-4">
            <p className="text-sm text-[#3F3F46] leading-relaxed">
              “গত ছয় মাস ধরে ব্রাশড ব্রাস ল্যাম্প আর টেরাকোটা ফুলদানি ব্যবহার করছি। ফিনিশিংয়ের সূক্ষ্মতা
              ও প্যাকেজিং আমাদের স্টুডিওর পুরো পরিবেশ বদলে দিয়েছে।”
            </p>
            <footer className="text-xs text-[#71717A]">
              <strong className="text-[#18181B] font-medium block">তানজিমুল ইসলাম</strong>
              <span>স্থপতি, স্টুডিও স্থাপত্য ঢাকা</span>
            </footer>
          </blockquote>

          <blockquote className="bg-white border border-[#E2DFD7] rounded-xl p-6 space-y-4">
            <p className="text-sm text-[#3F3F46] leading-relaxed">
              “হ্যান্ডলুম লিনেন শার্টটি ঢাকার গরমেও অত্যন্ত আরামদায়ক। ২৪ ঘণ্টার মধ্যেই ক্যাশ অন
              ডেলিভারিতে হাতে পেয়েছি এবং বুননের মান অসাধারণ।”
            </p>
            <footer className="text-xs text-[#71717A]">
              <strong className="text-[#18181B] font-medium block">নুসরাত জাহান</strong>
              <span>ক্রিয়েটিভ ডিরেক্টর, কালারবুক</span>
            </footer>
          </blockquote>
        </div>
      </div>
    </section>
  );
}
