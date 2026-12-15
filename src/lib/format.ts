import type { OrderStatus, PaymentMethod, ProductCategory } from '../types';

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => BENGALI_DIGITS[Number(digit)] ?? digit);
}

export function formatBDT(amount: number): string {
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `৳ ${toBengaliDigits(formatted)}`;
}

export function formatDateBn(timestampMs: number): string {
  if (!timestampMs) return 'সদ্য';
  return new Intl.DateTimeFormat('bn-BD', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(timestampMs));
}

export const CATEGORY_LABELS: Record<ProductCategory | 'all', string> = {
  all: 'সব সংগ্রহ',
  'home-decor': 'হোম ডেকোর',
  apparel: 'হ্যান্ডলুম পোশাক',
  fragrance: 'বোটানিক্যাল সুগন্ধি',
  accessories: 'লেদার অ্যাক্সেসরিজ',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'অপেক্ষমাণ',
  confirmed: 'নিশ্চিত হয়েছে',
  shipped: 'পথে রয়েছে',
  delivered: 'ডেলিভারি সম্পন্ন',
  cancelled: 'বাতিলকৃত',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: 'ক্যাশ অন ডেলিভারি',
  bkash: 'বিকাশ (bKash)',
  nagad: 'নগদ (Nagad)',
  card: 'কার্ড পেমেন্ট',
};

export function sanitizeId(input: string): string {
  const cleaned = input.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : 'item';
}
