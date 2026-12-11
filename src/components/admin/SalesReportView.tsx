import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  IndianRupee,
  PackageCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { CurrencyCode, OrderRecord, Product } from '../../types/zavra';
import { formatPrice } from '../../utils/zavraLogic';
import {
  buildCsvDownload,
  buildLiveOrdersReportSeries,
  type SalesChannelFilter,
  type SalesTimeframe,
} from '../../utils/adminAnalytics';
import { AdminKpiStrip } from './AdminKpiStrip';

interface SalesReportViewProps {
  orders: OrderRecord[];
  products: Product[];
  currency: CurrencyCode;
  onToast: (msg: string) => void;
}

export const SalesReportView: React.FC<SalesReportViewProps> = ({
  orders,
  products,
  currency,
  onToast,
}) => {
  const [timeframe, setTimeframe] = useState<SalesTimeframe>('7d');
  const [channel, setChannel] = useState<SalesChannelFilter>('all');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const report = useMemo(
    () => buildLiveOrdersReportSeries(timeframe, channel, orders),
    [timeframe, channel, orders],
  );

  const categoryBreakdown = useMemo(() => {
    const counts = new Map<string, { name: string; skuCount: number; estValue: number }>();
    for (const p of products) {
      const key = p.c || 'other';
      const cur = counts.get(key) || { name: key.toUpperCase(), skuCount: 0, estValue: 0 };
      cur.skuCount += 1;
      cur.estValue += p.p * Math.max(1, p.st ?? 1);
      counts.set(key, cur);
    }
    return Array.from(counts.values()).sort((a, b) => b.estValue - a.estValue);
  }, [products]);

  const handleExportCsv = () => {
    const csv = buildCsvDownload(
      ['Period', 'Gross Sales (INR)', 'Net Revenue (INR)', 'India Sales (INR)', 'International Sales (INR)', 'Orders'],
      report.points.map((pt) => [
        pt.label,
        pt.grossSalesInr,
        pt.netRevenueInr,
        pt.indiaSalesInr,
        pt.intlSalesInr,
        pt.ordersCount,
      ]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `zavra-sales-report-${timeframe}-${channel}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onToast('Downloaded Sales Report CSV');
  };

  // SVG Chart Geometry
  const svgW = 860;
  const svgH = 290;
  const padL = 64;
  const padR = 24;
  const padT = 24;
  const padB = 38;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const maxGross = Math.max(1000, ...report.points.map((p) => p.grossSalesInr)) * 1.12;
  const getX = (idx: number) =>
    report.points.length <= 1
      ? padL + plotW / 2
      : padL + (idx / (report.points.length - 1)) * plotW;
  const getY = (val: number) => padT + plotH - (val / maxGross) * plotH;

  const grossPath = report.points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.grossSalesInr).toFixed(1)}`)
    .join(' ');
  const netPath = report.points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.netRevenueInr).toFixed(1)}`)
    .join(' ');
  const areaPath =
    report.points.length > 0
      ? `${grossPath} L ${getX(report.points.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const activeIndex = hoverIdx !== null && report.points[hoverIdx] ? hoverIdx : report.points.length - 1;
  const activePoint = report.points[activeIndex];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1F1638]">Reports &amp; Sales Analytics</h1>
          <p className="text-xs text-[#6B5F86]">
            Revenue trends, department valuation, India vs International orders &amp; CSV exports
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
        >
          <Download className="w-4 h-4" />
          <span>Export Report CSV</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-[#EAE5FA] rounded-2xl p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 bg-[#F5F0FF] p-1 rounded-xl" role="group" aria-label="Sales timeframe">
          {(
            [
              ['7d', '7 Days'],
              ['30d', '30 Days'],
              ['90d', '90 Days'],
              ['12m', '12 Months'],
            ] as [SalesTimeframe, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTimeframe(id);
                setHoverIdx(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                timeframe === id ? 'bg-[#7C3AED] text-white' : 'text-[#5B21B6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1 bg-[#F5F0FF] p-1 rounded-xl" role="group" aria-label="Sales channel">
          {(
            [
              ['all', 'All Channels'],
              ['india', 'India Only'],
              ['international', 'International'],
              ['wholesale', 'Wholesale B2B'],
            ] as [SalesChannelFilter, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setChannel(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                channel === id ? 'bg-[#6D28D9] text-white' : 'text-[#5B21B6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <AdminKpiStrip
        items={[
          { label: 'Gross Sales', value: formatPrice(report.totalGrossInr, currency), subtext: 'Selected period', tone: 'violet', icon: IndianRupee },
          { label: 'Net Revenue', value: formatPrice(report.totalNetInr, currency), subtext: 'After gateway & fees', tone: 'emerald', icon: Wallet },
          { label: 'Completed Orders', value: report.totalOrders.toLocaleString('en-IN'), subtext: `${orders.length} live synced`, tone: 'amber', icon: PackageCheck },
          { label: 'Avg Order Value', value: formatPrice(report.avgOrderValueInr, currency), subtext: 'Retail + Wholesale', tone: 'blue', icon: BarChart3 },
        ]}
      />

      {/* Smooth Purple SVG Chart Card */}
      <div className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0EBFC] pb-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#7C3AED]" />
            <h2 className="text-sm font-bold text-[#1F1638]">
              Sales Overview ({timeframe.toUpperCase()})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#5B21B6]">
              <span className="w-4 h-0.5 bg-[#7C3AED] inline-block" />
              Gross Sales
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#10B981]">
              <span className="w-4 h-0.5 border-t-2 border-dashed border-[#10B981] inline-block" />
              Net Revenue
            </span>
            {activePoint && (
              <span className="px-2.5 py-1 rounded-lg bg-[#7C3AED] text-white font-mono tabular-nums font-semibold">
                {activePoint.label}: {formatPrice(activePoint.grossSalesInr, currency)} · {activePoint.ordersCount} orders
              </span>
            )}
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            data-testid="sales-line-chart"
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full min-w-[540px] h-auto select-none"
            role="img"
            aria-label="ZAVRA Sales Line Chart"
          >
            <defs>
              <linearGradient id="zavraVioletFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const y = padT + plotH * (1 - frac);
              const val = Math.round(maxGross * frac);
              return (
                <g key={frac}>
                  <line
                    x1={padL}
                    x2={svgW - padR}
                    y1={y}
                    y2={y}
                    stroke="#EFEAFD"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="#6B5F86"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {val >= 100000
                      ? `${(val / 100000).toFixed(1)}L`
                      : val >= 1000
                        ? `${Math.round(val / 1000)}k`
                        : val}
                  </text>
                </g>
              );
            })}

            {areaPath && <path d={areaPath} fill="url(#zavraVioletFill)" />}
            <path d={netPath} fill="none" stroke="#10B981" strokeWidth="2.2" strokeDasharray="5 4" />
            <path d={grossPath} fill="none" stroke="#7C3AED" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

            {report.points.map((pt, idx) => {
              const cx = getX(idx);
              const cy = getY(pt.grossSalesInr);
              const isSelected = idx === activeIndex;
              return (
                <g
                  key={pt.label}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onClick={() => setHoverIdx(idx)}
                >
                  {isSelected && (
                    <line
                      x1={cx}
                      x2={cx}
                      y1={padT}
                      y2={padT + plotH}
                      stroke="#7C3AED"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 6 : 4}
                    fill={isSelected ? '#7C3AED' : '#FFFFFF'}
                    stroke="#6D28D9"
                    strokeWidth="2.5"
                  />
                  <circle cx={cx} cy={getY(pt.netRevenueInr)} r={3} fill="#10B981" />
                  <text
                    x={cx}
                    y={svgH - 12}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill={isSelected ? '#5B21B6' : '#6B5F86'}
                    fontWeight={isSelected ? '700' : '500'}
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Period Data Table & Category Valuation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-x-auto">
          <div className="px-4 py-3.5 border-b border-[#F0EBFC]">
            <h3 className="text-sm font-bold text-[#1F1638]">Period Revenue Ledger</h3>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#F0EBFC] bg-[#FAF8FF] text-[#6B5F86] text-[11px] font-semibold">
                <th className="py-2.5 px-4">Period</th>
                <th className="py-2.5 px-3 text-right">Orders</th>
                <th className="py-2.5 px-3 text-right">India</th>
                <th className="py-2.5 px-3 text-right">International</th>
                <th className="py-2.5 px-4 text-right">Gross Sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFFC]">
              {report.points.map((pt) => (
                <tr key={pt.label} className="hover:bg-[#FAF8FF]">
                  <td className="py-2.5 px-4 font-semibold text-[#1F1638]">{pt.label}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{pt.ordersCount}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#6B5F86]">
                    {formatPrice(pt.indiaSalesInr, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#6B5F86]">
                    {formatPrice(pt.intlSalesInr, currency)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-[#5B21B6]">
                    {formatPrice(pt.grossSalesInr, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-x-auto">
          <div className="px-4 py-3.5 border-b border-[#F0EBFC]">
            <h3 className="text-sm font-bold text-[#1F1638]">Department Stock Valuation</h3>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#F0EBFC] bg-[#FAF8FF] text-[#6B5F86] text-[11px] font-semibold">
                <th className="py-2.5 px-4">Department</th>
                <th className="py-2.5 px-3 text-right">SKUs</th>
                <th className="py-2.5 px-4 text-right">Stock Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFFC]">
              {categoryBreakdown.map((cat) => (
                <tr key={cat.name} className="hover:bg-[#FAF8FF]">
                  <td className="py-2.5 px-4 font-bold text-[#1F1638]">{cat.name}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{cat.skuCount}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-[#5B21B6]">
                    {formatPrice(cat.estValue, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
