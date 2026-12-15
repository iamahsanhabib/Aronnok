export type ProductCategory = 'home-decor' | 'apparel' | 'fragrance' | 'accessories';

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export type PaymentMethod = 'cod' | 'bkash' | 'nagad' | 'card';

export type PaymentStatus = 'pending' | 'paid';

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  category: ProductCategory;
  price: number;
  compareAtPrice?: number;
  description: string;
  material: string;
  dimensions: string;
  variants: string[];
  imageUrl: string;
  imageType: 'photo' | 'specimen';
  stock: number;
  isActive: boolean;
  isFeatured: boolean;
  tag?: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
  isPublished: boolean;
  createdAtMs: number;
}

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  variant: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string;
  imageType: 'photo' | 'specimen';
}

export interface ShippingProfile {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  userId: string;
  productId: string;
  productName: string;
  variant: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  imageUrl: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  couponCode?: string;
  itemCount: number;
  createdAtMs: number;
  updatedAtMs: number;
}
