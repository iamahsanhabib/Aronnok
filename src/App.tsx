import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { Search, SlidersHorizontal } from 'lucide-react';
import { AccountModal } from './components/AccountModal';
import { AdminModal } from './components/AdminModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { CraftStorySection } from './components/CraftStorySection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { INITIAL_PRODUCTS } from './data/catalog';
import { auth, BOOTSTRAP_ADMIN_EMAIL, db, googleProvider } from './lib/firebase';
import { CATEGORY_LABELS, sanitizeId, toBengaliDigits } from './lib/format';
import {
  fetchActiveProducts,
  fetchUserCart,
  fetchUserWishlist,
  removeUserCartItem,
  toggleUserWishlist,
  upsertUserCartItem,
} from './lib/storeService';
import type { CartItem, Product, ProductCategory } from './types';

const GUEST_CART_KEY = 'aaronyok_guest_cart_v1';
const GUEST_WISHLIST_KEY = 'aaronyok_guest_wishlist_v1';

function readGuestCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readGuestWishlist(): string[] {
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const [cartItems, setCartItems] = useState<CartItem[]>(() => readGuestCart());
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => readGuestWishlist());
  const [appliedCoupon, setAppliedCoupon] = useState('');

  const [showPromoBar, setShowPromoBar] = useState(true);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const loadProducts = useCallback(async () => {
    try {
      const remoteProducts = await fetchActiveProducts();
      if (remoteProducts.length > 0) {
        setProducts(remoteProducts);
      } else {
        setProducts(INITIAL_PRODUCTS);
      }
    } catch {
      setProducts(INITIAL_PRODUCTS);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setIsAdmin(false);
        setCartItems(readGuestCart());
        setWishlistIds(readGuestWishlist());
        return;
      }

      // Check admin status
      let adminFlag =
        nextUser.email === BOOTSTRAP_ADMIN_EMAIL && nextUser.emailVerified === true;
      if (!adminFlag) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
          adminFlag = adminDoc.exists();
        } catch {
          adminFlag = false;
        }
      }
      setIsAdmin(adminFlag);

      // Sync guest cart with Firestore cart
      try {
        const guestItems = readGuestCart();
        const remoteItems = await fetchUserCart(nextUser.uid);
        const mergedMap = new Map<string, CartItem>();
        for (const item of remoteItems) {
          mergedMap.set(item.id, item);
        }
        for (const guestItem of guestItems) {
          const existing = mergedMap.get(guestItem.id);
          const mergedItem: CartItem = existing
            ? { ...existing, quantity: Math.min(50, existing.quantity + guestItem.quantity) }
            : guestItem;
          mergedMap.set(mergedItem.id, mergedItem);
          await upsertUserCartItem(nextUser.uid, mergedItem);
        }
        if (guestItems.length > 0) {
          localStorage.removeItem(GUEST_CART_KEY);
        }
        setCartItems(Array.from(mergedMap.values()));

        const remoteWishlist = await fetchUserWishlist(nextUser.uid);
        const guestWish = readGuestWishlist();
        const combinedWish = Array.from(new Set([...remoteWishlist, ...guestWish]));
        for (const pid of guestWish) {
          if (!remoteWishlist.includes(pid)) {
            await toggleUserWishlist(nextUser.uid, pid, true);
          }
        }
        if (guestWish.length > 0) {
          localStorage.removeItem(GUEST_WISHLIST_KEY);
        }
        setWishlistIds(combinedWish);
      } catch {
        // Fallback safely if offline or unverified
      }
    });

    return unsubscribe;
  }, []);

  const handleSignIn = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      showToast('Google সাইন-ইন সম্পন্ন হয়নি। পপ-আপ অনুমোদন করে আবার চেষ্টা করুন।');
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    showToast('আপনি সফলভাবে সাইন-আউট করেছেন।');
  }, [showToast]);

  const handleAddToCart = useCallback(
    async (product: Product, variant: string, quantity = 1) => {
      if (product.stock <= 0) return;
      const itemId = sanitizeId(`${product.id}__${variant}`);
      const existing = cartItems.find((i) => i.id === itemId);
      const nextQty = Math.min(50, (existing?.quantity ?? 0) + quantity);

      const nextItem: CartItem = {
        id: itemId,
        productId: product.id,
        productName: product.name,
        variant,
        unitPrice: product.price,
        quantity: nextQty,
        imageUrl: product.imageUrl,
        imageType: product.imageType,
      };

      const nextCart = existing
        ? cartItems.map((i) => (i.id === itemId ? nextItem : i))
        : [...cartItems, nextItem];

      setCartItems(nextCart);
      showToast(`"${product.name}" শপিং ব্যাগে যোগ করা হয়েছে।`);

      if (authReady && user) {
        await upsertUserCartItem(user.uid, nextItem);
      } else {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(nextCart));
      }
    },
    [authReady, cartItems, showToast, user],
  );

  const handleUpdateCartQty = useCallback(
    async (itemId: string, delta: number) => {
      const target = cartItems.find((i) => i.id === itemId);
      if (!target) return;
      const nextQty = target.quantity + delta;

      if (nextQty <= 0) {
        const filtered = cartItems.filter((i) => i.id !== itemId);
        setCartItems(filtered);
        if (authReady && user) {
          await removeUserCartItem(user.uid, itemId);
        } else {
          localStorage.setItem(GUEST_CART_KEY, JSON.stringify(filtered));
        }
        return;
      }

      const updatedItem: CartItem = { ...target, quantity: Math.min(50, nextQty) };
      const nextCart = cartItems.map((i) => (i.id === itemId ? updatedItem : i));
      setCartItems(nextCart);

      if (authReady && user) {
        await upsertUserCartItem(user.uid, updatedItem);
      } else {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(nextCart));
      }
    },
    [authReady, cartItems, user],
  );

  const handleRemoveCartItem = useCallback(
    async (itemId: string) => {
      const filtered = cartItems.filter((i) => i.id !== itemId);
      setCartItems(filtered);
      if (authReady && user) {
        await removeUserCartItem(user.uid, itemId);
      } else {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(filtered));
      }
    },
    [authReady, cartItems, user],
  );

  const handleToggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlistIds.includes(productId);
      const next = exists
        ? wishlistIds.filter((id) => id !== productId)
        : [...wishlistIds, productId];
      setWishlistIds(next);
      showToast(exists ? 'উইশলিস্ট থেকে সরানো হয়েছে।' : 'উইশলিস্টে সংরক্ষিত হয়েছে।');

      if (authReady && user) {
        await toggleUserWishlist(user.uid, productId, !exists);
      } else {
        localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
      }
    },
    [authReady, showToast, user, wishlistIds],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.isActive) return false;
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q) ||
        CATEGORY_LABELS[p.category].toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [products, searchQuery, selectedCategory, sortBy]);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems],
  );

  const scrollToCatalog = () => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#18181B]">
      <Navbar
        cartCount={cartCount}
        showPromoBar={showPromoBar}
        onDismissPromoBar={() => setShowPromoBar(false)}
        onOpenCart={() => setCartOpen(true)}
        onOpenAccount={() => setAccountOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
        onSelectCategoryNav={(cat) => {
          setSelectedCategory(cat);
          scrollToCatalog();
        }}
        isAdmin={isAdmin}
      />

      <main className="flex-1">
        <HeroSection
          onExploreCatalog={scrollToCatalog}
          onOpenAccount={() => setAccountOpen(true)}
        />

        {/* Featured & Filterable Catalog Section */}
        <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#7A542E] mb-2">
                কিউরেটেড ক্যাটালগ
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#18181B]">
                নির্বাচিত সংগ্রহসমূহ
              </h2>
            </div>

            {/* Mobile quick access for Account & Admin */}
            <div className="flex md:hidden items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setAccountOpen(true)}
                className="px-3.5 py-2 border border-[#D4CFC4] rounded-lg bg-white font-medium"
              >
                অর্ডার ও অ্যাকাউন্ট
              </button>
              <button
                type="button"
                onClick={() => setAdminOpen(true)}
                className="px-3.5 py-2 border border-[#D4CFC4] rounded-lg bg-white font-medium"
              >
                অ্যাডমিন প্যানেল
              </button>
            </div>

            <p className="text-xs text-[#71717A] tabular-nums">
              মোট {toBengaliDigits(filteredProducts.length)} টি পণ্য প্রদর্শিত হচ্ছে
            </p>
          </div>

          {/* Workspace Filter & Search Toolbar */}
          <div className="bg-white border border-[#E2DFD7] rounded-xl p-4 mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-[#F1EFEA] rounded-lg overflow-x-auto">
              {(['all', 'home-decor', 'apparel', 'fragrance', 'accessories'] as const).map(
                (cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-[#18181B] shadow-sm'
                          : 'text-[#52525B] hover:text-[#18181B]'
                      }`}
                    >
                      {CATEGORY_LABELS[cat]}
                    </button>
                  );
                },
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="পণ্য বা উপাদান খুঁজুন..."
                  aria-label="পণ্য অনুসন্ধান"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg focus:outline-none focus:border-[#18181B] min-h-[38px]"
                />
              </div>

              <div className="relative flex items-center">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#71717A] absolute left-3 pointer-events-none" />
                <select
                  aria-label="পণ্য সাজানোর ক্রম"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')
                  }
                  className="pl-8 pr-4 py-2 text-xs bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg focus:outline-none focus:border-[#18181B] min-h-[38px] cursor-pointer"
                >
                  <option value="featured">নির্বাচিত ক্রম</option>
                  <option value="price-asc">মূল্য: কম থেকে বেশি</option>
                  <option value="price-desc">মূল্য: বেশি থেকে কম</option>
                </select>
              </div>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#E2DFD7] rounded-xl p-12 text-center space-y-3">
              <p className="font-display text-xl font-medium text-[#18181B]">
                কোনো পণ্য পাওয়া যায়নি
              </p>
              <p className="text-sm text-[#52525B]">
                আপনার অনুসন্ধান বা ক্যাটাগরি ফিল্টার পরিবর্তন করে পুনরায় চেষ্টা করুন।
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
                className="px-5 py-2.5 bg-[#18181B] text-[#F8F7F4] text-xs font-medium rounded-lg hover:bg-[#27272A] cursor-pointer"
              >
                সব পণ্য দেখুন
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWishlisted={wishlistIds.includes(product.id)}
                  onToggleWishlist={(id) => void handleToggleWishlist(id)}
                  onSelectProduct={setActiveProduct}
                  onQuickAdd={(p) =>
                    void handleAddToCart(p, p.variants[0] || 'স্ট্যান্ডার্ড', 1)
                  }
                />
              ))}
            </div>
          )}
        </section>

        <CraftStorySection />
      </main>

      <Footer
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          scrollToCatalog();
        }}
        onOpenAccount={() => setAccountOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
      />

      {/* Non-intrusive bottom toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 bg-[#18181B] text-[#F8F7F4] px-4 py-3 rounded-xl shadow-lg border border-[#27272A] flex items-center gap-4 text-xs"
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              setCartOpen(true);
            }}
            className="font-semibold underline underline-offset-2 text-[#E4C59E] whitespace-nowrap cursor-pointer"
          >
            ব্যাগ দেখুন
          </button>
        </div>
      )}

      {/* Modals & Drawers */}
      <ProductDetailModal
        product={activeProduct}
        user={user}
        isWishlisted={activeProduct ? wishlistIds.includes(activeProduct.id) : false}
        onClose={() => setActiveProduct(null)}
        onToggleWishlist={(id) => void handleToggleWishlist(id)}
        onAddToCart={(p, variant, qty) => {
          void handleAddToCart(p, variant, qty);
          setCartOpen(true);
        }}
        onRequireSignIn={handleSignIn}
      />

      <CartDrawer
        isOpen={cartOpen}
        items={cartItems}
        appliedCoupon={appliedCoupon}
        onClose={() => setCartOpen(false)}
        onUpdateQty={(id, delta) => void handleUpdateCartQty(id, delta)}
        onRemoveItem={(id) => void handleRemoveCartItem(id)}
        onApplyCoupon={setAppliedCoupon}
        onProceedCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        isOpen={checkoutOpen}
        user={user}
        items={cartItems}
        appliedCoupon={appliedCoupon}
        onClose={() => setCheckoutOpen(false)}
        onRequireSignIn={handleSignIn}
        onOrderCompleted={() => {
          setCartItems([]);
          setAppliedCoupon('');
          localStorage.removeItem(GUEST_CART_KEY);
        }}
        onTrackOrders={() => setAccountOpen(true)}
      />

      <AccountModal
        isOpen={accountOpen}
        user={user}
        wishlistIds={wishlistIds}
        products={products}
        onClose={() => setAccountOpen(false)}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onRemoveWishlist={(id) => void handleToggleWishlist(id)}
        onSelectProduct={setActiveProduct}
        onQuickAdd={(p) => {
          void handleAddToCart(p, p.variants[0] || 'স্ট্যান্ডার্ড', 1);
          setAccountOpen(false);
          setCartOpen(true);
        }}
      />

      <AdminModal
        isOpen={adminOpen}
        user={user}
        isAdmin={isAdmin}
        onClose={() => setAdminOpen(false)}
        onSignIn={handleSignIn}
        onCatalogMutated={loadProducts}
      />
    </div>
  );
}
