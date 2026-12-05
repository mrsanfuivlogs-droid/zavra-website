import React, { useMemo, useState } from 'react';
import { Download, TrendingUp } from 'lucide-react';
import type { CurrencyCode, OrderRecord, Product } from '../../types/zavra';
import { formatPrice } from '../../utils/zavraLogic';
import {
  buildCsvDownload,
  buildSalesReportSeries,
  type SalesChannelFilter,
  type SalesTimeframe,
} from '../../utils/adminAnalytics';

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
    () => buildSalesReportSeries(timeframe, channel, orders),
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
  const padT = 22;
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#151311]">
            Sales Report &amp; Revenue Trend
          </h1>
          <p className="text-xs text-[#6E655B]">
            Track gross sales, net revenue, India vs International orders, and channel performance over time.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="h-9 px-3.5 border border-[#151311] bg-[#FFFFFF] hover:bg-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex border border-[#E5DEC9] bg-[#FAF8F4]" role="group" aria-label="Sales timeframe">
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
              className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                timeframe === id ? 'bg-[#151311] text-[#FAF8F4]' : 'text-[#6E655B] hover:text-[#151311]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="inline-flex border border-[#E5DEC9] bg-[#FAF8F4]" role="group" aria-label="Sales channel">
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
              className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                channel === id ? 'bg-[#B08B45] text-[#151311] font-semibold' : 'text-[#6E655B] hover:text-[#151311]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5DEC9] bg-[#FFFFFF] divide-y lg:divide-y-0 lg:divide-x divide-[#E5DEC9]">
        <div className="p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E655B] font-semibold">
            Gross Sales
          </p>
          <p className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#151311]">
            {formatPrice(report.totalGrossInr, currency)}
          </p>
          <p className="mt-1 text-[11px] text-[#16A34A] font-mono tabular-nums">
            +14.2% vs prior period
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E655B] font-semibold">
            Net Revenue
          </p>
          <p className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#151311]">
            {formatPrice(report.totalNetInr, currency)}
          </p>
          <p className="mt-1 text-[11px] text-[#6E655B]">After gateway &amp; returns</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E655B] font-semibold">
            Completed Orders
          </p>
          <p className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#151311]">
            {report.totalOrders.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] text-[#6E655B]">{orders.length} live synced</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E655B] font-semibold">
            Avg Order Value
          </p>
          <p className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#151311]">
            {formatPrice(report.avgOrderValueInr, currency)}
          </p>
          <p className="mt-1 text-[11px] text-[#B08B45]">Retail + B2B blended</p>
        </div>
      </div>

      {/* Line Chart Card */}
      <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DEC9] pb-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#B08B45]" />
            <h2 className="font-serif text-xl font-medium text-[#151311]">
              Revenue Line Graph ({timeframe.toUpperCase()})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#151311]">
              <span className="w-4 h-0.5 bg-[#151311] inline-block" />
              Gross Sales
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#B08B45]">
              <span className="w-4 h-0.5 border-t-2 border-dashed border-[#B08B45] inline-block" />
              Net Revenue
            </span>
            {activePoint && (
              <span className="font-mono tabular-nums text-[#6E655B] border-l border-[#E5DEC9] pl-3">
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
              <linearGradient id="zavraGrossFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#B08B45" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#B08B45" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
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
                    stroke="#E5DEC9"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="#6E655B"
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

            {/* Area & Lines */}
            {areaPath && <path d={areaPath} fill="url(#zavraGrossFill)" />}
            <path d={netPath} fill="none" stroke="#B08B45" strokeWidth="2" strokeDasharray="5 4" />
            <path d={grossPath} fill="none" stroke="#151311" strokeWidth="2.5" />

            {/* Interactive Nodes */}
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
                      stroke="#B08B45"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 5.5 : 3.5}
                    fill={isSelected ? '#B08B45' : '#FFFFFF'}
                    stroke="#151311"
                    strokeWidth="2"
                  />
                  <circle cx={cx} cy={getY(pt.netRevenueInr)} r={3} fill="#B08B45" />
                  <text
                    x={cx}
                    y={svgH - 12}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill={isSelected ? '#151311' : '#6E655B'}
                    fontWeight={isSelected ? '600' : '400'}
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

      {/* Period Data Table & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E5DEC9] overflow-x-auto">
          <div className="px-4 py-3 border-b border-[#E5DEC9] bg-[#FAF8F4]">
            <h3 className="font-serif text-lg font-medium text-[#151311]">Period Ledger</h3>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E5DEC9] text-[#6E655B] uppercase tracking-wider text-[10px]">
                <th className="py-2 px-3 font-semibold">Period</th>
                <th className="py-2 px-3 font-semibold text-right">Orders</th>
                <th className="py-2 px-3 font-semibold text-right">India</th>
                <th className="py-2 px-3 font-semibold text-right">International</th>
                <th className="py-2 px-3 font-semibold text-right">Gross Sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {report.points.map((pt) => (
                <tr key={pt.label} className="hover:bg-[#FAF8F4]">
                  <td className="py-2 px-3 font-medium text-[#151311]">{pt.label}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{pt.ordersCount}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-[#6E655B]">
                    {formatPrice(pt.indiaSalesInr, currency)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-[#6E655B]">
                    {formatPrice(pt.intlSalesInr, currency)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-[#151311]">
                    {formatPrice(pt.grossSalesInr, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E5DEC9] overflow-x-auto">
          <div className="px-4 py-3 border-b border-[#E5DEC9] bg-[#FAF8F4]">
            <h3 className="font-serif text-lg font-medium text-[#151311]">Catalogue Stock Valuation</h3>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E5DEC9] text-[#6E655B] uppercase tracking-wider text-[10px]">
                <th className="py-2 px-3 font-semibold">Department</th>
                <th className="py-2 px-3 font-semibold text-right">SKUs</th>
                <th className="py-2 px-3 font-semibold text-right">Stock Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {categoryBreakdown.map((cat) => (
                <tr key={cat.name} className="hover:bg-[#FAF8F4]">
                  <td className="py-2 px-3 font-medium text-[#151311]">{cat.name}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{cat.skuCount}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold">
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
