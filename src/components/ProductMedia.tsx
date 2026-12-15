import { useState } from 'react';
import { Package } from 'lucide-react';
import type { Product } from '../types';

interface ProductMediaProps {
  product: Pick<Product, 'name' | 'imageUrl' | 'imageType' | 'category'>;
  className?: string;
}

export function WovenSpecimenArt({ title }: { title: string }) {
  return (
    <div
      className="w-full h-full bg-[#ECE8DF] flex flex-col items-center justify-center p-6 relative overflow-hidden select-none"
      role="img"
      aria-label={title}
    >
      <svg
        viewBox="0 0 320 240"
        className="w-full h-full max-w-[260px] text-[#7A542E]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="24" y="20" width="272" height="200" stroke="#18181B" strokeOpacity="0.18" strokeWidth="1" />
        <rect x="38" y="34" width="244" height="172" fill="#F6F3EC" stroke="#8B5A2B" strokeOpacity="0.35" strokeWidth="1" />
        <g stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.75">
          <path d="M70 60 L115 105 L160 60 L205 105 L250 60" />
          <path d="M70 120 L115 75 L160 120 L205 75 L250 120" />
          <path d="M70 120 L115 165 L160 120 L205 165 L250 120" />
          <path d="M70 180 L115 135 L160 180 L205 135 L250 180" />
        </g>
        <g fill="#18181B" fillOpacity="0.8">
          <polygon points="115,96 121,105 115,114 109,105" />
          <polygon points="205,96 211,105 205,114 199,105" />
          <polygon points="160,111 166,120 160,129 154,120" />
          <polygon points="115,126 121,135 115,144 109,135" />
          <polygon points="205,126 211,135 205,144 199,135" />
        </g>
        <line x1="56" y1="48" x2="264" y2="48" stroke="#18181B" strokeOpacity="0.2" strokeDasharray="3 4" />
        <line x1="56" y1="192" x2="264" y2="192" stroke="#18181B" strokeOpacity="0.2" strokeDasharray="3 4" />
      </svg>
      <span className="mt-2 font-mono text-[11px] tracking-wider text-[#52525B]">
        হ্যান্ডলুম টেক্সটাইল স্পেসিমেন
      </span>
    </div>
  );
}

export function ProductMedia({ product, className = '' }: ProductMediaProps) {
  const [imgError, setImgError] = useState(false);

  if (product.imageType === 'specimen' || !product.imageUrl || imgError) {
    if (product.imageType === 'specimen') {
      return (
        <div className={`w-full h-full ${className}`}>
          <WovenSpecimenArt title={product.name} />
        </div>
      );
    }

    return (
      <div
        className={`w-full h-full bg-[#ECE8DF] flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        <Package className="w-8 h-8 text-[#7A542E] mb-2" strokeWidth={1.5} />
        <span className="text-xs font-medium text-[#52525B] line-clamp-2">{product.name}</span>
      </div>
    );
  }

  return (
    <img
      src={product.imageUrl}
      alt={product.name}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] ${className}`}
    />
  );
}
