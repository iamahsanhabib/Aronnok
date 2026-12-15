import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { INITIAL_PRODUCTS } from '../data/catalog';
import type {
  CartItem,
  OrderItem,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductReview,
  ShippingProfile,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';
import { sanitizeId } from './format';

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (ts && typeof ts === 'object' && 'seconds' in ts && typeof (ts as { seconds: number }).seconds === 'number') {
    return (ts as { seconds: number }).seconds * 1000;
  }
  return Date.now();
}

export async function fetchActiveProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), where('isActive', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return [];
    }
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        name: String(data.name ?? ''),
        subtitle: String(data.subtitle ?? ''),
        category: data.category,
        price: Number(data.price ?? 0),
        compareAtPrice: typeof data.compareAtPrice === 'number' ? data.compareAtPrice : undefined,
        description: String(data.description ?? ''),
        material: String(data.material ?? ''),
        dimensions: String(data.dimensions ?? ''),
        variants: Array.isArray(data.variants) ? data.variants.map(String) : ['স্ট্যান্ডার্ড'],
        imageUrl: String(data.imageUrl ?? ''),
        imageType: data.imageType === 'specimen' ? 'specimen' : 'photo',
        stock: Number(data.stock ?? 0),
        isActive: Boolean(data.isActive),
        isFeatured: Boolean(data.isFeatured),
        tag: typeof data.tag === 'string' && data.tag ? data.tag : undefined,
      } as Product;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllProductsAdmin(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        name: String(data.name ?? ''),
        subtitle: String(data.subtitle ?? ''),
        category: data.category,
        price: Number(data.price ?? 0),
        compareAtPrice: typeof data.compareAtPrice === 'number' ? data.compareAtPrice : undefined,
        description: String(data.description ?? ''),
        material: String(data.material ?? ''),
        dimensions: String(data.dimensions ?? ''),
        variants: Array.isArray(data.variants) ? data.variants.map(String) : ['স্ট্যান্ডার্ড'],
        imageUrl: String(data.imageUrl ?? ''),
        imageType: data.imageType === 'specimen' ? 'specimen' : 'photo',
        stock: Number(data.stock ?? 0),
        isActive: Boolean(data.isActive),
        isFeatured: Boolean(data.isFeatured),
        tag: typeof data.tag === 'string' && data.tag ? data.tag : undefined,
      } as Product;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedCatalogProductsAdmin(): Promise<void> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    for (const product of INITIAL_PRODUCTS) {
      const ref = doc(db, path, product.id);
      const payload: Record<string, unknown> = {
        id: product.id,
        name: product.name.slice(0, 120),
        subtitle: product.subtitle.slice(0, 160),
        category: product.category,
        price: product.price,
        description: product.description.slice(0, 2000),
        material: product.material.slice(0, 120),
        dimensions: product.dimensions.slice(0, 120),
        variants: product.variants.slice(0, 10),
        imageUrl: product.imageUrl.slice(0, 500),
        imageType: product.imageType,
        stock: Math.max(0, Math.round(product.stock)),
        isActive: product.isActive,
        isFeatured: product.isFeatured,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (typeof product.compareAtPrice === 'number' && product.compareAtPrice >= product.price) {
        payload.compareAtPrice = product.compareAtPrice;
      }
      if (product.tag) {
        payload.tag = product.tag.slice(0, 40);
      }
      batch.set(ref, payload);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createProductAdmin(product: Omit<Product, 'id'> & { id?: string }): Promise<Product> {
  const id = sanitizeId(product.id || `prod_${Date.now()}`);
  const path = `products/${id}`;
  try {
    const payload: Record<string, unknown> = {
      id,
      name: product.name.trim().slice(0, 120),
      subtitle: product.subtitle.trim().slice(0, 160),
      category: product.category,
      price: Math.max(1, Math.round(product.price)),
      description: product.description.trim().slice(0, 2000),
      material: product.material.trim().slice(0, 120),
      dimensions: product.dimensions.trim().slice(0, 120),
      variants: product.variants.slice(0, 10).map((v) => v.trim().slice(0, 40)).filter(Boolean),
      imageUrl: product.imageUrl.trim().slice(0, 500),
      imageType: product.imageType,
      stock: Math.max(0, Math.round(product.stock)),
      isActive: product.isActive,
      isFeatured: product.isFeatured,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (typeof product.compareAtPrice === 'number' && product.compareAtPrice >= Number(payload.price)) {
      payload.compareAtPrice = Math.round(product.compareAtPrice);
    }
    if (product.tag && product.tag.trim()) {
      payload.tag = product.tag.trim().slice(0, 40);
    }
    await setDoc(doc(db, 'products', id), payload);
    return { ...product, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProductAdmin(
  productId: string,
  updates: Partial<Pick<Product, 'price' | 'stock' | 'isActive' | 'name' | 'subtitle'>>,
): Promise<void> {
  const path = `products/${productId}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.price === 'number') payload.price = Math.max(1, Math.round(updates.price));
    if (typeof updates.stock === 'number') payload.stock = Math.max(0, Math.round(updates.stock));
    if (typeof updates.isActive === 'boolean') payload.isActive = updates.isActive;
    if (typeof updates.name === 'string') payload.name = updates.name.trim().slice(0, 120);
    if (typeof updates.subtitle === 'string') payload.subtitle = updates.subtitle.trim().slice(0, 160);
    await updateDoc(doc(db, 'products', productId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductAdmin(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchProductReviews(productId: string): Promise<ProductReview[]> {
  const path = `products/${productId}/reviews`;
  try {
    const q = query(
      collection(db, 'products', productId, 'reviews'),
      where('isPublished', '==', true),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          productId: String(data.productId ?? productId),
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? 'গ্রাহক'),
          rating: Number(data.rating ?? 5),
          comment: String(data.comment ?? ''),
          isPublished: Boolean(data.isPublished),
          createdAtMs: toMillis(data.createdAt),
        } as ProductReview;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addProductReview(params: {
  productId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
}): Promise<ProductReview> {
  const reviewId = sanitizeId(`rev_${params.authorId.slice(0, 8)}_${Date.now()}`);
  const path = `products/${params.productId}/reviews/${reviewId}`;
  try {
    const cleanName = params.authorName.trim().slice(0, 80) || 'গ্রাহক';
    const cleanComment = params.comment.trim().slice(0, 600);
    const cleanRating = Math.min(5, Math.max(1, Math.round(params.rating)));
    await setDoc(doc(db, 'products', params.productId, 'reviews', reviewId), {
      productId: params.productId,
      authorId: params.authorId,
      authorName: cleanName,
      rating: cleanRating,
      comment: cleanComment,
      isPublished: true,
      createdAt: serverTimestamp(),
    });
    return {
      id: reviewId,
      productId: params.productId,
      authorId: params.authorId,
      authorName: cleanName,
      rating: cleanRating,
      comment: cleanComment,
      isPublished: true,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserCart(userId: string): Promise<CartItem[]> {
  const path = `users/${userId}/cart`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        productId: String(data.productId ?? ''),
        productName: String(data.productName ?? ''),
        variant: String(data.variant ?? ''),
        unitPrice: Number(data.unitPrice ?? 0),
        quantity: Number(data.quantity ?? 1),
        imageUrl: String(data.imageUrl ?? ''),
        imageType: data.imageType === 'specimen' ? 'specimen' : 'photo',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertUserCartItem(userId: string, item: CartItem): Promise<void> {
  const itemId = sanitizeId(item.id);
  const path = `users/${userId}/cart/${itemId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'cart', itemId), {
      userId,
      productId: sanitizeId(item.productId),
      productName: item.productName.trim().slice(0, 120),
      variant: item.variant.trim().slice(0, 40),
      unitPrice: Math.max(1, Math.round(item.unitPrice)),
      quantity: Math.min(50, Math.max(1, Math.round(item.quantity))),
      imageUrl: item.imageUrl.slice(0, 500),
      imageType: item.imageType,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeUserCartItem(userId: string, itemId: string): Promise<void> {
  const cleanId = sanitizeId(itemId);
  const path = `users/${userId}/cart/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'cart', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserWishlist(userId: string): Promise<string[]> {
  const path = `users/${userId}/wishlist`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => String(d.data().productId ?? d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleUserWishlist(userId: string, productId: string, add: boolean): Promise<void> {
  const cleanProductId = sanitizeId(productId);
  const path = `users/${userId}/wishlist/${cleanProductId}`;
  try {
    if (add) {
      await setDoc(doc(db, 'users', userId, 'wishlist', cleanProductId), {
        userId,
        productId: cleanProductId,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'users', userId, 'wishlist', cleanProductId));
    }
  } catch (error) {
    handleFirestoreError(error, add ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

export async function fetchShippingProfile(userId: string): Promise<ShippingProfile | null> {
  const path = `users/${userId}/private/shipping`;
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'private', 'shipping'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      fullName: String(data.fullName ?? ''),
      phone: String(data.phone ?? ''),
      address: String(data.address ?? ''),
      city: String(data.city ?? ''),
      postalCode: String(data.postalCode ?? ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveShippingProfile(userId: string, profile: ShippingProfile): Promise<void> {
  const path = `users/${userId}/private/shipping`;
  try {
    await setDoc(doc(db, 'users', userId, 'private', 'shipping'), {
      userId,
      fullName: profile.fullName.trim().slice(0, 100),
      phone: profile.phone.trim().slice(0, 24),
      address: profile.address.trim().slice(0, 300),
      city: profile.city.trim().slice(0, 60),
      postalCode: profile.postalCode.trim().slice(0, 16),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function placeOrderBatch(params: {
  userId: string;
  userEmail: string;
  shipping: ShippingProfile;
  paymentMethod: PaymentMethod;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  couponCode?: string;
}): Promise<OrderRecord> {
  const orderId = sanitizeId(`ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const orderNumber = `ARN-${String(Date.now()).slice(-6)}`;
  const path = `orders/${orderId}`;
  try {
    const batch = writeBatch(db);
    const orderRef = doc(db, 'orders', orderId);
    const itemCount = params.items.reduce((sum, item) => sum + item.quantity, 0);
    const paymentStatus: PaymentStatus = params.paymentMethod === 'cod' ? 'pending' : 'paid';

    const orderPayload: Record<string, unknown> = {
      orderNumber,
      userId: params.userId,
      customerName: params.shipping.fullName.trim().slice(0, 100),
      customerPhone: params.shipping.phone.trim().slice(0, 24),
      customerEmail: params.userEmail.trim().slice(0, 160),
      shippingAddress: params.shipping.address.trim().slice(0, 300),
      city: params.shipping.city.trim().slice(0, 60),
      postalCode: params.shipping.postalCode.trim().slice(0, 16),
      paymentMethod: params.paymentMethod,
      paymentStatus,
      status: 'pending',
      subtotal: Math.round(params.subtotal),
      shippingFee: Math.round(params.shippingFee),
      discount: Math.round(params.discount),
      total: Math.round(params.total),
      itemCount: Math.max(1, itemCount),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (params.couponCode && params.couponCode.trim()) {
      orderPayload.couponCode = params.couponCode.trim().slice(0, 32);
    }

    batch.set(orderRef, orderPayload);

    params.items.forEach((item, idx) => {
      const itemDocId = sanitizeId(`item_${idx}_${item.productId}`);
      const itemRef = doc(db, 'orders', orderId, 'items', itemDocId);
      batch.set(itemRef, {
        orderId,
        userId: params.userId,
        productId: sanitizeId(item.productId),
        productName: item.productName.trim().slice(0, 120),
        variant: item.variant.trim().slice(0, 40),
        unitPrice: Math.round(item.unitPrice),
        quantity: Math.round(item.quantity),
        lineTotal: Math.round(item.unitPrice * item.quantity),
        imageUrl: item.imageUrl.slice(0, 500),
      });

      const cartDocRef = doc(db, 'users', params.userId, 'cart', sanitizeId(item.id));
      batch.delete(cartDocRef);
    });

    const shippingRef = doc(db, 'users', params.userId, 'private', 'shipping');
    batch.set(shippingRef, {
      userId: params.userId,
      fullName: params.shipping.fullName.trim().slice(0, 100),
      phone: params.shipping.phone.trim().slice(0, 24),
      address: params.shipping.address.trim().slice(0, 300),
      city: params.shipping.city.trim().slice(0, 60),
      postalCode: params.shipping.postalCode.trim().slice(0, 16),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      id: orderId,
      orderNumber,
      userId: params.userId,
      customerName: params.shipping.fullName.trim(),
      customerPhone: params.shipping.phone.trim(),
      customerEmail: params.userEmail,
      shippingAddress: params.shipping.address.trim(),
      city: params.shipping.city.trim(),
      postalCode: params.shipping.postalCode.trim(),
      paymentMethod: params.paymentMethod,
      paymentStatus,
      status: 'pending',
      subtotal: Math.round(params.subtotal),
      shippingFee: Math.round(params.shippingFee),
      discount: Math.round(params.discount),
      total: Math.round(params.total),
      couponCode: params.couponCode,
      itemCount,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapOrderDoc(d: { id: string; data: () => Record<string, unknown> }): OrderRecord {
  const data = d.data();
  return {
    id: d.id,
    orderNumber: String(data.orderNumber ?? d.id),
    userId: String(data.userId ?? ''),
    customerName: String(data.customerName ?? ''),
    customerPhone: String(data.customerPhone ?? ''),
    customerEmail: String(data.customerEmail ?? ''),
    shippingAddress: String(data.shippingAddress ?? ''),
    city: String(data.city ?? ''),
    postalCode: String(data.postalCode ?? ''),
    paymentMethod: data.paymentMethod as PaymentMethod,
    paymentStatus: data.paymentStatus as PaymentStatus,
    status: data.status as OrderStatus,
    subtotal: Number(data.subtotal ?? 0),
    shippingFee: Number(data.shippingFee ?? 0),
    discount: Number(data.discount ?? 0),
    total: Number(data.total ?? 0),
    couponCode: typeof data.couponCode === 'string' ? data.couponCode : undefined,
    itemCount: Number(data.itemCount ?? 1),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export async function fetchUserOrders(userId: string): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map(mapOrderDoc).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersAdmin(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map(mapOrderDoc).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchOrderItems(orderId: string): Promise<OrderItem[]> {
  const path = `orders/${orderId}/items`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        orderId: String(data.orderId ?? orderId),
        userId: String(data.userId ?? ''),
        productId: String(data.productId ?? ''),
        productName: String(data.productName ?? ''),
        variant: String(data.variant ?? ''),
        unitPrice: Number(data.unitPrice ?? 0),
        quantity: Number(data.quantity ?? 1),
        lineTotal: Number(data.lineTotal ?? 0),
        imageUrl: String(data.imageUrl ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function cancelPendingOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderStatusAdmin(
  orderId: string,
  status: OrderStatus,
  paymentStatus: PaymentStatus,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      paymentStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
