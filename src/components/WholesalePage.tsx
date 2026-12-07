import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type {
  CurrencyCode,
  Product,
  WholesaleBanner,
  WholesaleProduct,
} from '../types/zavra';
import {
  BIZ,
  IM_MAP,
  WHOLESALE_CATEGORIES,
  WHOLESALE_COUNTRIES,
  WHOLESALE_DEF_IMGS,
  WHOLESALE_HERO_SLIDES,
  WHOLESALE_SECTIONS,
  WHOLESALE_STAY_IMG,
} from '../data/zavraCatalog';
import {
  buildWhatsAppUrl,
  formatPrice,
  mergeWholesaleHeroSlides,
  parseMediaVideoSource,
  withBase,
} from '../utils/zavraLogic';

interface WholesalePageProps {
  mode: 'home' | 'category' | 'product' | 'cart';
  catId?: string;
  productId?: string;
  currency: CurrencyCode;
  wholesaleProducts: WholesaleProduct[];
  wholesaleBanners: WholesaleBanner[];
  wholesaleSubCats: Record<string, string[]>;
  wholesaleCatImages: Record<string, string>;
  retailProducts: Product[];
  wholesaleCart: Record<string, number>;
  onUpdateWholesaleCart: (id: string, qty: number) => void;
  onClearWholesaleCart: () => void;
  onNavigate: (hash: string) => void;
  onToast: (msg: string) => void;
}

export const WholesalePage: React.FC<WholesalePageProps> = ({
  mode,
  catId,
  productId,
  currency,
  wholesaleProducts,
  wholesaleBanners,
  wholesaleSubCats,
  wholesaleCatImages,
  retailProducts,
  wholesaleCart,
  onUpdateWholesaleCart,
  onClearWholesaleCart,
  onNavigate,
  onToast,
}) => {
  const [wsSearch, setWsSearch] = useState('');
  const [slideIndex, setSlideIndex] = useState(0);
  const [selectedSub, setSelectedSub] = useState('');
  const [homeDeptFilter, setHomeDeptFilter] = useState<'all' | 'women' | 'men' | 'kids' | 'kitchen'>('all');
  const [qtyInput, setQtyInput] = useState<number>(1);
  const [wsMediaIdx, setWsMediaIdx] = useState<number>(0);
  const [cartQtyDrafts, setCartQtyDrafts] = useState<Record<string, number>>({});

  useEffect(() => {
    setWsMediaIdx(0);
  }, [productId, mode]);

  const slides = useMemo(
    () => mergeWholesaleHeroSlides(wholesaleBanners, WHOLESALE_HERO_SLIDES, 10),
    [wholesaleBanners],
  );

  useEffect(() => {
    if (mode !== 'home' || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [mode, slides.length, slideIndex]);

  const getWsCatImg = (id: string): string => {
    const remote = wholesaleCatImages[id];
    if (remote && (remote.startsWith('https://') || remote.startsWith('http://'))) {
      return remote;
    }
    if (WHOLESALE_DEF_IMGS[id]) return withBase(WHOLESALE_DEF_IMGS[id]);
    const cat = WHOLESALE_CATEGORIES.find((c) => c.id === id);
    if (cat?.mapTo && IM_MAP[cat.mapTo]) return withBase(IM_MAP[cat.mapTo][0]);
    return withBase('/assets/zavra/look_0_kurtis.jpg');
  };

  const wsCartCount = Object.values(wholesaleCart).reduce((a, b) => a + b, 0);

  const openWhatsApp = (msg: string) => {
    window.open(buildWhatsAppUrl(BIZ.wa, msg), '_blank', 'noopener');
  };

  // Preserved Wholesale Chrome (top bar + header + nav)
  const renderWholesaleChrome = () => (
    <div className="bg-white border-b border-[#eadcf5]">
      <div className="bg-[#5c0a77] text-white px-4 lg:px-10 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <span>🚚 Free Shipping All India for Bulk Order</span>
          <span className="hidden sm:inline border-l border-white/30 pl-5">💎 Best Wholesale Price</span>
          <span className="hidden md:inline border-l border-white/30 pl-5">✅ Trusted Seller</span>
        </div>
        <div className="flex items-center gap-4 text-xs">
          {BIZ.fb && (
            <a href={BIZ.fb} target="_blank" rel="noopener noreferrer" className="hover:underline">
              Facebook
            </a>
          )}
          {BIZ.ig && (
            <a href={BIZ.ig} target="_blank" rel="noopener noreferrer" className="hover:underline">
              Instagram
            </a>
          )}
          <button
            type="button"
            onClick={() => onNavigate('')}
            className="underline hover:text-amber-200"
          >
            Back to Retail Store
          </button>
        </div>
      </div>

      <div className="px-4 lg:px-10 py-3 flex flex-wrap items-center gap-4 bg-white">
        <button
          type="button"
          onClick={() => onNavigate('wholesale')}
          className="text-left mr-2"
        >
          <span className="block font-serif text-3xl font-bold text-[#d6246e] tracking-wider leading-none">
            ZAVRA
          </span>
          <small className="text-xs font-semibold text-[#1b1530]">Bulk &amp; Wholesale Portal</small>
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (mode !== 'home') onNavigate('wholesale');
            window.setTimeout(() => {
              document.getElementById('ws-catalogue')?.scrollIntoView({ behavior: 'smooth' });
            }, 80);
          }}
          className="flex-1 min-w-[200px] max-w-[600px] flex border border-[#eadcf5] rounded-full overflow-hidden"
        >
          <input
            type="search"
            value={wsSearch}
            onChange={(e) => setWsSearch(e.target.value)}
            placeholder="Search wholesale products..."
            aria-label="Search wholesale products"
            className="flex-1 px-4 h-11 text-sm bg-white text-[#1b1530] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search"
            className="px-5 bg-[#5c0a77] text-white text-sm font-semibold"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-3 ml-auto">
          <button
            type="button"
            onClick={() => onNavigate('wcart')}
            className="px-4 h-11 rounded-xl border border-[#eadcf5] font-semibold text-sm text-[#1b1530] hover:bg-[#f6e9fb]"
          >
            Wholesale Cart · <b className="text-[#5c0a77] tabular-nums">{wsCartCount}</b>
          </button>
          <a
            href={buildWhatsAppUrl(BIZ.wa, 'Hi ZAVRA, I want to enquire about wholesale orders.')}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 h-11 rounded-xl bg-[#5c0a77] text-white font-bold text-sm inline-flex items-center hover:bg-[#4a0860]"
          >
            WhatsApp Enquiry
          </a>
        </div>
      </div>

      <nav
        aria-label="Wholesale navigation"
        className="bg-[#690d86] px-4 lg:px-10 flex items-center gap-1 overflow-x-auto no-scrollbar"
      >
        <button
          type="button"
          onClick={() => onNavigate('wholesale')}
          className={`text-white font-semibold text-sm px-4 py-3.5 whitespace-nowrap ${
            mode === 'home' ? 'border-b-3 border-white' : ''
          }`}
        >
          ☰ All Categories
        </button>
        <button
          type="button"
          onClick={() => onNavigate('')}
          className="text-white/90 hover:text-white font-semibold text-sm px-4 py-3.5 whitespace-nowrap"
        >
          ⌂ Store Home
        </button>
        <button
          type="button"
          onClick={() => onNavigate('wc-women')}
          className={`text-white font-semibold text-sm px-4 py-3.5 whitespace-nowrap ${
            catId === 'women' ? 'border-b-3 border-white' : ''
          }`}
        >
          Women
        </button>
        <button
          type="button"
          onClick={() => onNavigate('wc-men')}
          className={`text-white font-semibold text-sm px-4 py-3.5 whitespace-nowrap ${
            catId === 'men' ? 'border-b-3 border-white' : ''
          }`}
        >
          Men
        </button>
        <button
          type="button"
          onClick={() => onNavigate('wc-accessories')}
          className={`text-white font-semibold text-sm px-4 py-3.5 whitespace-nowrap ${
            catId === 'accessories' ? 'border-b-3 border-white' : ''
          }`}
        >
          Accessories
        </button>
        <button
          type="button"
          onClick={() => onNavigate('wc-kids')}
          className={`text-white font-semibold text-sm px-4 py-3.5 whitespace-nowrap ${
            catId === 'kids' ? 'border-b-3 border-white' : ''
          }`}
        >
          Kids
        </button>
        <button
          type="button"
          onClick={() => onNavigate('wc-kitchen')}
          className={`text-white font-semibold text-sm px-4 py-3.5 whitespace-nowrap ${
            catId === 'kitchen' ? 'border-b-3 border-white' : ''
          }`}
        >
          Kitchen &amp; Home
        </button>
      </nav>
    </div>
  );

  // Preserved Wholesale Cart View
  if (mode === 'cart') {
    const entries = Object.entries(wholesaleCart).filter(([, q]) => q > 0);
    return (
      <div className="min-h-screen bg-[#f8f5fc] text-[#1b1530]">
        {renderWholesaleChrome()}
        <div className="max-w-4xl mx-auto p-4 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <button
              type="button"
              onClick={() => onNavigate('wholesale')}
              className="px-3.5 py-2 rounded-xl border border-[#eadcf5] bg-white text-sm font-semibold"
            >
              ← Back to Wholesale
            </button>
            <h1 className="font-sans text-2xl font-extrabold text-[#1b1530]">Wholesale Cart</h1>
          </div>

          {entries.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#eadcf5] p-10 text-center space-y-4">
              <p className="text-[#6E655B]">Your wholesale cart is empty.</p>
              <button
                type="button"
                onClick={() => onNavigate('wholesale')}
                className="px-6 py-3 rounded-xl bg-[#6200EA] text-white font-bold text-sm"
              >
                Browse Wholesale Catalogues
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#eadcf5] p-6 space-y-4">
              {entries.map(([id, qty]) => {
                const wp = wholesaleProducts.find((p) => p.id === id);
                const rp = !wp ? retailProducts.find((p) => p.id === id) : undefined;
                const name = wp?.name || rp?.n || id;
                const price = wp?.price ?? rp?.p ?? 0;
                const unit = wp?.unit || 'piece';
                return (
                  <div
                    key={id}
                    className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#eadcf5]"
                  >
                    <div>
                      <p className="font-bold text-[#1b1530]">{name}</p>
                      <p className="text-xs text-[#6E655B]">
                        {formatPrice(price, currency)} / {unit}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateWholesaleCart(id, Math.max(0, qty - 1))}
                        className="w-9 h-9 rounded-lg border border-[#eadcf5] font-bold"
                      >
                        −
                      </button>
                      <span className="w-10 text-center font-bold tabular-nums">{qty}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateWholesaleCart(id, qty + 1)}
                        className="w-9 h-9 rounded-lg border border-[#eadcf5] font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onClearWholesaleCart}
                  className="text-sm text-rose-600 font-semibold hover:underline"
                >
                  Clear Wholesale Cart
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const lines = entries.map(([id, qty]) => {
                      const wp = wholesaleProducts.find((p) => p.id === id);
                      const rp = !wp ? retailProducts.find((p) => p.id === id) : undefined;
                      const name = wp?.name || rp?.n || id;
                      const price = wp?.price ?? rp?.p ?? 0;
                      return `• ${name} — Qty: ${qty} (${formatPrice(price, currency)})`;
                    });
                    openWhatsApp(
                      `Hi ZAVRA, I want to place a wholesale order:\n${lines.join('\n')}`,
                    );
                  }}
                  className="px-6 py-3 rounded-xl bg-[#25D366] text-white font-bold text-sm"
                >
                  Send Bulk Order on WhatsApp
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Preserved Wholesale Single Product View
  if (mode === 'product' && productId) {
    const wp = wholesaleProducts.find((p) => p.id === productId);
    const rp = !wp ? retailProducts.find((p) => p.id === productId) : undefined;
    if (!wp && !rp) {
      return (
        <div className="min-h-screen bg-[#f8f5fc] text-[#1b1530]">
          {renderWholesaleChrome()}
          <div className="max-w-4xl mx-auto p-8 text-center">
            <p className="text-lg font-semibold mb-4">Wholesale item not found.</p>
            <button
              type="button"
              onClick={() => onNavigate('wholesale')}
              className="px-5 py-2.5 rounded-xl bg-[#6200EA] text-white font-bold text-sm"
            >
              Back to Wholesale
            </button>
          </div>
        </div>
      );
    }

    const name = wp?.name || rp!.n;
    const price = wp?.price ?? rp!.p;
    const unit = wp?.unit || 'piece';
    const moq = wp?.moq || 10;
    const imgs = (
      (wp?.imgs?.length ? wp.imgs : rp?.imgs) || [getWsCatImg(wp?.cat || 'kurti')]
    ).map((u) => withBase(u));
    const videos = (wp?.videos?.length ? wp.videos : rp?.videos) || [];
    const slides: Array<
      | { type: 'image'; src: string }
      | { type: 'video'; src: string; parsed: ReturnType<typeof parseMediaVideoSource> }
    > = [
      ...imgs.map((src) => ({ type: 'image' as const, src })),
      ...videos.map((src) => ({
        type: 'video' as const,
        src,
        parsed: parseMediaVideoSource(src),
      })),
    ];
    const activeSlide = slides[wsMediaIdx % Math.max(1, slides.length)] || slides[0];

    return (
      <div className="min-h-screen bg-[#f8f5fc] text-[#1b1530]">
        {renderWholesaleChrome()}
        <div className="max-w-5xl mx-auto p-4 sm:p-8">
          <button
            type="button"
            onClick={() => onNavigate('wholesale')}
            className="mb-4 px-3.5 py-2 rounded-xl border border-[#eadcf5] bg-white text-sm font-semibold"
          >
            ← Back to Wholesale
          </button>
          <div className="bg-white rounded-2xl border border-[#eadcf5] p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <div className="aspect-[4/5] rounded-xl overflow-hidden bg-[#f6f1e6] relative">
                {activeSlide?.type === 'video' ? (
                  activeSlide.parsed.embedUrl ? (
                    <iframe
                      src={activeSlide.parsed.embedUrl}
                      title={`${name} video`}
                      allowFullScreen
                      className="w-full h-full border-0 bg-black"
                    />
                  ) : (
                    <video
                      src={withBase(activeSlide.parsed.url)}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-contain bg-black"
                    />
                  )
                ) : (
                  <img
                    src={activeSlide?.src || imgs[0]}
                    alt={name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
                {slides.length > 1 && (
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/75 text-white text-[11px] font-bold">
                    {(wsMediaIdx % slides.length) + 1} / {slides.length}
                  </span>
                )}
              </div>
              {slides.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {slides.map((s, idx) => (
                    <button
                      key={`${s.src}-${idx}`}
                      type="button"
                      onClick={() => setWsMediaIdx(idx)}
                      className={`w-16 h-20 rounded-lg overflow-hidden border-2 shrink-0 ${
                        idx === wsMediaIdx % slides.length
                          ? 'border-[#6200EA]'
                          : 'border-[#eadcf5]'
                      }`}
                    >
                      {s.type === 'image' ? (
                        <img src={s.src} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-[#1b1530] text-white text-[10px] font-bold flex items-center justify-center">
                          ▶ Video
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-4">
              <h1 className="font-sans text-2xl sm:text-3xl font-extrabold text-[#1b1530]">
                {name}
              </h1>
              <div className="text-2xl font-extrabold text-[#6200EA] tabular-nums">
                {formatPrice(price, currency)}{' '}
                <span className="text-sm font-normal text-[#6E655B]">/ {unit}</span>
              </div>
              <p className="text-sm font-semibold text-emerald-700">
                Minimum Order Quantity (MOQ): {moq} {unit}s
              </p>
              {wp?.desc && <p className="text-sm text-[#4a4160] leading-relaxed">{wp.desc}</p>}
              <div className="space-y-1 text-sm border-t border-[#eadcf5] pt-3">
                {wp?.fabric && (
                  <p>
                    <b>Fabric:</b> {wp.fabric}
                  </p>
                )}
                {wp?.sizes && (
                  <p>
                    <b>Sizes:</b> {wp.sizes}
                  </p>
                )}
                {wp?.colors && (
                  <p>
                    <b>Colours:</b> {wp.colors}
                  </p>
                )}
                {wp?.lead && (
                  <p>
                    <b>Dispatch Lead Time:</b> {wp.lead}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 pt-2">
                <label className="text-sm font-semibold">
                  Order Qty:
                  <input
                    type="number"
                    min={moq}
                    value={Math.max(moq, qtyInput)}
                    onChange={(e) => setQtyInput(Math.max(1, Number(e.target.value) || moq))}
                    className="ml-2 w-24 h-10 border border-[#eadcf5] rounded-lg px-3 font-bold tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const q = Math.max(moq, qtyInput);
                    onUpdateWholesaleCart(productId, (wholesaleCart[productId] || 0) + q);
                    onToast(`Added ${q} ${unit}s to Wholesale Cart`);
                  }}
                  className="h-12 rounded-xl bg-[#6200EA] text-white font-bold text-sm"
                >
                  Add to Wholesale Cart
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const q = Math.max(moq, qtyInput);
                    openWhatsApp(
                      `Hi ZAVRA, I want to place a wholesale order:\n${name}\nPrice: ${formatPrice(price, currency)} / ${unit}\nQuantity: ${q}`,
                    );
                  }}
                  className="h-12 rounded-xl bg-[#25D366] text-white font-bold text-sm"
                >
                  Order on WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Preserved Wholesale Category View (#wc-*)
  if (mode === 'category' && catId) {
    const groupSection = WHOLESALE_SECTIONS.find((s) => s.id === catId);
    const singleCat = WHOLESALE_CATEGORIES.find((c) => c.id === catId);
    const title = groupSection?.label || singleCat?.displayName || singleCat?.name || 'Wholesale';

    const catIdsToMatch = groupSection ? groupSection.catIds : [catId];
    const matchingWs = wholesaleProducts.filter(
      (p) =>
        catIdsToMatch.includes(p.cat) && (!selectedSub || p.sub === selectedSub),
    );
    const subChips = !groupSection ? wholesaleSubCats[catId] || [] : [];

    // Also include matching retail items as bulk-eligible reference items when Firestore wholesale products are empty
    const mappedRetail = retailProducts.filter((rp) =>
      catIdsToMatch.some((cid) => {
        const wc = WHOLESALE_CATEGORIES.find((x) => x.id === cid);
        if (!wc) return false;
        if (wc.mapTo) {
          const [g, s] = wc.mapTo.split('|');
          return rp.c === g && rp.s === s;
        }
        return rp.c === cid;
      }),
    );

    return (
      <div className="min-h-screen bg-[#f8f5fc] text-[#1b1530]">
        {renderWholesaleChrome()}
        <div className="max-w-7xl mx-auto p-4 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('wholesale')}
                className="px-3.5 py-2 rounded-xl border border-[#eadcf5] bg-white text-sm font-semibold"
              >
                ← Wholesale Home
              </button>
              <h1 className="font-sans text-2xl sm:text-3xl font-extrabold text-[#1b1530]">
                {title} — Bulk &amp; Wholesale
              </h1>
            </div>
            <button
              type="button"
              onClick={() =>
                openWhatsApp(`Hi ZAVRA, I want bulk rates and catalogue for ${title}.`)
              }
              className="px-5 py-2.5 rounded-xl bg-[#25D366] text-white font-bold text-sm"
            >
              Get Wholesale Quote on WhatsApp
            </button>
          </div>

          {groupSection && (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 mb-8">
              {groupSection.catIds.map((cid) => {
                const c = WHOLESALE_CATEGORIES.find((x) => x.id === cid);
                if (!c) return null;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => {
                      setSelectedSub('');
                      onNavigate(`wc-${cid}`);
                    }}
                    className="bg-white border border-[#eadcf5] rounded-xl overflow-hidden text-center hover:border-[#6a0d8a]"
                  >
                    <img
                      src={getWsCatImg(cid)}
                      alt={c.displayName || c.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full aspect-[3/4] object-cover object-top"
                    />
                    <span className="block p-2 text-xs font-bold text-[#1b1530]">
                      {c.displayName || c.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {subChips.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              <button
                type="button"
                onClick={() => setSelectedSub('')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold border ${
                  !selectedSub
                    ? 'bg-[#6a0d8a] text-white border-[#6a0d8a]'
                    : 'bg-white text-[#4b0a66] border-[#6a0d8a]'
                }`}
              >
                All
              </button>
              {subChips.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSelectedSub(sub)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold border ${
                    selectedSub === sub
                      ? 'bg-[#6a0d8a] text-white border-[#6a0d8a]'
                      : 'bg-white text-[#4b0a66] border-[#6a0d8a]'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}

          {matchingWs.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {matchingWs.map((p) => {
                const qtyVal = cartQtyDrafts[p.id] ?? p.moq ?? 10;
                return (
                  <div
                    key={p.id}
                    className="bg-white border border-[#eadcf5] rounded-2xl overflow-hidden flex flex-col justify-between p-3 gap-2.5 shadow-2xs hover:shadow-md transition-shadow"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(`wp-${p.id}`)}
                      className="text-left group"
                    >
                      <div className="aspect-[3/4] rounded-xl overflow-hidden bg-[#f6f1e6] mb-2">
                        <img
                          src={p.imgs?.[0] || getWsCatImg(p.cat)}
                          alt={p.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <b className="block text-sm font-bold text-[#1b1530] leading-snug line-clamp-2">
                        {p.name}
                      </b>
                      <div className="text-base font-extrabold text-[#6200EA] tabular-nums mt-1">
                        {formatPrice(p.price, currency)}
                        {p.unit ? ` / ${p.unit}` : ''}
                      </div>
                      <small className="text-xs text-[#6E655B]">
                        MOQ: {p.moq} {p.unit || 'pcs'} · {p.fabric || 'Atelier Quality'}
                      </small>
                    </button>
                    <div className="pt-2 border-t border-[#eadcf5] space-y-2">
                      <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#4b3a66]">
                        <span>Order Qty</span>
                        <input
                          type="number"
                          min={p.moq || 1}
                          value={qtyVal}
                          onChange={(e) =>
                            setCartQtyDrafts((prev) => ({
                              ...prev,
                              [p.id]: Math.max(1, Number(e.target.value) || 1),
                            }))
                          }
                          aria-label={`Quantity for ${p.name}`}
                          className="w-20 h-9 border border-[#eadcf5] rounded-lg px-2 text-center text-xs font-bold tabular-nums bg-white text-[#1b1530]"
                        />
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateWholesaleCart(p.id, (wholesaleCart[p.id] || 0) + qtyVal);
                            onToast(`Added ${qtyVal} ${p.unit || 'pcs'} to Wholesale Cart`);
                          }}
                          className="w-full h-9 px-2.5 rounded-lg bg-[#5c0a77] hover:bg-[#4a0860] text-white text-xs font-bold whitespace-nowrap"
                        >
                          Add to Cart
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openWhatsApp(
                              `Hi ZAVRA, I want to place a wholesale order:\n${p.name}\nPrice: ${formatPrice(p.price, currency)}\nQuantity: ${qtyVal}`,
                            )
                          }
                          className="w-full h-9 px-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold whitespace-nowrap"
                        >
                          WhatsApp Order
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div>
              <p className="text-sm text-[#6E655B] mb-4">
                Bulk inquiries are open for all {title} styles. Select an item below or message us for factory wholesale pricing:
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {mappedRetail.map((rp) => (
                  <div
                    key={rp.id}
                    className="bg-white border border-[#eadcf5] rounded-2xl overflow-hidden flex flex-col justify-between p-3 gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(`wp-${rp.id}`)}
                      className="text-left"
                    >
                      <img
                        src={rp.imgs?.[0] || getWsCatImg(catId)}
                        alt={rp.n}
                        loading="lazy"
                        decoding="async"
                        className="w-full aspect-[4/5] object-cover rounded-xl mb-2"
                      />
                      <b className="block text-sm font-bold text-[#1b1530]">{rp.n}</b>
                      <div className="text-xs text-[#6E655B]">Retail MRP: {formatPrice(rp.m, currency)}</div>
                      <div className="text-sm font-bold text-[#6200EA]">Bulk Rate on Enquiry</div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openWhatsApp(
                          `Hi ZAVRA, please share wholesale bulk rate and MOQ for: ${rp.n} (SKU ${rp.sku})`,
                        )
                      }
                      className="w-full h-10 rounded-xl bg-[#25D366] text-white text-xs font-bold"
                    >
                      Enquire Bulk Rate
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const activeSlide = slides[slideIndex % slides.length] || slides[0];

  const handleSlideNavigate = (link: string) => {
    const clean = (link || '').replace(/^#/, '').trim();
    if (!clean) {
      document.getElementById('ws-catalogue')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (clean === 'ws-catalogue' || clean === 'wscats') {
      document.getElementById(clean)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (clean.startsWith('http')) {
      window.open(clean, '_blank', 'noopener');
      return;
    }
    onNavigate(clean);
  };

  return (
    <div className="min-h-screen bg-[#f8f5fc] text-[#1b1530]">
      {renderWholesaleChrome()}

      <div className="max-w-[1640px] mx-auto px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-5">
        {/* Left Sidebar: Our Categories (preserved) */}
        <aside className="hidden lg:block bg-white rounded-2xl shadow-xs border border-[#eadcf5] overflow-hidden self-start">
          <div className="bg-[#6a0d8a] text-white font-bold text-lg px-4 py-3.5">
            ▦ Our Categories
          </div>
          {WHOLESALE_SECTIONS.map((sec) => (
            <div key={sec.id}>
              <div className="px-3.5 py-2 text-[11px] font-extrabold tracking-wider uppercase text-[#d6006f] bg-[#fff4fa] border-b border-[#eadcf5]">
                {sec.label}
              </div>
              {sec.catIds.map((cid) => {
                const c = WHOLESALE_CATEGORIES.find((x) => x.id === cid);
                if (!c) return null;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => onNavigate(`wc-${cid}`)}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 border-b border-[#eadcf5] text-left text-sm text-[#1b1530] hover:bg-[#f6e9fb]"
                  >
                    <img
                      src={getWsCatImg(cid)}
                      alt={c.name}
                      loading="lazy"
                      decoding="async"
                      className="w-8 h-8 rounded-full object-cover object-top shrink-0"
                    />
                    <span className="flex-1 truncate">{c.name}</span>
                    <span className="text-[#7a7396]">›</span>
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        {/* Main Wholesale Content */}
        <div className="space-y-5 min-w-0">
          {/* Tall Full-HD 10-Slide Wholesale Banner (Clean Unobstructed Photo + Buy Now & 10-Tab Switcher Below) */}
          <section
            aria-label="Wholesale featured banners"
            className="rounded-2xl overflow-hidden border border-[#eadcf5] bg-white shadow-md"
          >
            <div
              role="button"
              tabIndex={0}
              onClick={() => handleSlideNavigate(activeSlide?.link || '#ws-catalogue')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleSlideNavigate(activeSlide?.link || '#ws-catalogue');
                }
              }}
              aria-label={`Explore ${activeSlide?.title || 'Wholesale Bulk Catalogue'}`}
              className="relative w-full h-[420px] sm:h-[540px] lg:h-[600px] bg-[#1b1530] cursor-pointer overflow-hidden"
            >
              {activeSlide?.img ? (
                <img
                  src={activeSlide.img}
                  alt={activeSlide.title}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top transition-transform duration-700 hover:scale-[1.01]"
                />
              ) : (
                <div className="w-full h-full bg-[#3a1c5a]" />
              )}
            </div>

            <div className="bg-gradient-to-r from-[#f8f0fc] via-[#fffdf8] to-[#f2ebff] px-4 sm:px-7 py-5 border-t border-[#eadcf5] space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-[11px] sm:text-xs tracking-[0.2em] uppercase text-[#6a0d8a] font-extrabold">
                    {activeSlide?.sub || '01 / 10 · BULK B2B CATALOGUE'}
                  </p>
                  <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-[#1b1530] leading-tight">
                    {activeSlide?.title || 'ZAVRA Wholesale Bulk Lots'}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {slides.length > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Previous wholesale slide"
                        onClick={() =>
                          setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length)
                        }
                        className="w-9 h-9 rounded-full border border-[#dcc8ef] bg-white hover:border-[#6a0d8a] text-[#1b1530] flex items-center justify-center"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next wholesale slide"
                        onClick={() => setSlideIndex((prev) => (prev + 1) % slides.length)}
                        className="w-9 h-9 rounded-full border border-[#dcc8ef] bg-white hover:border-[#6a0d8a] text-[#1b1530] flex items-center justify-center"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleSlideNavigate(activeSlide?.link || '#ws-catalogue')}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#059669] to-[#15803D] hover:from-[#047857] hover:to-[#166534] text-white text-xs sm:text-[13px] font-bold uppercase tracking-[0.14em] whitespace-nowrap shadow-sm flex-1 sm:flex-initial transition-colors"
                  >
                    <span>{activeSlide?.cta || 'Buy Now'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {slides.length > 1 && (
                <div className="pt-3 border-t border-[#eadcf5] space-y-2.5">
                  <div
                    role="tablist"
                    aria-label="Wholesale catalogue banners"
                    className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
                  >
                    {slides.map((s, idx) => {
                      const active = idx === slideIndex % slides.length;
                      return (
                        <button
                          key={s.id || `${s.title}-${idx}`}
                          role="tab"
                          aria-selected={active}
                          type="button"
                          onClick={() => setSlideIndex(idx)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 border ${
                            active
                              ? 'bg-gradient-to-r from-[#6a0d8a] to-[#d6246e] text-white border-transparent shadow-xs'
                              : 'bg-white border-[#eadcf5] text-[#4b3a66] hover:border-[#6a0d8a] hover:text-[#1b1530]'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')} · {s.title}
                        </button>
                      );
                    })}
                  </div>

                  <div
                    className="flex items-center justify-center gap-1.5"
                    aria-label="Wholesale slide indicators"
                  >
                    {slides.map((s, idx) => (
                      <button
                        key={`ws-dot-${s.id || idx}`}
                        type="button"
                        aria-label={`Show wholesale banner ${idx + 1}: ${s.title}`}
                        onClick={() => setSlideIndex(idx)}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === slideIndex % slides.length
                            ? 'w-7 bg-[#6a0d8a]'
                            : 'w-2 bg-[#d8c4eb] hover:bg-[#6a0d8a]/50'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Quick Category Pills */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
            {WHOLESALE_CATEGORIES.slice(0, 16).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onNavigate(`wc-${c.id}`)}
                className="shrink-0 border-[1.5px] border-[#6a0d8a] text-[#4b0a66] bg-white rounded-full px-3.5 py-2 text-xs sm:text-sm font-semibold hover:bg-[#f6e9fb]"
              >
                {c.name}
              </button>
            ))}
          </div>

          {/* 5 Feature Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 bg-[#f5e9fb] rounded-2xl p-3 text-center gap-2">
            {[
              ['🏷️', 'Wholesale Price'],
              ['🚚', 'Fast Delivery'],
              ['🛡️', 'Secure Payment'],
              ['🎧', '24/7 Support'],
              ['↩️', 'Easy Return'],
            ].map(([ico, lbl]) => (
              <div key={lbl} className="flex flex-col items-center gap-1 text-xs font-bold text-[#3a1c5a]">
                <span className="text-xl">{ico}</span>
                <span>{lbl}</span>
              </div>
            ))}
          </div>

          {/* Grouped Categories + Follow Us Column */}
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_220px] gap-4">
            <div id="wscats" className="space-y-6">
              {WHOLESALE_SECTIONS.map((sec) => (
                <div key={sec.id}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="bg-[#6a0d8a] text-white rounded-xl px-3.5 py-2 text-sm sm:text-base font-bold">
                      ★ {sec.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate(`wc-${sec.id}`)}
                      className="text-sm font-bold text-[#3b2bd6] hover:underline"
                    >
                      View All →
                    </button>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-2.5">
                    {sec.catIds.map((cid) => {
                      const c = WHOLESALE_CATEGORIES.find((x) => x.id === cid);
                      if (!c) return null;
                      return (
                        <button
                          key={cid}
                          type="button"
                          onClick={() => onNavigate(`wc-${cid}`)}
                          className="flex flex-col rounded-xl overflow-hidden bg-[#f6e9fb] text-[#1b1530] hover:shadow-md transition-shadow"
                        >
                          <img
                            src={getWsCatImg(cid)}
                            alt={c.displayName || c.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full aspect-[3/4] object-cover object-top"
                          />
                          <span className="text-xs font-semibold p-2 min-h-[40px] flex items-center justify-center text-center leading-tight">
                            {c.displayName || c.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <div className="bg-[#6a0d8a] text-white rounded-2xl p-3 text-center">
                <b className="block mb-2 text-sm">Follow Us</b>
                <div className="flex justify-center gap-2">
                  <a
                    href={buildWhatsAppUrl(BIZ.wa, 'Hi ZAVRA Wholesale Desk')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-9 h-9 rounded-full bg-white text-[#6a0d8a] grid place-items-center font-bold text-sm"
                    aria-label="WhatsApp"
                  >
                    💬
                  </a>
                  <button
                    type="button"
                    onClick={() => onToast('Follow ZAVRA @www.zavra.in')}
                    className="w-9 h-9 rounded-full bg-white text-[#6a0d8a] grid place-items-center font-bold text-xs"
                  >
                    IG
                  </button>
                  <button
                    type="button"
                    onClick={() => onToast('Follow ZAVRA @www.zavra.in')}
                    className="w-9 h-9 rounded-full bg-white text-[#6a0d8a] grid place-items-center font-bold text-xs"
                  >
                    f
                  </button>
                </div>
              </div>

              <a
                href={buildWhatsAppUrl(BIZ.wa, 'Hi ZAVRA, I want to place a bulk order.')}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block rounded-2xl overflow-hidden border border-[#eadcf5] bg-gradient-to-br from-[#ede3fb] to-[#fcebf6] shadow-xs hover:shadow-md transition-shadow aspect-[4/3]"
              >
                <img
                  src={WHOLESALE_STAY_IMG}
                  alt="Stay Connected with ZAVRA — Follow Now"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-right-top group-hover:scale-[1.03] transition-transform duration-500"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-[#f3eafc]/95 via-[#f3eafc]/55 to-transparent"
                />
                <div className="absolute inset-y-0 left-0 w-[60%] p-4 sm:p-5 xl:p-3 flex flex-col justify-center items-start gap-3 xl:gap-2">
                  <p className="font-sans text-[22px] sm:text-[28px] xl:text-[15px] font-extrabold text-[#1b1530] leading-[1.12] tracking-tight">
                    Stay Connected
                    <span className="block mt-0.5">
                      with <span className="text-[#5c0a77] tracking-wide">ZAVRA</span>
                    </span>
                  </p>
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 xl:px-3 xl:py-1.5 rounded-full bg-gradient-to-r from-[#5c0a77] to-[#7e22ce] text-white text-xs sm:text-sm xl:text-[11px] font-bold shadow-sm whitespace-nowrap">
                    <span>Follow Now</span>
                    <ArrowRight className="w-3.5 h-3.5 xl:w-3 xl:h-3" />
                  </span>
                </div>
              </a>
            </div>
          </div>

          {/* All Wholesale Demo & Ready-to-Ship Bulk Lots Catalogue */}
          <section id="ws-catalogue" className="bg-white border border-[#eadcf5] rounded-2xl p-4 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="font-sans text-xl sm:text-2xl font-extrabold text-[#1b1530]">
                  Bulk Wholesale Products Catalogue
                </h2>
                <p className="text-xs sm:text-sm text-[#6E655B]">
                  Category-matched factory bulk lots across Ladies, Men&apos;s, Kids &amp; Baby, and Kitchen &amp; Home
                </p>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {(
                  [
                    ['all', 'All Categories'],
                    ['women', 'Ladies Wear'],
                    ['men', "Men's Wear"],
                    ['kids', 'Kids & Baby'],
                    ['kitchen', 'Kitchen & Home'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setHomeDeptFilter(key)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors ${
                      homeDeptFilter === key
                        ? 'bg-[#6a0d8a] text-white border-[#6a0d8a]'
                        : 'bg-[#f8f5fc] text-[#4b0a66] border-[#eadcf5] hover:border-[#6a0d8a]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const q = wsSearch.trim().toLowerCase();
              const visibleLots = wholesaleProducts.filter((p) => {
                if (homeDeptFilter !== 'all') {
                  const catObj = WHOLESALE_CATEGORIES.find((c) => c.id === p.cat);
                  const grp = catObj?.group === 'accessories' ? 'men' : catObj?.group;
                  if (grp !== homeDeptFilter) return false;
                }
                if (q) {
                  const hay = `${p.name} ${p.cat} ${p.sub || ''} ${p.fabric || ''}`.toLowerCase();
                  if (!hay.includes(q)) return false;
                }
                return true;
              });
              return (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {visibleLots.map((p) => {
                    const qtyVal = cartQtyDrafts[p.id] ?? p.moq ?? 10;
                    const catObj = WHOLESALE_CATEGORIES.find((c) => c.id === p.cat);
                    return (
                      <article
                        key={p.id}
                        className="bg-[#fcfafe] border border-[#eadcf5] hover:border-[#6a0d8a] rounded-2xl overflow-hidden flex flex-col justify-between p-3 gap-2.5 transition-all shadow-2xs hover:shadow-md"
                      >
                        <button
                          type="button"
                          onClick={() => onNavigate(`wp-${p.id}`)}
                          className="text-left group"
                        >
                          <div className="aspect-[3/4] rounded-xl overflow-hidden bg-[#f6f1e6] mb-2">
                            <img
                              src={p.imgs?.[0] || getWsCatImg(p.cat)}
                              alt={p.name}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                            />
                          </div>
                          <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#d6006f] mb-0.5">
                            {catObj?.displayName || catObj?.name || p.sub || p.cat}
                          </span>
                          <b className="block text-sm font-bold text-[#1b1530] leading-snug line-clamp-2">
                            {p.name}
                          </b>
                          <div className="text-base font-extrabold text-[#6200EA] tabular-nums mt-1">
                            {formatPrice(p.price, currency)}
                            <span className="text-xs font-normal text-[#6E655B]">
                              {p.unit ? ` / ${p.unit}` : ''}
                            </span>
                          </div>
                          <small className="text-xs text-[#6E655B]">
                            MOQ: {p.moq} {p.unit || 'pcs'}
                          </small>
                        </button>

                        <div className="pt-2 border-t border-[#eadcf5] space-y-2">
                          <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#4b3a66]">
                            <span>Order Qty</span>
                            <input
                              type="number"
                              min={p.moq || 1}
                              value={qtyVal}
                              onChange={(e) =>
                                setCartQtyDrafts((prev) => ({
                                  ...prev,
                                  [p.id]: Math.max(1, Number(e.target.value) || 1),
                                }))
                              }
                              aria-label={`Quantity for ${p.name}`}
                              className="w-20 h-9 border border-[#eadcf5] rounded-lg px-2 text-center text-xs font-bold tabular-nums bg-white text-[#1b1530]"
                            />
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateWholesaleCart(p.id, (wholesaleCart[p.id] || 0) + qtyVal);
                                onToast(`Added ${qtyVal} ${p.unit || 'pcs'} to Wholesale Cart`);
                              }}
                              className="w-full h-9 px-2.5 rounded-lg bg-[#5c0a77] hover:bg-[#4a0860] text-white text-xs font-bold whitespace-nowrap"
                            >
                              Add to Cart
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openWhatsApp(
                                  `Hi ZAVRA, I want to place a wholesale order:\n${p.name}\nPrice: ${formatPrice(p.price, currency)}\nQuantity: ${qtyVal}`,
                                )
                              }
                              className="w-full h-9 px-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold whitespace-nowrap"
                            >
                              WhatsApp Order
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              );
            })()}
          </section>

          {/* International Delivery Box (preserved) */}
          <div
            id="wsintl"
            className="border border-[#eadcf5] rounded-2xl p-5 bg-gradient-to-r from-[#f4ecff] to-[#eaf1ff] space-y-3"
          >
            <span className="inline-block bg-[#6a0d8a] text-white rounded-xl px-3.5 py-2 text-sm font-bold">
              🌍 International Delivery
            </span>
            <p className="text-sm text-[#1b1530]">
              We deliver bulk orders outside India too. Tap your country to get a quote on WhatsApp.
            </p>
            <div className="flex flex-wrap gap-2">
              {WHOLESALE_COUNTRIES.map(([flag, country]) => (
                <button
                  key={country}
                  type="button"
                  onClick={() =>
                    openWhatsApp(
                      `Hi ZAVRA, I want a bulk order delivered to ${country}. Please share the delivery details and rates.`,
                    )
                  }
                  className="bg-white border-[1.5px] border-[#6a0d8a] text-[#4b0a66] rounded-full px-4 py-2 text-xs sm:text-sm font-semibold hover:bg-[#f6e9fb]"
                >
                  {flag} {country}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#4b3a66]">
              Delivery time and shipping charges depend on the country and parcel weight. Message us before paying.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
