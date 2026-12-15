import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Database, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  formatBDT,
  formatDateBn,
  ORDER_STATUS_LABELS,
  toBengaliDigits,
} from '../lib/format';
import {
  createProductAdmin,
  deleteProductAdmin,
  fetchAllOrdersAdmin,
  fetchAllProductsAdmin,
  seedCatalogProductsAdmin,
  updateOrderStatusAdmin,
  updateProductAdmin,
} from '../lib/storeService';
import type { OrderRecord, OrderStatus, PaymentStatus, Product, ProductCategory } from '../types';

interface AdminModalProps {
  isOpen: boolean;
  user: User | null;
  isAdmin: boolean;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onCatalogMutated: () => Promise<void>;
}

export function AdminModal({
  isOpen,
  user,
  isAdmin,
  onClose,
  onSignIn,
  onCatalogMutated,
}: AdminModalProps) {
  const [tab, setTab] = useState<'orders' | 'products'>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('home-decor');
  const [newPrice, setNewPrice] = useState('2500');
  const [newStock, setNewStock] = useState('12');
  const [newMaterial, setNewMaterial] = useState('হাতে তৈরি প্রাকৃতিক উপাদান');
  const [newDimensions, setNewDimensions] = useState('স্ট্যান্ডার্ড স্টুডিও মাপ');
  const [newDescription, setNewDescription] = useState('');
  const [creatingProduct, setCreatingProduct] = useState(false);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [ords, prods] = await Promise.all([fetchAllOrdersAdmin(), fetchAllProductsAdmin()]);
      setOrders(ords);
      setProducts(prods);
    } catch {
      setNotice('অ্যাডমিন তথ্য লোড করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !isAdmin) return;
    void loadAdminData();
  }, [isOpen, isAdmin]);

  if (!isOpen) return null;

  const handleSeedCatalog = async () => {
    setSeeding(true);
    setNotice(null);
    try {
      await seedCatalogProductsAdmin();
      await loadAdminData();
      await onCatalogMutated();
      setNotice('মূল ৬টি কিউরেটেড পণ্য Firestore ডাটাবেসে সফলভাবে প্রকাশিত হয়েছে।');
    } catch {
      setNotice('ক্যাটালগ সিড করা যায়নি।');
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim().length < 2 || newSubtitle.trim().length < 2) return;
    setCreatingProduct(true);
    setNotice(null);
    try {
      await createProductAdmin({
        name: newName,
        subtitle: newSubtitle,
        category: newCategory,
        price: Number(newPrice) || 1000,
        description:
          newDescription.trim().length >= 5
            ? newDescription
            : `${newName} — আরণ্যক স্টুডিওর হাতে তৈরি বিশেষ সংগ্রহ।`,
        material: newMaterial,
        dimensions: newDimensions,
        variants: ['স্ট্যান্ডার্ড'],
        imageUrl: '',
        imageType: 'specimen',
        stock: Number(newStock) || 10,
        isActive: true,
        isFeatured: true,
        tag: 'নতুন',
      });
      setNewName('');
      setNewSubtitle('');
      setNewDescription('');
      await loadAdminData();
      await onCatalogMutated();
      setNotice('নতুন পণ্য সফলভাবে যুক্ত হয়েছে।');
    } catch {
      setNotice('পণ্য যুক্ত করা যায়নি।');
    } finally {
      setCreatingProduct(false);
    }
  };

  const handleOrderChange = async (
    orderId: string,
    status: OrderStatus,
    paymentStatus: PaymentStatus,
  ) => {
    try {
      await updateOrderStatusAdmin(orderId, status, paymentStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status, paymentStatus } : o)),
      );
      setNotice('অর্ডার স্ট্যাটাস আপডেট হয়েছে।');
    } catch {
      setNotice('অর্ডার স্ট্যাটাস আপডেট ব্যর্থ হয়েছে।');
    }
  };

  const handleStockAdjust = async (product: Product, delta: number) => {
    const nextStock = Math.max(0, product.stock + delta);
    try {
      await updateProductAdmin(product.id, { stock: nextStock });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, stock: nextStock } : p)),
      );
      await onCatalogMutated();
    } catch {
      setNotice('স্টক আপডেট করা যায়নি।');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteProductAdmin(productId);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      await onCatalogMutated();
      setNotice('পণ্যটি ডাটাবেস থেকে মুছে ফেলা হয়েছে।');
    } catch {
      setNotice('পণ্যটি মুছে ফেলা যায়নি।');
    }
  };

  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.total, 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-0 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="স্টোর অ্যাডমিন পোর্টাল"
    >
      <div className="bg-[#F8F7F4] w-full max-w-5xl sm:rounded-2xl border border-[#E2DFD7] shadow-xl overflow-hidden my-auto max-h-[100vh] sm:max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 bg-white border-b border-[#E2DFD7] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#7A542E]" />
            <h2 className="font-display text-xl font-semibold text-[#18181B]">
              আরণ্যক স্টোর অ্যাডমিন পোর্টাল
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#52525B] hover:bg-[#ECE8DF] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!user ? (
          <div className="p-12 text-center">
            <p className="font-display text-xl font-semibold text-[#18181B] mb-2">
              অ্যাডমিন প্যানেল ব্যবহার করতে সাইন-ইন করুন
            </p>
            <p className="text-sm text-[#52525B] mb-6">
              শুধুমাত্র অনুমোদিত স্টোর অ্যাডমিন অ্যাকাউন্ট দিয়ে এই অংশে প্রবেশ করা যাবে।
            </p>
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="px-6 py-3 bg-[#18181B] text-[#F8F7F4] text-sm font-medium rounded-lg hover:bg-[#27272A] cursor-pointer"
            >
              Google দিয়ে সাইন-ইন করুন
            </button>
          </div>
        ) : !isAdmin ? (
          <div className="p-12 text-center max-w-lg mx-auto">
            <p className="font-display text-xl font-semibold text-[#18181B] mb-2">
              অ্যাডমিন অনুমতি প্রয়োজন
            </p>
            <p className="text-sm text-[#52525B] leading-relaxed">
              বর্তমানে আপনি <span className="font-mono text-xs">{user.email}</span> হিসেবে সাইন-ইন
              আছেন। এই অ্যাকাউন্টে স্টোর অ্যাডমিন অধিকার নির্ধারিত নেই।
            </p>
          </div>
        ) : (
          <>
            <div className="px-6 py-4 bg-white border-b border-[#E2DFD7] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 p-1 bg-[#F1EFEA] rounded-lg">
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className={`px-4 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    tab === 'orders' ? 'bg-white text-[#18181B] shadow-sm' : 'text-[#52525B]'
                  }`}
                >
                  অর্ডারসমূহ ({toBengaliDigits(orders.length)})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('products')}
                  className={`px-4 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    tab === 'products' ? 'bg-white text-[#18181B] shadow-sm' : 'text-[#52525B]'
                  }`}
                >
                  পণ্য ও ইনভেন্টরি ({toBengaliDigits(products.length)})
                </button>
              </div>

              <div className="flex items-center gap-4 text-xs text-[#52525B] tabular-nums">
                <span>মোট বিক্রি: <strong className="text-[#18181B]">{formatBDT(totalRevenue)}</strong></span>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeedCatalog()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#ECE8DF] text-[#18181B] font-medium rounded-lg hover:bg-[#DFDBD2] cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>{seeding ? 'সিড হচ্ছে...' : 'মূল ক্যাটালগ সিড করুন'}</span>
                </button>
              </div>
            </div>

            {notice && (
              <div className="px-6 py-2.5 bg-[#ECE8DF] border-b border-[#E2DFD7] text-xs font-medium text-[#18181B]">
                {notice}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {loading ? (
                <p className="text-sm text-[#52525B] text-center py-8">লোড হচ্ছে...</p>
              ) : tab === 'orders' ? (
                orders.length === 0 ? (
                  <div className="bg-white border border-[#E2DFD7] rounded-xl p-10 text-center text-sm text-[#52525B]">
                    এখনো কোনো অর্ডার আসেনি।
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orders.map((order) => (
                      <div
                        key={order.id}
                        className="bg-white border border-[#E2DFD7] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-[220px]">
                          <div className="flex items-center gap-2 text-xs text-[#71717A]">
                            <span className="font-mono font-semibold text-[#18181B]">
                              {order.orderNumber}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDateBn(order.createdAtMs)}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums font-medium text-[#18181B]">
                              {formatBDT(order.total)}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-[#18181B]">
                            {order.customerName} ({order.customerPhone})
                          </p>
                          <p className="text-xs text-[#52525B]">
                            {order.shippingAddress}, {order.city}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <select
                            aria-label="অর্ডার অবস্থা"
                            value={order.status}
                            onChange={(e) =>
                              void handleOrderChange(
                                order.id,
                                e.target.value as OrderStatus,
                                order.paymentStatus,
                              )
                            }
                            className="px-3 py-2 text-xs bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg"
                          >
                            {(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as OrderStatus[]).map(
                              (st) => (
                                <option key={st} value={st}>
                                  {ORDER_STATUS_LABELS[st]}
                                </option>
                              ),
                            )}
                          </select>

                          <select
                            aria-label="পেমেন্ট অবস্থা"
                            value={order.paymentStatus}
                            onChange={(e) =>
                              void handleOrderChange(
                                order.id,
                                order.status,
                                e.target.value as PaymentStatus,
                              )
                            }
                            className="px-3 py-2 text-xs bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg"
                          >
                            <option value="pending">পেমেন্ট বাকি</option>
                            <option value="paid">পরিশোধিত</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <form
                    onSubmit={handleCreateProduct}
                    className="lg:col-span-5 bg-white border border-[#E2DFD7] rounded-xl p-5 space-y-3.5"
                  >
                    <h3 className="font-display text-lg font-semibold text-[#18181B] flex items-center gap-2">
                      <Plus className="w-4 h-4" />
                      <span>নতুন পণ্য যোগ করুন</span>
                    </h3>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="পণ্যের নাম"
                      className="w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={160}
                      value={newSubtitle}
                      onChange={(e) => setNewSubtitle(e.target.value)}
                      placeholder="সংক্ষিপ্ত উপশিরোনাম"
                      className="w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <select
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                        className="px-3 py-2 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg"
                      >
                        {(['home-decor', 'apparel', 'fragrance', 'accessories'] as ProductCategory[]).map(
                          (cat) => (
                            <option key={cat} value={cat}>
                              {CATEGORY_LABELS[cat]}
                            </option>
                          ),
                        )}
                      </select>
                      <input
                        type="number"
                        min={1}
                        required
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                        placeholder="মূল্য (BDT)"
                        className="px-3 py-2 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="number"
                        min={0}
                        required
                        value={newStock}
                        onChange={(e) => setNewStock(e.target.value)}
                        placeholder="স্টক সংখ্যা"
                        className="px-3 py-2 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg"
                      />
                      <input
                        type="text"
                        required
                        value={newMaterial}
                        onChange={(e) => setNewMaterial(e.target.value)}
                        placeholder="উপাদান"
                        className="px-3 py-2 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      value={newDimensions}
                      onChange={(e) => setNewDimensions(e.target.value)}
                      placeholder="মাপ / সাইজ"
                      className="w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg"
                    />
                    <textarea
                      rows={2}
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      placeholder="বিস্তারিত বিবরণ"
                      className="w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg"
                    />
                    <button
                      type="submit"
                      disabled={creatingProduct}
                      className="w-full py-2.5 bg-[#18181B] text-[#F8F7F4] text-xs font-medium rounded-lg hover:bg-[#27272A] cursor-pointer min-h-[40px]"
                    >
                      {creatingProduct ? 'যুক্ত হচ্ছে...' : 'পণ্য প্রকাশ করুন'}
                    </button>
                  </form>

                  <div className="lg:col-span-7 space-y-3">
                    {products.length === 0 ? (
                      <div className="bg-white border border-[#E2DFD7] rounded-xl p-8 text-center text-sm text-[#52525B]">
                        ডাটাবেসে এখনো কোনো পণ্য নেই। ওপরের "মূল ক্যাটালগ সিড করুন" বাটনে ক্লিক করে
                        মূল ৬টি পণ্য প্রকাশ করুন।
                      </div>
                    ) : (
                      products.map((prod) => (
                        <div
                          key={prod.id}
                          className="bg-white border border-[#E2DFD7] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#18181B] truncate">
                              {prod.name}
                            </p>
                            <p className="text-xs text-[#71717A] tabular-nums">
                              {CATEGORY_LABELS[prod.category]} · {formatBDT(prod.price)} · স্টক:{' '}
                              {toBengaliDigits(prod.stock)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleStockAdjust(prod, -1)}
                              className="px-2.5 py-1 text-xs border border-[#D4CFC4] rounded hover:bg-[#ECE8DF] cursor-pointer"
                            >
                              -১
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleStockAdjust(prod, 5)}
                              className="px-2.5 py-1 text-xs border border-[#D4CFC4] rounded hover:bg-[#ECE8DF] cursor-pointer"
                            >
                              +৫
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteProduct(prod.id)}
                              aria-label={`${prod.name} মুছুন`}
                              className="p-1.5 text-[#71717A] hover:text-[#B91C1C] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
