import React from 'react';
import { Heart } from 'lucide-react';
import type { CurrencyCode, Product } from '../types/zavra';
import { CHEX, IM_MAP } from '../data/zavraCatalog';
import { discountPercent, formatPrice, withBase } from '../utils/zavraLogic';

interface ProductCardProps {
  product: Product;
  currency: CurrencyCode;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  onOpen: (id: string) => void;
  onBuyNow?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  currency,
  isWishlisted,
  onToggleWishlist,
  onOpen,
  onBuyNow,
}) => {
  const imgUrl = withBase(
    (product.imgs && product.imgs[0]) ||
      IM_MAP[`${product.c}|${product.s}`]?.[0] ||
      '/assets/zavra/look_1_sarees.jpg',
  );
  const off = discountPercent(product);
  const colors = (product.cl || []).filter((c) => c && c !== 'Standard').slice(0, 5);

  return (
    <article className="group relative bg-[#FFFFFF] border border-[#E5DEC9] hover:border-[#B08B45] rounded-xl overflow-hidden transition-all duration-300 flex flex-col shadow-xs hover:shadow-md">
      <div className="relative aspect-[3/4] w-full bg-[#F4EFE6] overflow-hidden">
        <button
          type="button"
          onClick={() => onOpen(product.id)}
          aria-label={`View ${product.n}`}
          className="w-full h-full block text-left"
        >
          <img
            src={imgUrl}
            alt={product.n}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500 ease-out"
          />
        </button>

        {off > 0 && (
          <span className="absolute top-3 left-3 rounded-full bg-[#151311]/90 text-[#FAF8F4] text-[10px] font-semibold uppercase tracking-[0.14em] px-2.5 py-1 pointer-events-none">
            {off}% Off
          </span>
        )}

        <button
          type="button"
          aria-label={isWishlisted ? `Remove ${product.n} from wishlist` : `Save ${product.n} to wishlist`}
          aria-pressed={isWishlisted}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-[#FAF8F4]/90 backdrop-blur-xs border border-[#E5DEC9] flex items-center justify-center text-[#151311] hover:border-[#B08B45] transition-colors"
        >
          <Heart
            className={`w-4 h-4 ${isWishlisted ? 'fill-[#B08B45] text-[#B08B45]' : ''}`}
          />
        </button>
      </div>

      <div className="p-3.5 sm:p-4 text-left flex-1 flex flex-col justify-between">
        <button
          type="button"
          onClick={() => onOpen(product.id)}
          className="text-left block w-full"
        >
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E655B] mb-1 truncate">
            {product.s}
          </p>
          <h3 className="font-serif text-[17px] font-semibold text-[#151311] leading-snug line-clamp-2 group-hover:text-[#B83B22] transition-colors">
            {product.n}
          </h3>
        </button>

        <div className="mt-3 pt-2.5 border-t border-[#E5DEC9]/70 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-sm font-semibold text-[#151311]">
                {formatPrice(product.p, currency)}
              </span>
              {product.m > product.p && (
                <s className="text-xs text-[#6E655B]">{formatPrice(product.m, currency)}</s>
              )}
            </div>

            {colors.length > 0 && (
              <div className="flex items-center gap-1" aria-label="Available colours">
                {colors.map((c) => {
                  const hex =
                    product.chx?.[c] || CHEX[c.trim().toLowerCase()] || '#d6c7a1';
                  return (
                    <span
                      key={c}
                      title={c}
                      className="w-2.5 h-2.5 rounded-full border border-[#E5DEC9]"
                      style={{ backgroundColor: hex }}
                    />
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onOpen(product.id)}
              className="py-2 px-2.5 rounded-lg border border-[#E5DEC9] bg-[#FAF7F4] hover:border-[#151311] text-[#151311] text-[11px] font-semibold uppercase tracking-wider text-center transition-colors"
            >
              Details
            </button>
            <button
              type="button"
              onClick={() => (onBuyNow ? onBuyNow(product) : onOpen(product.id))}
              className="py-2 px-2.5 rounded-lg bg-gradient-to-r from-[#059669] to-[#15803D] hover:from-[#047857] hover:to-[#166534] text-white text-[11px] font-semibold uppercase tracking-wider text-center transition-colors shadow-xs"
            >
              Buy Now
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
