import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { CheckCircle2, Lock, X } from 'lucide-react';
import { COUPON_RULES } from '../data/catalog';
import { formatBDT, PAYMENT_METHOD_LABELS, toBengaliDigits } from '../lib/format';
import { fetchShippingProfile, placeOrderBatch } from '../lib/storeService';
import type { CartItem, OrderRecord, PaymentMethod, ShippingProfile } from '../types';

interface CheckoutModalProps {
  isOpen: boolean;
  user: User | null;
  items: CartItem[];
  appliedCoupon: string;
  onClose: () => void;
  onRequireSignIn: () => Promise<void>;
  onOrderCompleted: (order: OrderRecord) => void;
  onTrackOrders: () => void;
}

const CITIES = ['ঢাকা', 'চট্টগ্রাম', 'সিলেট', 'রাজশাহী', 'খুলনা', 'বরিশাল', 'রংপুর', 'ময়মনসিংহ'];

export function CheckoutModal({
  isOpen,
  user,
  items,
  appliedCoupon,
  onClose,
  onRequireSignIn,
  onOrderCompleted,
  onTrackOrders,
}: CheckoutModalProps) {
  const [shipping, setShipping] = useState<ShippingProfile>({
    fullName: '',
    phone: '',
    address: '',
    city: 'ঢাকা',
    postalCode: '1212',
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmedOrder(null);
      setErrorMsg(null);
      return;
    }
    if (!user) return;
    setShipping((prev) => ({
      ...prev,
      fullName: prev.fullName || user.displayName || '',
    }));

    fetchShippingProfile(user.uid)
      .then((saved) => {
        if (saved) {
          setShipping(saved);
        }
      })
      .catch(() => {
        // Ignore if user hasn't saved a profile yet
      });
  }, [isOpen, user]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const rule = appliedCoupon ? COUPON_RULES[appliedCoupon.toUpperCase()] : undefined;
  const discount =
    rule && subtotal >= rule.minSubtotal
      ? rule.type === 'percent'
        ? Math.round((subtotal * rule.value) / 100)
        : rule.value
      : 0;
  const shippingFee = subtotal >= 3000 ? 0 : shipping.city === 'ঢাকা' ? 120 : 180;
  const total = Math.max(0, subtotal - discount + shippingFee);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await onRequireSignIn();
      return;
    }

    if (shipping.fullName.trim().length < 2) {
      setErrorMsg('অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।');
      return;
    }
    if (shipping.phone.trim().length < 6) {
      setErrorMsg('অনুগ্রহ করে সঠিক মোবাইল নম্বর দিন।');
      return;
    }
    if (shipping.address.trim().length < 5) {
      setErrorMsg('অনুগ্রহ করে বিস্তারিত ডেলিভারি ঠিকানা লিখুন।');
      return;
    }
    if (shipping.postalCode.trim().length < 3) {
      setErrorMsg('অনুগ্রহ করে সঠিক পোস্টাল কোড দিন।');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const order = await placeOrderBatch({
        userId: user.uid,
        userEmail: user.email || 'customer@aaronyok.shop',
        shipping,
        paymentMethod,
        items,
        subtotal,
        shippingFee,
        discount,
        total,
        couponCode: discount > 0 ? appliedCoupon : undefined,
      });
      setConfirmedOrder(order);
      onOrderCompleted(order);
    } catch {
      setErrorMsg('অর্ডার সম্পন্ন করতে সমস্যা হয়েছে। অনুগ্রহ করে তথ্য যাচাই করে আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-0 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="চেকআউট"
    >
      <div className="bg-[#F8F7F4] w-full max-w-4xl sm:rounded-2xl border border-[#E2DFD7] shadow-xl overflow-hidden my-auto max-h-[100vh] sm:max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 bg-white border-b border-[#E2DFD7] flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#18181B]">
            {confirmedOrder ? 'অর্ডার নিশ্চিতকরণ রসিদ' : 'ডেলিভারি ও পেমেন্ট চেকআউট'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="চেকআউট বন্ধ করুন"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#52525B] hover:bg-[#ECE8DF] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 lg:p-8">
          {confirmedOrder ? (
            <div className="max-w-xl mx-auto bg-white border border-[#E2DFD7] rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-7 h-7 text-[#166534] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-mono text-[#71717A]">{confirmedOrder.orderNumber}</p>
                  <h3 className="font-display text-2xl font-semibold text-[#18181B] mt-0.5">
                    অর্ডারটি সফলভাবে গৃহীত হয়েছে
                  </h3>
                  <p className="text-sm text-[#52525B] mt-1">
                    আপনার অর্ডারটি বর্তমানে প্রস্তুতির পর্যায়ে রয়েছে। দ্রুত ডেলিভারির জন্য আমাদের টিম
                    যোগাযোগ করবে।
                  </p>
                </div>
              </div>

              <dl className="border-t border-b border-[#E2DFD7] py-4 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-[#71717A]">গ্রাহকের নাম</dt>
                  <dd className="font-medium text-[#18181B] mt-0.5">{confirmedOrder.customerName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#71717A]">মোবাইল</dt>
                  <dd className="font-medium text-[#18181B] mt-0.5 tabular-nums">{confirmedOrder.customerPhone}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-[#71717A]">ডেলিভারি ঠিকানা</dt>
                  <dd className="font-medium text-[#18181B] mt-0.5">
                    {confirmedOrder.shippingAddress}, {confirmedOrder.city} — {confirmedOrder.postalCode}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#71717A]">পেমেন্ট মাধ্যম</dt>
                  <dd className="font-medium text-[#18181B] mt-0.5">
                    {PAYMENT_METHOD_LABELS[confirmedOrder.paymentMethod]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#71717A]">সর্বমোট মূল্য</dt>
                  <dd className="font-semibold text-[#18181B] mt-0.5 tabular-nums">
                    {formatBDT(confirmedOrder.total)}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onTrackOrders();
                  }}
                  className="flex-1 px-5 py-3 bg-[#18181B] text-[#F8F7F4] text-sm font-medium rounded-lg hover:bg-[#27272A] cursor-pointer min-h-[44px]"
                >
                  অর্ডার ট্র্যাকিং দেখুন
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-3 border border-[#D4CFC4] text-[#18181B] text-sm font-medium rounded-lg hover:bg-[#ECE8DF] cursor-pointer min-h-[44px]"
                >
                  কেনাকাটা চালিয়ে যান
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-6">
                {!user && (
                  <div className="bg-white border border-[#E2DFD7] rounded-xl p-5 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#18181B]">
                      <Lock className="w-4 h-4 text-[#7A542E]" />
                      <span>নিরাপদ অর্ডার সংরক্ষণের জন্য সাইন-ইন করুন</span>
                    </div>
                    <p className="text-xs text-[#52525B] leading-relaxed">
                      আপনার অর্ডার রসিদ, লাইভ ডেলিভারি ট্র্যাকিং এবং সংরক্ষিত ঠিকানা নিরাপদ রাখতে
                      এক ক্লিকে Google দিয়ে সাইন-ইন করুন। আপনার শপিং ব্যাগের পণ্যগুলো অক্ষুণ্ণ থাকবে।
                    </p>
                    <button
                      type="button"
                      onClick={() => void onRequireSignIn()}
                      className="px-5 py-2.5 bg-[#18181B] text-[#F8F7F4] text-xs font-medium rounded-lg hover:bg-[#27272A] cursor-pointer min-h-[40px]"
                    >
                      Google দিয়ে সাইন-ইন করুন
                    </button>
                  </div>
                )}

                <form onSubmit={handleSubmitOrder} className="bg-white border border-[#E2DFD7] rounded-xl p-6 space-y-5">
                  <h3 className="font-display text-lg font-semibold text-[#18181B]">
                    ১. গ্রাহক ও ডেলিভারি তথ্য
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="chk-name" className="block text-xs font-medium text-[#52525B] mb-1">
                        পূর্ণ নাম
                      </label>
                      <input
                        id="chk-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={100}
                        value={shipping.fullName}
                        onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })}
                        placeholder="আপনার নাম"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg focus:outline-none focus:border-[#18181B]"
                      />
                    </div>
                    <div>
                      <label htmlFor="chk-phone" className="block text-xs font-medium text-[#52525B] mb-1">
                        মোবাইল নম্বর
                      </label>
                      <input
                        id="chk-phone"
                        type="tel"
                        required
                        minLength={6}
                        maxLength={24}
                        value={shipping.phone}
                        onChange={(e) => setShipping({ ...shipping, phone: e.target.value })}
                        placeholder="01XXXXXXXXX"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg focus:outline-none focus:border-[#18181B]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="chk-address" className="block text-xs font-medium text-[#52525B] mb-1">
                      বিস্তারিত ঠিকানা (বাসা, রোড, এলাকা)
                    </label>
                    <input
                      id="chk-address"
                      type="text"
                      required
                      minLength={5}
                      maxLength={300}
                      value={shipping.address}
                      onChange={(e) => setShipping({ ...shipping, address: e.target.value })}
                      placeholder="বাড়ি নং, রোড নং, এলাকা"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg focus:outline-none focus:border-[#18181B]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="chk-city" className="block text-xs font-medium text-[#52525B] mb-1">
                        শহর / জেলা
                      </label>
                      <select
                        id="chk-city"
                        value={shipping.city}
                        onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg focus:outline-none focus:border-[#18181B]"
                      >
                        {CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="chk-postal" className="block text-xs font-medium text-[#52525B] mb-1">
                        পোস্টাল কোড
                      </label>
                      <input
                        id="chk-postal"
                        type="text"
                        required
                        minLength={3}
                        maxLength={16}
                        value={shipping.postalCode}
                        onChange={(e) => setShipping({ ...shipping, postalCode: e.target.value })}
                        placeholder="1212"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg focus:outline-none focus:border-[#18181B]"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#E2DFD7]">
                    <h3 className="font-display text-lg font-semibold text-[#18181B] mb-3">
                      ২. পেমেন্ট মাধ্যম নির্বাচন করুন
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(['cod', 'bkash', 'nagad', 'card'] as PaymentMethod[]).map((method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          className={`px-4 py-3 text-left text-xs font-medium rounded-lg border transition-colors cursor-pointer min-h-[44px] ${
                            paymentMethod === method
                              ? 'bg-[#18181B] text-[#F8F7F4] border-[#18181B]'
                              : 'bg-[#F8F7F4] text-[#18181B] border-[#D4CFC4] hover:border-[#18181B]'
                          }`}
                        >
                          {PAYMENT_METHOD_LABELS[method]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {errorMsg && (
                    <p className="text-xs text-[#B91C1C] font-medium">{errorMsg}</p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || items.length === 0}
                    className="w-full py-3.5 bg-[#18181B] text-[#F8F7F4] text-sm font-medium rounded-lg hover:bg-[#27272A] disabled:opacity-50 transition-colors cursor-pointer min-h-[46px]"
                  >
                    {!user
                      ? 'Google দিয়ে সাইন-ইন করে অর্ডার নিশ্চিত করুন'
                      : submitting
                        ? 'অর্ডার সম্পন্ন হচ্ছে...'
                        : `অর্ডার নিশ্চিত করুন — ${formatBDT(total)}`}
                  </button>
                </form>
              </div>

              {/* Order Summary */}
              <div className="lg:col-span-5 bg-white border border-[#E2DFD7] rounded-xl p-6 space-y-4">
                <h3 className="font-display text-lg font-semibold text-[#18181B]">
                  অর্ডার সারাংশ ({toBengaliDigits(items.reduce((s, i) => s + i.quantity, 0))} টি পণ্য)
                </h3>

                <div className="divide-y divide-[#F0EDE6] max-h-64 overflow-y-auto">
                  {items.map((item) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-[#18181B] truncate">{item.productName}</p>
                        <p className="text-xs text-[#71717A] truncate">
                          {item.variant} · {toBengaliDigits(item.quantity)}×
                        </p>
                      </div>
                      <span className="font-medium text-[#18181B] tabular-nums shrink-0">
                        {formatBDT(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-[#E2DFD7] space-y-2 text-sm tabular-nums">
                  <div className="flex justify-between text-[#52525B]">
                    <span>উপমোট</span>
                    <span>{formatBDT(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#7A542E]">
                      <span>প্রোমো ছাড় ({appliedCoupon})</span>
                      <span>-{formatBDT(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#52525B]">
                    <span>ডেলিভারি ({shipping.city})</span>
                    <span>{shippingFee === 0 ? 'ফ্রি' : formatBDT(shippingFee)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-base text-[#18181B] pt-2 border-t border-[#E2DFD7]">
                    <span>মোট প্রদেয়</span>
                    <span>{formatBDT(total)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
