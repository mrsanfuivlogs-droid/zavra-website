import React, { useState } from 'react';
import { Copy, Edit3, Image as ImageIcon, Link2, Megaphone, Plus, Tag, Trash2, X } from 'lucide-react';
import type {
  CouponCode,
  HeroSlide,
  MarketingLink,
  SiteConfig,
  WholesaleBanner,
} from '../../types/zavra';
import { formatPrice, withBase } from '../../utils/zavraLogic';

interface CouponsBannersLinksViewProps {
  coupons: CouponCode[];
  marketingLinks: MarketingLink[];
  heroSlides: HeroSlide[];
  wholesaleBanners: WholesaleBanner[];
  siteConfig: SiteConfig;
  onUpdateCoupons: React.Dispatch<React.SetStateAction<CouponCode[]>>;
  onUpdateMarketingLinks: React.Dispatch<React.SetStateAction<MarketingLink[]>>;
  onUpdateSiteConfig: React.Dispatch<React.SetStateAction<SiteConfig>>;
  onOpenSlideEditor: (slide?: HeroSlide, idx?: number) => void;
  onDeleteHeroSlide: (slide: HeroSlide, idx: number) => void;
  onOpenWsBannerEditor: (banner?: WholesaleBanner) => void;
  onDeleteWsBanner: (id: string) => void;
  onToast: (msg: string) => void;
}

export const CouponsBannersLinksView: React.FC<CouponsBannersLinksViewProps> = ({
  coupons,
  marketingLinks,
  heroSlides,
  wholesaleBanners,
  siteConfig,
  onUpdateCoupons,
  onUpdateMarketingLinks,
  onUpdateSiteConfig,
  onOpenSlideEditor,
  onDeleteHeroSlide,
  onOpenWsBannerEditor,
  onDeleteWsBanner,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'coupons' | 'banners' | 'links'>('coupons');

  // Coupon modal state
  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);
  const [couponForm, setCouponForm] = useState<Omit<CouponCode, 'id' | 'usedCount'>>({
    code: '',
    discountType: 'percent',
    discountValue: 10,
    minOrderInr: 1999,
    maxDiscountInr: 1500,
    regionScope: 'All',
    channelScope: 'Retail',
    expiryDate: '2026-12-31',
    usageLimit: 500,
    active: true,
  });

  // Link modal state
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [linkForm, setLinkForm] = useState<Omit<MarketingLink, 'id' | 'clicks'>>({
    label: '',
    slug: '/go/',
    destination: '#c-women',
    placement: 'Banner',
    active: true,
  });

  const openCouponModal = (c?: CouponCode) => {
    if (c) {
      setEditingCouponId(c.id);
      setCouponForm({ ...c });
    } else {
      setEditingCouponId(null);
      setCouponForm({
        code: '',
        discountType: 'percent',
        discountValue: 15,
        minOrderInr: 2499,
        maxDiscountInr: 2000,
        regionScope: 'All',
        channelScope: 'Retail',
        expiryDate: '2026-12-31',
        usageLimit: 500,
        active: true,
      });
    }
    setCouponModalOpen(true);
  };

  const handleSaveCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = couponForm.code.trim().toUpperCase().replace(/\s+/g, '');
    if (!cleanCode) return;
    const saved: CouponCode = {
      ...couponForm,
      id: editingCouponId || `cpn-${Date.now()}`,
      code: cleanCode,
      usedCount: editingCouponId
        ? coupons.find((x) => x.id === editingCouponId)?.usedCount || 0
        : 0,
    };
    onUpdateCoupons((prev) =>
      editingCouponId ? prev.map((c) => (c.id === editingCouponId ? saved : c)) : [saved, ...prev],
    );
    setCouponModalOpen(false);
    onToast(`Saved coupon "${saved.code}"`);
  };

  const openLinkModal = (lnk?: MarketingLink) => {
    if (lnk) {
      setEditingLinkId(lnk.id);
      setLinkForm({ ...lnk });
    } else {
      setEditingLinkId(null);
      setLinkForm({
        label: '',
        slug: '/go/new-campaign',
        destination: '#t-saree-collection',
        placement: 'Campaign',
        active: true,
      });
    }
    setLinkModalOpen(true);
  };

  const handleSaveLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkForm.label.trim()) return;
    const saved: MarketingLink = {
      ...linkForm,
      id: editingLinkId || `lnk-${Date.now()}`,
      label: linkForm.label.trim(),
      slug: linkForm.slug.trim().startsWith('/') ? linkForm.slug.trim() : `/${linkForm.slug.trim()}`,
      clicks: editingLinkId
        ? marketingLinks.find((l) => l.id === editingLinkId)?.clicks || 0
        : 0,
    };
    onUpdateMarketingLinks((prev) =>
      editingLinkId ? prev.map((l) => (l.id === editingLinkId ? saved : l)) : [saved, ...prev],
    );
    setLinkModalOpen(false);
    onToast(`Saved tracking link "${saved.slug}"`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#151311]">
            Coupons, Banners &amp; Link Control
          </h1>
          <p className="text-xs text-[#6E655B]">
            Create promotional discount codes, manage hero &amp; wholesale banners, announcement ribbon, and campaign links.
          </p>
        </div>

        <div className="inline-flex border border-[#E5DEC9] bg-[#FFFFFF]" role="group" aria-label="Marketing control tabs">
          {(
            [
              ['coupons', `Coupons (${coupons.length})`],
              ['banners', `Banners (${heroSlides.length + wholesaleBanners.length})`],
              ['links', `Links (${marketingLinks.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3.5 py-2 text-xs font-medium whitespace-nowrap ${
                subTab === id ? 'bg-[#151311] text-[#FAF8F4]' : 'text-[#6E655B] hover:text-[#151311]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* SUBTAB 1: COUPONS */}
      {subTab === 'coupons' && (
        <div className="bg-[#FFFFFF] border border-[#E5DEC9]">
          <div className="p-5 border-b border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Tag className="w-4 h-4 text-[#B08B45]" />
              <div>
                <h2 className="font-serif text-xl font-medium text-[#151311]">
                  Discount Coupon Codes
                </h2>
                <p className="text-xs text-[#6E655B]">
                  Products marked with Fixed Price Lock automatically exclude coupon overrides.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openCouponModal()}
              className="h-9 px-3.5 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Coupon</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5DEC9] bg-[#FAF8F4] text-[#6E655B] uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 px-3 font-semibold">Code</th>
                  <th className="py-2.5 px-3 font-semibold">Offer</th>
                  <th className="py-2.5 px-3 font-semibold">Scope</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Min Order</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Usage</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FAF8F4]">
                    <td className="py-2.5 px-3 font-mono font-semibold text-[#151311]">
                      {c.code}
                      <span className="block text-[10px] font-normal text-[#6E655B]">
                        Expires {c.expiryDate}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums font-semibold text-[#B08B45]">
                      {c.discountType === 'percent'
                        ? `${c.discountValue}% OFF`
                        : `${formatPrice(c.discountValue, 'INR')} FLAT`}
                      <span className="block text-[10px] font-normal text-[#6E655B]">
                        Max {formatPrice(c.maxDiscountInr, 'INR')}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[#6E655B]">
                      {c.regionScope} · {c.channelScope}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatPrice(c.minOrderInr, 'INR')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {c.usedCount} / {c.usageLimit}
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateCoupons((prev) =>
                            prev.map((item) =>
                              item.id === c.id ? { ...item, active: !item.active } : item,
                            ),
                          );
                          onToast(`Coupon ${c.code} ${c.active ? 'paused' : 'activated'}`);
                        }}
                        className={`px-2.5 py-0.5 border text-[11px] font-medium ${
                          c.active
                            ? 'border-[#16A34A]/40 text-[#16A34A] bg-emerald-50/40'
                            : 'border-[#E5DEC9] text-[#6E655B]'
                        }`}
                      >
                        {c.active ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openCouponModal(c)}
                          className="px-2.5 py-1 border border-[#E5DEC9] hover:border-[#151311]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete coupon ${c.code}`}
                          onClick={() => {
                            onUpdateCoupons((prev) => prev.filter((x) => x.id !== c.id));
                            onToast(`Deleted coupon ${c.code}`);
                          }}
                          className="p-1.5 border border-[#E5DEC9] text-[#6E655B] hover:text-[#DC2626]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 2: BANNERS & ANNOUNCEMENT RIBBON */}
      {subTab === 'banners' && (
        <div className="space-y-6">
          {/* Announcement Ribbon Control */}
          <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-3">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#B08B45]" />
                <h2 className="font-serif text-xl font-medium text-[#151311]">
                  Top Promotional Ribbon
                </h2>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={siteConfig.featOffers}
                  onChange={(e) =>
                    onUpdateSiteConfig((f) => ({ ...f, featOffers: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#151311]"
                />
                <span>Show Offer Ribbon</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold uppercase text-[10px] mb-1">
                  Ribbon Announcement Text
                </label>
                <input
                  type="text"
                  value={
                    siteConfig.announcementText ??
                    'Complimentary Pan-India Shipping ₹2,999+ · Use Code ZAVRA10 for 10% Off'
                  }
                  onChange={(e) =>
                    onUpdateSiteConfig((f) => ({ ...f, announcementText: e.target.value }))
                  }
                  className="w-full h-9 px-3 border border-[#E5DEC9]"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase text-[10px] mb-1">
                  Ribbon Target Link
                </label>
                <input
                  type="text"
                  value={siteConfig.announcementLink ?? '#c-women'}
                  onChange={(e) =>
                    onUpdateSiteConfig((f) => ({ ...f, announcementLink: e.target.value }))
                  }
                  className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                />
              </div>
            </div>
          </div>

          {/* Retail Hero Slides */}
          <div className="bg-[#FFFFFF] border border-[#E5DEC9]">
            <div className="p-5 border-b border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#B08B45]" />
                <div>
                  <h2 className="font-serif text-xl font-medium text-[#151311]">
                    Storefront Hero Slides ({heroSlides.length})
                  </h2>
                  <p className="text-xs text-[#6E655B]">
                    Manage homepage 16:9 hero banners, titles, CTA text, and target links.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenSlideEditor()}
                className="h-9 px-3.5 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Hero Slide</span>
              </button>
            </div>

            <div className="divide-y divide-[#E5DEC9]">
              {heroSlides.map((slide, idx) => (
                <div
                  key={`${slide.id || slide.title}-${idx}`}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF8F4]"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="font-mono tabular-nums text-xs text-[#6E655B] w-6 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="w-28 aspect-[16/9] bg-[#F4EFE6] border border-[#E5DEC9] overflow-hidden shrink-0">
                      {slide.img ? (
                        <img
                          src={withBase(slide.img)}
                          alt={slide.title}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-[#151311] truncate">{slide.title}</p>
                      <p className="text-xs text-[#6E655B] truncate">{slide.sub}</p>
                      <p className="text-[11px] font-mono text-[#B08B45] mt-0.5">
                        CTA: {slide.cta || 'Buy Now'} · Link: {slide.link}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenSlideEditor(slide, idx)}
                      className="px-3 py-1.5 border border-[#E5DEC9] hover:border-[#151311] text-xs font-medium inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete hero slide ${slide.title}`}
                      onClick={() => onDeleteHeroSlide(slide, idx)}
                      className="p-1.5 border border-[#E5DEC9] text-[#6E655B] hover:text-[#DC2626]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Wholesale Promo Banners */}
          <div className="bg-[#FFFFFF] border border-[#E5DEC9]">
            <div className="p-5 border-b border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-medium text-[#151311]">
                  Wholesale Cloud Promo Banners ({wholesaleBanners.length})
                </h2>
                <p className="text-xs text-[#6E655B]">
                  Custom bulk hero banners merged into the 10-banner Wholesale carousel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenWsBannerEditor()}
                className="h-9 px-3.5 border border-[#151311] text-[#151311] hover:bg-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Wholesale Banner</span>
              </button>
            </div>

            {wholesaleBanners.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#6E655B]">
                No custom cloud banners added yet — displaying all 10 curated default wholesale banners.
              </div>
            ) : (
              <div className="divide-y divide-[#E5DEC9]">
                {wholesaleBanners.map((b) => (
                  <div key={b.id} className="p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="font-mono text-xs text-[#6E655B]">#{b.slot}</span>
                      <img
                        src={withBase(b.img)}
                        alt={`Wholesale slot ${b.slot}`}
                        className="w-24 h-14 object-cover border border-[#E5DEC9]"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-mono text-[#151311]">{b.id}</p>
                        <p className="text-xs text-[#6E655B] truncate">Target: {b.link || '#wc-saree'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenWsBannerEditor(b)}
                        className="px-3 py-1.5 border border-[#E5DEC9] hover:border-[#151311] text-xs"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete banner ${b.id}`}
                        onClick={() => onDeleteWsBanner(b.id)}
                        className="p-1.5 border border-[#E5DEC9] text-[#6E655B] hover:text-[#DC2626]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 3: LINKS & REDIRECT CONTROL */}
      {subTab === 'links' && (
        <div className="bg-[#FFFFFF] border border-[#E5DEC9]">
          <div className="p-5 border-b border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Link2 className="w-4 h-4 text-[#B08B45]" />
              <div>
                <h2 className="font-serif text-xl font-medium text-[#151311]">
                  Smart Links, Bio URLs &amp; Campaign Redirects
                </h2>
                <p className="text-xs text-[#6E655B]">
                  Control deep links for Instagram Bio, banners, QR tags, and ad landing targets.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openLinkModal()}
              className="h-9 px-3.5 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Link</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5DEC9] bg-[#FAF8F4] text-[#6E655B] uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 px-3 font-semibold">Link Title</th>
                  <th className="py-2.5 px-3 font-semibold">Short Slug</th>
                  <th className="py-2.5 px-3 font-semibold">Destination</th>
                  <th className="py-2.5 px-3 font-semibold">Placement</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Clicks</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {marketingLinks.map((lnk) => (
                  <tr key={lnk.id} className="hover:bg-[#FAF8F4]">
                    <td className="py-2.5 px-3 font-medium text-[#151311]">{lnk.label}</td>
                    <td className="py-2.5 px-3 font-mono text-[#B08B45]">
                      <div className="inline-flex items-center gap-1.5">
                        <span>{lnk.slug}</span>
                        <button
                          type="button"
                          aria-label={`Copy ${lnk.slug}`}
                          onClick={() => {
                            void navigator.clipboard?.writeText(`https://www.zavra.in${lnk.slug}`);
                            onToast(`Copied https://www.zavra.in${lnk.slug}`);
                          }}
                          className="text-[#6E655B] hover:text-[#151311]"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#6E655B]">{lnk.destination}</td>
                    <td className="py-2.5 px-3 text-[#6E655B]">{lnk.placement}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                      {lnk.clicks.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateMarketingLinks((prev) =>
                            prev.map((x) => (x.id === lnk.id ? { ...x, active: !x.active } : x)),
                          );
                        }}
                        className={`px-2 py-0.5 border text-[11px] font-medium ${
                          lnk.active
                            ? 'border-[#16A34A]/40 text-[#16A34A]'
                            : 'border-[#E5DEC9] text-[#6E655B]'
                        }`}
                      >
                        {lnk.active ? 'Live' : 'Paused'}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openLinkModal(lnk)}
                          className="px-2.5 py-1 border border-[#E5DEC9] hover:border-[#151311]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete link ${lnk.label}`}
                          onClick={() => {
                            onUpdateMarketingLinks((prev) => prev.filter((x) => x.id !== lnk.id));
                            onToast('Link deleted');
                          }}
                          className="p-1.5 border border-[#E5DEC9] text-[#6E655B] hover:text-[#DC2626]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: COUPON EDITOR */}
      {couponModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Coupon Editor"
          className="fixed inset-0 z-50 bg-[#151311]/60 flex items-center justify-center p-4"
          onClick={() => setCouponModalOpen(false)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E5DEC9] max-w-lg w-full p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-3">
              <h3 className="font-serif text-xl font-medium">
                {editingCouponId ? 'Edit Coupon Code' : 'Create Coupon Code'}
              </h3>
              <button type="button" aria-label="Close coupon editor" onClick={() => setCouponModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCoupon} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Coupon Code *</label>
                  <input
                    type="text"
                    required
                    value={couponForm.code}
                    onChange={(e) => setCouponForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                    placeholder="e.g. ZAVRA20"
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Discount Type</label>
                  <select
                    value={couponForm.discountType}
                    onChange={(e) =>
                      setCouponForm((f) => ({
                        ...f,
                        discountType: e.target.value as 'percent' | 'flat',
                      }))
                    }
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] bg-[#FFFFFF]"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="flat">Flat Amount (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Discount Value *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={couponForm.discountValue}
                    onChange={(e) => setCouponForm((f) => ({ ...f, discountValue: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Min Order (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={couponForm.minOrderInr}
                    onChange={(e) => setCouponForm((f) => ({ ...f, minOrderInr: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Max Discount Cap (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={couponForm.maxDiscountInr}
                    onChange={(e) => setCouponForm((f) => ({ ...f, maxDiscountInr: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Region Scope</label>
                  <select
                    value={couponForm.regionScope}
                    onChange={(e) =>
                      setCouponForm((f) => ({
                        ...f,
                        regionScope: e.target.value as CouponCode['regionScope'],
                      }))
                    }
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] bg-[#FFFFFF]"
                  >
                    <option value="All">All Regions</option>
                    <option value="India">India Only</option>
                    <option value="International">Out of India</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Channel</label>
                  <select
                    value={couponForm.channelScope}
                    onChange={(e) =>
                      setCouponForm((f) => ({
                        ...f,
                        channelScope: e.target.value as CouponCode['channelScope'],
                      }))
                    }
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] bg-[#FFFFFF]"
                  >
                    <option value="Retail">Retail Storefront</option>
                    <option value="Wholesale">Wholesale B2B</option>
                    <option value="All">All Channels</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={couponForm.expiryDate}
                    onChange={(e) => setCouponForm((f) => ({ ...f, expiryDate: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCouponModalOpen(false)} className="h-9 px-4 border border-[#E5DEC9]">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-5 bg-[#151311] text-[#FAF8F4] font-semibold uppercase">
                  Save Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: LINK EDITOR */}
      {linkModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Link Editor"
          className="fixed inset-0 z-50 bg-[#151311]/60 flex items-center justify-center p-4"
          onClick={() => setLinkModalOpen(false)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E5DEC9] max-w-md w-full p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-3">
              <h3 className="font-serif text-xl font-medium">
                {editingLinkId ? 'Edit Tracking Link' : 'Add Smart Link'}
              </h3>
              <button type="button" aria-label="Close link editor" onClick={() => setLinkModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveLink} className="space-y-3">
              <div>
                <label className="block font-semibold uppercase text-[10px] mb-1">Label *</label>
                <input
                  type="text"
                  required
                  value={linkForm.label}
                  onChange={(e) => setLinkForm((f) => ({ ...f, label: e.target.value }))}
                  placeholder="e.g. Festive Sarees Instagram Bio"
                  className="w-full h-9 px-3 border border-[#E5DEC9]"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase text-[10px] mb-1">Short Slug *</label>
                <input
                  type="text"
                  required
                  value={linkForm.slug}
                  onChange={(e) => setLinkForm((f) => ({ ...f, slug: e.target.value }))}
                  className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase text-[10px] mb-1">Destination URL / Hash *</label>
                <input
                  type="text"
                  required
                  value={linkForm.destination}
                  onChange={(e) => setLinkForm((f) => ({ ...f, destination: e.target.value }))}
                  className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase text-[10px] mb-1">Placement</label>
                <select
                  value={linkForm.placement}
                  onChange={(e) =>
                    setLinkForm((f) => ({
                      ...f,
                      placement: e.target.value as MarketingLink['placement'],
                    }))
                  }
                  className="w-full h-9 px-2.5 border border-[#E5DEC9] bg-[#FFFFFF]"
                >
                  <option value="Banner">Banner</option>
                  <option value="Social Bio">Social Bio</option>
                  <option value="Campaign">Ad Campaign</option>
                  <option value="Header">Header Nav</option>
                  <option value="Footer">Footer Nav</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setLinkModalOpen(false)} className="h-9 px-4 border border-[#E5DEC9]">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-5 bg-[#151311] text-[#FAF8F4] font-semibold uppercase">
                  Save Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
