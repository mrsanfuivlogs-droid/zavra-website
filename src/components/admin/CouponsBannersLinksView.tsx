import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Image as ImageIcon,
  Link2,
  Megaphone,
  Plus,
  Tag,
  TicketPercent,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CouponCode,
  HeroSlide,
  MarketingLink,
  SiteConfig,
  WholesaleBanner,
} from '../../types/zavra';
import { computeCouponStatusCounts } from '../../utils/adminAnalytics';
import { formatPrice, withBase } from '../../utils/zavraLogic';
import { AdminKpiStrip } from './AdminKpiStrip';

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
  const [couponStatusTab, setCouponStatusTab] = useState<'all' | 'active' | 'expired' | 'paused'>('all');

  const todayIso = new Date().toISOString().slice(0, 10);
  const couponSummary = useMemo(
    () => computeCouponStatusCounts(coupons, todayIso),
    [coupons, todayIso],
  );

  const filteredCoupons = useMemo(() => {
    return coupons.filter((c) => {
      const isExpired = Boolean(c.expiryDate && c.expiryDate < todayIso);
      if (couponStatusTab === 'active') return c.active && !isExpired;
      if (couponStatusTab === 'expired') return isExpired;
      if (couponStatusTab === 'paused') return !c.active && !isExpired;
      return true;
    });
  }, [coupons, couponStatusTab, todayIso]);

  // Quick Right-Rail / Modal Coupon Form
  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);
  const [couponForm, setCouponForm] = useState<Omit<CouponCode, 'id' | 'usedCount'>>({
    code: '',
    discountType: 'percent',
    discountValue: 15,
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
    setEditingCouponId(null);
    setCouponForm((f) => ({ ...f, code: '' }));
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1F1638]">Coupons &amp; Discount Management</h1>
          <p className="text-xs text-[#6B5F86]">
            Manage promotional coupons, storefront hero banners, promotional ribbon &amp; smart campaign links
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-white border border-[#EAE5FA] p-1 rounded-xl" role="group" aria-label="Marketing control tabs">
            {(
              [
                ['coupons', `Coupons (${coupons.length})`],
                ['banners', `Banners (${heroSlides.length + wholesaleBanners.length})`],
                ['links', `Smart Links (${marketingLinks.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  subTab === id ? 'bg-[#7C3AED] text-white' : 'text-[#5B21B6] hover:bg-[#F5F0FF]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {subTab === 'coupons' && (
            <button
              type="button"
              onClick={() => openCouponModal()}
              className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Create Coupon</span>
            </button>
          )}
        </div>
      </div>

      <AdminKpiStrip
        items={[
          { label: 'Total Coupons', value: String(couponSummary.total), subtext: 'All promo codes', tone: 'violet', icon: TicketPercent },
          { label: 'Active Coupons', value: String(couponSummary.active), subtext: 'Redeemable now', tone: 'emerald', icon: CheckCircle2 },
          { label: 'Expired / Paused', value: String(couponSummary.expired + couponSummary.paused), subtext: `${couponSummary.expired} expired`, tone: 'amber', icon: Clock },
          { label: 'Total Used', value: couponSummary.totalUsedCount.toLocaleString('en-IN'), subtext: 'Checkouts discounted', tone: 'blue', icon: Tag },
        ]}
      />

      {/* SUBTAB 1: COUPONS */}
      {subTab === 'coupons' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-8 bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#F0EBFC] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5 bg-[#F5F0FF] p-1 rounded-xl">
                {(
                  [
                    ['all', `All (${coupons.length})`],
                    ['active', `Active (${couponSummary.active})`],
                    ['expired', `Expired (${couponSummary.expired})`],
                    ['paused', `Paused (${couponSummary.paused})`],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCouponStatusTab(id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      couponStatusTab === id ? 'bg-[#7C3AED] text-white' : 'text-[#5B21B6]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF8FF] border-b border-[#F0EBFC] text-[#6B5F86] text-[11px] font-semibold">
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-3">Discount</th>
                    <th className="py-3 px-3">Min Order</th>
                    <th className="py-3 px-3 text-right">Usage</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EFFC]">
                  {filteredCoupons.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FAF8FF]">
                      <td className="py-3 px-4">
                        <span className="inline-flex px-2.5 py-1 rounded-lg bg-[#F5F0FF] text-[#5B21B6] font-mono font-bold">
                          {c.code}
                        </span>
                        <span className="block text-[10px] text-[#6B5F86] mt-0.5">
                          Exp: {c.expiryDate}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-bold text-[#1F1638] tabular-nums">
                        {c.discountType === 'percent'
                          ? `${c.discountValue}% OFF`
                          : `${formatPrice(c.discountValue, 'INR')} FLAT`}
                        <span className="block text-[10px] font-normal text-[#6B5F86]">
                          {c.regionScope} · {c.channelScope}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums">
                        {formatPrice(c.minOrderInr, 'INR')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">
                        {c.usedCount} / {c.usageLimit}
                      </td>
                      <td className="py-3 px-3">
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
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            c.active
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {c.active ? 'Active' : 'Paused'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Edit ${c.code}`}
                            onClick={() => openCouponModal(c)}
                            className="p-1.5 rounded-lg bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete coupon ${c.code}`}
                            onClick={() => {
                              onUpdateCoupons((prev) => prev.filter((x) => x.id !== c.id));
                              onToast(`Deleted coupon ${c.code}`);
                            }}
                            className="p-1.5 rounded-lg bg-rose-500 text-white hover:bg-rose-600"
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

          {/* Right Quick Create New Coupon Card (Matches screenshot 14-25-21) */}
          <aside className="xl:col-span-4 bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-4 text-xs">
            <h2 className="text-sm font-bold text-[#1F1638] border-b border-[#F0EBFC] pb-2.5">
              Create New Coupon
            </h2>
            <form onSubmit={handleSaveCoupon} className="space-y-3">
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Coupon Code *</label>
                <input
                  type="text"
                  required
                  value={couponForm.code}
                  onChange={(e) => setCouponForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                  placeholder="e.g. FESTIVE20"
                  className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono uppercase"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Type</label>
                  <select
                    value={couponForm.discountType}
                    onChange={(e) =>
                      setCouponForm((f) => ({
                        ...f,
                        discountType: e.target.value as 'percent' | 'flat',
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  >
                    <option value="percent">Percent (%)</option>
                    <option value="flat">Flat (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Discount Value</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={couponForm.discountValue}
                    onChange={(e) => setCouponForm((f) => ({ ...f, discountValue: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Min Order (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={couponForm.minOrderInr}
                    onChange={(e) => setCouponForm((f) => ({ ...f, minOrderInr: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={couponForm.expiryDate}
                    onChange={(e) => setCouponForm((f) => ({ ...f, expiryDate: e.target.value }))}
                    className="w-full h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold shadow-sm"
              >
                Create Coupon
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* SUBTAB 2: BANNERS & ANNOUNCEMENT RIBBON */}
      {subTab === 'banners' && (
        <div className="space-y-5">
          <div className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-3">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#7C3AED]" />
                <h2 className="text-sm font-bold text-[#1F1638]">Top Promotional Ribbon</h2>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F1638] cursor-pointer">
                <input
                  type="checkbox"
                  checked={siteConfig.featOffers}
                  onChange={(e) =>
                    onUpdateSiteConfig((f) => ({ ...f, featOffers: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#7C3AED]"
                />
                <span>Show Offer Ribbon on Storefront</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">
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
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">
                  Ribbon Target Link
                </label>
                <input
                  type="text"
                  value={siteConfig.announcementLink ?? '#c-women'}
                  onChange={(e) =>
                    onUpdateSiteConfig((f) => ({ ...f, announcementLink: e.target.value }))
                  }
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
            <div className="p-5 border-b border-[#F0EBFC] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#7C3AED]" />
                <div>
                  <h2 className="text-sm font-bold text-[#1F1638]">
                    Storefront Hero Slides ({heroSlides.length})
                  </h2>
                  <p className="text-xs text-[#6B5F86]">
                    Manage homepage 16:9 banners, titles, CTA buttons &amp; collection links
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenSlideEditor()}
                className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Hero Slide</span>
              </button>
            </div>

            <div className="divide-y divide-[#F3EFFC]">
              {heroSlides.map((slide, idx) => (
                <div
                  key={`${slide.id || slide.title}-${idx}`}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF8FF]"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="font-mono tabular-nums text-xs font-bold text-[#7C3AED] w-6 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="w-28 aspect-[16/9] rounded-xl bg-[#F3EFFC] border border-[#EAE5FA] overflow-hidden shrink-0">
                      {slide.img ? (
                        <img
                          src={withBase(slide.img)}
                          alt={slide.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-[#1F1638] truncate">{slide.title}</p>
                      <p className="text-xs text-[#6B5F86] truncate">{slide.sub}</p>
                      <p className="text-[11px] font-mono text-[#7C3AED] mt-0.5">
                        CTA: {slide.cta || 'Buy Now'} · Link: {slide.link}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenSlideEditor(slide, idx)}
                      className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete hero slide ${slide.title}`}
                      onClick={() => onDeleteHeroSlide(slide, idx)}
                      className="p-1.5 rounded-lg bg-rose-500 text-white hover:bg-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
            <div className="p-5 border-b border-[#F0EBFC] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#1F1638]">
                  Wholesale Cloud Promo Banners ({wholesaleBanners.length})
                </h2>
                <p className="text-xs text-[#6B5F86]">
                  Custom bulk hero banners merged into the Wholesale B2B carousel
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenWsBannerEditor()}
                className="h-9 px-4 rounded-xl border border-[#DDD6FE] bg-[#F5F0FF] text-[#5B21B6] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Wholesale Banner</span>
              </button>
            </div>

            {wholesaleBanners.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#6B5F86]">
                No custom cloud banners added yet — displaying all 10 curated default wholesale banners.
              </div>
            ) : (
              <div className="divide-y divide-[#F3EFFC]">
                {wholesaleBanners.map((b) => (
                  <div key={b.id} className="p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="font-mono text-xs font-bold text-[#7C3AED]">#{b.slot}</span>
                      <img
                        src={withBase(b.img)}
                        alt={`Wholesale slot ${b.slot}`}
                        referrerPolicy="no-referrer"
                        className="w-24 h-14 rounded-xl object-cover border border-[#EAE5FA]"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-mono font-bold text-[#1F1638]">{b.id}</p>
                        <p className="text-xs text-[#6B5F86] truncate">Target: {b.link || '#wc-saree'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenWsBannerEditor(b)}
                        className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete banner ${b.id}`}
                        onClick={() => onDeleteWsBanner(b.id)}
                        className="p-1.5 rounded-lg bg-rose-500 text-white"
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
        <div className="bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#F0EBFC] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Link2 className="w-4 h-4 text-[#7C3AED]" />
              <div>
                <h2 className="text-sm font-bold text-[#1F1638]">
                  Smart Links, Bio URLs &amp; Campaign Redirects
                </h2>
                <p className="text-xs text-[#6B5F86]">
                  Control deep links for Instagram Bio, banners, QR tags &amp; ad landing targets
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openLinkModal()}
              className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Link</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#F0EBFC] bg-[#FAF8FF] text-[#6B5F86] text-[11px] font-semibold">
                  <th className="py-3 px-4">Link Title</th>
                  <th className="py-3 px-3">Short Slug</th>
                  <th className="py-3 px-3">Destination</th>
                  <th className="py-3 px-3">Placement</th>
                  <th className="py-3 px-3 text-right">Clicks</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFFC]">
                {marketingLinks.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 px-4 text-center text-xs text-[#6B5F86]">
                      No smart campaign links added yet (0 clicks). Click &ldquo;Add Link&rdquo; above to create tracked bio or campaign redirects.
                    </td>
                  </tr>
                ) : (
                  marketingLinks.map((lnk) => (
                  <tr key={lnk.id} className="hover:bg-[#FAF8FF]">
                    <td className="py-3 px-4 font-bold text-[#1F1638]">{lnk.label}</td>
                    <td className="py-3 px-3 font-mono text-[#7C3AED]">
                      <div className="inline-flex items-center gap-1.5">
                        <span>{lnk.slug}</span>
                        <button
                          type="button"
                          aria-label={`Copy ${lnk.slug}`}
                          onClick={() => {
                            void navigator.clipboard?.writeText(`https://www.zavra.in${lnk.slug}`);
                            onToast(`Copied https://www.zavra.in${lnk.slug}`);
                          }}
                          className="text-[#6B5F86] hover:text-[#1F1638]"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[#6B5F86]">{lnk.destination}</td>
                    <td className="py-3 px-3 text-[#6B5F86]">{lnk.placement}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold">
                      {lnk.clicks.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateMarketingLinks((prev) =>
                            prev.map((x) => (x.id === lnk.id ? { ...x, active: !x.active } : x)),
                          );
                        }}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          lnk.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {lnk.active ? 'Live' : 'Paused'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Edit ${lnk.label}`}
                          onClick={() => openLinkModal(lnk)}
                          className="p-1.5 rounded-lg bg-[#2563EB] text-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete link ${lnk.label}`}
                          onClick={() => {
                            onUpdateMarketingLinks((prev) => prev.filter((x) => x.id !== lnk.id));
                            onToast('Link deleted');
                          }}
                          className="p-1.5 rounded-lg bg-rose-500 text-white"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  ))
                )}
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
          className="fixed inset-0 z-50 bg-[#1F1638]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setCouponModalOpen(false)}
        >
          <div
            className="bg-white border border-[#EAE5FA] rounded-2xl max-w-lg w-full p-6 space-y-4 text-xs shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-3">
              <h3 className="text-lg font-bold text-[#1F1638]">
                {editingCouponId ? 'Edit Coupon Code' : 'Create Coupon Code'}
              </h3>
              <button type="button" aria-label="Close coupon editor" onClick={() => setCouponModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCoupon} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Coupon Code *</label>
                  <input
                    type="text"
                    required
                    value={couponForm.code}
                    onChange={(e) => setCouponForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                    placeholder="e.g. ZAVRA20"
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Discount Type</label>
                  <select
                    value={couponForm.discountType}
                    onChange={(e) =>
                      setCouponForm((f) => ({
                        ...f,
                        discountType: e.target.value as 'percent' | 'flat',
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-white"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="flat">Flat Amount (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Discount Value *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={couponForm.discountValue}
                    onChange={(e) => setCouponForm((f) => ({ ...f, discountValue: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Min Order (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={couponForm.minOrderInr}
                    onChange={(e) => setCouponForm((f) => ({ ...f, minOrderInr: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Max Discount Cap (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={couponForm.maxDiscountInr}
                    onChange={(e) => setCouponForm((f) => ({ ...f, maxDiscountInr: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Region Scope</label>
                  <select
                    value={couponForm.regionScope}
                    onChange={(e) =>
                      setCouponForm((f) => ({
                        ...f,
                        regionScope: e.target.value as CouponCode['regionScope'],
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-white"
                  >
                    <option value="All">All Regions</option>
                    <option value="India">India Only</option>
                    <option value="International">Out of India</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Channel</label>
                  <select
                    value={couponForm.channelScope}
                    onChange={(e) =>
                      setCouponForm((f) => ({
                        ...f,
                        channelScope: e.target.value as CouponCode['channelScope'],
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-white"
                  >
                    <option value="Retail">Retail Storefront</option>
                    <option value="Wholesale">Wholesale B2B</option>
                    <option value="All">All Channels</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={couponForm.expiryDate}
                    onChange={(e) => setCouponForm((f) => ({ ...f, expiryDate: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCouponModalOpen(false)} className="h-9 px-4 rounded-xl border border-[#E5DCFA]">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold">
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
          className="fixed inset-0 z-50 bg-[#1F1638]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLinkModalOpen(false)}
        >
          <div
            className="bg-white border border-[#EAE5FA] rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-3">
              <h3 className="text-lg font-bold text-[#1F1638]">
                {editingLinkId ? 'Edit Tracking Link' : 'Add Smart Link'}
              </h3>
              <button type="button" aria-label="Close link editor" onClick={() => setLinkModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveLink} className="space-y-3">
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Label *</label>
                <input
                  type="text"
                  required
                  value={linkForm.label}
                  onChange={(e) => setLinkForm((f) => ({ ...f, label: e.target.value }))}
                  placeholder="e.g. Festive Sarees Instagram Bio"
                  className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Short Slug *</label>
                <input
                  type="text"
                  required
                  value={linkForm.slug}
                  onChange={(e) => setLinkForm((f) => ({ ...f, slug: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Destination URL / Hash *</label>
                <input
                  type="text"
                  required
                  value={linkForm.destination}
                  onChange={(e) => setLinkForm((f) => ({ ...f, destination: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Placement</label>
                <select
                  value={linkForm.placement}
                  onChange={(e) =>
                    setLinkForm((f) => ({
                      ...f,
                      placement: e.target.value as MarketingLink['placement'],
                    }))
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-white"
                >
                  <option value="Banner">Banner</option>
                  <option value="Social Bio">Social Bio</option>
                  <option value="Campaign">Ad Campaign</option>
                  <option value="Header">Header Nav</option>
                  <option value="Footer">Footer Nav</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setLinkModalOpen(false)} className="h-9 px-4 rounded-xl border border-[#E5DCFA]">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold">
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
