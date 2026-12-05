import React from 'react';

interface ZavraShoppingLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
}

export const ZavraShoppingLogo: React.FC<ZavraShoppingLogoProps> = ({
  variant = 'dark',
  size = 'md',
  subtitle,
}) => {
  const isLight = variant === 'light';
  const iconDim = size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';
  const titleCls =
    size === 'lg'
      ? 'text-2xl sm:text-3xl tracking-[0.26em]'
      : size === 'sm'
        ? 'text-base tracking-[0.22em]'
        : 'text-xl tracking-[0.24em]';

  return (
    <div className="inline-flex items-center gap-3 shrink-0">
      <div
        className={`${iconDim} flex items-center justify-center border ${
          isLight
            ? 'bg-[#1F1B18] border-[#B08B45]/70 text-[#D4B679]'
            : 'bg-[#151311] border-[#B08B45] text-[#D4B679]'
        }`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className="w-[72%] h-[72%]"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Luxury shopping bag handle */}
          <path
            d="M12.5 11.5V9.5C12.5 6.46243 14.9624 4 18 4C21.0376 4 23.5 6.46243 23.5 9.5V11.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Shopping bag silhouette */}
          <path
            d="M7.5 11.5H28.5L30 30.5H6L7.5 11.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Faceted Z monogram inside shopping bag */}
          <path
            d="M13.5 17H22.5L13.5 25.5H22.5"
            stroke="#FAF8F4"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="min-w-0">
        <span
          className={`block font-serif font-semibold leading-none whitespace-nowrap ${titleCls} ${
            isLight ? 'text-[#FAF8F4]' : 'text-[#151311]'
          }`}
        >
          ZAVRA
        </span>
        {subtitle && (
          <span
            className={`block text-[10px] uppercase tracking-[0.2em] mt-1 whitespace-nowrap ${
              isLight ? 'text-[#D4B679]' : 'text-[#B08B45]'
            }`}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
};
