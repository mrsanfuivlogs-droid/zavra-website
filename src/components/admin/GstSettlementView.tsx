import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  IndianRupee,
  Landmark,
  ReceiptText,
} from 'lucide-react';
import type {
  CurrencyCode,
  GstSettlementRecord,
  OrderRecord,
  Product,
  SiteConfig,
} from '../../types/zavra';
import { formatPrice } from '../../utils/zavraLogic';
import { buildCsvDownload, computeLiveGstFromOrders } from '../../utils/adminAnalytics';
import { AdminKpiStrip } from './AdminKpiStrip';

interface GstSettlementViewProps {
  orders: OrderRecord[];
  settlements: GstSettlementRecord[];
  products: Product[];
  siteConfig: SiteConfig;
  currency: CurrencyCode;
  onUpdateSettlements: React.Dispatch<React.SetStateAction<GstSettlementRecord[]>>;
  onUpdateSiteConfig: React.Dispatch<React.SetStateAction<SiteConfig>>;
  onToast: (msg: string) => void;
}

export const GstSettlementView: React.FC<GstSettlementViewProps> = ({
  orders,
  settlements,
  products,
  siteConfig,
  currency,
  onUpdateSettlements,
  onUpdateSiteConfig,
  onToast,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [regionFilter, setRegionFilter] = useState<string>('ALL');

  const gstSummary = useMemo(
    () => computeLiveGstFromOrders(orders, settlements, products),
    [orders, settlements, products],
  );

  const filteredSettlements = useMemo(
    () =>
      settlements.filter((s) => {
        if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
        if (regionFilter !== 'ALL' && s.region !== regionFilter) return false;
        return true;
      }),
    [settlements, statusFilter, regionFilter],
  );

  const handleExportGstr1 = () => {
    const csv = buildCsvDownload(
      [
        'Settlement ID',
        'Gateway',
        'Region',
        'Period',
        'Gross (INR)',
        'Taxable Value (INR)',
        'CGST (INR)',
        'SGST (INR)',
        'IGST (INR)',
        'Gateway Fee (INR)',
        'Net Settled (INR)',
        'Payout Date',
        'UTR',
        'Status',
      ],
      filteredSettlements.map((s) => [
        s.settlementId,
        s.gateway,
        s.region,
        s.periodLabel,
        s.grossAmountInr,
        s.taxableValueInr,
        s.cgstInr,
        s.sgstInr,
        s.igstInr,
        s.gatewayFeeInr,
        s.netSettledInr,
        s.payoutDate,
        s.utrNumber,
        s.status,
      ]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zavra-gst-settlement-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    onToast('Downloaded GSTR-1 & Settlement CSV');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1F1638]">GST Report &amp; Gateway Settlement</h1>
          <p className="text-xs text-[#6B5F86]">
            CGST / SGST / IGST tax summary, HSN inventory slabs &amp; gateway payout reconciliation
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportGstr1}
          className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
        >
          <Download className="w-4 h-4" />
          <span>Export GSTR-1 CSV</span>
        </button>
      </div>

      <AdminKpiStrip
        items={[
          { label: 'Taxable Turnover', value: formatPrice(gstSummary.taxableInr, currency), subtext: `Gross ${formatPrice(gstSummary.grossInr, currency)}`, tone: 'violet', icon: IndianRupee },
          { label: 'Total GST Collected', value: formatPrice(gstSummary.totalGstInr, currency), subtext: `CGST + SGST + IGST`, tone: 'blue', icon: ReceiptText },
          { label: 'Settled Payouts', value: formatPrice(gstSummary.netSettledInr, currency), subtext: 'Bank UTR reconciled', tone: 'emerald', icon: CheckCircle2 },
          { label: 'Pending Settlement', value: formatPrice(gstSummary.pendingSettlementInr, currency), subtext: `Fees: ${formatPrice(gstSummary.gatewayFeesInr, currency)}`, tone: 'amber', icon: Clock },
        ]}
      />

      {/* GSTIN Quick Config Bar */}
      <div className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div>
          <label className="block font-semibold text-[#4E426B] mb-1">
            Registered Legal Business Name
          </label>
          <input
            type="text"
            value={siteConfig.legalBusinessName ?? 'ZAVRA Couture & Exports Pvt. Ltd.'}
            onChange={(e) =>
              onUpdateSiteConfig((f) => ({ ...f, legalBusinessName: e.target.value }))
            }
            className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#4E426B] mb-1">
            GSTIN Number (15-Digit Indian Tax ID)
          </label>
          <input
            type="text"
            value={siteConfig.gstin ?? ''}
            placeholder="Enter 15-digit GSTIN"
            onChange={(e) =>
              onUpdateSiteConfig((f) => ({ ...f, gstin: e.target.value.toUpperCase() }))
            }
            className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono uppercase"
          />
        </div>
      </div>

      {/* Settlement Ledger */}
      <section className="bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#F0EBFC] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Landmark className="w-4 h-4 text-[#7C3AED]" />
            <h2 className="text-sm font-bold text-[#1F1638]">Payment Gateway Settlement Ledger</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Filter settlement region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
            >
              <option value="ALL">All Regions</option>
              <option value="India">India (GST)</option>
              <option value="International">International (0% Export LUT)</option>
            </select>
            <select
              aria-label="Filter settlement status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
            >
              <option value="ALL">All Statuses</option>
              <option value="Settled">Settled</option>
              <option value="Processing">Processing</option>
              <option value="On Hold">On Hold</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#F0EBFC] bg-[#FAF8FF] text-[#6B5F86] text-[11px] font-semibold">
                <th className="py-3 px-4">Settlement &amp; Gateway</th>
                <th className="py-3 px-3">Period</th>
                <th className="py-3 px-3 text-right">Taxable</th>
                <th className="py-3 px-3 text-right">GST (C/S/I)</th>
                <th className="py-3 px-3 text-right">Fee</th>
                <th className="py-3 px-3 text-right">Net Payout</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFFC]">
              {filteredSettlements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 px-4 text-center text-xs text-[#6B5F86]">
                    No gateway payout settlements recorded yet (₹0). Real order tax &amp; settlement calculations update above automatically when orders are placed.
                  </td>
                </tr>
              ) : (
                filteredSettlements.map((s) => {
                const gstTotal = s.cgstInr + s.sgstInr + s.igstInr;
                return (
                  <tr key={s.id} className="hover:bg-[#FAF8FF]">
                    <td className="py-3 px-4">
                      <p className="font-mono font-bold text-[#5B21B6]">{s.settlementId}</p>
                      <p className="text-[11px] text-[#6B5F86]">
                        {s.gateway} · UTR: <span className="font-mono">{s.utrNumber}</span>
                      </p>
                    </td>
                    <td className="py-3 px-3 text-[#4E426B]">
                      {s.periodLabel}
                      <span className="block text-[10px] text-[#6B5F86]">Payout {s.payoutDate}</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {formatPrice(s.taxableValueInr, currency)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {s.region === 'International' ? (
                        <span className="text-[#6B5F86]">0% Export LUT</span>
                      ) : (
                        formatPrice(gstTotal, currency)
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#6B5F86]">
                      −{formatPrice(s.gatewayFeeInr, currency)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-[#1F1638]">
                      {formatPrice(s.netSettledInr, currency)}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Settlement status for ${s.settlementId}`}
                        value={s.status}
                        onChange={(e) => {
                          const next = e.target.value as GstSettlementRecord['status'];
                          onUpdateSettlements((prev) =>
                            prev.map((row) =>
                              row.id === s.id
                                ? {
                                    ...row,
                                    status: next,
                                    utrNumber:
                                      next === 'Settled' && row.utrNumber.startsWith('PENDING')
                                        ? `HDFC${Date.now().toString().slice(-8)}`
                                        : row.utrNumber,
                                  }
                                : row,
                            ),
                          );
                          onToast(`${s.settlementId} → ${next}`);
                        }}
                        className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold bg-white ${
                          s.status === 'Settled'
                            ? 'border-emerald-200 text-emerald-700'
                            : s.status === 'Processing'
                              ? 'border-amber-200 text-amber-800'
                              : 'border-rose-200 text-rose-700'
                        }`}
                      >
                        <option value="Settled">Settled</option>
                        <option value="Processing">Processing</option>
                        <option value="On Hold">On Hold</option>
                      </select>
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </section>

      {/* HSN Tax Slab Breakdown */}
      <section className="bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#F0EBFC] flex items-center gap-2">
          <ReceiptText className="w-4 h-4 text-[#7C3AED]" />
          <h2 className="text-sm font-bold text-[#1F1638]">
            HSN Code &amp; GST Slab Summary (Live Catalogue)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#F0EBFC] bg-[#FAF8FF] text-[#6B5F86] text-[11px] font-semibold">
                <th className="py-3 px-4">HSN Code</th>
                <th className="py-3 px-3">Category Description</th>
                <th className="py-3 px-3 text-right">GST Slab</th>
                <th className="py-3 px-3 text-right">Active SKUs</th>
                <th className="py-3 px-4 text-right">Stock Valuation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFFC]">
              {gstSummary.hsnBreakdown.map((row) => (
                <tr key={row.hsn} className="hover:bg-[#FAF8FF]">
                  <td className="py-2.5 px-4 font-mono font-bold text-[#1F1638]">{row.hsn}</td>
                  <td className="py-2.5 px-3 text-[#4E426B]">{row.label}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#7C3AED] font-bold">
                    {row.gstRate}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.productCount}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold">
                    {formatPrice(row.inventoryValueInr, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
