import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type {
  CategoryGroup,
  CurrencyCode,
  HeroSlide,
  HomeSection,
  Product,
  WholesaleProduct,
} from '../types/zavra';
import {
  BABY_KIDS_SHOWCASE_CARDS,
  BRAND_IMAGES,
  CURATED_EDITS,
  KITCHEN_DECOR_SHOWCASE_CARDS,
  LADIES_CIRCLE_CATEGORIES,
  MENS_FEATURED_BANNERS,
  MENS_SHOWCASE_CARDS,
  OCCASION_COLLAGE,
  TOP_STORY_STRIP,
  WESTERN_COUTURE_SHOWCASE,
  WESTERN_COUTURE_SUBCATEGORIES,
  WHOLESALE_DEF_IMGS,
} from '../data/zavraCatalog';
import { formatPrice, slugify, withBase } from '../utils/zavraLogic';
import { ProductCard } from './ProductCard';

interface HomePageProps {
  heroSlides: HeroSlide[];
  homeSections: HomeSection[];
  products: Product[];
  categories?: CategoryGroup[];
  wholesaleProducts?: WholesaleProduct[];
  currency: CurrencyCode;
  wishlist: string[];
  onToggleWishlist: (id: string) => void;
  onBuyNow?: (product: Product) => void;
  onNavigate: (hash: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  heroSlides,
  homeSections,
  products,
  categories = [],
  wholesaleProducts = [],
  currency,
  wishlist,
  onToggleWishlist,
  onBuyNow,
  onNavigate,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [activeCatalogueTab, setActiveCatalogueTab] = useState<string>(
    homeSections[0]?.id || 'women-catalogue',
  );
  const [activeProductTab, setActiveProductTab] = useState<string>('women');

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [heroSlides.length, slideIdx]);

  useEffect(() => {
    if (homeSections.length && !homeSections.some((s) => s.id === activeCatalogueTab)) {
      setActiveCatalogueTab(homeSections[0].id);
    }
  }, [homeSections, activeCatalogueTab]);

  const currentHero = heroSlides[slideIdx] || heroSlides[0];
  const activeSection =
    homeSections.find((s) => s.id === activeCatalogueTab) || homeSections[0];

  const featuredProducts = React.useMemo(() => {
    if (activeProductTab === 'all') return products.slice(0, 12);
    return products.filter((p) => p.c === activeProductTab).slice(0, 8);
  }, [products, activeProductTab]);

  const handleHeroAction = (link: string) => {
    if (!link) return;
    if (link.startsWith('http')) {
      window.open(link, '_blank', 'noopener');
    } else {
      onNavigate(link.replace(/^#/, ''));
    }
  };

  return (
    <div className="bg-[#FFFFFF]">
      {/* 1. Colorful Eye-Catching Top Category Story Strip */}
      <section
        aria-label="Quick category highlights"
        className="border-b border-[#FCE7F3] bg-gradient-to-r from-[#FFF0F6] via-[#FFFBEB] to-[#EFF6FF]"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-4 flex items-start gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar">
          {TOP_STORY_STRIP.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.hash)}
              className="group flex flex-col items-center gap-1.5 shrink-0 w-[70px] sm:w-[86px] text-center"
            >
              <div
                className={`p-[2.5px] rounded-2xl bg-gradient-to-tr ${
                  item.ring || 'from-[#EC4899] to-[#F59E0B]'
                } shadow-xs group-hover:scale-105 transition-transform duration-300`}
              >
                <div
                  className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-[14px] overflow-hidden bg-white p-0.5"
                  style={{ backgroundColor: item.tint }}
                >
                  <img
                    src={item.img}
                    alt={item.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-[11px] object-cover object-top"
                  />
                  {item.badge && (
                    <span className="absolute inset-x-0.5 bottom-0.5 rounded-b-[10px] bg-gradient-to-r from-[#BE185D] to-[#B83B22] text-white text-[9px] font-bold tracking-wider py-0.5 uppercase">
                      {item.badge}
                    </span>
                  )}
                </div>
              </div>
              <span className="text-[11px] sm:text-xs font-semibold text-[#151311] group-hover:text-[#BE185D] leading-tight line-clamp-2 transition-colors">
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 2. Tall Full-HD 10-Slide Campaign Hero Slider (Clean Photo Above + Buy Now & Switch Strip Below) */}
      <section aria-label="Featured Campaign" className="max-w-[1440px] mx-auto px-3 sm:px-6 pt-4 pb-8">
        <div className="rounded-2xl overflow-hidden border border-[#F2E6DA] bg-[#FFFFFF] shadow-md">
          {/* Pure Unobstructed Full-HD Photo Container */}
          <div
            onClick={() => handleHeroAction(currentHero?.link || '#t-saree-collection')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleHeroAction(currentHero?.link || '#t-saree-collection');
              }
            }}
            aria-label={`Explore ${currentHero?.title || "ZAVRA Featured Edit"}`}
            className="relative w-full h-[500px] sm:h-[620px] lg:h-[740px] bg-[#151311] cursor-pointer overflow-hidden"
          >
            {currentHero?.img ? (
              <img
                src={currentHero.img}
                alt={currentHero.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top transition-transform duration-700 hover:scale-[1.01]"
              />
            ) : (
              <div className="w-full h-full bg-[#1F1A17]" />
            )}
          </div>

          {/* Crisp Editorial Title, 10-Slide Controls & Prominent Buy Now Button Cleanly Below the Photo */}
          <div className="bg-gradient-to-r from-[#FFF5F8] via-[#FFFDF8] to-[#EFF6FF] px-4 sm:px-8 py-5 sm:py-6 border-t border-[#F2E6DA] space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] sm:text-xs tracking-[0.22em] uppercase text-[#BE185D] font-bold">
                  {currentHero?.sub || 'MAISON ZAVRA · NEW COLLECTION'}
                </p>
                <h1 className="font-serif text-2xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#151311] leading-tight">
                  {currentHero?.title || "Women's Royal Saree Edit"}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
                {heroSlides.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Previous slide"
                      onClick={() =>
                        setSlideIdx((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
                      }
                      className="w-9 h-9 rounded-full border border-[#E8E1D9] bg-white hover:border-[#151311] text-[#151311] flex items-center justify-center"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next slide"
                      onClick={() => setSlideIdx((prev) => (prev + 1) % heroSlides.length)}
                      className="w-9 h-9 rounded-full border border-[#E8E1D9] bg-white hover:border-[#151311] text-[#151311] flex items-center justify-center"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleHeroAction(currentHero?.link || '#t-saree-collection')}
                  className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3 bg-gradient-to-r from-[#059669] to-[#15803D] hover:from-[#047857] hover:to-[#166534] text-white text-xs sm:text-[13px] font-bold uppercase tracking-[0.14em] rounded-full transition-colors whitespace-nowrap shadow-sm flex-1 sm:flex-initial"
                >
                  <span>{currentHero?.cta || 'Buy Now'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {heroSlides.length > 1 && (
              <div className="pt-3 border-t border-[#F2E6DA]/80 space-y-2.5">
                <div
                  role="tablist"
                  aria-label="Featured catalogue banners"
                  className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
                >
                  {heroSlides.map((s, idx) => {
                    const active = idx === slideIdx;
                    return (
                      <button
                        key={s.id || `${s.title}-${idx}`}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        onClick={() => setSlideIdx(idx)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 border ${
                          active
                            ? 'bg-gradient-to-r from-[#BE185D] to-[#B83B22] text-white border-transparent shadow-xs'
                            : 'bg-white border-[#E8E1D9] text-[#4B433B] hover:border-[#BE185D] hover:text-[#151311]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')} · {s.title}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-center gap-1.5" aria-label="Slide indicators">
                  {heroSlides.map((s, idx) => (
                    <button
                      key={`dot-${s.id || idx}`}
                      type="button"
                      aria-label={`Show banner ${idx + 1}: ${s.title}`}
                      onClick={() => setSlideIdx(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === slideIdx ? 'w-7 bg-[#BE185D]' : 'w-2 bg-[#E2D6C8] hover:bg-[#BE185D]/50'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. Shop By Category — Vibrant Multi-Hue Gradient Rings (Ladies Fashion) */}
      <section className="bg-gradient-to-b from-[#FFE4F1] via-[#FFF8F3] to-[#FFFFFF] py-10 border-b border-[#FCE7F3]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8">
          <div className="text-center mb-8">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#BE185D] font-bold mb-1">
              Ladies Couture · Colorful Wardrobe Edit
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#151311]">
              Shop By Category
            </h2>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-5 gap-x-4 gap-y-7 max-w-5xl mx-auto">
            {LADIES_CIRCLE_CATEGORIES.map((cat, idx) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => onNavigate(cat.hash)}
                className={`group flex-col items-center text-center ${
                  idx === 9 ? 'hidden sm:flex' : 'flex'
                }`}
              >
                <div
                  className={`p-[3px] rounded-full bg-gradient-to-tr ${
                    cat.ring || 'from-[#EC4899] to-[#F59E0B]'
                  } shadow-sm group-hover:scale-105 transition-transform duration-300`}
                >
                  <div
                    className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-full overflow-hidden p-1 bg-white"
                    style={{ backgroundColor: cat.bg }}
                  >
                    <img
                      src={cat.img}
                      alt={cat.name}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top rounded-full"
                    />
                  </div>
                </div>
                <span className="mt-2.5 text-xs sm:text-sm font-semibold text-[#151311] group-hover:text-[#BE185D] transition-colors">
                  {cat.name}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => onNavigate('c-women')}
              className="px-10 py-2.5 bg-gradient-to-r from-[#BE185D] to-[#9D174D] hover:opacity-95 rounded-md text-xs sm:text-sm font-semibold text-white transition-opacity shadow-sm"
            >
              View All Ladies Categories
            </button>
          </div>
        </div>
      </section>

      {/* 4. Curated Ladies Catalogues (Colorful Multi-Tone Cards + Interactive Tabs) */}
      <section
        id="ladies-catalogues"
        className="bg-gradient-to-b from-[#FFF0F6] via-[#FFFBF2] to-[#FFFFFF] py-12"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#BE185D] font-bold mb-1.5">
                Women&apos;s Fashion · Be Stylish. Be You.
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#151311]">
                Ladies Catalogues &amp; Collections
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Ladies catalogue categories"
              className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
            >
              {homeSections.map((sec) => {
                const selected = sec.id === activeSection?.id;
                return (
                  <button
                    key={sec.id}
                    role="tab"
                    type="button"
                    aria-selected={selected}
                    onClick={() => setActiveCatalogueTab(sec.id)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      selected
                        ? 'bg-[#BE185D] text-white shadow-xs'
                        : 'bg-white border border-[#FBCFE8] text-[#6B6259] hover:text-[#151311]'
                    }`}
                  >
                    {sec.t}
                  </button>
                );
              })}
            </div>
          </div>

          {activeSection && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {activeSection.tiles.map((tile, idx) => {
                const targetHash = tile.sub
                  ? `g-${slugify(tile.n)}`
                  : tile.link
                    ? tile.link.replace(/^#/, '')
                    : `t-${slugify(tile.n)}`;
                const accentThemes = [
                  { bg: 'from-[#FCE7F3] to-[#FFF1F2] border-[#FBCFE8]', btn: 'bg-[#BE185D] hover:bg-[#9D174D]' },
                  { bg: 'from-[#FEF3C7] to-[#FFFBEB] border-[#FDE68A]', btn: 'bg-[#B45309] hover:bg-[#92400E]' },
                  { bg: 'from-[#F3E8FF] to-[#FAF5FF] border-[#E9D5FF]', btn: 'bg-[#7E22CE] hover:bg-[#6B21A8]' },
                  { bg: 'from-[#DCFCE7] to-[#F0FDF4] border-[#BBF7D0]', btn: 'bg-[#047857] hover:bg-[#065F46]' },
                  { bg: 'from-[#FFEDD5] to-[#FFF7ED] border-[#FED7AA]', btn: 'bg-[#B83B22] hover:bg-[#992F1A]' },
                  { bg: 'from-[#E0F2FE] to-[#F0F9FF] border-[#BAE6FD]', btn: 'bg-[#0369A1] hover:bg-[#075985]' },
                  { bg: 'from-[#FAE8FF] to-[#FDF4FF] border-[#F5D0FE]', btn: 'bg-[#A21CAF] hover:bg-[#86198F]' },
                  { bg: 'from-[#CCFBF1] to-[#F0FDFA] border-[#99F6E4]', btn: 'bg-[#0F766E] hover:bg-[#115E59]' },
                ];
                const cardTheme = accentThemes[idx % accentThemes.length];

                return (
                  <button
                    key={tile.n}
                    type="button"
                    onClick={() => onNavigate(targetHash)}
                    className={`group text-left rounded-2xl overflow-hidden border bg-gradient-to-b ${cardTheme.bg} hover:shadow-md transition-all duration-300 flex flex-col`}
                  >
                    <div className="relative aspect-[3/4] w-full overflow-hidden">
                      <img
                        src={tile.img}
                        alt={tile.n}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top group-hover:scale-[1.04] transition-transform duration-500"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between bg-white/90 backdrop-blur-xs">
                      <div>
                        <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#151311]">
                          {tile.n}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#6B6259] line-clamp-1">
                          {tile.subtitle || (tile.sub ? `${tile.sub.length} Silhouettes` : 'Shop Collection')}
                        </p>
                      </div>
                      <span
                        className={`mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full ${cardTheme.btn} text-white text-[11px] font-semibold w-fit transition-colors`}
                      >
                        <span>Shop Now</span>
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 5. Shop By Occasion & Curated By ZAVRA (Editorial Reference Sections) */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-8 py-10 border-t border-[#F2ECE6] space-y-12">
        {/* Shop By Occasion */}
        <div>
          <div className="flex items-end justify-between mb-6">
            <div>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#151311]">
                Shop By Occasion
              </h2>
              <p className="text-xs sm:text-sm text-[#6B6259] mt-1">
                Your celebration, beautifully curated
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('lx')}
              className="text-xs font-semibold uppercase tracking-wider text-[#B83B22] hover:underline"
            >
              Explore All →
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {OCCASION_COLLAGE.map((occ, idx) => (
              <button
                key={occ.title}
                type="button"
                onClick={() => onNavigate(occ.hash)}
                className={`group relative rounded-xl overflow-hidden bg-[#151311] text-left ${
                  idx < 2 ? 'aspect-[4/5] lg:col-span-2 lg:aspect-[16/10]' : 'aspect-[4/5]'
                }`}
              >
                <img
                  src={occ.img}
                  alt={occ.title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#151311]/85 via-transparent to-transparent"
                />
                <span className="absolute bottom-3.5 left-4 right-4 font-serif text-lg sm:text-2xl font-medium text-white">
                  {occ.title}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Curated By ZAVRA */}
        <div>
          <div className="flex items-end justify-between mb-6">
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#151311]">
              Curated By ZAVRA
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('c-women')}
              className="text-xs font-semibold uppercase tracking-wider text-[#B83B22] hover:underline"
            >
              View Edit →
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {CURATED_EDITS.map((edit) => (
              <button
                key={edit.title}
                type="button"
                onClick={() => onNavigate(edit.hash)}
                className="group relative aspect-[3/4] rounded-xl overflow-hidden bg-[#151311] text-center"
              >
                <img
                  src={edit.img}
                  alt={edit.title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#151311]/90 via-[#151311]/20 to-transparent"
                />
                <div className="absolute bottom-4 inset-x-3 text-white">
                  <h3 className="font-serif text-xl sm:text-2xl font-medium leading-tight">
                    {edit.title}
                  </h3>
                  <p className="mt-1 text-[11px] uppercase tracking-[0.2em] font-semibold text-[#FDE68A]">
                    SHOP NOW
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Haute Couture Western Dress Catalogue (₹2 Lakh – ₹5 Lakh Collection + Subcategories) */}
        <div className="rounded-3xl bg-gradient-to-br from-[#FFF1F5] via-[#FFF9EC] to-[#F3E8FF] border border-[#FBCFE8] p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#9D174D] font-bold mb-1">
                Haute Couture · ₹2,00,000 – ₹5,00,000
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#151311]">
                Western Dress Couture Catalogue
              </h2>
              <p className="text-xs sm:text-sm text-[#6B6259] mt-1">
                Parisian &amp; Milanese runway Western evening dresses, silk corset galas &amp; curated subcategories
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('s-women-couture-dresses-2l-5l')}
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#9D174D] to-[#7E22CE] text-white text-xs font-semibold uppercase tracking-wider hover:opacity-95 transition-opacity self-start lg:self-auto whitespace-nowrap shadow-xs"
            >
              Open 2L–5L Couture Page →
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-7">
            {WESTERN_COUTURE_SUBCATEGORIES.map((sub) => (
              <button
                key={sub.hash}
                type="button"
                onClick={() => onNavigate(sub.hash)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#FBCFE8] hover:border-[#9D174D] text-xs font-semibold text-[#151311] hover:text-[#9D174D] transition-colors shadow-2xs"
              >
                <span>{sub.label}</span>
                {sub.badge && (
                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[#FDF2F8] text-[#BE185D]">
                    {sub.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WESTERN_COUTURE_SHOWCASE.map((item) => {
              const linkedProduct = products.find((p) => p.id === item.id);
              return (
                <article
                  key={item.id}
                  className="group rounded-2xl overflow-hidden bg-white border border-[#F3E8FF] shadow-xs hover:shadow-md transition-all flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate(`p-${item.id}`)}
                    className="relative aspect-[3/4] w-full overflow-hidden bg-[#F4EFE6] text-left block"
                  >
                    <img
                      src={item.img}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                  </button>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.18em] font-bold text-[#9D174D]">
                        {item.tag} · Haute Couture
                      </p>
                      <h3 className="font-serif text-lg font-semibold text-[#151311] mt-1 leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#6B6259] mt-0.5">{item.sub}</p>
                    </div>

                    <div className="mt-3 pt-3 border-t border-[#F3E8FF] space-y-2.5">
                      <div className="flex items-baseline gap-2 tabular-nums">
                        <span className="text-base font-bold text-[#151311]">
                          {formatPrice(item.priceInr, currency)}
                        </span>
                        <s className="text-xs text-[#6B6259]">
                          {formatPrice(item.mrpInr, currency)}
                        </s>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => onNavigate(`p-${item.id}`)}
                          className="py-2 px-2.5 rounded-lg border border-[#E5DEC9] bg-[#FAF7F4] hover:border-[#151311] text-[#151311] text-[11px] font-semibold uppercase tracking-wider text-center"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            linkedProduct && onBuyNow
                              ? onBuyNow(linkedProduct)
                              : onNavigate(`p-${item.id}`)
                          }
                          className="py-2 px-2.5 rounded-lg bg-gradient-to-r from-[#059669] to-[#15803D] hover:from-[#047857] hover:to-[#166534] text-white text-[11px] font-semibold uppercase tracking-wider text-center transition-colors"
                        >
                          Buy Now
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Men's Fashion Showcase (Colorful Sky-Cobalt & Indigo Cards — Shirts, T-Shirts, Pants, Watches) */}
      <section className="bg-gradient-to-b from-[#EFF6FF] to-[#FFFFFF] border-t border-[#DBEAFE] py-12">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#1D4ED8] font-bold mb-1">
                Men&apos;s Fashion · Dress Smart. Live Bold.
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#151311]">
                Men&apos;s Catalogue
              </h2>
              <p className="text-xs sm:text-sm text-[#6B6259] mt-1">
                Explore Shirts, T-Shirts, Pants &amp; Jeans, Watches, and Ethnic Tailoring
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('c-men')}
              className="px-5 py-2.5 rounded-full bg-[#1E3A8A] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#1E40AF] transition-colors self-start sm:self-auto whitespace-nowrap"
            >
              Shop All Men&apos;s →
            </button>
          </div>

          {/* Prominent Large Editorial Headers for Men's Kurta & Punjabi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-7">
            {MENS_FEATURED_BANNERS.map((banner) => (
              <button
                key={banner.title}
                type="button"
                onClick={() => onNavigate(banner.hash)}
                className="group relative aspect-[4/3] sm:aspect-[16/11] rounded-2xl overflow-hidden bg-[#151311] text-left shadow-sm border border-[#DBEAFE]"
              >
                <img
                  src={banner.img}
                  alt={banner.title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#151311]/90 via-[#151311]/30 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 flex flex-col justify-end">
                  <p className="text-[11px] uppercase tracking-[0.24em] text-[#FDE68A] font-semibold mb-1.5">
                    {banner.kicker}
                  </p>
                  <h3 className="font-serif text-3xl sm:text-4xl font-medium text-white leading-tight">
                    {banner.title}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-white/85 max-w-md line-clamp-2">
                    {banner.sub}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-white text-[#151311] group-hover:bg-[#B83B22] group-hover:text-white text-xs font-semibold uppercase tracking-[0.16em] rounded-md w-fit transition-colors">
                    <span>{banner.cta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {MENS_SHOWCASE_CARDS.map((card) => (
              <button
                key={card.title}
                type="button"
                onClick={() => onNavigate(card.hash)}
                className={`group rounded-2xl overflow-hidden border border-[#DBEAFE] bg-gradient-to-b ${card.bg} hover:shadow-md transition-all text-center flex flex-col`}
              >
                <div className="aspect-[4/5] w-full overflow-hidden">
                  <img
                    src={card.img}
                    alt={card.title}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between bg-white/80">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#151311]">
                      {card.title}
                    </h3>
                    <p className="text-[11px] text-[#6B6259] mt-0.5">{card.sub}</p>
                  </div>
                  <span
                    className={`mt-2.5 mx-auto inline-flex items-center gap-1 px-3 py-1 rounded-full ${card.btn} text-white text-[11px] font-semibold`}
                  >
                    <span>Shop Now</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Baby & Kids Fashion Showcase (Colorful Sunny Lime & Pastel Rose Cards) */}
      <section className="bg-gradient-to-b from-[#FEFCE8] to-[#FFFFFF] border-t border-[#FEF08A] py-12">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#A16207] font-bold mb-1">
                Baby &amp; Kids · Little Style, Big Happiness
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#151311]">
                Baby &amp; Kids Wear
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('c-kids')}
              className="px-5 py-2.5 rounded-full bg-[#4D7C0F] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#3F6212] transition-colors self-start sm:self-auto whitespace-nowrap"
            >
              View Baby &amp; Kids →
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {BABY_KIDS_SHOWCASE_CARDS.map((card) => (
              <button
                key={card.title}
                type="button"
                onClick={() => onNavigate(card.hash)}
                className={`group rounded-2xl overflow-hidden border border-[#FDE68A] bg-gradient-to-b ${card.bg} hover:shadow-md transition-all text-center flex flex-col`}
              >
                <div className="aspect-[4/5] w-full overflow-hidden">
                  <div className="w-full h-full group-hover:scale-105 transition-transform duration-500">
                    <img
                      src={card.img}
                      alt={card.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${card.imgClass || 'object-top'}`}
                    />
                  </div>
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between bg-white/80">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#151311]">
                      {card.title}
                    </h3>
                    <p className="text-[11px] text-[#6B6259] mt-0.5">{card.sub}</p>
                  </div>
                  <span
                    className={`mt-2.5 mx-auto inline-flex items-center gap-1 px-3 py-1 rounded-full ${card.btn} text-white text-[11px] font-semibold`}
                  >
                    <span>Shop Now</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Kitchen Equipment & Home Decoration Showcase (Colorful Warm Terracotta & Sage) */}
      <section className="bg-gradient-to-b from-[#FFF7ED] to-[#FFFFFF] border-t border-[#FED7AA] py-12">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#B83B22] font-bold mb-1">
                Kitchen &amp; Home · Make Your Home More Beautiful
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#151311]">
                Kitchen Equipment &amp; Home Decoration
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => onNavigate('s-kitchen-viral-gadgets')}
                className="px-5 py-2.5 rounded-full bg-[#BE185D] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#9D174D] transition-colors whitespace-nowrap"
              >
                Viral Kitchen Gadgets →
              </button>
              <button
                type="button"
                onClick={() => onNavigate('c-kitchen')}
                className="px-5 py-2.5 rounded-full bg-[#B83B22] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#992F1A] transition-colors whitespace-nowrap"
              >
                Shop Kitchen &amp; Decor →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {KITCHEN_DECOR_SHOWCASE_CARDS.map((card) => (
              <button
                key={card.title}
                type="button"
                onClick={() => onNavigate(card.hash)}
                className={`group rounded-2xl overflow-hidden border border-[#FDE68A] bg-gradient-to-b ${card.bg} hover:shadow-md transition-all text-left flex flex-col`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <div className="w-full h-full group-hover:scale-105 transition-transform duration-500">
                    <img
                      src={card.img}
                      alt={card.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${card.imgClass || 'object-center'}`}
                    />
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between bg-white/85">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] font-semibold text-[#B83B22]">
                      {card.group}
                    </p>
                    <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#151311] mt-0.5">
                      {card.title}
                    </h3>
                    <p className="text-xs text-[#6B6259] mt-0.5">{card.sub}</p>
                  </div>
                  <span
                    className={`mt-3 inline-flex items-center gap-1 px-3 py-1 rounded-full ${card.btn} text-white text-[11px] font-semibold w-fit`}
                  >
                    <span>Shop Now</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Categories & Live Product List (All 5 Categories Identical to Admin Panel) */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-8 py-12 border-t border-[#E8E1D9]">
        {categories.length > 0 && (
          <div className="mb-10">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.24em] text-[#B83B22] font-semibold mb-1">
                  All Departments
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#151311]">
                  Shop by Category
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('cats')}
                className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B83B22] hover:underline"
              >
                View All Categories →
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              {categories.map((cat) => {
                const count =
                  cat.id === 'wholesale'
                    ? wholesaleProducts.length
                    : products.filter((p) => p.c === cat.id).length;
                const fallbackImg =
                  cat.id === 'men'
                    ? BRAND_IMAGES.menKurtaPunjabi
                    : cat.id === 'kids'
                      ? BRAND_IMAGES.babyToysPlushSolo
                      : cat.id === 'kitchen'
                        ? BRAND_IMAGES.kitchenDecorVasesSolo
                        : cat.id === 'wholesale'
                          ? BRAND_IMAGES.wholesaleStayConnected
                          : '/assets/zavra/look_1_sarees.jpg';
                const img = withBase(
                  cat.img ||
                    products.find((p) => p.c === cat.id)?.imgs?.[0] ||
                    fallbackImg,
                );
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onNavigate(cat.id === 'wholesale' ? 'wholesale' : `c-${cat.id}`)}
                    className="group rounded-xl overflow-hidden border border-[#E8E1D9] bg-[#FAF8F4] hover:border-[#B83B22] text-left transition-all"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#F4EFE6]">
                      <img
                        src={img}
                        alt={cat.n}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="p-3">
                      <p className="font-serif text-base font-semibold text-[#151311] truncate">
                        {cat.n}
                      </p>
                      <p className="text-[11px] text-[#6B6259] tabular-nums mt-0.5">
                        {count} {cat.id === 'wholesale' ? 'Bulk Lots' : 'Products'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#B83B22] font-semibold mb-1">
              Ready to Dispatch
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#151311]">
              Featured Creations
            </h2>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {[
              ['all', 'All Products'],
              ...(categories.length > 0
                ? categories.map((c) => [c.id, c.n] as [string, string])
                : ([
                    ['women', 'Women'],
                    ['men', 'Men'],
                    ['kids', 'Toys'],
                    ['kitchen', 'Kitchen Equipment Decoration'],
                    ['wholesale', 'Wholesale and Bulk Orders'],
                  ] as [string, string][])),
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveProductTab(key)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeProductTab === key
                    ? 'bg-[#151311] text-white'
                    : 'bg-[#FAF7F4] border border-[#E8E1D9] text-[#6B6259] hover:text-[#151311]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {activeProductTab === 'wholesale' ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {wholesaleProducts.slice(0, 8).map((lot) => {
              const img = withBase(
                lot.imgs?.[0] || WHOLESALE_DEF_IMGS[lot.cat] || '/assets/zavra/look_1_sarees.jpg',
              );
              return (
                <button
                  key={lot.id}
                  type="button"
                  onClick={() => onNavigate(`wp-${lot.id}`)}
                  className="group bg-white border border-[#E8E1D9] hover:border-[#B83B22] rounded-xl overflow-hidden text-left transition-all flex flex-col"
                >
                  <div className="aspect-[3/4] bg-[#F4EFE6] overflow-hidden">
                    <img
                      src={img}
                      alt={lot.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-3.5 space-y-1">
                    <p className="text-[10px] uppercase tracking-wider text-[#7E22CE] font-semibold">
                      MOQ {lot.moq} {lot.unit || 'pcs'}
                    </p>
                    <p className="font-serif text-base font-medium text-[#151311] line-clamp-1">
                      {lot.name}
                    </p>
                    <p className="text-sm font-bold text-[#151311] tabular-nums">
                      {formatPrice(lot.price, currency)} / {lot.unit || 'pc'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                currency={currency}
                isWishlisted={wishlist.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                onBuyNow={onBuyNow}
                onOpen={(id) => onNavigate(`p-${id}`)}
              />
            ))}
          </div>
        )}

        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() =>
              onNavigate(
                activeProductTab === 'wholesale'
                  ? 'wholesale'
                  : activeProductTab === 'all'
                    ? 'all'
                    : `c-${activeProductTab}`,
              )
            }
            className="inline-flex items-center gap-2 px-8 py-3 border border-[#151311] rounded-md text-[#151311] hover:bg-[#151311] hover:text-white text-xs font-semibold uppercase tracking-[0.16em] transition-colors"
          >
            <span>Explore Full Department</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('all')}
            className="inline-flex items-center gap-2 px-8 py-3 bg-[#151311] text-white rounded-md hover:bg-[#2A2520] text-xs font-semibold uppercase tracking-[0.16em] transition-colors"
          >
            <span>View Full Product List ({products.length})</span>
          </button>
        </div>
      </section>
    </div>
  );
};
