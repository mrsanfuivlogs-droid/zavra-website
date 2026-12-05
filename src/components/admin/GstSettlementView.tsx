import React, { useMemo, useState } from 'react';
import { Download, Landmark, ReceiptText } from 'lucide-react';
import type { CurrencyCode, GstSettlementRecord, Product, SiteConfig } from '../../types/zavra';
import { formatPrice } from '../../utils/zavraLogic';
import { buildCsvDownload, computeGstSummary } from '../../utils/adminAnalytics';

interface GstSettlementViewProps {
  settlements: GstSettlementRecord[];
  products: Product[];
  siteConfig: SiteConfig;
  currency: CurrencyCode;
  onUpdateSettlements: React.Dispatch<React.SetStateAction<GstSettlementRecord[]>>;
  onUpdateSiteConfig: React.Dispatch<React.SetStateAction<SiteConfig>>;
  onToast: (msg: string) => void;
}

export const GstSettlementView: React.FC<GstSettlementViewProps> = ({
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
    () => computeGstSummary(settlements, products),
    [settlements, products],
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#151311]">
            GST Report &amp; Gateway Settlement
          </h1>
          <p className="text-xs text-[#6E655B]">
            CGST / SGST / IGST tax summary, HSN inventory slabs, and Razorpay / Stripe / COD payout reconciliation.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportGstr1}
          className="h-9 px-3.5 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-[#D4B679]" />
          <span>Export GSTR-1 CSV</span>
        </button>
      </div>

      {/* GSTIN Quick Config Bar */}
      <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="block font-semibold uppercase tracking-wider text-[10px] text-[#6E655B] mb-1">
            Registered Legal Business Name
          </label>
          <input
            type="text"
            value={siteConfig.legalBusinessName ?? 'ZAVRA Couture & Exports Pvt. Ltd.'}
            onChange={(e) =>
              onUpdateSiteConfig((f) => ({ ...f, legalBusinessName: e.target.value }))
            }
            className="w-full h-9 px-3 border border-[#E5DEC9]"
          />
        </div>
        <div>
          <label className="block font-semibold uppercase tracking-wider text-[10px] text-[#6E655B] mb-1">
            GSTIN Number (15-Digit Indian Tax ID)
          </label>
          <input
            type="text"
            value={siteConfig.gstin ?? '19AAACZ4829K1Z5'}
            onChange={(e) =>
              onUpdateSiteConfig((f) => ({ ...f, gstin: e.target.value.toUpperCase() }))
            }
            className="w-full h-9 px-3 border border-[#E5DEC9] font-mono uppercase"
          />
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5DEC9] bg-[#FFFFFF] divide-y lg:divide-y-0 lg:divide-x divide-[#E5DEC9]">
        <div className="p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E655B] font-semibold">
            Taxable Turnover
          </p>
          <p className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#151311]">
            {formatPrice(gstSummary.taxableInr, currency)}
          </p>
          <p className="mt-1 text-[11px] text-[#6E655B]">Gross {formatPrice(gstSummary.grossInr, currency)}</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E655B] font-semibold">
            Total GST Collected
          </p>
          <p className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#151311]">
            {formatPrice(gstSummary.totalGstInr, currency)}
          </p>
          <p className="mt-1 text-[11px] text-[#6E655B] font-mono tabular-nums">
            C: {formatPrice(gstSummary.cgstInr, 'INR')} · S: {formatPrice(gstSummary.sgstInr, 'INR')} · I: {formatPrice(gstSummary.igstInr, 'INR')}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E655B] font-semibold">
            Settled Payouts
          </p>
          <p className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#16A34A]">
            {formatPrice(gstSummary.netSettledInr, currency)}
          </p>
          <p className="mt-1 text-[11px] text-[#6E655B]">Bank UTR reconciled</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E655B] font-semibold">
            Pending Settlement
          </p>
          <p className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#D97706]">
            {formatPrice(gstSummary.pendingSettlementInr, currency)}
          </p>
          <p className="mt-1 text-[11px] text-[#6E655B]">
            Gateway fees: {formatPrice(gstSummary.gatewayFeesInr, currency)}
          </p>
        </div>
      </div>

      {/* Settlement Ledger */}
      <section className="bg-[#FFFFFF] border border-[#E5DEC9]">
        <div className="p-4 border-b border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Landmark className="w-4 h-4 text-[#B08B45]" />
            <h2 className="font-serif text-xl font-medium text-[#151311]">
              Payment Gateway Settlement Ledger
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Filter settlement region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="h-8 px-2.5 border border-[#E5DEC9] bg-[#FFFFFF]"
            >
              <option value="ALL">All Regions</option>
              <option value="India">India (GST)</option>
              <option value="International">International (0% Export LUT)</option>
            </select>
            <select
              aria-label="Filter settlement status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 px-2.5 border border-[#E5DEC9] bg-[#FFFFFF]"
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
              <tr className="border-b border-[#E5DEC9] bg-[#FAF8F4] text-[#6E655B] uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3 font-semibold">Settlement &amp; Gateway</th>
                <th className="py-2.5 px-3 font-semibold">Period</th>
                <th className="py-2.5 px-3 font-semibold text-right">Taxable</th>
                <th className="py-2.5 px-3 font-semibold text-right">GST (C/S/I)</th>
                <th className="py-2.5 px-3 font-semibold text-right">Fee</th>
                <th className="py-2.5 px-3 font-semibold text-right">Net Payout</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {filteredSettlements.map((s) => {
                const gstTotal = s.cgstInr + s.sgstInr + s.igstInr;
                return (
                  <tr key={s.id} className="hover:bg-[#FAF8F4]">
                    <td className="py-2.5 px-3">
                      <p className="font-mono font-semibold text-[#151311]">{s.settlementId}</p>
                      <p className="text-[11px] text-[#6E655B]">
                        {s.gateway} · UTR: <span className="font-mono">{s.utrNumber}</span>
                      </p>
                    </td>
                    <td className="py-2.5 px-3 text-[#6E655B]">
                      {s.periodLabel}
                      <span className="block text-[10px]">Payout {s.payoutDate}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatPrice(s.taxableValueInr, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {s.region === 'International' ? (
                        <span className="text-[#6E655B]">0% Export LUT</span>
                      ) : (
                        formatPrice(gstTotal, currency)
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#6E655B]">
                      −{formatPrice(s.gatewayFeeInr, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#151311]">
                      {formatPrice(s.netSettledInr, currency)}
                    </td>
                    <td className="py-2.5 px-3">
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
                        className={`h-8 px-2 border text-[11px] font-medium bg-[#FFFFFF] ${
                          s.status === 'Settled'
                            ? 'border-[#16A34A]/50 text-[#16A34A]'
                            : s.status === 'Processing'
                              ? 'border-[#D97706]/50 text-[#D97706]'
                              : 'border-[#DC2626]/50 text-[#DC2626]'
                        }`}
                      >
                        <option value="Settled">Settled</option>
                        <option value="Processing">Processing</option>
                        <option value="On Hold">On Hold</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* HSN Tax Slab Breakdown */}
      <section className="bg-[#FFFFFF] border border-[#E5DEC9]">
        <div className="p-4 border-b border-[#E5DEC9] flex items-center gap-2">
          <ReceiptText className="w-4 h-4 text-[#B08B45]" />
          <h2 className="font-serif text-xl font-medium text-[#151311]">
            HSN Code &amp; GST Slab Summary (Live Catalogue)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E5DEC9] bg-[#FAF8F4] text-[#6E655B] uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3 font-semibold">HSN Code</th>
                <th className="py-2.5 px-3 font-semibold">Category Description</th>
                <th className="py-2.5 px-3 font-semibold text-right">GST Slab</th>
                <th className="py-2.5 px-3 font-semibold text-right">Active SKUs</th>
                <th className="py-2.5 px-3 font-semibold text-right">Stock Valuation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {gstSummary.hsnBreakdown.map((row) => (
                <tr key={row.hsn} className="hover:bg-[#FAF8F4]">
                  <td className="py-2.5 px-3 font-mono font-semibold text-[#151311]">{row.hsn}</td>
                  <td className="py-2.5 px-3 text-[#151311]">{row.label}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#B08B45] font-semibold">
                    {row.gstRate}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.productCount}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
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
