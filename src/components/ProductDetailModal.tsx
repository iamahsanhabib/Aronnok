import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Heart, Minus, Plus, Star, X } from 'lucide-react';
import { CATEGORY_LABELS, formatBDT, formatDateBn, toBengaliDigits } from '../lib/format';
import { addProductReview, fetchProductReviews } from '../lib/storeService';
import type { Product, ProductReview } from '../types';
import { ProductMedia } from './ProductMedia';

interface ProductDetailModalProps {
  product: Product | null;
  user: User | null;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, variant: string, quantity: number) => void;
  onRequireSignIn: () => Promise<void>;
}

export function ProductDetailModal({
  product,
  user,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onAddToCart,
  onRequireSignIn,
}: ProductDetailModalProps) {
  const [selectedVariant, setSelectedVariant] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!product) return;
    setSelectedVariant(product.variants[0] || 'স্ট্যান্ডার্ড');
    setQuantity(1);
    setReviewNotice(null);

    let cancelled = false;
    setReviewsLoading(true);
    fetchProductReviews(product.id)
      .then((list) => {
        if (!cancelled) setReviews(list);
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      })
      .finally(() => {
        if (!cancelled) setReviewsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [product]);

  if (!product) return null;

  const inStock = product.stock > 0;
  const maxQty = Math.min(20, Math.max(1, product.stock));

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await onRequireSignIn();
      return;
    }
    const trimmed = comment.trim();
    if (trimmed.length < 3) {
      setReviewNotice('অনুগ্রহ করে অন্তত ৩ অক্ষরের মতামত লিখুন।');
      return;
    }
    setSubmittingReview(true);
    setReviewNotice(null);
    try {
      const created = await addProductReview({
        productId: product.id,
        authorId: user.uid,
        authorName: user.displayName || 'ভেরিফায়েড ক্রেতা',
        rating,
        comment: trimmed,
      });
      setReviews((prev) => [created, ...prev]);
      setComment('');
      setRating(5);
      setReviewNotice('আপনার রিভিউটি সফলভাবে প্রকাশিত হয়েছে।');
    } catch {
      setReviewNotice('রিভিউ সংরক্ষণ করা যায়নি। অনুগ্রহ করে পরে আবার চেষ্টা করুন।');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-0 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div className="bg-[#F8F7F4] w-full max-w-5xl sm:rounded-2xl border border-[#E2DFD7] shadow-xl overflow-hidden my-auto max-h-[100vh] sm:max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2DFD7] bg-white">
          <div className="flex items-center gap-2 text-xs text-[#71717A]">
            <span>{CATEGORY_LABELS[product.category]}</span>
            <span aria-hidden="true">/</span>
            <span className="text-[#18181B] font-medium truncate max-w-[260px]">{product.name}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#52525B] hover:bg-[#ECE8DF] hover:text-[#18181B] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 lg:p-8 space-y-10">
          {/* Contiguous Purchase Module */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 lg:sticky lg:top-0">
              <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#ECE8DF] border border-[#E2DFD7]">
                <ProductMedia product={product} />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#7A542E] font-medium mb-2">
                  <span>{CATEGORY_LABELS[product.category]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{inStock ? `স্টকে আছে (${toBengaliDigits(product.stock)} টি)` : 'স্টক শেষ'}</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#18181B] leading-snug">
                  {product.name}
                </h2>
                <p className="text-sm text-[#52525B] mt-2">{product.subtitle}</p>
              </div>

              <div className="flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl font-semibold text-[#18181B]">
                  {formatBDT(product.price)}
                </span>
                {product.compareAtPrice && product.compareAtPrice > product.price && (
                  <span className="text-sm text-[#A1A1AA] line-through">
                    {formatBDT(product.compareAtPrice)}
                  </span>
                )}
              </div>

              <p className="text-sm text-[#3F3F46] leading-relaxed">{product.description}</p>

              <div className="pt-4 border-t border-[#E2DFD7] space-y-4">
                <div>
                  <span className="block text-xs font-medium text-[#52525B] mb-2">
                    সংস্করণ / সাইজ নির্বাচন করুন
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((variant) => {
                      const active = selectedVariant === variant;
                      return (
                        <button
                          key={variant}
                          type="button"
                          onClick={() => setSelectedVariant(variant)}
                          className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer min-h-[40px] ${
                            active
                              ? 'bg-[#18181B] text-[#F8F7F4] border-[#18181B]'
                              : 'bg-white text-[#18181B] border-[#D4CFC4] hover:border-[#18181B]'
                          }`}
                        >
                          {variant}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <div className="inline-flex items-center border border-[#D4CFC4] bg-white rounded-lg h-11">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="পরিমাণ কমান"
                      className="w-10 h-full flex items-center justify-center text-[#18181B] hover:bg-[#ECE8DF] rounded-l-lg cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-10 text-center text-sm font-medium tabular-nums">
                      {toBengaliDigits(quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                      aria-label="পরিমাণ বাড়ান"
                      className="w-10 h-full flex items-center justify-center text-[#18181B] hover:bg-[#ECE8DF] rounded-r-lg cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!inStock}
                    onClick={() => {
                      onAddToCart(product, selectedVariant || product.variants[0], quantity);
                      onClose();
                    }}
                    className="flex-1 px-6 py-3 bg-[#18181B] text-[#F8F7F4] text-sm font-medium rounded-lg hover:bg-[#27272A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap min-h-[44px] cursor-pointer"
                  >
                    {inStock ? 'শপিং ব্যাগে যোগ করুন' : 'বর্তমানে স্টক শেষ'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label="উইশলিস্ট"
                    className="w-11 h-11 rounded-lg border border-[#D4CFC4] bg-white flex items-center justify-center hover:border-[#18181B] transition-colors cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isWishlisted ? 'fill-[#7A542E] text-[#7A542E]' : 'text-[#52525B]'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <dl className="pt-4 border-t border-[#E2DFD7] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-[#71717A] mb-0.5">উপাদান</dt>
                  <dd className="text-[#18181B] font-medium">{product.material}</dd>
                </div>
                <div>
                  <dt className="text-[#71717A] mb-0.5">মাপ ও স্পেসিফিকেশন</dt>
                  <dd className="text-[#18181B] font-medium">{product.dimensions}</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Verified Customer Reviews */}
          <div className="pt-8 border-t border-[#E2DFD7] grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-4">
              <h3 className="font-display text-xl font-semibold text-[#18181B]">
                ক্রেতাদের অভিজ্ঞতা ও রিভিউ
              </h3>
              <p className="text-xs text-[#52525B] leading-relaxed">
                আপনি পণ্যটি ব্যবহার করে থাকলে আপনার মতামত শেয়ার করুন। রিভিউ প্রকাশের জন্য Google
                অ্যাকাউন্টে সাইন-ইন থাকতে হবে।
              </p>

              <form onSubmit={handleReviewSubmit} className="space-y-3 bg-white border border-[#E2DFD7] rounded-xl p-4">
                <div>
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">রেটিং দিন</span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`${star} স্টার`}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= rating
                              ? 'fill-[#8B5A2B] text-[#8B5A2B]'
                              : 'text-[#D4CFC4]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="review-comment" className="block text-xs font-medium text-[#52525B] mb-1.5">
                    আপনার মতামত
                  </label>
                  <textarea
                    id="review-comment"
                    rows={3}
                    maxLength={600}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="পণ্যের মান, ফিনিশিং বা ডেলিভারি সম্পর্কে লিখুন..."
                    className="w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#D4CFC4] rounded-lg focus:outline-none focus:border-[#18181B]"
                  />
                </div>

                {reviewNotice && (
                  <p className="text-xs text-[#7A542E] font-medium">{reviewNotice}</p>
                )}

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full px-4 py-2.5 bg-[#18181B] text-[#F8F7F4] text-xs font-medium rounded-lg hover:bg-[#27272A] disabled:opacity-50 transition-colors cursor-pointer min-h-[40px]"
                >
                  {user
                    ? submittingReview
                      ? 'প্রকাশ করা হচ্ছে...'
                      : 'রিভিউ প্রকাশ করুন'
                    : 'Google দিয়ে সাইন-ইন করে রিভিউ দিন'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-3">
              {reviewsLoading ? (
                <p className="text-sm text-[#71717A] py-4">রিভিউ লোড হচ্ছে...</p>
              ) : reviews.length === 0 ? (
                <div className="bg-white border border-[#E2DFD7] rounded-xl p-6 text-sm text-[#52525B]">
                  এই পণ্যে এখনো কোনো রিভিউ যুক্ত হয়নি। প্রথম রিভিউটি আপনি লিখতে পারেন।
                </div>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.id} className="bg-white border border-[#E2DFD7] rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-[#18181B]">{rev.authorName}</span>
                        <span aria-hidden="true" className="text-[#A1A1AA]">·</span>
                        <span className="text-[#71717A]">{formatDateBn(rev.createdAtMs)}</span>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-3.5 h-3.5 ${
                              idx < rev.rating ? 'fill-[#8B5A2B] text-[#8B5A2B]' : 'text-[#E2DFD7]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-[#3F3F46] leading-relaxed">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
