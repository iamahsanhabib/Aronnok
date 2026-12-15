import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { ChevronDown, ChevronUp, LogOut, MapPin, PackageCheck, Trash2, UserCheck, X } from 'lucide-react';
import {
  formatBDT,
  formatDateBn,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  toBengaliDigits,
} from '../lib/format';
import {
  cancelPendingOrder,
  fetchOrderItems,
  fetchShippingProfile,
  fetchUserOrders,
  saveShippingProfile,
} from '../lib/storeService';
import type { OrderItem, OrderRecord, OrderStatus, Product, ShippingProfile } from '../types';
import { ProductMedia } from './ProductMedia';

interface AccountModalProps {
  isOpen: boolean;
  user: User | null;
  wishlistIds: string[];
  products: Product[];
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onRemoveWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

const ORDER_STEPS: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered'];

export function AccountModal({
  isOpen,
  user,
  wishlistIds,
  products,
  onClose,
  onSignIn,
  onSignOut,
  onRemoveWishlist,
  onSelectProduct,
  onQuickAdd,
}: AccountModalProps) {
  const [tab, setTab] = useState<'orders' | 'wishlist' | 'address'>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [orderItemsMap, setOrderItemsMap] = useState<Record<string, OrderItem[]>>({});
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const [shipping, setShipping] = useState<ShippingProfile>({
    fullName: '',
    phone: '',
    address: '',
    city: 'ঢাকা',
    postalCode: '1212',
  });
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressNotice, setAddressNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !user) return;
    setOrdersLoading(true);
    fetchUserOrders(user.uid)
      .then((list) => setOrders(list))
      .catch(() => setOrders([]))
      .finally(() => setOrdersLoading(false));

    fetchShippingProfile(user.uid)
      .then((saved) => {
        if (saved) setShipping(saved);
        else setShipping((prev) => ({ ...prev, fullName: user.displayName || '' }));
      })
      .catch(() => {
        // Ignore missing profile
      });
  }, [isOpen, user]);

  if (!isOpen) return null;

  const wishlistedProducts = products.filter((p) => wishlistIds.includes(p.id));

  const toggleExpandOrder = async (orderId: string) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null);
      return;
    }
    setExpandedOrderId(orderId);
    if (!orderItemsMap[orderId]) {
      try {
        const items = await fetchOrderItems(orderId);
        setOrderItemsMap((prev) => ({ ...prev, [orderId]: items }));
      } catch {
        setOrderItemsMap((prev) => ({ ...prev, [orderId]: [] }));
      }
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    setCancellingId(orderId);
    try {
      await cancelPendingOrder(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o)),
      );
    } finally {
      setCancellingId(null);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingAddress(true);
    setAddressNotice(null);
    try {
      await saveShippingProfile(user.uid, shipping);
      setAddressNotice('আপনার ডেলিভারি ঠিকানা নিরাপদে সংরক্ষিত হয়েছে।');
    } catch {
      setAddressNotice('ঠিকানা সংরক্ষণ করা যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।');
    } finally {
      setSavingAddress(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-0 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="অ্যাকাউন্ট ও অর্ডার ট্র্যাকিং"
    >
      <div className="bg-[#F8F7F4] w-full max-w-4xl sm:rounded-2xl border border-[#E2DFD7] shadow-xl overflow-hidden my-auto max-h-[100vh] sm:max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 bg-white border-b border-[#E2DFD7] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <UserCheck className="w-5 h-5 text-[#18181B] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-xl font-semibold text-[#18181B] truncate">
                অ্যাকাউন্ট ও অর্ডার ট্র্যাকিং
              </h2>
              {user && (
                <p className="text-xs text-[#71717A] truncate">
                  {user.displayName} · {user.email}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#D4CFC4] text-[#18181B] rounded-lg hover:bg-[#ECE8DF] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>সাইন-আউট</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#52525B] hover:bg-[#ECE8DF] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-6 pt-4 bg-white border-b border-[#E2DFD7]">
          <div className="flex items-center gap-2 p-1 bg-[#F1EFEA] rounded-lg w-fit mb-4">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'orders' ? 'bg-white text-[#18181B] shadow-sm' : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              আমার অর্ডার ({toBengaliDigits(orders.length)})
            </button>
            <button
              type="button"
              onClick={() => setTab('wishlist')}
              className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'wishlist' ? 'bg-white text-[#18181B] shadow-sm' : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              উইশলিস্ট ({toBengaliDigits(wishlistedProducts.length)})
            </button>
            <button
              type="button"
              onClick={() => setTab('address')}
              className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'address' ? 'bg-white text-[#18181B] shadow-sm' : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              ডেলিভারি ঠিকানা
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {tab === 'wishlist' ? (
            wishlistedProducts.length === 0 ? (
              <div className="bg-white border border-[#E2DFD7] rounded-xl p-10 text-center">
                <p className="font-display text-lg font-medium text-[#18181B] mb-1">
                  উইশলিস্টে কোনো পণ্য সংরক্ষিত নেই
                </p>
                <p className="text-sm text-[#52525B]">
                  পছন্দের পণ্যের কার্ডে হার্ট আইকনে ক্লিক করে এখানে সংরক্ষণ করুন।
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {wishlistedProducts.map((product) => (
                  <div
                    key={product.id}
                    className="bg-white border border-[#E2DFD7] rounded-xl p-4 flex gap-4 items-center"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectProduct(product);
                      }}
                      className="w-20 h-20 rounded-lg overflow-hidden bg-[#ECE8DF] shrink-0 cursor-pointer"
                    >
                      <ProductMedia product={product} />
                    </button>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-[#18181B] truncate">{product.name}</h3>
                      <p className="text-sm font-medium text-[#7A542E] tabular-nums mt-0.5">
                        {formatBDT(product.price)}
                      </p>
                      <div className="flex items-center gap-2 mt-2.5">
                        <button
                          type="button"
                          onClick={() => onQuickAdd(product)}
                          className="px-3 py-1.5 bg-[#18181B] text-[#F8F7F4] text-xs font-medium rounded-md hover:bg-[#27272A] cursor-pointer"
                        >
                          ব্যাগে নিন
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveWishlist(product.id)}
                          aria-label="উইশলিস্ট থেকে সরান"
                          className="p-1.5 text-[#71717A] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : !user ? (
            <div className="bg-white border border-[#E2DFD7] rounded-xl p-10 text-center max-w-lg mx-auto">
              <PackageCheck className="w-10 h-10 text-[#7A542E] mx-auto mb-3" strokeWidth={1.5} />
              <h3 className="font-display text-xl font-semibold text-[#18181B] mb-2">
                অর্ডার ইতিহাস ও লাইভ ট্র্যাকিং দেখতে সাইন-ইন করুন
              </h3>
              <p className="text-sm text-[#52525B] mb-6 leading-relaxed">
                আপনার পূর্বের অর্ডার, রসিদ এবং ঠিকানা দেখতে Google অ্যাকাউন্ট ব্যবহার করে নিরাপদ
                সাইন-ইন করুন।
              </p>
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="px-6 py-3 bg-[#18181B] text-[#F8F7F4] text-sm font-medium rounded-lg hover:bg-[#27272A] cursor-pointer min-h-[44px]"
              >
                Google দিয়ে সাইন-ইন করুন
              </button>
            </div>
          ) : tab === 'orders' ? (
            ordersLoading ? (
              <p className="text-sm text-[#52525B] py-6 text-center">অর্ডার তালিকা লোড হচ্ছে...</p>
            ) : orders.length === 0 ? (
              <div className="bg-white border border-[#E2DFD7] rounded-xl p-10 text-center">
                <p className="font-display text-lg font-medium text-[#18181B] mb-1">
                  এখনো কোনো অর্ডার পাওয়া যায়নি
                </p>
                <p className="text-sm text-[#52525B]">
                  আপনার প্রথম অর্ডার সম্পন্ন হলে এখানে লাইভ ডেলিভারি স্ট্যাটাস দেখা যাবে।
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => {
                  const isExpanded = expandedOrderId === order.id;
                  const stepIdx = ORDER_STEPS.indexOf(order.status);
                  const isCancelled = order.status === 'cancelled';

                  return (
                    <div
                      key={order.id}
                      className="bg-white border border-[#E2DFD7] rounded-xl p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-[#71717A]">
                            <span className="font-mono font-medium text-[#18181B]">
                              {order.orderNumber}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDateBn(order.createdAtMs)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{PAYMENT_METHOD_LABELS[order.paymentMethod]}</span>
                          </div>
                          <p className="text-sm font-semibold text-[#18181B] mt-1">
                            অবস্থা: {ORDER_STATUS_LABELS[order.status]} ·{' '}
                            <span className="tabular-nums">{formatBDT(order.total)}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {order.status === 'pending' && (
                            <button
                              type="button"
                              disabled={cancellingId === order.id}
                              onClick={() => void handleCancelOrder(order.id)}
                              className="px-3.5 py-2 text-xs font-medium border border-[#D4CFC4] text-[#B91C1C] rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
                            >
                              {cancellingId === order.id ? 'বাতিল হচ্ছে...' : 'অর্ডার বাতিল করুন'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void toggleExpandOrder(order.id)}
                            className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg hover:bg-[#ECE8DF] cursor-pointer"
                          >
                            <span>বিস্তারিত</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {!isCancelled && (
                        <div className="grid grid-cols-4 gap-2 pt-2">
                          {ORDER_STEPS.map((st, idx) => {
                            const reached = stepIdx >= idx;
                            return (
                              <div key={st} className="space-y-1.5">
                                <div
                                  className={`h-1.5 rounded-full ${
                                    reached ? 'bg-[#18181B]' : 'bg-[#E2DFD7]'
                                  }`}
                                />
                                <p
                                  className={`text-[11px] truncate ${
                                    reached ? 'font-medium text-[#18181B]' : 'text-[#71717A]'
                                  }`}
                                >
                                  {ORDER_STATUS_LABELS[st]}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {isExpanded && (
                        <div className="pt-4 border-t border-[#E2DFD7] space-y-3">
                          <p className="text-xs text-[#52525B]">
                            ডেলিভারি ঠিকানা: {order.shippingAddress}, {order.city} — {order.postalCode} (
                            {order.customerPhone})
                          </p>
                          <div className="divide-y divide-[#F0EDE6] bg-[#F8F7F4] rounded-lg px-4">
                            {(orderItemsMap[order.id] || []).map((item) => (
                              <div
                                key={item.id}
                                className="py-2.5 flex items-center justify-between text-xs"
                              >
                                <span>
                                  {item.productName} ({item.variant}) × {toBengaliDigits(item.quantity)}
                                </span>
                                <span className="font-medium tabular-nums">
                                  {formatBDT(item.lineTotal)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <form
              onSubmit={handleSaveAddress}
              className="bg-white border border-[#E2DFD7] rounded-xl p-6 max-w-xl space-y-4"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#18181B]">
                <MapPin className="w-4 h-4 text-[#7A542E]" />
                <span>ডিফল্ট ডেলিভারি ঠিকানা</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#52525B] mb-1">পূর্ণ নাম</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={shipping.fullName}
                    onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#52525B] mb-1">মোবাইল</label>
                  <input
                    type="tel"
                    required
                    minLength={6}
                    maxLength={24}
                    value={shipping.phone}
                    onChange={(e) => setShipping({ ...shipping, phone: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#52525B] mb-1">বিস্তারিত ঠিকানা</label>
                <input
                  type="text"
                  required
                  minLength={5}
                  maxLength={300}
                  value={shipping.address}
                  onChange={(e) => setShipping({ ...shipping, address: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#52525B] mb-1">শহর</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={shipping.city}
                    onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#52525B] mb-1">পোস্টাল কোড</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={16}
                    value={shipping.postalCode}
                    onChange={(e) => setShipping({ ...shipping, postalCode: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg"
                  />
                </div>
              </div>

              {addressNotice && (
                <p className="text-xs text-[#7A542E] font-medium">{addressNotice}</p>
              )}

              <button
                type="submit"
                disabled={savingAddress}
                className="px-6 py-2.5 bg-[#18181B] text-[#F8F7F4] text-xs font-medium rounded-lg hover:bg-[#27272A] cursor-pointer min-h-[40px]"
              >
                {savingAddress ? 'সংরক্ষণ হচ্ছে...' : 'ঠিকানা সংরক্ষণ করুন'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
