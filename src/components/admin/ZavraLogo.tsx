import React from 'react';

interface ZavraShoppingLogoProps {
  variant?: 'dark' | 'light' | 'sidebar';
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
  align?: 'left' | 'center';
}

export const ZavraShoppingLogo: React.FC<ZavraShoppingLogoProps> = ({
  variant = 'dark',
  size = 'md',
  subtitle,
  align = 'left',
}) => {
  const isLight = variant === 'light' || variant === 'sidebar';
  const isCentered = align === 'center';
  const iconDim = size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-8 h-8' : 'w-10 h-10';
  const titleCls =
    size === 'lg'
      ? 'text-2xl tracking-[0.14em]'
      : size === 'sm'
        ? 'text-base tracking-[0.12em]'
        : 'text-xl tracking-[0.12em]';

  return (
    <div
      className={`inline-flex ${
        isCentered ? 'flex-col text-center gap-1.5' : 'items-center gap-3'
      } shrink-0`}
    >
      <div
        className={`${iconDim} rounded-xl flex items-center justify-center shadow-sm ${
          isLight
            ? 'bg-white/15 border border-white/25 text-white'
            : 'bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white shadow-[#7C3AED]/25'
        }`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className="w-[70%] h-[70%]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12.5 11.5V9.5C12.5 6.46243 14.9624 4 18 4C21.0376 4 23.5 6.46243 23.5 9.5V11.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M7.5 11.5H28.5L30 30.5H6L7.5 11.5Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M13.5 17H22.5L13.5 25.5H22.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="min-w-0">
        <span
          className={`block font-bold leading-none whitespace-nowrap ${titleCls} ${
            isLight ? 'text-white' : 'text-[#5B21B6]'
          }`}
        >
          ZAVRA
        </span>
        {subtitle && (
          <span
            className={`block text-[11px] font-medium mt-1 whitespace-nowrap ${
              isLight ? 'text-purple-100/90' : 'text-[#6D28D9]/80'
            }`}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
};
