import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import type { CategoryGroup, CurrencyCode, SiteConfig } from '../types/zavra';
import { BIZ } from '../data/zavraCatalog';

interface HeaderProps {
  currentHash: string;
  currency: CurrencyCode;
  onChangeCurrency: (c: CurrencyCode) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: () => void;
  cartCount: number;
  wishlistCount: number;
  userLabel: string | null;
  categories: CategoryGroup[];
  siteConfig?: SiteConfig;
  onNavigate: (hash: string) => void;
  onOpenAccount: () => void;
}

const CURRENCY_OPTIONS: { code: CurrencyCode; label: string }[] = [
  { code: 'INR', label: 'INR ₹' },
  { code: 'USD', label: 'USD $' },
  { code: 'EUR', label: 'EUR €' },
  { code: 'GBP', label: 'GBP £' },
  { code: 'AED', label: 'AED' },
  { code: 'SAR', label: 'SAR' },
  { code: 'AUD', label: 'AUD $' },
  { code: 'CAD', label: 'CAD $' },
  { code: 'SGD', label: 'SGD $' },
  { code: 'MYR', label: 'MYR' },
  { code: 'BDT', label: 'BDT ৳' },
];

export const Header: React.FC<HeaderProps> = ({
  currentHash,
  currency,
  onChangeCurrency,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  cartCount,
  wishlistCount,
  userLabel,
  categories,
  siteConfig,
  onNavigate,
  onOpenAccount,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expandedCat, setExpandedCat] = useState<string | null>('women');

  const CATEGORY_TAB_STYLES: Record<string, { dot: string; activeCls: string; hoverCls: string }> = {
    women: {
      dot: 'bg-[#BE185D]',
      activeCls: 'border-[#BE185D] text-[#BE185D] bg-[#FCE7F3]/70',
      hoverCls: 'text-[#9D174D] hover:bg-[#FCE7F3]/50',
    },
    men: {
      dot: 'bg-[#1D4ED8]',
      activeCls: 'border-[#1D4ED8] text-[#1D4ED8] bg-[#DBEAFE]/70',
      hoverCls: 'text-[#1E40AF] hover:bg-[#DBEAFE]/50',
    },
    kids: {
      dot: 'bg-[#D97706]',
      activeCls: 'border-[#D97706] text-[#B45309] bg-[#FEF3C7]/80',
      hoverCls: 'text-[#B45309] hover:bg-[#FEF3C7]/60',
    },
    kitchen: {
      dot: 'bg-[#B83B22]',
      activeCls: 'border-[#B83B22] text-[#B83B22] bg-[#FFEDD5]/80',
      hoverCls: 'text-[#B83B22] hover:bg-[#FFEDD5]/60',
    },
    wholesale: {
      dot: 'bg-[#7E22CE]',
      activeCls: 'border-[#7E22CE] text-[#7E22CE] bg-[#F3E8FF]/80',
      hoverCls: 'text-[#7E22CE] hover:bg-[#F3E8FF]/60',
    },
  };

  const topTabs = categories.map((cat) => {
    const style = CATEGORY_TAB_STYLES[cat.id] || {
      dot: 'bg-[#7C3AED]',
      activeCls: 'border-[#7C3AED] text-[#5B21B6] bg-[#F5F0FF]',
      hoverCls: 'text-[#5B21B6] hover:bg-[#F5F0FF]',
    };
    return {
      id: cat.id,
      label: cat.n,
      hash: cat.id === 'wholesale' ? 'wholesale' : `c-${cat.id}`,
      ...style,
    };
  });

  const handleLink = (hash: string) => {
    setDrawerOpen(false);
    onNavigate(hash);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FFFFFF] border-b border-[#E8E1D9]">
        {siteConfig?.featOffers && siteConfig?.announcementText && (
          <div className="bg-[#151311] text-[#FAF8F4] text-[11px] font-medium tracking-wide text-center py-1.5 px-4">
            {siteConfig.announcementLink ? (
              <button
                type="button"
                onClick={() => handleLink(siteConfig.announcementLink!.replace(/^#/, ''))}
                className="hover:underline"
              >
                {siteConfig.announcementText}
              </button>
            ) : (
              <span>{siteConfig.announcementText}</span>
            )}
          </div>
        )}
        {/* Row 1: Editorial Luxury Top Utility Bar */}
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-4">
          {/* Left: Hamburger + Terracotta ZAVRA Wordmark + Currency Selector */}
          <div className="flex items-center gap-3 sm:gap-5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="p-1.5 -ml-1.5 text-[#151311] hover:text-[#B83B22] transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                handleLink('');
              }}
              className="font-serif text-[26px] sm:text-[32px] font-bold tracking-[0.22em] text-[#151311] whitespace-nowrap shrink-0 leading-none hover:opacity-80 transition-opacity"
            >
              {siteConfig?.storeName || 'ZAVRA'}
            </a>

            <div className="relative inline-flex items-center border-l border-[#E8E1D9] pl-3 sm:pl-4 shrink-0">
              <select
                aria-label="Currency selector"
                value={currency}
                onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
                className="appearance-none bg-transparent text-xs sm:text-[13px] font-medium text-[#151311] pr-4 py-1 cursor-pointer focus:outline-none"
              >
                {CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 text-[#6B6259] pointer-events-none absolute right-0"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Right: Search, Wishlist, Account, Bag */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Toggle search"
              aria-expanded={searchOpen}
              className="p-2 text-[#151311] hover:text-[#B83B22] transition-colors"
            >
              {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
            </button>

            {siteConfig?.featWish !== false && (
              <button
                type="button"
                onClick={() => handleLink('wishlist')}
                aria-label={`Wishlist (${wishlistCount} items)`}
                className="relative p-2 text-[#151311] hover:text-[#B83B22] transition-colors"
              >
                <Heart className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#B83B22] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {wishlistCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenAccount}
              aria-label={userLabel ? `Account: ${userLabel}` : 'Sign in or Account'}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[13px] font-medium text-[#151311] hover:text-[#B83B22] transition-colors whitespace-nowrap"
            >
              <User className="w-[18px] h-[18px]" />
              <span className="max-w-[90px] truncate">{userLabel || 'Login'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleLink('cart')}
              aria-label={`Shopping bag (${cartCount} items)`}
              className="relative inline-flex items-center gap-1.5 p-2 sm:px-3.5 sm:py-1.5 sm:bg-[#151311] sm:text-white text-[#151311] sm:rounded-md hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-5 h-5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline text-xs font-semibold">Bag</span>
              {cartCount > 0 && (
                <span className="sm:hidden absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#B83B22] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
              <span className="hidden sm:inline text-xs tabular-nums text-[#FDE68A]">
                ({cartCount})
              </span>
            </button>
          </div>
        </div>

        {/* Row 2: Colorful Horizontal Department Tabs */}
        <nav
          aria-label="Primary categories"
          className="border-t border-[#F2ECE6] bg-gradient-to-r from-[#FFF1F5] via-[#FFFBEB] to-[#EFF6FF]"
        >
          <div className="max-w-[1380px] mx-auto px-4 sm:px-8 flex items-center gap-2 sm:gap-4 overflow-x-auto no-scrollbar py-1.5">
            <button
              type="button"
              onClick={() => handleLink('')}
              className={`px-3 py-1.5 rounded-md text-[13px] sm:text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-all ${
                currentHash === '' || currentHash === 'home'
                  ? 'border-[#151311] bg-[#151311] text-white'
                  : 'border-transparent text-[#151311] hover:bg-black/5'
              }`}
            >
              Home
            </button>
            {topTabs.map((tab) => {
              const active =
                currentHash === tab.hash ||
                (tab.hash === 'c-women' &&
                  (currentHash.startsWith('t-') ||
                    currentHash.startsWith('g-') ||
                    currentHash.startsWith('lx') ||
                    currentHash.startsWith('s-women'))) ||
                (tab.hash === 'c-men' && currentHash.startsWith('s-men')) ||
                (tab.hash === 'c-kids' && currentHash.startsWith('s-kids')) ||
                (tab.hash === 'c-kitchen' && currentHash.startsWith('s-kitchen')) ||
                (tab.hash === 'wholesale' &&
                  (currentHash.startsWith('wc-') || currentHash.startsWith('wp-')));

              return (
                <button
                  key={tab.hash}
                  type="button"
                  onClick={() => handleLink(tab.hash)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-[13px] sm:text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-all ${
                    active ? tab.activeCls : `border-transparent ${tab.hoverCls}`
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${tab.dot} shrink-0`} aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#E8E1D9] bg-[#FAF7F4]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSearchSubmit();
                setSearchOpen(false);
              }}
              className="max-w-[820px] mx-auto px-4 sm:px-8 py-3 flex items-center gap-3"
            >
              <Search className="w-4 h-4 text-[#6B6259] shrink-0" aria-hidden="true" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search sarees, kurtis, men's shirts, pants, watches, baby wear, kitchenware..."
                aria-label="Search ZAVRA catalog"
                className="flex-1 bg-transparent text-sm text-[#151311] placeholder:text-[#6B6259] focus:outline-none py-1.5"
              />
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#B83B22] text-white text-xs font-semibold uppercase tracking-wider rounded-md hover:bg-[#992F1A] transition-colors whitespace-nowrap"
              >
                Search
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Navigation Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#151311]/55 backdrop-blur-xs flex"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-full max-w-[360px] bg-[#FFFFFF] text-[#151311] h-full overflow-y-auto flex flex-col border-r border-[#E8E1D9]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-[#E8E1D9] flex items-center justify-between">
              <span className="font-serif text-2xl font-bold tracking-[0.22em] text-[#151311]">
                ZAVRA
              </span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setDrawerOpen(false)}
                className="p-2 text-[#151311] hover:text-[#B83B22]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 border-b border-[#E8E1D9] space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenAccount();
                }}
                className="w-full py-2.5 px-4 bg-[#151311] text-white text-xs font-semibold tracking-widest uppercase rounded-md"
              >
                {userLabel ? `Account · ${userLabel}` : 'Sign In / Create Account'}
              </button>
              <button
                type="button"
                onClick={() => handleLink('wholesale')}
                className="w-full py-2.5 px-4 border border-[#B83B22] text-[#B83B22] text-xs font-semibold tracking-widest uppercase rounded-md hover:bg-[#FFF5F2]"
              >
                Bulk &amp; Wholesale Portal
              </button>
            </div>

            <div className="px-6 py-4 space-y-1 flex-1">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#6B6259] font-semibold mb-3">
                All Departments
              </p>
              {categories.map((cat) => {
                const isOpen = expandedCat === cat.id;
                return (
                  <div key={cat.id} className="border-b border-[#E8E1D9]/70">
                    <div className="flex items-center justify-between py-3">
                      <button
                        type="button"
                        onClick={() => handleLink(cat.id === 'wholesale' ? 'wholesale' : `c-${cat.id}`)}
                        className="font-serif text-lg font-medium text-[#151311] text-left flex-1"
                      >
                        {cat.n}
                      </button>
                      <button
                        type="button"
                        aria-label={`Expand ${cat.n}`}
                        aria-expanded={isOpen}
                        onClick={() => setExpandedCat(isOpen ? null : cat.id)}
                        className="p-1.5 text-[#6B6259]"
                      >
                        <ChevronRight
                          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-90' : ''}`}
                        />
                      </button>
                    </div>
                    {isOpen && (
                      <div className="pb-3 pl-3 grid grid-cols-2 gap-y-1.5 gap-x-2">
                        {cat.subs.map((sub) => (
                          <button
                            key={sub}
                            type="button"
                            onClick={() =>
                              handleLink(
                                cat.id === 'wholesale'
                                  ? 'wholesale'
                                  : `s-${cat.id}-${sub.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
                              )
                            }
                            className="text-left text-xs text-[#6B6259] hover:text-[#B83B22] py-1 truncate"
                          >
                            {sub}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="pt-5 space-y-2 text-sm">
                <button
                  type="button"
                  onClick={() => handleLink('lx')}
                  className="block w-full text-left py-2 text-[#151311] hover:text-[#B83B22]"
                >
                  Luxury Women&apos;s Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleLink('all')}
                  className="block w-full text-left py-2 text-[#151311] hover:text-[#B83B22]"
                >
                  All Products
                </button>
                <button
                  type="button"
                  onClick={() => handleLink('orders')}
                  className="block w-full text-left py-2 text-[#6B6259] hover:text-[#151311]"
                >
                  My Orders &amp; Live Track
                </button>
                <button
                  type="button"
                  onClick={() => handleLink('i-contact-us')}
                  className="block w-full text-left py-2 text-[#6B6259] hover:text-[#151311]"
                >
                  Client Concierge ({BIZ.phones[0]})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
