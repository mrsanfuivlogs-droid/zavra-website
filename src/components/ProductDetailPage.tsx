import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Film,
  Heart,
  MessageCircle,
  Play,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import type { CurrencyCode, Product, SiteConfig } from '../types/zavra';
import { BIZ, CHEX, IM_MAP } from '../data/zavraCatalog';
import {
  buildWhatsAppUrl,
  discountPercent,
  formatPrice,
  parseMediaVideoSource,
  withBase,
} from '../utils/zavraLogic';
import {
  COOKIE_CONSENT_EVENT,
  getTrackingConsent,
  restoreDefaultOpenGraphTags,
  setProductOpenGraphTags,
  trackMetaConversionEvent,
} from '../utils/metaTracking';
import { ProductCard } from './ProductCard';

interface ProductDetailPageProps {
  productId: string;
  products: Product[];
  currency: CurrencyCode;
  wishlist: string[];
  siteConfig?: SiteConfig;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, size: string, color: string, qty: number, goCheckout?: boolean) => void;
  onNavigate: (hash: string) => void;
  onBack: () => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  productId,
  products,
  currency,
  wishlist,
  siteConfig,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
  onBack,
}) => {
  const product = products.find((p) => p.id === productId);

  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [qty, setQty] = useState(1);
  const [imgIdx, setImgIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'desc' | 'size' | 'ship' | 'rev'>('desc');

  useEffect(() => {
    if (!product) return;
    setSelectedSize(product.sz[0] || 'Standard');
    setSelectedColor(product.cl[0] || 'Standard');
    setQty(1);
    setImgIdx(0);
  }, [productId, product]);

  useEffect(() => {
    if (!product) return;
    const rawImg =
      product.imgs?.[0] || IM_MAP[`${product.c}|${product.s}`]?.[0] || '/assets/zavra/look_1_sarees.jpg';
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.zavra.in';
    const absImage = rawImg.startsWith('http') ? rawImg : `${origin}${rawImg.startsWith('/') ? '' : '/'}${rawImg}`;
    setProductOpenGraphTags({
      title: product.n,
      description:
        product.desc || `${product.n} — Handcrafted luxury ${product.s || product.c} from ZAVRA.`,
      image: absImage,
      url: `${origin}/?product=${encodeURIComponent(product.id)}#p-${encodeURIComponent(product.id)}`,
      priceInr: product.p,
      availability: (product.st ?? 0) > 0 ? 'in stock' : 'out of stock',
    });

    const fireViewContent = () => {
      if (getTrackingConsent() !== 'accepted') return;
      void trackMetaConversionEvent({
        eventName: 'ViewContent',
        dedupeKey: `vc_${product.id}`,
        pixelId: siteConfig?.metaPixelId,
        pixelEnabled: siteConfig?.metaPixelEnabled,
        capiEnabled: siteConfig?.metaCapiEnabled,
        testEventCode: siteConfig?.metaTestEventCode,
        valueInr: product.p,
        contentIds: [product.id],
        contentType: 'product',
        contentName: product.n,
      });
    };
    fireViewContent();
    window.addEventListener(COOKIE_CONSENT_EVENT, fireViewContent);
    return () => {
      window.removeEventListener(COOKIE_CONSENT_EVENT, fireViewContent);
      restoreDefaultOpenGraphTags();
    };
  }, [
    product,
    siteConfig?.metaPixelId,
    siteConfig?.metaPixelEnabled,
    siteConfig?.metaCapiEnabled,
    siteConfig?.metaTestEventCode,
  ]);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="font-serif text-2xl text-[#151311]">This creation is no longer available.</p>
        <button
          type="button"
          onClick={() => onNavigate('')}
          className="px-6 py-3 bg-[#151311] text-[#FAF8F4] text-xs uppercase tracking-[0.16em]"
        >
          Return to Maison ZAVRA
        </button>
      </div>
    );
  }

  const baseImgs = (
    product.imgs && product.imgs.length > 0
      ? product.imgs
      : [IM_MAP[`${product.c}|${product.s}`]?.[0] || '/assets/zavra/look_1_sarees.jpg']
  ).map((u) => withBase(u));
  const colorImgs = (
    selectedColor && product.cv?.[selectedColor]?.length
      ? product.cv[selectedColor]
      : baseImgs
  ).map((u) => withBase(u));
  const videoUrls = (product.videos || []).map((v) => v.trim()).filter(Boolean);
  const gallerySlides: Array<
    | { type: 'image'; src: string; key: string }
    | {
        type: 'video';
        src: string;
        parsed: ReturnType<typeof parseMediaVideoSource>;
        key: string;
      }
  > = [
    ...colorImgs.map((src, idx) => ({ type: 'image' as const, src, key: `img-${idx}-${src.slice(-20)}` })),
    ...videoUrls.map((src, idx) => ({
      type: 'video' as const,
      src,
      parsed: parseMediaVideoSource(src),
      key: `vid-${idx}-${src.slice(-20)}`,
    })),
  ];
  const safeIdx = imgIdx % Math.max(1, gallerySlides.length);
  const activeSlide = gallerySlides[safeIdx] || gallerySlides[0];
  const activeImg = activeSlide?.type === 'image' ? activeSlide.src : colorImgs[0] || baseImgs[0];
  const off = discountPercent(product);
  const isWl = wishlist.includes(product.id);
  const similar = products
    .filter((p) => p.id !== product.id && p.c === product.c)
    .slice(0, 4);

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-[#6E655B]">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 hover:text-[#151311]">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <span aria-hidden="true">/</span>
        <button type="button" onClick={() => onNavigate(`c-${product.c}`)} className="hover:text-[#151311] capitalize">
          {product.c}
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#151311] font-medium truncate">{product.n}</span>
      </nav>

      {/* Main Split: Sticky Gallery Left, Purchase Module Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Gallery */}
        <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-3 lg:sticky lg:top-24">
          {gallerySlides.length > 1 && (
            <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto sm:max-h-[560px] sm:w-20 shrink-0 no-scrollbar">
              {gallerySlides.map((slide, i) => {
                const isSelected = i === safeIdx;
                return (
                  <button
                    key={slide.key}
                    type="button"
                    aria-label={
                      slide.type === 'video'
                        ? `Play product video ${i - colorImgs.length + 1}`
                        : `View photo ${i + 1}`
                    }
                    onClick={() => setImgIdx(i)}
                    className={`relative w-16 sm:w-full aspect-[3/4] border bg-[#F4EFE6] overflow-hidden shrink-0 ${
                      isSelected
                        ? 'border-[#151311] ring-1 ring-[#151311]'
                        : 'border-[#E5DEC9]'
                    }`}
                  >
                    {slide.type === 'image' ? (
                      <img src={slide.src} alt="" className="w-full h-full object-cover object-top" />
                    ) : (
                      <div className="w-full h-full bg-[#151311] text-[#FAF8F4] flex flex-col items-center justify-center gap-1 p-1">
                        <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center">
                          <Play className="w-3.5 h-3.5 fill-current" />
                        </span>
                        <span className="text-[9px] uppercase tracking-wider font-semibold">
                          Video {i - colorImgs.length + 1}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <div className="relative flex-1 aspect-[3/4] bg-[#F4EFE6] border border-[#E5DEC9] overflow-hidden">
            {activeSlide?.type === 'video' ? (
              activeSlide.parsed.embedUrl ? (
                <iframe
                  src={activeSlide.parsed.embedUrl}
                  title={`${product.n} product video`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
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
                src={activeImg}
                alt={product.n}
                onClick={() => setLightboxOpen(true)}
                className="w-full h-full object-cover object-top cursor-zoom-in"
              />
            )}

            {off > 0 && activeSlide?.type === 'image' && (
              <span className="absolute top-4 left-4 bg-[#151311] text-[#FAF8F4] text-[11px] font-semibold uppercase tracking-[0.14em] px-3 py-1">
                {off}% Off
              </span>
            )}

            {gallerySlides.length > 1 && (
              <span className="absolute top-4 right-4 bg-[#151311]/85 text-[#FAF8F4] text-[11px] font-medium px-2.5 py-1 inline-flex items-center gap-1.5">
                {videoUrls.length > 0 && <Film className="w-3 h-3 text-[#D4B679]" />}
                <span>
                  {safeIdx + 1} / {gallerySlides.length}
                </span>
              </span>
            )}

            {activeSlide?.type === 'image' && (
              <button
                type="button"
                aria-label="Zoom image"
                onClick={() => setLightboxOpen(true)}
                className="absolute bottom-4 right-4 w-9 h-9 bg-[#FAF8F4]/90 border border-[#E5DEC9] flex items-center justify-center text-[#151311]"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            )}

            {gallerySlides.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous media"
                  onClick={() =>
                    setImgIdx((i) => (i - 1 + gallerySlides.length) % gallerySlides.length)
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-[#FAF8F4]/90 border border-[#E5DEC9] flex items-center justify-center text-[#151311]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next media"
                  onClick={() => setImgIdx((i) => (i + 1) % gallerySlides.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-[#FAF8F4]/90 border border-[#E5DEC9] flex items-center justify-center text-[#151311]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Purchase Info */}
        <div className="lg:col-span-5 space-y-6">
          <div className="border-b border-[#E5DEC9] pb-5">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#B08B45] font-semibold mb-2">
              {product.brand || 'ZAVRA'} · <span className="font-mono">{product.sku}</span>
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#151311] leading-tight">
              {product.n}
            </h1>

            <div className="mt-4 flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-semibold text-[#151311]">
                {formatPrice(product.p, currency)}
              </span>
              {product.m > product.p && (
                <>
                  <s className="text-base text-[#6E655B]">{formatPrice(product.m, currency)}</s>
                  <span className="text-xs font-semibold text-[#1B3B32] uppercase tracking-wider">
                    Save {formatPrice(product.m - product.p, currency)}
                  </span>
                </>
              )}
            </div>

            <p className="mt-2 text-xs text-[#1B3B32] font-medium">
              {product.st > 5
                ? 'In Stock · Ready to Dispatch'
                : product.st > 0
                  ? `Only ${product.st} pieces remaining`
                  : 'Currently Out of Stock'}
            </p>
          </div>

          {/* Color Selector */}
          {product.cl.length > 0 && product.cl[0] !== 'Standard' && (
            <div>
              <p className="text-xs uppercase tracking-[0.16em] font-semibold text-[#151311] mb-2.5">
                Colour: <span className="text-[#6E655B] font-normal">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.cl.map((col) => {
                  const hex =
                    product.chx?.[col] || CHEX[col.trim().toLowerCase()] || '#d6c7a1';
                  const active = selectedColor === col;
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => {
                        setSelectedColor(col);
                        setImgIdx(0);
                      }}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 border text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#151311] bg-[#151311] text-[#FAF8F4]'
                          : 'border-[#E5DEC9] bg-[#FFFFFF] text-[#151311] hover:border-[#B08B45]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white/40"
                        style={{ backgroundColor: hex }}
                      />
                      <span>{col}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Selector */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-xs uppercase tracking-[0.16em] font-semibold text-[#151311]">
                Size: <span className="text-[#6E655B] font-normal">{selectedSize}</span>
              </p>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="text-xs text-[#B08B45] hover:text-[#151311] underline underline-offset-4"
              >
                Size Guide
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.sz.map((sz) => {
                const active = selectedSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`min-w-[48px] px-3.5 py-2 border text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#151311] bg-[#151311] text-[#FAF8F4]'
                        : 'border-[#E5DEC9] bg-[#FFFFFF] text-[#151311] hover:border-[#B08B45]'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#E5DEC9] bg-[#FFFFFF]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-11 text-base text-[#151311] hover:bg-[#F4EFE6]"
                >
                  −
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQty((q) => Math.min(20, q + 1))}
                  className="w-10 h-11 text-base text-[#151311] hover:bg-[#F4EFE6]"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  onAddToCart(product, selectedSize, selectedColor, qty, false)
                }
                className="flex-1 h-11 bg-[#151311] text-[#FAF8F4] hover:bg-[#2A2520] text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingBag className="w-4 h-4 text-[#D4B679]" />
                <span>Add to Bag</span>
              </button>

              <button
                type="button"
                aria-label={isWl ? 'Remove from wishlist' : 'Add to wishlist'}
                onClick={() => onToggleWishlist(product.id)}
                className="w-11 h-11 border border-[#E5DEC9] bg-[#FFFFFF] flex items-center justify-center hover:border-[#B08B45]"
              >
                <Heart
                  className={`w-4 h-4 ${isWl ? 'fill-[#B08B45] text-[#B08B45]' : 'text-[#151311]'}`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                onAddToCart(product, selectedSize, selectedColor, qty, true)
              }
              className="w-full h-11 rounded-lg bg-gradient-to-r from-[#059669] to-[#15803D] hover:from-[#047857] hover:to-[#166534] text-white text-xs font-semibold uppercase tracking-[0.18em] transition-colors shadow-sm"
            >
              Buy Now · Proceed to Checkout
            </button>

            <a
              href={buildWhatsAppUrl(
                BIZ.wa,
                `Hi ZAVRA, I would like to order: ${product.n} (SKU ${product.sku}), Size: ${selectedSize}, Colour: ${selectedColor}, Qty: ${qty}`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 border border-[#151311] text-[#151311] hover:bg-[#F4EFE6] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Order via WhatsApp Concierge</span>
            </a>
          </div>

          {/* Trust Strip */}
          <div className="grid grid-cols-3 gap-3 p-4 bg-[#F4EFE6] border border-[#E5DEC9] text-center">
            <div className="space-y-1">
              <ShieldCheck className="w-4 h-4 mx-auto text-[#B08B45]" />
              <p className="text-[11px] font-semibold text-[#151311]">Authentic Atelier</p>
            </div>
            <div className="space-y-1">
              <Truck className="w-4 h-4 mx-auto text-[#B08B45]" />
              <p className="text-[11px] font-semibold text-[#151311]">Global Shipping</p>
            </div>
            <div className="space-y-1">
              <RotateCcw className="w-4 h-4 mx-auto text-[#B08B45]" />
              <p className="text-[11px] font-semibold text-[#151311]">7-Day Exchange</p>
            </div>
          </div>

          {/* Details Tabs */}
          <div className="pt-2">
            <div className="flex border-b border-[#E5DEC9] gap-5 overflow-x-auto no-scrollbar">
              {(
                [
                  ['desc', 'Description'],
                  ['size', 'Size Guide'],
                  ['ship', 'Shipping'],
                  ['rev', 'Reviews'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setActiveTab(k)}
                  className={`py-2.5 text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap border-b-2 -mb-px transition-colors ${
                    activeTab === k
                      ? 'border-[#151311] text-[#151311]'
                      : 'border-transparent text-[#6E655B] hover:text-[#151311]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="py-4 text-sm text-[#2A2520] leading-relaxed">
              {activeTab === 'desc' && (
                <div className="space-y-3">
                  <p>{product.desc || `${product.n} crafted by Maison ZAVRA.`}</p>
                  {product.hl && product.hl.length > 0 && (
                    <ul className="list-disc pl-5 space-y-1 text-xs text-[#6E655B]">
                      {product.hl.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  )}
                  <dl className="grid grid-cols-2 gap-y-2 gap-x-4 pt-2 border-t border-[#E5DEC9] text-xs">
                    <dt className="text-[#6E655B]">Category</dt>
                    <dd className="font-medium">{product.s}</dd>
                    {product.mat && (
                      <>
                        <dt className="text-[#6E655B]">Fabric</dt>
                        <dd className="font-medium">{product.mat}</dd>
                      </>
                    )}
                    {product.occ && (
                      <>
                        <dt className="text-[#6E655B]">Occasion</dt>
                        <dd className="font-medium">{product.occ}</dd>
                      </>
                    )}
                    <dt className="text-[#6E655B]">Origin</dt>
                    <dd className="font-medium">{product.orig || 'India'}</dd>
                  </dl>
                </div>
              )}

              {activeTab === 'size' && (
                <table className="w-full text-xs border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-[#E5DEC9] text-[#6E655B]">
                      <th className="py-2 text-left">Size</th>
                      <th className="py-2 text-left">Bust (cm)</th>
                      <th className="py-2 text-left">Waist (cm)</th>
                      <th className="py-2 text-left">Hip (cm)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['S', '82–86', '66–70', '90–94'],
                      ['M', '86–90', '70–74', '94–98'],
                      ['L', '90–96', '74–80', '98–104'],
                      ['XL', '96–102', '80–86', '104–110'],
                      ['XXL', '102–108', '86–92', '110–116'],
                    ].map((row) => (
                      <tr key={row[0]} className="border-b border-[#E5DEC9]/60">
                        <td className="py-2 font-semibold">{row[0]}</td>
                        <td className="py-2">{row[1]}</td>
                        <td className="py-2">{row[2]}</td>
                        <td className="py-2">{row[3]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {activeTab === 'ship' && (
                <ul className="space-y-2 text-xs text-[#6E655B]">
                  <li>• Pan-India courier ₹100. Free delivery &amp; Cash on Delivery on orders of ₹2,999 and above.</li>
                  <li>• Metropolitan cities delivered in 3–5 business days; international express air courier in 6–10 business days.</li>
                  <li>• 7-day easy exchange and return with original atelier tags intact.</li>
                </ul>
              )}

              {activeTab === 'rev' && (
                <p className="text-xs text-[#6E655B]">
                  Verified client reviews for {product.n} will appear here as orders are completed.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Similar Creations */}
      {similar.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E5DEC9]">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#151311] mb-6">
            You May Also Appreciate
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-7">
            {similar.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                currency={currency}
                isWishlisted={wishlist.includes(p.id)}
                onToggleWishlist={onToggleWishlist}
                onOpen={(id) => onNavigate(`p-${id}`)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed product photo"
          className="fixed inset-0 z-50 bg-[#151311]/95 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            aria-label="Close zoom"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 right-5 w-10 h-10 bg-white/10 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={activeImg}
            alt={product.n}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[92vw] object-contain"
          />
        </div>
      )}

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Size Guide"
          className="fixed inset-0 z-50 bg-[#151311]/60 flex items-center justify-center p-4"
          onClick={() => setSizeGuideOpen(false)}
        >
          <div
            className="bg-[#FAF8F4] border border-[#E5DEC9] max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-medium text-[#151311]">
                Atelier Size Guide (Inches)
              </h2>
              <button
                type="button"
                aria-label="Close size guide"
                onClick={() => setSizeGuideOpen(false)}
                className="p-1 text-[#6E655B] hover:text-[#151311]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <table className="w-full text-xs border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-[#E5DEC9] text-[#6E655B]">
                  <th className="py-2 text-left">Size</th>
                  <th className="py-2 text-left">Chest / Bust</th>
                  <th className="py-2 text-left">Waist</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['XS', '34"', '28"'],
                  ['S', '36"', '30"'],
                  ['M', '38"', '32"'],
                  ['L', '40"', '34"'],
                  ['XL', '42"', '36"'],
                  ['XXL', '44"', '38"'],
                ].map((r) => (
                  <tr key={r[0]} className="border-b border-[#E5DEC9]/60">
                    <td className="py-2 font-semibold">{r[0]}</td>
                    <td className="py-2">{r[1]}</td>
                    <td className="py-2">{r[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
