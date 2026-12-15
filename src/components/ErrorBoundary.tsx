import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'অপ্রত্যাশিত ত্রুটি ঘটেছে।',
    };
  }

  override render() {
    if (this.state.hasError) {
      let friendly = 'পৃষ্ঠাটি লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'এই তথ্যটি দেখার বা পরিবর্তনের অনুমতি আপনার অ্যাকাউন্টে নেই।';
      } else if (this.state.message.includes('Quota exceeded')) {
        friendly = 'দৈনিক ডাটাবেস সীমা অতিক্রান্ত হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর চেষ্টা করুন।';
      }

      return (
        <div className="min-h-screen bg-[#F8F7F4] text-[#18181B] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E2DFD7] rounded-xl p-8 text-center">
            <h2 className="font-display text-2xl font-semibold mb-3">দুঃখিত, একটি সমস্যা হয়েছে</h2>
            <p className="text-sm text-[#52525B] mb-6 leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#18181B] text-[#F8F7F4] text-sm font-medium rounded-lg hover:bg-[#27272A] transition-colors whitespace-nowrap"
            >
              পৃষ্ঠা রিলোড করুন
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
