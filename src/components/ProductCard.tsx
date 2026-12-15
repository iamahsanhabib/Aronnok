import { Heart, Plus } from 'lucide-react';
import { CATEGORY_LABELS, formatBDT, toBengaliDigits } from '../lib/format';
import type { Product } from '../types';
import { ProductMedia } from './ProductMedia';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
}: ProductCardProps) {
  const inStock = product.stock > 0;

  return (
    <article className="group bg-white border border-[#E2DFD7] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm">
      <div className="relative aspect-[4/3] bg-[#ECE8DF] overflow-hidden">
        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          className="w-full h-full block text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B]"
          aria-label={`${product.name} বিস্তারিত দেখুন`}
        >
          <ProductMedia product={product} />
        </button>

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? 'উইশলিস্ট থেকে সরান' : 'উইশলিস্টে যোগ করুন'}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 border border-[#E2DFD7] flex items-center justify-center text-[#18181B] hover:bg-white transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${isWishlisted ? 'fill-[#7A542E] text-[#7A542E]' : 'text-[#52525B]'}`}
          />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          {/* Unboxed clean metadata with typographic separator */}
          <div className="flex items-center gap-2 text-xs text-[#71717A] mb-1.5">
            <span>{CATEGORY_LABELS[product.category]}</span>
            <span aria-hidden="true">·</span>
            <span>{inStock ? `স্টকে আছে (${toBengaliDigits(product.stock)})` : 'স্টক শেষ'}</span>
            {product.tag && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#7A542E] font-medium">{product.tag}</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className="text-left block w-full cursor-pointer"
          >
            <h3 className="text-base font-semibold text-[#18181B] group-hover:text-[#7A542E] transition-colors line-clamp-1">
              {product.name}
            </h3>
            <p className="text-sm text-[#52525B] mt-1 line-clamp-2 leading-relaxed">
              {product.subtitle}
            </p>
          </button>
        </div>

        <div className="pt-3 border-t border-[#F0EDE6] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-base font-semibold text-[#18181B]">{formatBDT(product.price)}</span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-xs text-[#A1A1AA] line-through">
                {formatBDT(product.compareAtPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!inStock}
            onClick={() => onQuickAdd(product)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#18181B] text-[#F8F7F4] rounded-lg hover:bg-[#27272A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{inStock ? 'ব্যাগে যোগ করুন' : 'স্টক শেষ'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
