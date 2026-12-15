import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { COUPON_RULES } from '../data/catalog';
import { formatBDT, toBengaliDigits } from '../lib/format';
import type { CartItem } from '../types';
import { ProductMedia } from './ProductMedia';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  appliedCoupon: string;
  onClose: () => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onApplyCoupon: (code: string) => void;
  onProceedCheckout: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  appliedCoupon,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onApplyCoupon,
  onProceedCheckout,
}: CartDrawerProps) {
  const [couponInput, setCouponInput] = useState(appliedCoupon);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const freeShippingThreshold = 3000;
  const remainingForFree = Math.max(0, freeShippingThreshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));

  const rule = appliedCoupon ? COUPON_RULES[appliedCoupon.toUpperCase()] : undefined;
  let discount = 0;
  if (rule && subtotal >= rule.minSubtotal) {
    discount =
      rule.type === 'percent' ? Math.round((subtotal * rule.value) / 100) : rule.value;
  }
  const estimatedShipping = subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : 120;
  const total = Math.max(0, subtotal - discount + estimatedShipping);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      onApplyCoupon('');
      setCouponMessage(null);
      return;
    }
    const matched = COUPON_RULES[code];
    if (!matched) {
      setCouponMessage('দুঃখিত, এই প্রোমো কোডটি সঠিক নয়। (AARONYOK10 ব্যবহার করে দেখুন)');
      return;
    }
    if (subtotal < matched.minSubtotal) {
      setCouponMessage(`এই কোডের জন্য ন্যূনতম ${formatBDT(matched.minSubtotal)} অর্ডার প্রয়োজন।`);
      return;
    }
    onApplyCoupon(code);
    setCouponMessage(`প্রোমো কোড "${code}" প্রয়োগ হয়েছে — ${matched.label}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label="শপিং ব্যাগ">
      <div className="w-full max-w-md bg-[#F8F7F4] h-full border-l border-[#E2DFD7] flex flex-col shadow-2xl">
        <div className="px-6 py-4 bg-white border-b border-[#E2DFD7] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#18181B]" />
            <h2 className="font-display text-lg font-semibold text-[#18181B]">
              আপনার শপিং ব্যাগ ({toBengaliDigits(items.reduce((s, i) => s + i.quantity, 0))})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ব্যাগ বন্ধ করুন"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#52525B] hover:bg-[#ECE8DF] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping threshold indicator */}
        {items.length > 0 && (
          <div className="px-6 py-3 bg-[#F1EFEA] border-b border-[#E2DFD7]">
            <p className="text-xs text-[#3F3F46] mb-2">
              {remainingForFree === 0
                ? 'অভিনন্দন! আপনার অর্ডারে সারাদেশে ফ্রি ডেলিভারি যুক্ত হয়েছে।'
                : `ফ্রি ডেলিভারির জন্য আর মাত্র ${formatBDT(remainingForFree)} মূল্যের পণ্য যোগ করুন।`}
            </p>
            <div className="w-full h-1.5 bg-[#DFDBD2] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#7A542E] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#A1A1AA] mb-3" strokeWidth={1.5} />
              <p className="font-display text-lg font-medium text-[#18181B] mb-1">
                আপনার শপিং ব্যাগটি খালি
              </p>
              <p className="text-sm text-[#52525B] max-w-xs mb-6">
                আমাদের কিউরেটেড সংগ্রহ থেকে আপনার পছন্দের পণ্য বেছে নিন।
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-[#18181B] text-[#F8F7F4] text-xs font-medium rounded-lg hover:bg-[#27272A] cursor-pointer min-h-[40px]"
              >
                সংগ্রহ ব্রাউজ করুন
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#E2DFD7] rounded-xl p-3.5 flex gap-3.5"
              >
                <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#ECE8DF] shrink-0">
                  <ProductMedia
                    product={{
                      name: item.productName,
                      imageUrl: item.imageUrl,
                      imageType: item.imageType,
                      category: 'home-decor',
                    }}
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#18181B] truncate">
                        {item.productName}
                      </h3>
                      <p className="text-xs text-[#71717A] truncate mt-0.5">{item.variant}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`${item.productName} সরান`}
                      className="p-1 text-[#71717A] hover:text-[#B91C1C] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-3">
                    <div className="inline-flex items-center border border-[#D4CFC4] rounded-md h-8">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, -1)}
                        aria-label="সংখ্যা কমান"
                        className="w-7 h-full flex items-center justify-center hover:bg-[#ECE8DF] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-7 text-center text-xs font-medium tabular-nums">
                        {toBengaliDigits(item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, 1)}
                        aria-label="সংখ্যা বাড়ান"
                        className="w-7 h-full flex items-center justify-center hover:bg-[#ECE8DF] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="text-sm font-semibold text-[#18181B] tabular-nums">
                      {formatBDT(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E2DFD7] space-y-4">
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="প্রোমো কোড (যেমন: AARONYOK10)"
                className="flex-1 px-3 py-2 text-xs bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg focus:outline-none focus:border-[#18181B]"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium border border-[#18181B] text-[#18181B] rounded-lg hover:bg-[#ECE8DF] transition-colors whitespace-nowrap cursor-pointer min-h-[38px]"
              >
                প্রয়োগ করুন
              </button>
            </form>
            {couponMessage && (
              <p className="text-xs text-[#7A542E] font-medium">{couponMessage}</p>
            )}

            <div className="space-y-2 text-sm border-t border-[#F0EDE6] pt-3 tabular-nums">
              <div className="flex justify-between text-[#52525B]">
                <span>উপমোট (Subtotal)</span>
                <span>{formatBDT(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#7A542E]">
                  <span>প্রোমো ছাড় ({appliedCoupon})</span>
                  <span>-{formatBDT(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#52525B]">
                <span>ডেলিভারি চার্জ (আনুমানিক)</span>
                <span>{estimatedShipping === 0 ? 'ফ্রি' : formatBDT(estimatedShipping)}</span>
              </div>
              <div className="flex justify-between font-semibold text-base text-[#18181B] pt-2 border-t border-[#E2DFD7]">
                <span>সর্বমোট</span>
                <span>{formatBDT(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedCheckout}
              className="w-full py-3.5 bg-[#18181B] text-[#F8F7F4] text-sm font-medium rounded-lg hover:bg-[#27272A] transition-colors cursor-pointer min-h-[44px]"
            >
              চেকআউট সম্পন্ন করুন
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
