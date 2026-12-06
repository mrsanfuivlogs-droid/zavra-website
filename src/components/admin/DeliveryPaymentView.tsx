import React, { useState } from 'react';
import {
  CreditCard,
  Edit3,
  Globe2,
  Plus,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type {
  DeliveryPartner,
  DeliveryRegion,
  GatewayRegion,
  PaymentGatewayConfig,
  SiteConfig,
} from '../../types/zavra';
import { formatPrice } from '../../utils/zavraLogic';

interface DeliveryPaymentViewProps {
  deliveryPartners: DeliveryPartner[];
  paymentGateways: PaymentGatewayConfig[];
  siteConfig?: SiteConfig;
  onUpdateDeliveryPartners: React.Dispatch<React.SetStateAction<DeliveryPartner[]>>;
  onUpdatePaymentGateways: React.Dispatch<React.SetStateAction<PaymentGatewayConfig[]>>;
  onUpdateSiteConfig?: React.Dispatch<React.SetStateAction<SiteConfig>>;
  onToast: (msg: string) => void;
}

export const DeliveryPaymentView: React.FC<DeliveryPaymentViewProps> = ({
  deliveryPartners,
  paymentGateways,
  siteConfig,
  onUpdateDeliveryPartners,
  onUpdatePaymentGateways,
  onUpdateSiteConfig,
  onToast,
}) => {
  const [regionFilter, setRegionFilter] = useState<'All' | 'India' | 'International'>('All');

  // Delivery modal state
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [editingPartnerId, setEditingPartnerId] = useState<string | null>(null);
  const [partnerForm, setPartnerForm] = useState<Omit<DeliveryPartner, 'id'>>({
    name: '',
    region: 'India',
    code: '',
    baseRateInr: 95,
    freeThresholdInr: 2999,
    etaDays: '2-4 Days',
    codSupported: true,
    trackingUrlTemplate: '',
    zones: 'Pan-India',
    active: true,
  });

  // Gateway modal state
  const [gatewayModalOpen, setGatewayModalOpen] = useState(false);
  const [editingGatewayId, setEditingGatewayId] = useState<string | null>(null);
  const [gatewayForm, setGatewayForm] = useState<Omit<PaymentGatewayConfig, 'id'>>({
    name: '',
    provider: 'Razorpay',
    region: 'India',
    mode: 'Live',
    publicKey: '',
    merchantId: '',
    feePercent: 2.0,
    currencies: 'INR',
    settlementCycle: 'T+2 Days',
    active: true,
  });

  const filteredPartners = deliveryPartners
    .filter((p) => regionFilter === 'All' || p.region === regionFilter)
    .sort((a, b) => Number(a.baseRateInr || 0) - Number(b.baseRateInr || 0));
  const filteredGateways = paymentGateways.filter(
    (g) => regionFilter === 'All' || g.region === regionFilter || g.region === 'Both',
  );

  const cheapestIndiaRate = deliveryPartners
    .filter((p) => p.active && p.region === 'India')
    .reduce((min, p) => Math.min(min, Number(p.baseRateInr || 0)), Infinity);
  const cheapestIntlRate = deliveryPartners
    .filter((p) => p.active && p.region === 'International')
    .reduce((min, p) => Math.min(min, Number(p.baseRateInr || 0)), Infinity);

  const openPartnerModal = (partner?: DeliveryPartner) => {
    if (partner) {
      setEditingPartnerId(partner.id);
      setPartnerForm({ ...partner });
    } else {
      setEditingPartnerId(null);
      setPartnerForm({
        name: '',
        region: regionFilter === 'International' ? 'International' : 'India',
        code: '',
        baseRateInr: regionFilter === 'International' ? 2100 : 95,
        freeThresholdInr: regionFilter === 'International' ? 32000 : 2999,
        etaDays: regionFilter === 'International' ? '4-6 Days' : '2-4 Days',
        codSupported: regionFilter !== 'International',
        trackingUrlTemplate: 'https://track.zavra.in/{awb}',
        zones: regionFilter === 'International' ? 'USA, UK, UAE, EU, APAC' : 'Pan-India',
        active: true,
      });
    }
    setPartnerModalOpen(true);
  };

  const handleSavePartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerForm.name.trim()) return;
    const saved: DeliveryPartner = {
      ...partnerForm,
      id: editingPartnerId || `dp-${Date.now()}`,
      name: partnerForm.name.trim(),
      code: partnerForm.code.trim() || `ZP-${Date.now().toString().slice(-4)}`,
    };
    onUpdateDeliveryPartners((prev) =>
      editingPartnerId ? prev.map((p) => (p.id === editingPartnerId ? saved : p)) : [saved, ...prev],
    );
    setPartnerModalOpen(false);
    onToast(`Saved delivery partner "${saved.name}"`);
  };

  const openGatewayModal = (gw?: PaymentGatewayConfig) => {
    if (gw) {
      setEditingGatewayId(gw.id);
      setGatewayForm({ ...gw });
    } else {
      setEditingGatewayId(null);
      setGatewayForm({
        name: '',
        provider: 'Razorpay',
        region: regionFilter === 'International' ? 'International' : 'India',
        mode: 'Live',
        publicKey: '',
        merchantId: '',
        feePercent: 2.0,
        currencies: regionFilter === 'International' ? 'USD, EUR, GBP, AED' : 'INR',
        settlementCycle: 'T+2 Business Days',
        active: true,
      });
    }
    setGatewayModalOpen(true);
  };

  const handleSaveGateway = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gatewayForm.name.trim()) return;
    const saved: PaymentGatewayConfig = {
      ...gatewayForm,
      id: editingGatewayId || `pg-${Date.now()}`,
      name: gatewayForm.name.trim(),
    };
    onUpdatePaymentGateways((prev) =>
      editingGatewayId ? prev.map((g) => (g.id === editingGatewayId ? saved : g)) : [saved, ...prev],
    );
    setGatewayModalOpen(false);
    onToast(`Saved payment gateway "${saved.name}"`);
  };

  const toggleSiteFlag = (
    key: 'codOn' | 'upiOn' | 'walletOn' | 'bankOn',
    label: string,
  ) => {
    if (!siteConfig || !onUpdateSiteConfig) return;
    const next = !siteConfig[key];
    onUpdateSiteConfig((prev) => ({ ...prev, [key]: next }));
    onToast(`${label} ${next ? 'enabled' : 'disabled'} on checkout`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1F1638] leading-tight">
            Payment &amp; Delivery Settings
          </h1>
          <p className="text-xs text-[#6B5F86]">
            Manage Razorpay, Stripe, PayPal, UPI, COD &amp; India / International logistics couriers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-white border border-[#EAE5FA] p-1 rounded-xl" role="group" aria-label="Filter logistics region">
            {(['All', 'India', 'International'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRegionFilter(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  regionFilter === r ? 'bg-[#7C3AED] text-white' : 'text-[#5B21B6] hover:bg-[#F5F0FF]'
                }`}
              >
                {r === 'All' ? 'All Regions' : r === 'India' ? 'National (India)' : 'International'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => openGatewayModal()}
            className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Payment Method</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-5">
          {/* Payment Partners Table */}
          <section className="bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#F0EBFC] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#7C3AED]" />
                <h2 className="text-sm font-bold text-[#1F1638]">
                  Payment Gateways ({filteredGateways.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openGatewayModal()}
                className="px-3 py-1.5 rounded-xl bg-[#F5F0FF] hover:bg-[#EDE9FE] text-[#5B21B6] text-xs font-semibold"
              >
                + Add Gateway
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF8FF] border-b border-[#F0EBFC] text-[#6B5F86] text-[11px] font-semibold">
                    <th className="py-3 px-4">Gateway</th>
                    <th className="py-3 px-3">Mode</th>
                    <th className="py-3 px-3">Fee / Currencies</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EFFC]">
                  {filteredGateways.map((gw) => (
                    <tr key={gw.id} className="hover:bg-[#FAF8FF]">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#1F1638]">{gw.name}</p>
                        <p className="text-[11px] text-[#6B5F86] font-mono">
                          {gw.provider} · Key: {gw.publicKey || 'Configure public key'}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdatePaymentGateways((prev) =>
                              prev.map((item) =>
                                item.id === gw.id
                                  ? { ...item, mode: item.mode === 'Live' ? 'Test' : 'Live' }
                                  : item,
                              ),
                            );
                            onToast(`${gw.name} switched to ${gw.mode === 'Live' ? 'Test' : 'Live'} mode`);
                          }}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            gw.mode === 'Live'
                              ? 'bg-[#7C3AED] text-white'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {gw.mode}
                        </button>
                      </td>
                      <td className="py-3 px-3 text-[#4E426B]">
                        <p className="font-semibold tabular-nums">{gw.feePercent}% fee</p>
                        <p className="text-[11px] text-[#6B5F86]">{gw.currencies}</p>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={gw.active}
                          aria-label={`Toggle ${gw.name}`}
                          onClick={() => {
                            onUpdatePaymentGateways((prev) =>
                              prev.map((item) =>
                                item.id === gw.id ? { ...item, active: !item.active } : item,
                              ),
                            );
                            onToast(`${gw.name} ${gw.active ? 'disabled' : 'enabled'}`);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            gw.active
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              gw.active ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {gw.active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          aria-label={`Edit ${gw.name}`}
                          onClick={() => openGatewayModal(gw)}
                          className="p-1.5 rounded-lg bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Delivery Partners Table */}
          <section className="bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#F0EBFC] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#7C3AED]" />
                <h2 className="text-sm font-bold text-[#1F1638]">
                  Delivery Partners ({filteredPartners.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openPartnerModal()}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Delivery Partner</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF8FF] border-b border-[#F0EBFC] text-[#6B5F86] text-[11px] font-semibold">
                    <th className="py-3 px-4">Courier</th>
                    <th className="py-3 px-3">Coverage</th>
                    <th className="py-3 px-3 text-right">Base Rate</th>
                    <th className="py-3 px-3">ETA</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EFFC]">
                  {filteredPartners.map((p) => {
                    const isCheapest =
                      p.active &&
                      ((p.region === 'India' && Number(p.baseRateInr) === cheapestIndiaRate) ||
                        (p.region === 'International' && Number(p.baseRateInr) === cheapestIntlRate));
                    return (
                    <tr key={p.id} className="hover:bg-[#FAF8FF]">
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-bold text-[#1F1638]">{p.name}</p>
                          {isCheapest && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              Cheapest Rate
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-[#6B5F86]">
                          {p.code} · {p.codSupported ? 'COD Ready' : 'Prepaid'}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#5B21B6]">
                          <Globe2 className="w-3 h-3" />
                          {p.region === 'India' ? 'National (India)' : 'International'}
                        </span>
                        <span className="block text-[11px] text-[#6B5F86]">{p.zones}</span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold">
                        {formatPrice(p.baseRateInr, 'INR')}
                      </td>
                      <td className="py-3 px-3 text-[#4E426B]">{p.etaDays}</td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateDeliveryPartners((prev) =>
                              prev.map((item) =>
                                item.id === p.id ? { ...item, active: !item.active } : item,
                              ),
                            );
                            onToast(`${p.name} ${p.active ? 'paused' : 'activated'}`);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            p.active
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              p.active ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {p.active ? 'Active' : 'Paused'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Edit ${p.name}`}
                            onClick={() => openPartnerModal(p)}
                            className="p-1.5 rounded-lg bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${p.name}`}
                            onClick={() => {
                              onUpdateDeliveryPartners((prev) => prev.filter((x) => x.id !== p.id));
                              onToast(`Removed ${p.name}`);
                            }}
                            className="p-1.5 rounded-lg bg-rose-500 text-white hover:bg-rose-600"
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
          </section>
        </div>

        {/* Right Rail: Checkout Quick Settings & Free Delivery Threshold */}
        <aside className="xl:col-span-4 space-y-4">
          {siteConfig && onUpdateSiteConfig && (
            <div className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-[#1F1638]">Quick Checkout Settings</h3>
              <p className="text-[11px] text-[#6B5F86]">
                Directly toggles available payment options on ZAVRA customer checkout
              </p>
              <div className="space-y-2.5 pt-1">
                {(
                  [
                    ['codOn', 'Cash on Delivery (COD)'],
                    ['upiOn', 'UPI Instant Payments'],
                    ['walletOn', 'Digital Wallets'],
                    ['bankOn', 'NetBanking / Bank Transfer'],
                  ] as const
                ).map(([key, label]) => {
                  const enabled = Boolean(siteConfig[key]);
                  return (
                    <button
                      key={key}
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => toggleSiteFlag(key, label)}
                      className="w-full p-3 rounded-xl bg-[#FAF8FF] border border-[#EAE5FA] flex items-center justify-between text-xs font-semibold text-[#1F1638]"
                    >
                      <span>{label}</span>
                      <span
                        className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                          enabled ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-[#1F1638]">Delivery Coverage &amp; Free Threshold</h3>
            <p className="text-xs text-[#6B5F86]">
              Complimentary Pan-India delivery threshold synced with cart &amp; checkout totals.
            </p>
            {siteConfig && onUpdateSiteConfig && (
              <div className="space-y-2">
                <label className="block text-[11px] font-semibold text-[#4E426B]">
                  Free Delivery Above (₹ INR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={siteConfig.freeDeliveryThresholdInr ?? 2999}
                  onChange={(e) =>
                    onUpdateSiteConfig((prev) => ({
                      ...prev,
                      freeDeliveryThresholdInr: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono text-sm font-bold text-[#5B21B6]"
                />
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* MODAL: DELIVERY PARTNER */}
      {partnerModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Configure Delivery Partner"
          className="fixed inset-0 z-50 bg-[#1F1638]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPartnerModalOpen(false)}
        >
          <div
            className="bg-white border border-[#EAE5FA] rounded-2xl max-w-lg w-full p-6 space-y-4 text-xs shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-3">
              <h3 className="text-lg font-bold text-[#1F1638]">
                {editingPartnerId ? 'Edit Delivery Partner' : 'Add Delivery Partner'}
              </h3>
              <button type="button" aria-label="Close partner modal" onClick={() => setPartnerModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSavePartner} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#4E426B] mb-1">Partner Name *</label>
                  <input
                    type="text"
                    required
                    value={partnerForm.name}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. DHL Express / Delhivery"
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Region</label>
                  <select
                    value={partnerForm.region}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, region: e.target.value as DeliveryRegion }))}
                    className="w-full h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-white"
                  >
                    <option value="India">India (Domestic)</option>
                    <option value="International">Out of India (International)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Partner Code</label>
                  <input
                    type="text"
                    value={partnerForm.code}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, code: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Base Rate (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={partnerForm.baseRateInr}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, baseRateInr: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Free Shipping Above (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={partnerForm.freeThresholdInr}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, freeThresholdInr: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Estimated Transit ETA</label>
                  <input
                    type="text"
                    value={partnerForm.etaDays}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, etaDays: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Serviceable Zones</label>
                  <input
                    type="text"
                    value={partnerForm.zones}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, zones: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA]"
                  />
                </div>
                <label className="sm:col-span-2 flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={partnerForm.codSupported}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, codSupported: e.target.checked }))}
                    className="w-4 h-4 accent-[#7C3AED]"
                  />
                  <span>Supports Cash on Delivery</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPartnerModalOpen(false)} className="h-9 px-4 rounded-xl border border-[#E5DCFA]">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold">
                  Save Partner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PAYMENT GATEWAY */}
      {gatewayModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Configure Payment Gateway"
          className="fixed inset-0 z-50 bg-[#1F1638]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setGatewayModalOpen(false)}
        >
          <div
            className="bg-white border border-[#EAE5FA] rounded-2xl max-w-lg w-full p-6 space-y-4 text-xs shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-3">
              <h3 className="text-lg font-bold text-[#1F1638]">
                {editingGatewayId ? 'Configure Payment Gateway' : 'Add Payment Gateway'}
              </h3>
              <button type="button" aria-label="Close gateway modal" onClick={() => setGatewayModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveGateway} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#4E426B] mb-1">Gateway Label *</label>
                  <input
                    type="text"
                    required
                    value={gatewayForm.name}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Razorpay India UPI & Cards"
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Provider</label>
                  <select
                    value={gatewayForm.provider}
                    onChange={(e) =>
                      setGatewayForm((f) => ({
                        ...f,
                        provider: e.target.value as PaymentGatewayConfig['provider'],
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-white"
                  >
                    <option value="Razorpay">Razorpay</option>
                    <option value="Stripe">Stripe</option>
                    <option value="PayPal">PayPal</option>
                    <option value="PhonePe">PhonePe</option>
                    <option value="Cashfree">Cashfree</option>
                    <option value="COD">COD</option>
                    <option value="Wire">International Wire</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Coverage Region</label>
                  <select
                    value={gatewayForm.region}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, region: e.target.value as GatewayRegion }))}
                    className="w-full h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-white"
                  >
                    <option value="India">India Only</option>
                    <option value="International">Out of India</option>
                    <option value="Both">India &amp; International</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Public Key / Key ID</label>
                  <input
                    type="text"
                    value={gatewayForm.publicKey}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, publicKey: e.target.value }))}
                    placeholder="Public publishable key ID only"
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Merchant Account ID</label>
                  <input
                    type="text"
                    value={gatewayForm.merchantId}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, merchantId: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Supported Currencies</label>
                  <input
                    type="text"
                    value={gatewayForm.currencies}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, currencies: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Gateway Fee %</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={gatewayForm.feePercent}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, feePercent: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setGatewayModalOpen(false)} className="h-9 px-4 rounded-xl border border-[#E5DCFA]">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold">
                  Save Gateway
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
