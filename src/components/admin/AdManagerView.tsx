import React, { useMemo, useState } from 'react';
import {
  Copy,
  Edit3,
  Megaphone,
  MousePointerClick,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import type { AdCampaign, AdPixelConfig, AdPlatform, CurrencyCode } from '../../types/zavra';
import { formatPrice } from '../../utils/zavraLogic';
import { computeAdMetrics } from '../../utils/adminAnalytics';
import { AdminKpiStrip } from './AdminKpiStrip';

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
  const topCampaign = useMemo(
    () =>
      [...campaigns].sort((a, b) => (b.revenueInr || 0) - (a.revenueInr || 0))[0] || null,
    [campaigns],
  );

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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1F1638]">Ads Campaign Management</h1>
          <p className="text-xs text-[#6B5F86]">
            Manage Facebook, Instagram Shopping, and Google Ads performance &amp; tracking pixels
          </p>
        </div>

        <button
          type="button"
          onClick={() => openModal()}
          className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Create Campaign</span>
        </button>
      </div>

      <AdminKpiStrip
        items={[
          { label: 'Total Ad Spend', value: formatPrice(metrics.totalSpendInr, currency), subtext: 'Active budget used', tone: 'violet', icon: Wallet },
          { label: 'Attributed Revenue', value: formatPrice(metrics.totalRevenueInr, currency), subtext: 'Tracked conversions', tone: 'emerald', icon: TrendingUp },
          { label: 'Blended ROAS', value: `${metrics.blendedRoas}×`, subtext: 'Return on ad spend', tone: 'amber', icon: Sparkles },
          { label: 'Conversions & CTR', value: String(metrics.totalConversions), subtext: `${metrics.ctrPercent}% avg CTR`, tone: 'blue', icon: MousePointerClick },
        ]}
      />

      {/* Top Performing Campaign + Pixel Integrations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
        <div className="bg-gradient-to-br from-[#3B0CA3] via-[#6D28D9] to-[#7C3AED] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[#FDE047] text-[11px] font-semibold">
              <Sparkles className="w-3 h-3" />
              Top Performing Campaign
            </span>
            <h2 className="text-base font-bold mt-2">
              {topCampaign?.name || 'ZAVRA Couture Campaign'}
            </h2>
            <p className="text-purple-100 mt-1">
              {topCampaign
                ? `${topCampaign.platform} · ${topCampaign.conversions} orders · ${formatPrice(topCampaign.revenueInr, currency)}`
                : 'Launch a campaign to monitor top ROAS'}
            </p>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-white/15">
            <span className="font-semibold text-purple-100">Instagram Handle:</span>
            <span className="font-mono font-bold text-[#FDE047]">{pixelConfig.instagramHandle}</span>
          </div>
        </div>

        <div className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-2">
            <span className="font-bold text-sm text-[#1F1638]">Facebook Meta Pixel</span>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-[#5B21B6]">
              <input
                type="checkbox"
                checked={pixelConfig.metaCatalogSync}
                onChange={(e) =>
                  onUpdatePixelConfig((p) => ({ ...p, metaCatalogSync: e.target.checked }))
                }
                className="w-3.5 h-3.5 accent-[#7C3AED]"
              />
              <span>Auto Sync</span>
            </label>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#6B5F86] mb-1">
              Meta Pixel ID
            </label>
            <input
              type="text"
              value={pixelConfig.metaPixelId}
              onChange={(e) =>
                onUpdatePixelConfig((p) => ({ ...p, metaPixelId: e.target.value }))
              }
              className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              const feedUrl = `${window.location.origin}/api/meta/catalog.xml`;
              void navigator.clipboard?.writeText(feedUrl);
              onToast('Copied Meta Product Feed XML URL');
            }}
            className="w-full h-9 rounded-xl bg-[#F5F0FF] hover:bg-[#EDE9FE] text-[#5B21B6] font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Product Feed XML</span>
          </button>
        </div>

        <div className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-2">
            <span className="font-bold text-sm text-[#1F1638]">Google Ads &amp; Merchant</span>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-emerald-700">
              <input
                type="checkbox"
                checked={pixelConfig.googleMerchantSync}
                onChange={(e) =>
                  onUpdatePixelConfig((p) => ({ ...p, googleMerchantSync: e.target.checked }))
                }
                className="w-3.5 h-3.5 accent-[#7C3AED]"
              />
              <span>Feed Live</span>
            </label>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#6B5F86] mb-1">
              Google Ads Tag ID
            </label>
            <input
              type="text"
              value={pixelConfig.googleAdsId}
              onChange={(e) =>
                onUpdatePixelConfig((p) => ({ ...p, googleAdsId: e.target.value }))
              }
              className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
            />
          </div>
          <button
            type="button"
            onClick={() => onToast('Google Merchant Center feed verified & synced')}
            className="w-full h-9 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold"
          >
            Sync Google Shopping Feed
          </button>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#F0EBFC] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#7C3AED]" />
            <h2 className="text-sm font-bold text-[#1F1638]">
              All Campaigns ({filtered.length})
            </h2>
          </div>

          <div className="flex flex-wrap bg-[#F5F0FF] p-1 rounded-xl gap-1" role="group" aria-label="Filter ad platform">
            {(['All', 'Instagram', 'Facebook', 'Google'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlatformFilter(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  platformFilter === p ? 'bg-[#7C3AED] text-white' : 'text-[#5B21B6]'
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
              <tr className="border-b border-[#F0EBFC] bg-[#FAF8FF] text-[#6B5F86] text-[11px] font-semibold">
                <th className="py-3 px-4">Campaign</th>
                <th className="py-3 px-3">Platform</th>
                <th className="py-3 px-3 text-right">Daily Budget</th>
                <th className="py-3 px-3 text-right">Spend</th>
                <th className="py-3 px-3 text-right">Revenue</th>
                <th className="py-3 px-3 text-right">ROAS</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFFC]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 px-4 text-center text-xs text-[#6B5F86]">
                    No active ad campaigns created yet (₹0 spend / ₹0 revenue). Create a campaign above or configure Meta Pixel &amp; Conversions API under Marketing &amp; Integrations.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                const roas = c.spendInr > 0 ? (c.revenueInr / c.spendInr).toFixed(2) : '—';
                return (
                  <tr key={c.id} className="hover:bg-[#FAF8FF]">
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#1F1638]">{c.name}</p>
                      <p className="text-[11px] text-[#6B5F86] font-mono">
                        {c.objective} · {c.targetUrl}
                      </p>
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#5B21B6]">{c.platform}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {formatPrice(c.dailyBudgetInr, currency)}/d
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#6B5F86]">
                      {formatPrice(c.spendInr, currency)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold">
                      {formatPrice(c.revenueInr, currency)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-[#7C3AED]">
                      {roas === '—' ? '—' : `${roas}×`}
                    </td>
                    <td className="py-3 px-3">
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
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          c.status === 'Active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {c.status}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Edit ${c.name}`}
                          onClick={() => openModal(c)}
                          className="p-1.5 rounded-lg bg-[#2563EB] text-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete campaign ${c.name}`}
                          onClick={() => {
                            onUpdateCampaigns((prev) => prev.filter((x) => x.id !== c.id));
                            onToast(`Removed campaign "${c.name}"`);
                          }}
                          className="p-1.5 rounded-lg bg-rose-500 text-white"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }))}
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
          className="fixed inset-0 z-50 bg-[#1F1638]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white border border-[#EAE5FA] rounded-2xl max-w-lg w-full p-6 space-y-4 text-xs shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-3">
              <h3 className="text-lg font-bold text-[#1F1638]">
                {editingId ? 'Edit Ad Campaign' : 'Create Ad Campaign'}
              </h3>
              <button type="button" aria-label="Close ad campaign editor" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#4E426B] mb-1">Campaign Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Diwali Saree Reels Conversion"
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Platform</label>
                  <select
                    value={form.platform}
                    onChange={(e) => setForm((f) => ({ ...f, platform: e.target.value as AdPlatform }))}
                    className="w-full h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-white"
                  >
                    <option value="Instagram">Instagram Ads</option>
                    <option value="Facebook">Facebook Meta Ads</option>
                    <option value="Google">Google Ads</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Objective</label>
                  <select
                    value={form.objective}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        objective: e.target.value as AdCampaign['objective'],
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-white"
                  >
                    <option value="Conversions">Conversions</option>
                    <option value="Catalog Sales">Catalog Sales</option>
                    <option value="Traffic">Traffic</option>
                    <option value="Brand Awareness">Brand Awareness</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Daily Budget (₹) *</label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={form.dailyBudgetInr}
                    onChange={(e) => setForm((f) => ({ ...f, dailyBudgetInr: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Target Landing Hash / URL</label>
                  <input
                    type="text"
                    value={form.targetUrl}
                    onChange={(e) => setForm((f) => ({ ...f, targetUrl: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="h-9 px-4 rounded-xl border border-[#E5DCFA]">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold">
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
