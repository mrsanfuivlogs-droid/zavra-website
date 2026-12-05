import React, { useState } from 'react';
import { CreditCard, Globe2, Plus, Trash2, Truck, X } from 'lucide-react';
import type {
  DeliveryPartner,
  DeliveryRegion,
  GatewayRegion,
  PaymentGatewayConfig,
} from '../../types/zavra';
import { formatPrice } from '../../utils/zavraLogic';

interface DeliveryPaymentViewProps {
  deliveryPartners: DeliveryPartner[];
  paymentGateways: PaymentGatewayConfig[];
  onUpdateDeliveryPartners: React.Dispatch<React.SetStateAction<DeliveryPartner[]>>;
  onUpdatePaymentGateways: React.Dispatch<React.SetStateAction<PaymentGatewayConfig[]>>;
  onToast: (msg: string) => void;
}

export const DeliveryPaymentView: React.FC<DeliveryPaymentViewProps> = ({
  deliveryPartners,
  paymentGateways,
  onUpdateDeliveryPartners,
  onUpdatePaymentGateways,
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

  const filteredPartners = deliveryPartners.filter(
    (p) => regionFilter === 'All' || p.region === regionFilter,
  );
  const filteredGateways = paymentGateways.filter(
    (g) => regionFilter === 'All' || g.region === regionFilter || g.region === 'Both',
  );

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#151311]">
            Delivery Partners &amp; Payment Gateways
          </h1>
          <p className="text-xs text-[#6E655B]">
            Configure India domestic &amp; international couriers plus Razorpay, Stripe, PayPal, UPI, and COD gateways.
          </p>
        </div>

        <div className="inline-flex border border-[#E5DEC9] bg-[#FFFFFF]" role="group" aria-label="Filter logistics region">
          {(['All', 'India', 'International'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegionFilter(r)}
              className={`px-3.5 py-2 text-xs font-medium whitespace-nowrap ${
                regionFilter === r ? 'bg-[#151311] text-[#FAF8F4]' : 'text-[#6E655B] hover:text-[#151311]'
              }`}
            >
              {r === 'All' ? 'All Regions' : r === 'India' ? 'India Domestic' : 'Out of India'}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: DELIVERY PARTNERS */}
      <section className="bg-[#FFFFFF] border border-[#E5DEC9]">
        <div className="p-5 border-b border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Truck className="w-4 h-4 text-[#B08B45]" />
            <div>
              <h2 className="font-serif text-xl font-medium text-[#151311]">
                01. Delivery Partners ({filteredPartners.length})
              </h2>
              <p className="text-xs text-[#6E655B]">
                Control shipping rates, free-delivery thresholds, COD support, and tracking links for India &amp; Overseas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openPartnerModal()}
            className="h-9 px-3.5 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Delivery Partner</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E5DEC9] bg-[#FAF8F4] text-[#6E655B] uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3 font-semibold">Partner</th>
                <th className="py-2.5 px-3 font-semibold">Region &amp; Zones</th>
                <th className="py-2.5 px-3 font-semibold text-right">Base Rate</th>
                <th className="py-2.5 px-3 font-semibold text-right">Free Above</th>
                <th className="py-2.5 px-3 font-semibold">ETA</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {filteredPartners.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAF8F4]">
                  <td className="py-2.5 px-3">
                    <p className="font-semibold text-[#151311]">{p.name}</p>
                    <p className="text-[11px] font-mono text-[#6E655B]">
                      {p.code} · {p.codSupported ? 'COD Enabled' : 'Prepaid Only'}
                    </p>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="inline-flex items-center gap-1 font-medium text-[#151311]">
                      <Globe2 className="w-3 h-3 text-[#B08B45]" />
                      {p.region === 'India' ? 'India' : 'Out of India'}
                    </span>
                    <span className="block text-[11px] text-[#6E655B]">{p.zones}</span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                    {formatPrice(p.baseRateInr, 'INR')}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#6E655B]">
                    {formatPrice(p.freeThresholdInr, 'INR')}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-[#6E655B]">{p.etaDays}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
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
                      className={`px-2.5 py-0.5 border text-[11px] font-medium ${
                        p.active
                          ? 'border-[#16A34A]/40 text-[#16A34A] bg-emerald-50/40'
                          : 'border-[#E5DEC9] text-[#6E655B]'
                      }`}
                    >
                      {p.active ? 'Active' : 'Paused'}
                    </button>
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openPartnerModal(p)}
                        className="px-2.5 py-1 border border-[#E5DEC9] hover:border-[#151311]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${p.name}`}
                        onClick={() => {
                          onUpdateDeliveryPartners((prev) => prev.filter((x) => x.id !== p.id));
                          onToast(`Removed ${p.name}`);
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
      </section>

      {/* SECTION 2: PAYMENT GATEWAYS */}
      <section className="bg-[#FFFFFF] border border-[#E5DEC9]">
        <div className="p-5 border-b border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-4 h-4 text-[#B08B45]" />
            <div>
              <h2 className="font-serif text-xl font-medium text-[#151311]">
                02. Payment Gateways — Razorpay, Stripe, PayPal &amp; COD ({filteredGateways.length})
              </h2>
              <p className="text-xs text-[#6E655B]">
                Manage Indian &amp; international merchant keys, Live/Test modes, supported currencies, and settlement cycles.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openGatewayModal()}
            className="h-9 px-3.5 border border-[#151311] text-[#151311] hover:bg-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Payment Gateway</span>
          </button>
        </div>

        <div className="divide-y divide-[#E5DEC9]">
          {filteredGateways.map((gw) => (
            <div
              key={gw.id}
              className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#FAF8F4]"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm text-[#151311]">{gw.name}</span>
                  <span className="text-xs text-[#6E655B]">·</span>
                  <span className="text-xs font-mono text-[#B08B45]">{gw.provider}</span>
                  <span className="text-xs text-[#6E655B]">·</span>
                  <span className="text-xs text-[#6E655B]">
                    {gw.region === 'India' ? 'India' : gw.region === 'International' ? 'Out of India' : 'India & Global'}
                  </span>
                </div>
                <p className="text-xs font-mono text-[#6E655B] truncate">
                  Key: {gw.publicKey || 'Not configured'} · Merchant: {gw.merchantId || '—'} · Fee: {gw.feePercent}% · {gw.settlementCycle}
                </p>
                <p className="text-[11px] text-[#6E655B]">Currencies: {gw.currencies}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                  className={`px-2.5 py-1 border text-[11px] font-mono font-medium ${
                    gw.mode === 'Live'
                      ? 'border-[#151311] bg-[#151311] text-[#FAF8F4]'
                      : 'border-[#D97706] text-[#D97706]'
                  }`}
                >
                  {gw.mode} Mode
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onUpdatePaymentGateways((prev) =>
                      prev.map((item) =>
                        item.id === gw.id ? { ...item, active: !item.active } : item,
                      ),
                    );
                    onToast(`${gw.name} ${gw.active ? 'disabled' : 'enabled'}`);
                  }}
                  className={`px-2.5 py-1 border text-[11px] font-medium ${
                    gw.active
                      ? 'border-[#16A34A]/40 text-[#16A34A] bg-emerald-50/40'
                      : 'border-[#E5DEC9] text-[#6E655B]'
                  }`}
                >
                  {gw.active ? 'Enabled' : 'Disabled'}
                </button>

                <button
                  type="button"
                  onClick={() => openGatewayModal(gw)}
                  className="px-3 py-1 border border-[#E5DEC9] hover:border-[#151311] text-xs font-medium"
                >
                  Configure
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* MODAL: DELIVERY PARTNER */}
      {partnerModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Configure Delivery Partner"
          className="fixed inset-0 z-50 bg-[#151311]/60 flex items-center justify-center p-4"
          onClick={() => setPartnerModalOpen(false)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E5DEC9] max-w-lg w-full p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-3">
              <h3 className="font-serif text-xl font-medium">
                {editingPartnerId ? 'Edit Delivery Partner' : 'Add Delivery Partner'}
              </h3>
              <button type="button" aria-label="Close partner modal" onClick={() => setPartnerModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSavePartner} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold uppercase text-[10px] mb-1">Partner Name *</label>
                  <input
                    type="text"
                    required
                    value={partnerForm.name}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. DHL Express / Delhivery"
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Region</label>
                  <select
                    value={partnerForm.region}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, region: e.target.value as DeliveryRegion }))}
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] bg-[#FFFFFF]"
                  >
                    <option value="India">India (Domestic)</option>
                    <option value="International">Out of India (International)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Partner Code</label>
                  <input
                    type="text"
                    value={partnerForm.code}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, code: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Base Rate (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={partnerForm.baseRateInr}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, baseRateInr: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Free Shipping Above (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={partnerForm.freeThresholdInr}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, freeThresholdInr: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Estimated Transit ETA</label>
                  <input
                    type="text"
                    value={partnerForm.etaDays}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, etaDays: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Serviceable Zones</label>
                  <input
                    type="text"
                    value={partnerForm.zones}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, zones: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold uppercase text-[10px] mb-1">Tracking URL Template</label>
                  <input
                    type="text"
                    value={partnerForm.trackingUrlTemplate}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, trackingUrlTemplate: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={partnerForm.codSupported}
                    onChange={(e) => setPartnerForm((f) => ({ ...f, codSupported: e.target.checked }))}
                    className="w-4 h-4 accent-[#151311]"
                  />
                  <span>Supports Cash on Delivery</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPartnerModalOpen(false)} className="h-9 px-4 border border-[#E5DEC9]">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-5 bg-[#151311] text-[#FAF8F4] font-semibold uppercase">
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
          className="fixed inset-0 z-50 bg-[#151311]/60 flex items-center justify-center p-4"
          onClick={() => setGatewayModalOpen(false)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E5DEC9] max-w-lg w-full p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-3">
              <h3 className="font-serif text-xl font-medium">
                {editingGatewayId ? 'Configure Payment Gateway' : 'Add Payment Gateway'}
              </h3>
              <button type="button" aria-label="Close gateway modal" onClick={() => setGatewayModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveGateway} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold uppercase text-[10px] mb-1">Gateway Label *</label>
                  <input
                    type="text"
                    required
                    value={gatewayForm.name}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Razorpay India UPI & Cards"
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Provider</label>
                  <select
                    value={gatewayForm.provider}
                    onChange={(e) =>
                      setGatewayForm((f) => ({
                        ...f,
                        provider: e.target.value as PaymentGatewayConfig['provider'],
                      }))
                    }
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] bg-[#FFFFFF]"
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
                  <label className="block font-semibold uppercase text-[10px] mb-1">Coverage Region</label>
                  <select
                    value={gatewayForm.region}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, region: e.target.value as GatewayRegion }))}
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] bg-[#FFFFFF]"
                  >
                    <option value="India">India Only</option>
                    <option value="International">Out of India</option>
                    <option value="Both">India &amp; International</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Public Key / Key ID</label>
                  <input
                    type="text"
                    value={gatewayForm.publicKey}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, publicKey: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Merchant Account ID</label>
                  <input
                    type="text"
                    value={gatewayForm.merchantId}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, merchantId: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Supported Currencies</label>
                  <input
                    type="text"
                    value={gatewayForm.currencies}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, currencies: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Gateway Fee %</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={gatewayForm.feePercent}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, feePercent: Number(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setGatewayModalOpen(false)} className="h-9 px-4 border border-[#E5DEC9]">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-5 bg-[#151311] text-[#FAF8F4] font-semibold uppercase">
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
