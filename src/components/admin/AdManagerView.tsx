import React, { useMemo, useState } from 'react';
import { Copy, Megaphone, Plus, Trash2, X } from 'lucide-react';
import type { AdCampaign, AdPixelConfig, AdPlatform, CurrencyCode } from '../../types/zavra';
import { formatPrice } from '../../utils/zavraLogic';
import { computeAdMetrics } from '../../utils/adminAnalytics';

interface AdManagerViewProps {
  campaigns: AdCampaign[];
  pixelConfig: AdPixelConfig;
  currency: CurrencyCode;
  onUpdateCampaigns: React.Dispatch<React.SetStateAction<AdCampaign[]>>;
  onUpdatePixelConfig: React.Dispatch<React.SetStateAction<AdPixelConfig>>;
  onToast: (msg: string) => void;
}

export const AdManagerView: React.FC<AdManagerViewProps> = ({
  campaigns,
  pixelConfig,
  currency,
  onUpdateCampaigns,
  onUpdatePixelConfig,
  onToast,
}) => {
  const [platformFilter, setPlatformFilter] = useState<'All' | AdPlatform>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<AdCampaign, 'id'>>({
    name: '',
    platform: 'Instagram',
    objective: 'Conversions',
    dailyBudgetInr: 2500,
    spendInr: 0,
    impressions: 0,
    clicks: 0,
    conversions: 0,
    revenueInr: 0,
    targetUrl: '#t-saree-collection',
    status: 'Active',
  });

  const filtered = useMemo(
    () => campaigns.filter((c) => platformFilter === 'All' || c.platform === platformFilter),
    [campaigns, platformFilter],
  );

  const metrics = useMemo(() => computeAdMetrics(filtered), [filtered]);

  const openModal = (c?: AdCampaign) => {
    if (c) {
      setEditingId(c.id);
      setForm({ ...c });
    } else {
      setEditingId(null);
      setForm({
        name: '',
        platform: platformFilter === 'All' ? 'Instagram' : platformFilter,
        objective: 'Conversions',
        dailyBudgetInr: 3000,
        spendInr: 0,
        impressions: 0,
        clicks: 0,
        conversions: 0,
        revenueInr: 0,
        targetUrl: '#c-women',
        status: 'Active',
      });
    }
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const saved: AdCampaign = {
      ...form,
      id: editingId || `ad-${Date.now()}`,
      name: form.name.trim(),
    };
    onUpdateCampaigns((prev) =>
      editingId ? prev.map((c) => (c.id === editingId ? saved : c)) : [saved, ...prev],
    );
    setModalOpen(false);
    onToast(`Saved ${saved.platform} campaign "${saved.name}"`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#151311]">
            Instagram, Facebook &amp; Google Ad Manager
          </h1>
          <p className="text-xs text-[#6E655B]">
            Control Meta Pixel, Instagram Shopping Reels, Google Ads Merchant feeds, budgets, and live ROAS.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openModal()}
          className="h-9 px-3.5 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Ad Campaign</span>
        </button>
      </div>

      {/* Platform Pixel & Catalog Connections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
        <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-2">
            <span className="font-semibold text-sm text-[#151311]">Instagram Shopping</span>
            <span className="font-mono text-[11px] text-[#16A34A]">Connected</span>
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#6E655B] mb-1">
              Instagram Business Handle
            </label>
            <input
              type="text"
              value={pixelConfig.instagramHandle}
              onChange={(e) =>
                onUpdatePixelConfig((p) => ({ ...p, instagramHandle: e.target.value }))
              }
              className="w-full h-8 px-2.5 border border-[#E5DEC9] font-mono"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText('https://www.zavra.in/feeds/meta-catalog.xml');
              onToast('Copied Instagram/Meta Product Feed XML URL');
            }}
            className="w-full h-8 border border-[#E5DEC9] hover:border-[#151311] inline-flex items-center justify-center gap-1.5"
          >
            <Copy className="w-3 h-3" />
            <span>Copy Product Feed XML</span>
          </button>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-2">
            <span className="font-semibold text-sm text-[#151311]">Facebook Meta Pixel</span>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px]">
              <input
                type="checkbox"
                checked={pixelConfig.metaCatalogSync}
                onChange={(e) =>
                  onUpdatePixelConfig((p) => ({ ...p, metaCatalogSync: e.target.checked }))
                }
                className="w-3.5 h-3.5 accent-[#151311]"
              />
              <span>Auto Sync</span>
            </label>
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#6E655B] mb-1">
              Meta Pixel ID
            </label>
            <input
              type="text"
              value={pixelConfig.metaPixelId}
              onChange={(e) =>
                onUpdatePixelConfig((p) => ({ ...p, metaPixelId: e.target.value }))
              }
              className="w-full h-8 px-2.5 border border-[#E5DEC9] font-mono"
            />
          </div>
          <button
            type="button"
            onClick={() => onToast('Meta Pixel configuration saved')}
            className="w-full h-8 bg-[#FAF8F4] border border-[#E5DEC9] hover:border-[#151311] font-medium"
          >
            Verify Pixel Firing
          </button>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-2">
            <span className="font-semibold text-sm text-[#151311]">Google Ads &amp; Merchant</span>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px]">
              <input
                type="checkbox"
                checked={pixelConfig.googleMerchantSync}
                onChange={(e) =>
                  onUpdatePixelConfig((p) => ({ ...p, googleMerchantSync: e.target.checked }))
                }
                className="w-3.5 h-3.5 accent-[#151311]"
              />
              <span>Feed Live</span>
            </label>
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#6E655B] mb-1">
              Google Ads Tag ID
            </label>
            <input
              type="text"
              value={pixelConfig.googleAdsId}
              onChange={(e) =>
                onUpdatePixelConfig((p) => ({ ...p, googleAdsId: e.target.value }))
              }
              className="w-full h-8 px-2.5 border border-[#E5DEC9] font-mono"
            />
          </div>
          <button
            type="button"
            onClick={() => onToast('Google Merchant Center feed synced')}
            className="w-full h-8 bg-[#FAF8F4] border border-[#E5DEC9] hover:border-[#151311] font-medium"
          >
            Sync Google Shopping Feed
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5DEC9] bg-[#FFFFFF] divide-y lg:divide-y-0 lg:divide-x divide-[#E5DEC9]">
        <div className="p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E655B] font-semibold">
            Ad Spend
          </p>
          <p className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#151311]">
            {formatPrice(metrics.totalSpendInr, currency)}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E655B] font-semibold">
            Attributed Revenue
          </p>
          <p className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#16A34A]">
            {formatPrice(metrics.totalRevenueInr, currency)}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E655B] font-semibold">
            Blended ROAS
          </p>
          <p className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#B08B45]">
            {metrics.blendedRoas}×
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E655B] font-semibold">
            Clicks &amp; Orders
          </p>
          <p className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#151311]">
            {metrics.totalConversions} <span className="text-xs font-normal text-[#6E655B]">({metrics.ctrPercent}% CTR)</span>
          </p>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="bg-[#FFFFFF] border border-[#E5DEC9]">
        <div className="p-4 border-b border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#B08B45]" />
            <h2 className="font-serif text-xl font-medium text-[#151311]">
              Active &amp; Scheduled Campaigns ({filtered.length})
            </h2>
          </div>

          <div className="inline-flex border border-[#E5DEC9] bg-[#FAF8F4]" role="group" aria-label="Filter ad platform">
            {(['All', 'Instagram', 'Facebook', 'Google'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlatformFilter(p)}
                className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                  platformFilter === p ? 'bg-[#151311] text-[#FAF8F4]' : 'text-[#6E655B] hover:text-[#151311]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E5DEC9] bg-[#FAF8F4] text-[#6E655B] uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3 font-semibold">Campaign</th>
                <th className="py-2.5 px-3 font-semibold">Platform</th>
                <th className="py-2.5 px-3 font-semibold text-right">Daily Budget</th>
                <th className="py-2.5 px-3 font-semibold text-right">Spend</th>
                <th className="py-2.5 px-3 font-semibold text-right">Revenue</th>
                <th className="py-2.5 px-3 font-semibold text-right">ROAS</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {filtered.map((c) => {
                const roas = c.spendInr > 0 ? (c.revenueInr / c.spendInr).toFixed(2) : '—';
                return (
                  <tr key={c.id} className="hover:bg-[#FAF8F4]">
                    <td className="py-2.5 px-3">
                      <p className="font-semibold text-[#151311]">{c.name}</p>
                      <p className="text-[11px] text-[#6E655B] font-mono">
                        {c.objective} · {c.targetUrl}
                      </p>
                    </td>
                    <td className="py-2.5 px-3 font-medium text-[#151311]">{c.platform}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatPrice(c.dailyBudgetInr, currency)}/d
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#6E655B]">
                      {formatPrice(c.spendInr, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                      {formatPrice(c.revenueInr, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#B08B45]">
                      {roas === '—' ? '—' : `${roas}×`}
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateCampaigns((prev) =>
                            prev.map((x) =>
                              x.id === c.id
                                ? { ...x, status: x.status === 'Active' ? 'Paused' : 'Active' }
                                : x,
                            ),
                          );
                          onToast(`${c.name} ${c.status === 'Active' ? 'paused' : 'activated'}`);
                        }}
                        className={`px-2.5 py-0.5 border text-[11px] font-medium ${
                          c.status === 'Active'
                            ? 'border-[#16A34A]/40 text-[#16A34A] bg-emerald-50/40'
                            : 'border-[#E5DEC9] text-[#6E655B]'
                        }`}
                      >
                        {c.status}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openModal(c)}
                          className="px-2.5 py-1 border border-[#E5DEC9] hover:border-[#151311]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete campaign ${c.name}`}
                          onClick={() => {
                            onUpdateCampaigns((prev) => prev.filter((x) => x.id !== c.id));
                            onToast(`Removed campaign "${c.name}"`);
                          }}
                          className="p-1.5 border border-[#E5DEC9] text-[#6E655B] hover:text-[#DC2626]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: CAMPAIGN EDITOR */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ad Campaign Editor"
          className="fixed inset-0 z-50 bg-[#151311]/60 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E5DEC9] max-w-lg w-full p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-3">
              <h3 className="font-serif text-xl font-medium">
                {editingId ? 'Edit Ad Campaign' : 'Create Ad Campaign'}
              </h3>
              <button type="button" aria-label="Close ad campaign editor" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold uppercase text-[10px] mb-1">Campaign Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Diwali Saree Reels Conversion"
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Platform</label>
                  <select
                    value={form.platform}
                    onChange={(e) => setForm((f) => ({ ...f, platform: e.target.value as AdPlatform }))}
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] bg-[#FFFFFF]"
                  >
                    <option value="Instagram">Instagram Ads</option>
                    <option value="Facebook">Facebook Meta Ads</option>
                    <option value="Google">Google Ads</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Objective</label>
                  <select
                    value={form.objective}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        objective: e.target.value as AdCampaign['objective'],
                      }))
                    }
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] bg-[#FFFFFF]"
                  >
                    <option value="Conversions">Conversions</option>
                    <option value="Catalog Sales">Catalog Sales</option>
                    <option value="Traffic">Traffic</option>
                    <option value="Brand Awareness">Brand Awareness</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Daily Budget (₹) *</label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={form.dailyBudgetInr}
                    onChange={(e) => setForm((f) => ({ ...f, dailyBudgetInr: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Target Landing Hash / URL</label>
                  <input
                    type="text"
                    value={form.targetUrl}
                    onChange={(e) => setForm((f) => ({ ...f, targetUrl: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="h-9 px-4 border border-[#E5DEC9]">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-5 bg-[#151311] text-[#FAF8F4] font-semibold uppercase">
                  Launch Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
