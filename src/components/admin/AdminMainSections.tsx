import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Clock,
  CreditCard,
  DatabaseBackup,
  Download,
  Edit3,
  Eye,
  ExternalLink,
  Film,
  FolderKanban,
  Globe,
  Image as ImageIcon,
  IndianRupee,
  Lock,
  Mail,
  MessageCircle,
  Package,
  PackageCheck,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  Share2,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
  Truck,
  Upload,
  Users,
  Zap,
} from 'lucide-react';
import type {
  AdminActivityEntry,
  AdminSectionTab,
  CategoryGroup,
  CurrencyCode,
  DeliveryPartner,
  OrderRecord,
  Product,
  SiteConfig,
  WholesaleProduct,
} from '../../types/zavra';
import { IM_MAP, WHOLESALE_CATEGORIES, WHOLESALE_DEF_IMGS } from '../../data/zavraCatalog';
import { deriveCustomersFromOrders } from '../../utils/adminAnalytics';
import {
  buildOrderSmsText,
  buildOrderSmsUrl,
  buildWhatsAppUrl,
  computeDepartmentStats,
  discountPercent,
  formatPrice,
  getSubcategoriesForDepartment,
  withBase,
} from '../../utils/zavraLogic';
import { AdminKpiStrip } from './AdminKpiStrip';

function getProductImg(p: Product): string {
  return withBase(
    p.imgs?.[0] || IM_MAP[`${p.c}|${p.s}`]?.[0] || '/assets/zavra/look_1_sarees.jpg',
  );
}

// =========================================================================
// 1. DASHBOARD OVERVIEW VIEW
// =========================================================================
interface AdminDashboardOverviewProps {
  products: Product[];
  wholesaleProducts: WholesaleProduct[];
  categories: CategoryGroup[];
  orders: OrderRecord[];
  activityLog: AdminActivityEntry[];
  currency: CurrencyCode;
  onNavigateTab: (tab: AdminSectionTab) => void;
  onOpenPendingOrders: () => void;
  onOpenNewProduct: (defaultDept?: string, defaultSubCat?: string) => void;
  onEditProduct: (p: Product) => void;
  onDeleteProduct: (p: Product) => void;
  onToggleVisibility: (p: Product) => void;
  onInspectProduct: (p: Product) => void;
  onInspectOrder: (orderId: string) => void;
}

export const AdminDashboardOverview: React.FC<AdminDashboardOverviewProps> = ({
  products,
  wholesaleProducts,
  categories,
  orders,
  activityLog,
  currency,
  onNavigateTab,
  onOpenPendingOrders,
  onOpenNewProduct,
  onEditProduct,
  onDeleteProduct,
  onToggleVisibility,
  onInspectProduct,
  onInspectOrder,
}) => {
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [dashDept, setDashDept] = useState<string>('women');
  const [dashSubCat, setDashSubCat] = useState<string>('ALL');
  const [dashSearch, setDashSearch] = useState<string>('');

  const customers = useMemo(() => deriveCustomersFromOrders(orders), [orders]);
  const totalOrderRevenue = useMemo(
    () =>
      orders.reduce(
        (sum, o) => (o.status === 'Cancelled' ? sum : sum + Number(o.total || 0)),
        0,
      ),
    [orders],
  );

  const liveChartPoints = useMemo(() => {
    const valid = orders.filter((o) => String(o.status || '').toLowerCase() !== 'cancelled');
    const now = new Date();
    const dayMs = 24 * 60 * 60 * 1000;

    if (range === '7d') {
      const buckets: { label: string; startMs: number; endMs: number; grossSalesInr: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const startMs = d.getTime();
        const endMs = startMs + dayMs;
        buckets.push({
          label: d.toLocaleDateString('en-US', { weekday: 'short' }),
          startMs,
          endMs,
          grossSalesInr: 0,
        });
      }
      for (const o of valid) {
        const ts = Number(o.ts || 0);
        const amt = Number(o.total || 0);
        const match = buckets.find((b) => ts >= b.startMs && ts < b.endMs);
        if (match) {
          match.grossSalesInr += amt;
        } else if (ts > 0 && ts < buckets[0].startMs) {
          // Include older orders in the summary total, keep daily points exact
        }
      }
      return buckets.map(({ label, grossSalesInr }) => ({ label, grossSalesInr }));
    }

    // 30d: 4 weekly buckets
    const weekBuckets = [0, 1, 2, 3].map((idx) => {
      const endMs = now.getTime() - (3 - idx) * 7 * dayMs;
      const startMs = endMs - 7 * dayMs;
      return { label: `Wk ${idx + 1}`, startMs, endMs, grossSalesInr: 0 };
    });
    for (const o of valid) {
      const ts = Number(o.ts || 0);
      const amt = Number(o.total || 0);
      const match = weekBuckets.find((b) => ts >= b.startMs && ts <= b.endMs);
      if (match) match.grossSalesInr += amt;
    }
    return weekBuckets.map(({ label, grossSalesInr }) => ({ label, grossSalesInr }));
  }, [orders, range]);

  const deptDistribution = useMemo(() => {
    const total = Math.max(1, products.length);
    return categories.slice(0, 6).map((cat) => {
      const count = products.filter((p) => p.c === cat.id).length;
      const pct = ((count / total) * 100).toFixed(1);
      const preview =
        cat.img ||
        products.find((p) => p.c === cat.id)?.imgs?.[0] ||
        '/assets/zavra/look_1_sarees.jpg';
      return { id: cat.id, name: cat.n, count, pct, preview };
    });
  }, [categories, products]);

  const topProducts = useMemo(() => products.slice(0, 4), [products]);
  const recentOrders = useMemo(() => orders.slice(0, 4), [orders]);

  const activeDashSubs = useMemo(() => {
    if (dashDept === 'ALL') {
      const merged = new Set<string>();
      for (const cat of categories) {
        for (const s of getSubcategoriesForDepartment(categories, products, cat.id)) {
          merged.add(s);
        }
      }
      return Array.from(merged);
    }
    return getSubcategoriesForDepartment(categories, products, dashDept);
  }, [categories, products, dashDept]);

  const dashFilteredProducts = useMemo(() => {
    const q = dashSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (dashDept !== 'ALL' && p.c !== dashDept) return false;
      if (dashSubCat !== 'ALL' && p.s !== dashSubCat) return false;
      if (!q) return true;
      return `${p.n} ${p.sku} ${p.s} ${p.c} ${p.mat || ''}`.toLowerCase().includes(q);
    });
  }, [products, dashDept, dashSubCat, dashSearch]);

  // Mini SVG curve geometry
  const w = 420;
  const h = 165;
  const padL = 38;
  const padR = 14;
  const padT = 18;
  const padB = 26;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  const pts = liveChartPoints;
  const maxVal = Math.max(1000, ...pts.map((p) => p.grossSalesInr)) * 1.15;
  const gx = (i: number) => (pts.length <= 1 ? padL + pw / 2 : padL + (i / (pts.length - 1)) * pw);
  const gy = (v: number) => padT + ph - (v / maxVal) * ph;
  const lineD = pts
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${gx(i).toFixed(1)} ${gy(pt.grossSalesInr).toFixed(1)}`)
    .join(' ');
  const areaD =
    pts.length > 0
      ? `${lineD} L ${gx(pts.length - 1).toFixed(1)} ${(padT + ph).toFixed(1)} L ${gx(0).toFixed(1)} ${(padT + ph).toFixed(1)} Z`
      : '';

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1F1638] leading-tight">
            Welcome Back, Super Admin
          </h1>
          <p className="text-xs text-[#6B5F86]">
            Here&apos;s what&apos;s happening with your ZAVRA retail &amp; wholesale store today
          </p>
        </div>

        <div className="inline-flex bg-white border border-[#EAE5FA] p-1 rounded-xl">
          {(
            [
              ['7d', 'Last 7 Days'],
              ['30d', 'Last 30 Days'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setRange(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                range === id ? 'bg-[#7C3AED] text-white' : 'text-[#5B21B6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <AdminKpiStrip
        items={[
          {
            label: 'Total Orders',
            value: orders.length.toLocaleString('en-IN'),
            subtext: `${orders.filter((o) => o.status === 'Pending').length} pending review`,
            tone: 'violet',
            icon: ShoppingBag,
            ctaLabel: 'View Now →',
            onClick: onOpenPendingOrders,
          },
          {
            label: 'Total Customers',
            value: customers.length.toLocaleString('en-IN'),
            subtext: customers.length === 0 ? 'No customer orders yet' : 'Live verified buyers',
            tone: 'emerald',
            icon: Users,
            ctaLabel: 'View Now →',
            onClick: () => onNavigateTab('customers'),
          },
          {
            label: 'Total Revenue',
            value: formatPrice(totalOrderRevenue, currency),
            subtext: `${orders.length} live order(s) synced`,
            tone: 'amber',
            icon: IndianRupee,
            ctaLabel: 'View Now →',
            onClick: () => onNavigateTab('sales'),
          },
          {
            label: 'Total Products',
            value: products.length.toLocaleString('en-IN'),
            subtext: `${categories.length} categories live`,
            tone: 'blue',
            icon: Boxes,
            ctaLabel: 'View Now →',
            onClick: () => onNavigateTab('retail'),
          },
        ]}
      />

      {/* Row 2: Sales Overview Chart + Recent Orders + Promo Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#7C3AED]" />
              <h2 className="text-sm font-bold text-[#1F1638]">Sales Overview</h2>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#7C3AED] text-white text-[11px] font-bold tabular-nums">
              {formatPrice(totalOrderRevenue, currency)}
            </span>
          </div>

          <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto" role="img" aria-label="Sales Overview Curve">
            <defs>
              <linearGradient id="dashVioletArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {[0, 0.5, 1].map((frac) => {
              const y = padT + ph * (1 - frac);
              const val = Math.round(maxVal * frac);
              return (
                <g key={frac}>
                  <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="#EFEAFD" strokeWidth="1" />
                  <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9.5" fill="#6B5F86">
                    {val >= 1000 ? `${Math.round(val / 1000)}k` : val}
                  </text>
                </g>
              );
            })}
            {areaD && <path d={areaD} fill="url(#dashVioletArea)" />}
            {lineD && <path d={lineD} fill="none" stroke="#7C3AED" strokeWidth="2.8" strokeLinecap="round" />}
            {pts.map((pt, idx) => (
              <g key={pt.label}>
                <circle
                  cx={gx(idx)}
                  cy={gy(pt.grossSalesInr)}
                  r={idx === pts.length - 1 ? 5 : 3.5}
                  fill={idx === pts.length - 1 ? '#7C3AED' : '#FFFFFF'}
                  stroke="#6D28D9"
                  strokeWidth="2"
                />
                <text x={gx(idx)} y={h - 6} textAnchor="middle" fontSize="9.5" fill="#6B5F86">
                  {pt.label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#1F1638]">Recent Orders</h2>
            <button
              type="button"
              onClick={onOpenPendingOrders}
              className="text-xs font-semibold text-[#7C3AED] hover:underline"
            >
              View Now →
            </button>
          </div>
          {recentOrders.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 text-xs text-[#6B5F86]">
              <p>No real orders placed yet (0 pending).</p>
              <button
                type="button"
                onClick={onOpenPendingOrders}
                className="mt-2 px-3 py-1.5 rounded-xl bg-[#F5F0FF] text-[#5B21B6] font-semibold"
              >
                Open Orders Queue
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentOrders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => onInspectOrder(o.id)}
                  className="w-full p-2.5 rounded-xl bg-[#FAF8FF] hover:bg-[#F3EEFE] border border-[#EFEAFD] flex items-center justify-between gap-2 text-left transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#1F1638] truncate">
                      #{o.id} · {o.name}
                    </p>
                    <p className="text-[11px] text-[#6B5F86] truncate">
                      {o.phone} · {formatPrice(o.total, currency)}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      o.status === 'Delivered'
                        ? 'bg-emerald-100 text-emerald-700'
                        : o.status === 'Shipped'
                          ? 'bg-blue-100 text-blue-700'
                          : o.status === 'Cancelled'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {o.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purple Grow Your Business Promo Banner */}
        <div className="lg:col-span-3 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#3B0CA3] via-[#6D28D9] to-[#7C3AED] text-white p-5 shadow-md flex flex-col justify-between">
          <div className="relative z-10 space-y-2">
            <p className="text-sm font-bold leading-snug">
              Grow Your Business with{' '}
              <span className="block text-lg font-extrabold text-[#FDE047] tracking-wide">
                ZAVRA
              </span>
            </p>
            <ul className="space-y-1 text-xs text-purple-100 pt-1">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />
                <span>More Sales</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />
                <span>More Profit</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />
                <span>Better Growth</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('ads')}
            className="relative z-10 mt-4 h-9 px-4 rounded-xl bg-[#FDE047] hover:bg-[#FACC15] text-[#2E1065] text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm"
          >
            <span>Start Campaign</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Row 3: Top Categories + Recent Activity + Top Storefront Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1F1638]">Top Categories</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('catalogue')}
              className="text-xs font-semibold text-[#7C3AED] hover:underline"
            >
              View All →
            </button>
          </div>
          <div
            className={`grid ${
              deptDistribution.length === 4 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'
            } gap-2.5`}
          >
            {deptDistribution.map((dept) => (
              <button
                key={dept.id}
                type="button"
                onClick={() => {
                  const mapTab: Record<string, AdminSectionTab> = {
                    women: 'women-section',
                    men: 'men-section',
                    kids: 'kids-section',
                    kitchen: 'kitchen-section',
                    wholesale: 'wholesale',
                  };
                  onNavigateTab(mapTab[dept.id] || 'catalogue');
                }}
                className="p-2.5 rounded-xl bg-[#FAF8FF] hover:bg-[#F3EEFE] border border-[#EFEAFD] text-center space-y-1 transition-colors"
              >
                <img
                  src={withBase(dept.preview)}
                  alt={dept.name}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg object-cover mx-auto border border-[#EAE5FA]"
                />
                <p className="text-[11px] font-bold text-[#1F1638] truncate">{dept.name}</p>
                <p className="text-[11px] font-bold text-[#7C3AED] tabular-nums">
                  {dept.id === 'wholesale' ? `${wholesaleProducts.length} lots` : `${dept.pct}%`}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1F1638]">Recent Activity</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('notifications')}
              className="text-xs font-semibold text-[#7C3AED] hover:underline"
            >
              View Log →
            </button>
          </div>
          <div className="space-y-2.5">
            {activityLog.slice(0, 4).map((act) => (
              <div key={act.id} className="flex items-start gap-2.5 text-xs">
                <div className="w-8 h-8 rounded-xl bg-[#F5F0FF] text-[#7C3AED] flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-[#1F1638] truncate">{act.action}</p>
                  <p className="text-[11px] text-[#6B5F86] truncate">{act.details}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1F1638]">Top Storefront Products</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('retail')}
              className="text-xs font-semibold text-[#7C3AED] hover:underline"
            >
              View All →
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {topProducts.map((p) => {
              const disc = discountPercent(p);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onInspectProduct(p)}
                  className="p-2.5 rounded-xl bg-[#FAF8FF] hover:bg-[#F3EEFE] border border-[#EFEAFD] text-left space-y-1.5 transition-colors"
                >
                  <div className="relative aspect-square rounded-lg overflow-hidden bg-white border border-[#EAE5FA]">
                    <img
                      src={getProductImg(p)}
                      alt={p.n}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                    {disc > 0 && (
                      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-[#7C3AED] text-white text-[9px] font-bold">
                        {disc}% OFF
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-bold text-[#1F1638] truncate">{p.n}</p>
                  <p className="text-xs font-bold text-[#5B21B6] tabular-nums">
                    {formatPrice(p.p, currency)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 4: Full Categories, Subcategories & Unlimited Product Listing */}
      <section
        aria-label="Categories, Subcategories & Unlimited Product Listing"
        className="bg-white border border-[#EAE5FA] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0EBFC] pb-3">
          <div>
            <h2 className="text-base font-bold text-[#1F1638]">
              Categories, Subcategories &amp; Unlimited Product Listing
            </h2>
            <p className="text-xs text-[#6B5F86]">
              Browse Women, Men, Toys, Kitchen Equipment Decoration &amp; Wholesale subcategories — list unlimited products with multi-angle photos &amp; videos
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab('catalogue')}
              className="h-9 px-3 rounded-xl border border-[#E5DCFA] text-[#5B21B6] text-xs font-semibold hover:bg-[#F5F0FF]"
            >
              Manage Categories
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenNewProduct(
                  dashDept === 'ALL' ? 'women' : dashDept,
                  dashSubCat === 'ALL' ? undefined : dashSubCat,
                )
              }
              className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Unlimited Product</span>
            </button>
          </div>
        </div>

        {/* Main Categories Selector Strip */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setDashDept('ALL');
              setDashSubCat('ALL');
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
              dashDept === 'ALL'
                ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                : 'bg-[#FAF8FF] text-[#4E426B] border-[#E5DCFA] hover:border-[#7C3AED]'
            }`}
          >
            All Categories ({products.length})
          </button>
          {categories.map((cat) => {
            const count =
              cat.id === 'wholesale'
                ? products.filter((p) => p.c === 'wholesale').length + wholesaleProducts.length
                : products.filter((p) => p.c === cat.id).length;
            const active = dashDept === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setDashDept(cat.id);
                  setDashSubCat('ALL');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                  active
                    ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                    : 'bg-[#FAF8FF] text-[#4E426B] border-[#E5DCFA] hover:border-[#7C3AED]'
                }`}
              >
                {cat.n} ({count})
              </button>
            );
          })}
        </div>

        {/* Subcategories List for Active Category */}
        <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-[#EFEAFD] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#1F1638]">
              {dashDept === 'ALL'
                ? 'All Subcategories'
                : `${categories.find((c) => c.id === dashDept)?.n || dashDept} Subcategories`}{' '}
              ({activeDashSubs.length})
            </p>
            <button
              type="button"
              onClick={() =>
                onOpenNewProduct(
                  dashDept === 'ALL' ? 'women' : dashDept,
                  dashSubCat === 'ALL' ? activeDashSubs[0] : dashSubCat,
                )
              }
              className="text-xs font-semibold text-[#7C3AED] hover:underline inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                Add Product{dashSubCat !== 'ALL' ? ` to ${dashSubCat}` : ''}
              </span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setDashSubCat('ALL')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border ${
                dashSubCat === 'ALL'
                  ? 'bg-[#5B21B6] text-white border-[#5B21B6]'
                  : 'bg-white text-[#4E426B] border-[#E5DCFA] hover:border-[#7C3AED]'
              }`}
            >
              All Subcategories
            </button>
            {activeDashSubs.map((sub) => {
              const subCount = products.filter(
                (p) => (dashDept === 'ALL' || p.c === dashDept) && p.s === sub,
              ).length;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setDashSubCat(sub)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                    dashSubCat === sub
                      ? 'bg-[#5B21B6] text-white border-[#5B21B6]'
                      : 'bg-white text-[#4E426B] border-[#E5DCFA] hover:border-[#7C3AED]'
                  }`}
                >
                  {sub} <span className="opacity-75 tabular-nums">({subCount})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Subcategory Dropdown Bar + Unlimited Product Listing */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[#8E82A8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={dashSearch}
              onChange={(e) => setDashSearch(e.target.value)}
              placeholder="Search unlimited product listing by name, SKU, fabric..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
            />
          </div>
          <div className="md:col-span-4">
            <select
              aria-label="Dashboard Subcategory Filter"
              value={dashSubCat}
              onChange={(e) => setDashSubCat(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
            >
              <option value="ALL">All Subcategories ({activeDashSubs.length})</option>
              {activeDashSubs.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => {
                setDashSearch('');
                setDashSubCat('ALL');
              }}
              className="w-full h-9 rounded-xl border border-[#E5DCFA] hover:bg-[#F5F0FF] text-[#5B21B6] font-semibold"
            >
              Reset ({dashFilteredProducts.length})
            </button>
          </div>
        </div>

        {/* Unlimited Product Listing Table */}
        <div className="border border-[#EAE5FA] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-[#FAF8FF]">
                <tr className="border-b border-[#F0EBFC] text-[#6B5F86] text-[11px] font-semibold">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Product &amp; Media</th>
                  <th className="py-2.5 px-3">Category · Subcategory</th>
                  <th className="py-2.5 px-3 text-right">Price</th>
                  <th className="py-2.5 px-3 text-right">Stock</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFFC]">
                {dashFilteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#6B5F86]">
                      No products listed in this category/subcategory yet. Click{' '}
                      <button
                        type="button"
                        onClick={() =>
                          onOpenNewProduct(
                            dashDept === 'ALL' ? 'women' : dashDept,
                            dashSubCat === 'ALL' ? undefined : dashSubCat,
                          )
                        }
                        className="font-bold text-[#7C3AED] underline"
                      >
                        + Add Unlimited Product
                      </button>{' '}
                      to list one now.
                    </td>
                  </tr>
                ) : (
                  dashFilteredProducts.map((p, idx) => {
                    const isActive = !p.status || p.status === 'Active';
                    const photoCount = p.imgs?.length || 1;
                    const videoCount = p.videos?.length || 0;
                    const st = Number(p.st ?? 0);
                    return (
                      <tr key={p.id} className="hover:bg-[#FAF8FF]">
                        <td className="py-2.5 px-3 font-mono text-[#6B5F86] tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={getProductImg(p)}
                              alt={p.n}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-lg object-cover object-top border border-[#EAE5FA] shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-[#1F1638] truncate max-w-[220px]">
                                {p.n}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#6B5F86]">
                                <span className="font-mono">{p.sku}</span>
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#F5F0FF] text-[#5B21B6] font-semibold">
                                  <ImageIcon className="w-2.5 h-2.5" />
                                  {photoCount} Photo{photoCount > 1 ? 's' : ''}
                                </span>
                                {videoCount > 0 && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                                    <Film className="w-2.5 h-2.5" />
                                    {videoCount} Video{videoCount > 1 ? 's' : ''}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="inline-flex px-2.5 py-1 rounded-full bg-[#F5F0FF] text-[#5B21B6] font-semibold capitalize">
                            {categories.find((c) => c.id === p.c)?.n || p.c} · {p.s}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          <span className="font-bold text-[#1F1638] block">
                            {formatPrice(p.p, currency)}
                          </span>
                          {p.m > p.p && (
                            <span className="text-[10px] text-[#8E82A8] line-through">
                              {formatPrice(p.m, currency)}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">
                          <span
                            className={
                              st <= 0 ? 'text-rose-600' : st <= 5 ? 'text-amber-700' : 'text-emerald-700'
                            }
                          >
                            {st}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => onToggleVisibility(p)}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {isActive ? 'Active' : 'Hidden'}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`View ${p.n}`}
                              onClick={() => onInspectProduct(p)}
                              className="p-1.5 rounded-lg bg-[#7C3AED] text-white"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Edit ${p.n}`}
                              onClick={() => onEditProduct(p)}
                              className="p-1.5 rounded-lg bg-[#2563EB] text-white"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${p.n}`}
                              onClick={() => onDeleteProduct(p)}
                              className="p-1.5 rounded-lg bg-rose-500 text-white"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2.5 bg-[#FAF8FF] border-t border-[#F0EBFC] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B5F86]">
            <span>
              Showing all <strong className="text-[#1F1638]">{dashFilteredProducts.length}</strong> listed products (unlimited listing enabled)
            </span>
            {dashDept === 'wholesale' && wholesaleProducts.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigateTab('wholesale')}
                className="font-semibold text-[#7C3AED] hover:underline"
              >
                + {wholesaleProducts.length} B2B Wholesale Bulk Lots →
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

// =========================================================================
// 2. ORDERS MANAGEMENT VIEW
// =========================================================================
interface OrdersManagementViewProps {
  orders: OrderRecord[];
  ordersLoading: boolean;
  orderStatusFilter: string;
  orderSearch: string;
  expandedOrderId: string | null;
  currency: CurrencyCode;
  orderStatuses: string[];
  deliveryPartners: DeliveryPartner[];
  totalCustomersCount: number;
  totalRevenueInr: number;
  totalProductsCount: number;
  onNavigateTab: (tab: AdminSectionTab) => void;
  onChangeStatusFilter: (val: string) => void;
  onChangeSearch: (val: string) => void;
  onSelectOrder: (id: string) => void;
  onRefreshOrders: () => void;
  onUpdateOrderStatus: (orderId: string, nextStatus: string) => void;
  onUpdateOrderCourier: (orderId: string, courierName: string) => void;
  onDeleteOrder: (orderId: string) => void;
  onMarkSmsSent: (orderId: string, smsMessage: string) => void;
}

export const OrdersManagementView: React.FC<OrdersManagementViewProps> = ({
  orders,
  ordersLoading,
  orderStatusFilter,
  orderSearch,
  expandedOrderId,
  currency,
  orderStatuses,
  deliveryPartners,
  totalCustomersCount,
  totalRevenueInr,
  totalProductsCount,
  onNavigateTab,
  onChangeStatusFilter,
  onChangeSearch,
  onSelectOrder,
  onRefreshOrders,
  onUpdateOrderStatus,
  onUpdateOrderCourier,
  onDeleteOrder,
  onMarkSmsSent,
}) => {
  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'ALL' && o.status !== orderStatusFilter) return false;
      if (!q) return true;
      return `${o.id} ${o.name} ${o.phone} ${o.city} ${o.email} ${o.addr}`.toLowerCase().includes(q);
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === 'Pending'),
    [orders],
  );

  const selectedOrder =
    filteredOrders.find((o) => o.id === expandedOrderId) || filteredOrders[0] || null;

  const pendingCount = pendingOrders.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1F1638]">Orders Management</h1>
          <p className="text-xs text-[#6B5F86]">
            Pending orders, full buyer address, WhatsApp, Email, Phone &amp; Auto-SMS dispatch
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshOrders}
          className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${ordersLoading ? 'animate-spin' : ''}`} />
          <span>Sync Orders</span>
        </button>
      </div>

      {/* Interactive Drilldown Summary Cards (Total Customers / Total Revenue / Total Product + Pending) */}
      <AdminKpiStrip
        items={[
          {
            label: 'Pending Orders',
            value: String(pendingCount),
            subtext: `${orders.length} total real orders`,
            tone: 'amber',
            icon: Clock,
            ctaLabel: 'View Pending →',
            onClick: () => onChangeStatusFilter('Pending'),
          },
          {
            label: 'Total Customer',
            value: String(totalCustomersCount),
            subtext: 'Buyers list & details',
            tone: 'emerald',
            icon: Users,
            ctaLabel: 'View List →',
            onClick: () => onNavigateTab('customers'),
          },
          {
            label: 'Total Revenue',
            value: formatPrice(totalRevenueInr, currency),
            subtext: 'Live order revenue',
            tone: 'violet',
            icon: IndianRupee,
            ctaLabel: 'View Details →',
            onClick: () => onNavigateTab('sales'),
          },
          {
            label: 'Total Product',
            value: String(totalProductsCount),
            subtext: 'Complete product list',
            tone: 'blue',
            icon: Boxes,
            ctaLabel: 'View List →',
            onClick: () => onNavigateTab('retail'),
          },
        ]}
      />

      {/* Pending Orders Automatic Contact & SMS Queue */}
      {pendingOrders.length > 0 && (
        <section className="bg-white border border-[#DDD2FA] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0EBFC] pb-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <h2 className="text-sm font-bold text-[#1F1638]">
                Pending Orders — Customer Details &amp; Auto-SMS ({pendingOrders.length})
              </h2>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold">
              Auto-SMS &amp; WhatsApp Enabled
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {pendingOrders.map((o) => {
              const smsText = o.smsMessage || buildOrderSmsText(o);
              const fullAddress = [o.addr, o.city, o.state, o.pin ? `- ${o.pin}` : '']
                .filter(Boolean)
                .join(', ')
                .replace(', - ', ' - ');
              return (
                <div
                  key={o.id}
                  className="p-4 rounded-2xl bg-[#FAF8FF] border border-[#EAE5FA] space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono font-bold text-[#5B21B6]">#{o.id}</p>
                      <p className="font-bold text-sm text-[#1F1638]">{o.name}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-bold text-[#1F1638] text-sm">
                        {formatPrice(o.total, currency)}
                      </p>
                      <span className="inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                        {o.status}
                      </span>
                    </div>
                  </div>

                  <p className="text-[#4E426B]">
                    <span className="font-semibold text-[#1F1638]">Address: </span>
                    {fullAddress} ({o.region})
                  </p>

                  {o.selectedCourier && (
                    <p className="text-[11px] text-[#5B21B6] font-semibold">
                      Courier: {o.selectedCourier}
                    </p>
                  )}

                  {o.couponCode && (
                    <p className="text-[11px] text-emerald-700 font-semibold">
                      Coupon: {o.couponCode}
                      {o.discountInr ? ` (−${formatPrice(o.discountInr, currency)})` : ''}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pt-1">
                    <a
                      href={`tel:${o.phone}`}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E5DCFA] text-[#1F1638] font-mono text-[11px] flex items-center gap-1.5 truncate hover:border-[#7C3AED]"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" />
                      <span className="truncate">{o.phone}</span>
                    </a>
                    <a
                      href={buildWhatsAppUrl(
                        o.phone,
                        `Hello ${o.name}, your ZAVRA order #${o.id} is received (${o.status}).`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold text-[11px] flex items-center gap-1.5 truncate hover:bg-emerald-100"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">WA: {o.phone}</span>
                    </a>
                    <a
                      href={`mailto:${o.email}`}
                      className="px-2.5 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-[11px] flex items-center gap-1.5 truncate hover:bg-blue-100"
                    >
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{o.email}</span>
                    </a>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white border border-[#E5DCFA] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#1F1638]">
                        Automatic Customer SMS
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        {o.smsSent !== false ? 'SMS Auto-Dispatched' : 'Ready to Send'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B5F86] leading-relaxed">{smsText}</p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <a
                        href={buildOrderSmsUrl(o.phone, smsText)}
                        onClick={() => onMarkSmsSent(o.id, smsText)}
                        className="px-3 py-1.5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" />
                        <span>Send SMS Now</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onUpdateOrderStatus(o.id, 'Confirmed')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold"
                      >
                        Confirm Order
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteOrder(o.id)}
                        className="ml-auto px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#F0EBFC] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5 bg-[#F5F0FF] p-1 rounded-xl">
              {['ALL', ...orderStatuses].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onChangeStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    orderStatusFilter === st ? 'bg-[#7C3AED] text-white' : 'text-[#5B21B6]'
                  }`}
                >
                  {st === 'ALL' ? `All Orders (${orders.length})` : st === 'Pending' ? `Pending (${pendingCount})` : st}
                </button>
              ))}
            </div>

            <div className="relative min-w-[190px]">
              <Search className="w-4 h-4 text-[#8E82A8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => onChangeSearch(e.target.value)}
                placeholder="Search order ID, buyer..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] text-xs"
              />
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#6B5F86]">
              No real orders found for this filter yet (0 orders). Live orders placed on www.zavra.in appear automatically here with customer address, WhatsApp, Email, Phone, and Auto-SMS.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF8FF] border-b border-[#F0EBFC] text-[#6B5F86] text-[11px] font-semibold">
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-3">Customer &amp; Contact</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3 text-right">Amount</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EFFC]">
                  {filteredOrders.map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => onSelectOrder(o.id)}
                      className={`cursor-pointer ${
                        selectedOrder?.id === o.id ? 'bg-[#F5F0FF]/80' : 'hover:bg-[#FAF8FF]'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-[#5B21B6]">#{o.id}</td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-[#1F1638]">{o.name}</p>
                        <p className="text-[11px] text-[#6B5F86]">
                          {o.addr}, {o.city}, {o.state}
                        </p>
                        <p className="text-[10px] font-mono text-[#5B21B6]">
                          {o.phone} · {o.email}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-[#6B5F86] tabular-nums">
                        {o.ts ? new Date(o.ts).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold">
                        {formatPrice(o.total, currency)}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            o.status === 'Delivered'
                              ? 'bg-emerald-100 text-emerald-700'
                              : o.status === 'Shipped'
                                ? 'bg-blue-100 text-blue-700'
                                : o.status === 'Cancelled'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {o.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectOrder(o.id);
                            }}
                            className="p-1.5 rounded-lg bg-[#7C3AED] text-white"
                            aria-label={`Inspect order ${o.id}`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteOrder(o.id);
                            }}
                            className="p-1.5 rounded-lg bg-rose-500 text-white"
                            aria-label={`Delete order ${o.id}`}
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
          )}
        </div>

        {/* Right Side Order Details Drawer Card */}
        <aside className="xl:col-span-4 bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-3">
            <h2 className="text-sm font-bold text-[#1F1638]">Order Details</h2>
            {selectedOrder && (
              <button
                type="button"
                onClick={() => window.print()}
                className="px-2.5 py-1 rounded-lg bg-[#F5F0FF] text-[#5B21B6] font-semibold inline-flex items-center gap-1"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            )}
          </div>

          {selectedOrder ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#FAF8FF] border border-[#EAE5FA] space-y-1.5">
                <p className="font-mono font-bold text-[#5B21B6]">#{selectedOrder.id}</p>
                <p className="font-bold text-sm text-[#1F1638]">{selectedOrder.name}</p>
                <p className="text-[#4E426B]">
                  {selectedOrder.addr}, {selectedOrder.city}, {selectedOrder.state} - {selectedOrder.pin} ({selectedOrder.region})
                </p>
                <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                  <a href={`tel:${selectedOrder.phone}`} className="font-mono text-[#5B21B6] font-semibold underline">
                    Phone: {selectedOrder.phone}
                  </a>
                  <a href={`mailto:${selectedOrder.email}`} className="text-blue-700 font-semibold underline">
                    Email: {selectedOrder.email}
                  </a>
                </div>
                {selectedOrder.selectedCourier && (
                  <p className="text-[11px] font-semibold text-emerald-700">
                    Courier: {selectedOrder.selectedCourier}
                  </p>
                )}
                {selectedOrder.utmAttribution && (
                  <p className="text-[10px] font-mono text-[#5B21B6] bg-[#F5F0FF] border border-[#E5DCFA] rounded-lg px-2 py-1">
                    Ad Attribution: {selectedOrder.utmAttribution.utm_source || 'meta'} /{' '}
                    {selectedOrder.utmAttribution.utm_medium || 'paid'} /{' '}
                    {selectedOrder.utmAttribution.utm_campaign || 'fbclid'}
                  </p>
                )}
                {selectedOrder.status === 'Cancelled' && (
                  <div className="mt-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] space-y-0.5">
                    <p className="font-bold">Cancelled Order</p>
                    <p>
                      Reason: {selectedOrder.cancelReason || 'Cancelled by customer'}
                    </p>
                    {selectedOrder.cancelledAt && (
                      <p className="text-[10px] text-rose-600">
                        At: {new Date(selectedOrder.cancelledAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <p className="font-bold text-[#1F1638]">Order Items ({selectedOrder.items?.length || 0})</p>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {(selectedOrder.items || []).map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-[#FAF8FF] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1F1638] truncate">{item.n}</p>
                        <p className="text-[11px] text-[#6B5F86]">
                          Size: {item.sz} · Color: {item.cl} × {item.q}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-[#5B21B6] shrink-0">
                        {formatPrice(item.p * item.q, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#F0EBFC] pt-3 space-y-2.5">
                {selectedOrder.couponCode && (
                  <div className="flex justify-between text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                    <span>Coupon ({selectedOrder.couponCode})</span>
                    <span className="font-mono">
                      −{formatPrice(selectedOrder.discountInr || 0, currency)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between font-bold text-sm text-[#1F1638]">
                  <span>Total ({selectedOrder.pay})</span>
                  <span className="font-mono text-[#5B21B6]">
                    {formatPrice(selectedOrder.total, currency)}
                  </span>
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Update Status</label>
                  <select
                    aria-label={`Update status for order ${selectedOrder.id}`}
                    value={selectedOrder.status}
                    onChange={(e) => onUpdateOrderStatus(selectedOrder.id, e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-semibold"
                  >
                    {orderStatuses.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    Assign Delivery Partner (Admin Choice)
                  </label>
                  <select
                    aria-label={`Assign delivery partner for order ${selectedOrder.id}`}
                    value={selectedOrder.selectedCourier || ''}
                    onChange={(e) => onUpdateOrderCourier(selectedOrder.id, e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-semibold"
                  >
                    <option value="">Select Courier / Post Office / Dak</option>
                    {deliveryPartners.map((dp) => (
                      <option key={dp.id} value={dp.name}>
                        {dp.name} ({dp.region} · ₹{dp.baseRateInr})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <a
                    href={buildWhatsAppUrl(
                      selectedOrder.phone,
                      `Hello ${selectedOrder.name}, update regarding your ZAVRA order #${selectedOrder.id} (Status: ${selectedOrder.status}).`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href={buildOrderSmsUrl(
                      selectedOrder.phone,
                      selectedOrder.smsMessage || buildOrderSmsText(selectedOrder),
                    )}
                    onClick={() =>
                      onMarkSmsSent(
                        selectedOrder.id,
                        selectedOrder.smsMessage || buildOrderSmsText(selectedOrder),
                      )
                    }
                    className="h-9 px-3 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send SMS</span>
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-[#6B5F86]">
              No order selected. Placed orders on www.zavra.in will appear here automatically.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
};

// =========================================================================
// 3. WEBSITE SETTINGS VIEW (Matching screenshot 14-25-10)
// =========================================================================
interface WebsiteSettingsViewProps {
  settingsForm: SiteConfig;
  phonesInput: string;
  settingsSaving: boolean;
  onChangeForm: React.Dispatch<React.SetStateAction<SiteConfig>>;
  onChangePhones: (val: string) => void;
  onSaveSettings: (e: React.FormEvent) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onCompressLogo: (file: File) => Promise<string>;
}

export const WebsiteSettingsView: React.FC<WebsiteSettingsViewProps> = ({
  settingsForm,
  phonesInput,
  settingsSaving,
  onChangeForm,
  onChangePhones,
  onSaveSettings,
  onExportBackup,
  onImportBackup,
  onCompressLogo,
}) => {
  const [subTab, setSubTab] = useState<'general' | 'seo' | 'social' | 'features' | 'backup'>('general');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1F1638]">Website Settings</h1>
          <p className="text-xs text-[#6B5F86]">
            Control live ZAVRA storefront identity, SEO tags, social links, feature toggles &amp; backups
          </p>
        </div>

        <button
          type="submit"
          form="zavra-website-settings-form"
          disabled={settingsSaving}
          className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold shadow-sm"
        >
          {settingsSaving ? 'Saving Changes...' : 'Save Changes'}
        </button>
      </div>

      {/* Subtab Bar */}
      <div className="bg-white border border-[#EAE5FA] rounded-2xl p-1.5 inline-flex flex-wrap gap-1 shadow-xs">
        {(
          [
            ['general', 'General'],
            ['seo', 'SEO & Meta'],
            ['social', 'Social Media'],
            ['features', 'Store Features'],
            ['backup', 'Backup & Restore'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
              subTab === id ? 'bg-[#7C3AED] text-white' : 'text-[#5B21B6] hover:bg-[#F5F0FF]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <form
          id="zavra-website-settings-form"
          onSubmit={onSaveSettings}
          className="xl:col-span-8 bg-white border border-[#EAE5FA] rounded-2xl p-6 shadow-xs space-y-5 text-xs"
        >
          {subTab === 'general' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Store Name</label>
                <input
                  type="text"
                  value={settingsForm.storeName}
                  onChange={(e) => onChangeForm((f) => ({ ...f, storeName: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Store Tagline</label>
                <input
                  type="text"
                  value={settingsForm.tagline}
                  onChange={(e) => onChangeForm((f) => ({ ...f, tagline: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Support Email</label>
                <input
                  type="email"
                  value={settingsForm.supportEmail}
                  onChange={(e) => onChangeForm((f) => ({ ...f, supportEmail: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">WhatsApp Support Number</label>
                <input
                  type="text"
                  value={settingsForm.whatsapp}
                  onChange={(e) => onChangeForm((f) => ({ ...f, whatsapp: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[#4E426B] mb-1">Customer Care Phones (CSV)</label>
                <input
                  type="text"
                  value={phonesInput}
                  onChange={(e) => onChangePhones(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[#4E426B] mb-1">Registered Store Address</label>
                <textarea
                  rows={2}
                  value={settingsForm.address}
                  onChange={(e) => onChangeForm((f) => ({ ...f, address: e.target.value }))}
                  className="w-full p-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[#4E426B] mb-1">Custom Store Logo URL / Upload</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={settingsForm.logoUrl || ''}
                    onChange={(e) => onChangeForm((f) => ({ ...f, logoUrl: e.target.value }))}
                    placeholder="Optional custom brand mark URL"
                    className="flex-1 h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                  <label className="h-10 px-3.5 rounded-xl bg-[#F5F0FF] text-[#5B21B6] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await onCompressLogo(file);
                        onChangeForm((f) => ({ ...f, logoUrl: dataUrl }));
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {subTab === 'seo' && (
            <div className="space-y-4">
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Meta Page Title</label>
                <input
                  type="text"
                  value={settingsForm.metaTitle || `${settingsForm.storeName} — ${settingsForm.tagline}`}
                  onChange={(e) => onChangeForm((f) => ({ ...f, metaTitle: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Meta Description</label>
                <textarea
                  rows={3}
                  value={settingsForm.metaDescription || 'Shop luxury Indian ethnic wear, sarees, kurtis, men couture, kids, kitchenware & B2B wholesale.'}
                  onChange={(e) => onChangeForm((f) => ({ ...f, metaDescription: e.target.value }))}
                  className="w-full p-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">SEO Keywords</label>
                <input
                  type="text"
                  value={settingsForm.metaKeywords || 'ZAVRA, sarees, kurtis, Indian fashion, wholesale B2B'}
                  onChange={(e) => onChangeForm((f) => ({ ...f, metaKeywords: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
            </div>
          )}

          {subTab === 'social' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(
                [
                  ['instagramUrl', 'Instagram URL'],
                  ['facebookUrl', 'Facebook Page URL'],
                  ['youtubeUrl', 'YouTube Channel URL'],
                  ['twitterUrl', 'X / Twitter URL'],
                  ['linkedinUrl', 'LinkedIn URL'],
                  ['googleMapsUrl', 'Google Maps Store Pin'],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="block font-semibold text-[#4E426B] mb-1">{label}</label>
                  <input
                    type="url"
                    value={String(settingsForm[field] || '')}
                    onChange={(e) => onChangeForm((f) => ({ ...f, [field]: e.target.value }))}
                    placeholder="https://..."
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                </div>
              ))}
            </div>
          )}

          {subTab === 'features' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    ['featShop', 'Enable Online Shopping Checkout'],
                    ['featWish', 'Enable Customer Wishlist'],
                    ['featChat', 'Enable WhatsApp Concierge'],
                    ['featGuest', 'Allow Guest Checkout'],
                    ['featOffers', 'Show Top Promotional Ribbon'],
                    ['featNotif', 'Send Order Confirmation Notifications'],
                    ['autoSmsOnOrder', 'Auto-Send SMS Confirmation on Checkout'],
                    ['returnsOn', 'Allow Self-Service Return Requests'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="p-3.5 rounded-xl bg-[#FAF8FF] border border-[#EAE5FA] flex items-center justify-between cursor-pointer"
                  >
                    <span className="font-semibold text-[#1F1638]">{label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(settingsForm[key])}
                      onChange={(e) =>
                        onChangeForm((f) => ({ ...f, [key]: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#7C3AED]"
                    />
                  </label>
                ))}
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">
                  Auto-SMS Gateway Webhook URL (Optional — e.g. Fast2SMS / MSG91 / Twilio)
                </label>
                <input
                  type="url"
                  value={settingsForm.smsWebhookUrl || ''}
                  onChange={(e) =>
                    onChangeForm((f) => ({ ...f, smsWebhookUrl: e.target.value }))
                  }
                  placeholder="https://your-sms-webhook.example/send"
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                />
              </div>
            </div>
          )}

          {subTab === 'backup' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#F5F0FF] border border-[#DDD2FA] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-sm text-[#1F1638]">Export Full Store Backup</h3>
                  <p className="text-xs text-[#6B5F86]">
                    Download a complete JSON snapshot of products, categories, slides &amp; site settings.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="h-9 px-4 rounded-xl bg-[#7C3AED] text-white font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Export JSON</span>
                </button>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF8FF] border border-[#EAE5FA] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-sm text-[#1F1638]">Restore From JSON Backup</h3>
                  <p className="text-xs text-[#6B5F86]">
                    Import a previously exported ZAVRA JSON backup to restore catalogue &amp; configuration.
                  </p>
                </div>
                <label className="h-9 px-4 rounded-xl border border-[#DDD6FE] bg-white text-[#5B21B6] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  <DatabaseBackup className="w-4 h-4" />
                  <span>Import JSON</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onImportBackup(file);
                    }}
                  />
                </label>
              </div>
            </div>
          )}
        </form>

        {/* Right Side Live Website Preview & Maintenance Card */}
        <aside className="xl:col-span-4 space-y-4">
          <div className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1F1638]">Live Website Preview</h3>
              <Globe className="w-4 h-4 text-[#7C3AED]" />
            </div>
            <div className="rounded-2xl overflow-hidden border border-[#EAE5FA] bg-[#FAF8FF]">
              {settingsForm.featOffers && (
                <div className="bg-[#4C1D95] text-white text-[10px] text-center py-1 px-2 truncate">
                  {settingsForm.announcementText || 'Complimentary Pan-India Shipping ₹2,999+'}
                </div>
              )}
              <div className="p-3 bg-white border-b border-[#EFEAFD] flex items-center justify-between">
                <span className="font-serif font-bold text-sm tracking-widest text-[#151311]">
                  {settingsForm.storeName || 'ZAVRA'}
                </span>
                <span className="text-[10px] text-[#6B5F86]">Bag · Search</span>
              </div>
              <div className="p-4 bg-gradient-to-br from-[#4C1D95] to-[#7C3AED] text-white text-center space-y-1">
                <p className="text-xs font-bold">{settingsForm.storeName || 'ZAVRA'}</p>
                <p className="text-[11px] text-purple-100">{settingsForm.tagline}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-amber-700">
              <ShieldAlert className="w-4 h-4" />
              <h3 className="text-sm font-bold text-[#1F1638]">Maintenance Mode</h3>
            </div>
            <p className="text-xs text-[#6B5F86]">
              Temporarily display a scheduled maintenance screen on the customer storefront while admins stay unaffected.
            </p>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(settingsForm.maintenanceMode)}
              onClick={() =>
                onChangeForm((f) => ({ ...f, maintenanceMode: !f.maintenanceMode }))
              }
              className={`w-full h-10 px-4 rounded-xl font-semibold text-xs flex items-center justify-between ${
                settingsForm.maintenanceMode
                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                  : 'bg-[#F5F0FF] text-[#5B21B6]'
              }`}
            >
              <span>
                {settingsForm.maintenanceMode ? 'Maintenance Mode ON' : 'Storefront Live (Normal)'}
              </span>
              <span
                className={`w-9 h-5 rounded-full p-0.5 flex items-center ${
                  settingsForm.maintenanceMode
                    ? 'bg-amber-600 justify-end'
                    : 'bg-emerald-500 justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white" />
              </span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};

// =========================================================================
// 4. DEPARTMENT / PRODUCTS MANAGEMENT VIEW (Matching 14-23-29 & 14-23-41)
// =========================================================================
interface ProductsDepartmentViewProps {
  title: string;
  subtitle: string;
  deptScope: string; // 'all' | 'women' | 'men' | 'kids' | 'kitchen'
  selectedDeptFilter?: string;
  allProducts: Product[];
  categories: CategoryGroup[];
  currency: CurrencyCode;
  searchQuery: string;
  stockFilter: string;
  visibilityFilter: string;
  onChangeSearch: (val: string) => void;
  onChangeDeptFilter?: (val: string) => void;
  onChangeStockFilter: (val: string) => void;
  onChangeVisibilityFilter: (val: string) => void;
  onResetFilters: () => void;
  onOpenNewProduct: (defaultDept?: string, defaultSubCat?: string) => void;
  onOpenBulkUpload: () => void;
  onInspectProduct: (p: Product) => void;
  onEditProduct: (p: Product) => void;
  onDeleteProduct: (p: Product) => void;
  onToggleVisibility: (p: Product) => void;
}

export const ProductsDepartmentView: React.FC<ProductsDepartmentViewProps> = ({
  title,
  subtitle,
  deptScope,
  selectedDeptFilter = 'all',
  allProducts,
  categories,
  currency,
  searchQuery,
  stockFilter,
  visibilityFilter,
  onChangeSearch,
  onChangeDeptFilter,
  onChangeStockFilter,
  onChangeVisibilityFilter,
  onResetFilters,
  onOpenNewProduct,
  onOpenBulkUpload,
  onInspectProduct,
  onEditProduct,
  onDeleteProduct,
  onToggleVisibility,
}) => {
  const [subFilter, setSubFilter] = useState<string>('ALL');

  const effectiveDept = deptScope === 'all' ? selectedDeptFilter : deptScope;

  const stats = useMemo(
    () => computeDepartmentStats(allProducts, effectiveDept),
    [allProducts, effectiveDept],
  );

  const subCategories = useMemo(() => {
    if (effectiveDept === 'all') {
      const merged = new Set<string>();
      for (const c of categories) {
        for (const s of getSubcategoriesForDepartment(categories, allProducts, c.id)) {
          merged.add(s);
        }
      }
      return Array.from(merged);
    }
    return getSubcategoriesForDepartment(categories, allProducts, effectiveDept);
  }, [categories, allProducts, effectiveDept]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProducts.filter((p) => {
      if (effectiveDept !== 'all' && p.c !== effectiveDept) return false;
      if (subFilter !== 'ALL' && p.s !== subFilter) return false;
      const isVisible = !p.status || p.status === 'Active';
      if (stockFilter === 'in' && (p.st ?? 0) <= 5) return false;
      if (stockFilter === 'low' && ((p.st ?? 0) <= 0 || (p.st ?? 0) > 5)) return false;
      if (stockFilter === 'out' && (p.st ?? 0) > 0) return false;
      if (visibilityFilter === 'active' && !isVisible) return false;
      if (visibilityFilter === 'hidden' && isVisible) return false;
      if (!q) return true;
      return `${p.n} ${p.sku} ${p.s} ${p.c} ${p.mat || ''}`.toLowerCase().includes(q);
    });
  }, [allProducts, effectiveDept, subFilter, stockFilter, visibilityFilter, searchQuery]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1F1638]">{title}</h1>
          <p className="text-xs text-[#6B5F86]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenBulkUpload}
            className="h-10 px-3.5 rounded-xl bg-white border border-[#E5DCFA] hover:border-[#7C3AED] text-[#5B21B6] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Upload className="w-4 h-4" />
            <span>Bulk CSV Upload</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenNewProduct(
                effectiveDept === 'all' ? undefined : effectiveDept,
                subFilter === 'ALL' ? undefined : subFilter,
              )
            }
            className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      <AdminKpiStrip
        items={[
          { label: 'Total Products', value: String(stats.totalProducts), subtext: 'Unlimited listing', tone: 'violet', icon: Package },
          { label: 'Active Products', value: String(stats.activeProducts), subtext: 'Visible on storefront', tone: 'emerald', icon: CheckCircle2 },
          { label: 'Low Stock Alert', value: String(stats.lowStockProducts + stats.outOfStockProducts), subtext: `${stats.hiddenProducts} hidden`, tone: 'amber', icon: AlertTriangle },
          { label: 'Stock Valuation', value: formatPrice(stats.inventoryValueInr, currency), subtext: `${subCategories.length} subcats`, tone: 'blue', icon: IndianRupee },
        ]}
      />

      {/* Department Subcategory Tabs */}
      {subCategories.length > 0 && (
        <div className="bg-white border border-[#EAE5FA] rounded-2xl p-2 flex flex-wrap gap-1.5 shadow-xs max-h-40 overflow-y-auto">
          <button
            type="button"
            onClick={() => setSubFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
              subFilter === 'ALL' ? 'bg-[#7C3AED] text-white' : 'text-[#5B21B6] hover:bg-[#F5F0FF]'
            }`}
          >
            All ({stats.totalProducts})
          </button>
          {subCategories.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSubFilter(sub)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                subFilter === sub ? 'bg-[#7C3AED] text-white' : 'text-[#5B21B6] hover:bg-[#F5F0FF]'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      )}

      {/* Search & Filter Row */}
      <div className="bg-white border border-[#EAE5FA] rounded-2xl p-3.5 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs">
        <div className="md:col-span-3 relative">
          <Search className="w-4 h-4 text-[#8E82A8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Search products by name, SKU, fabric..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
          />
        </div>
        {deptScope === 'all' && onChangeDeptFilter && (
          <div className="md:col-span-2">
            <select
              aria-label="Filter by department"
              value={selectedDeptFilter}
              onChange={(e) => {
                setSubFilter('ALL');
                onChangeDeptFilter(e.target.value);
              }}
              className="w-full h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.n}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className={deptScope === 'all' ? 'md:col-span-2' : 'md:col-span-3'}>
          <select
            aria-label="Filter by subcategory"
            value={subFilter}
            onChange={(e) => setSubFilter(e.target.value)}
            className="w-full h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
          >
            <option value="ALL">All Subcategories ({subCategories.length})</option>
            {subCategories.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>
        <div className={deptScope === 'all' ? 'md:col-span-2' : 'md:col-span-3'}>
          <select
            aria-label="Filter by status"
            value={visibilityFilter}
            onChange={(e) => onChangeVisibilityFilter(e.target.value)}
            className="w-full h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
          >
            <option value="all">All Status</option>
            <option value="active">Active (Live)</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <select
            aria-label="Filter by stock"
            value={stockFilter}
            onChange={(e) => onChangeStockFilter(e.target.value)}
            className="w-full h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
          >
            <option value="all">All Stock</option>
            <option value="in">In Stock (&gt;5)</option>
            <option value="low">Low Stock (1–5)</option>
            <option value="out">Out of Stock (0)</option>
          </select>
        </div>
        <div className="md:col-span-1">
          <button
            type="button"
            onClick={() => {
              setSubFilter('ALL');
              onResetFilters();
            }}
            className="w-full h-9 px-2 rounded-xl border border-[#E5DCFA] hover:bg-[#F5F0FF] text-[#5B21B6] font-semibold"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Product Data Table (Unlimited Listing) */}
      <div className="bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF8FF] border-b border-[#F0EBFC] text-[#6B5F86] text-[11px] font-semibold">
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-3">Product &amp; Media</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3 text-right">Price</th>
                <th className="py-3 px-3 text-right">Stock</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFFC]">
              {filtered.map((p, idx) => {
                const isActive = !p.status || p.status === 'Active';
                const st = Number(p.st ?? 0);
                const photoCount = p.imgs?.length || 1;
                const videoCount = p.videos?.length || 0;
                return (
                  <tr key={p.id} className="hover:bg-[#FAF8FF]">
                    <td className="py-2.5 px-4 font-mono text-[#6B5F86] tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={getProductImg(p)}
                          alt={p.n}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-xl object-cover object-top border border-[#EAE5FA] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-[#1F1638] truncate max-w-[230px]">{p.n}</p>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#6B5F86]">
                            <span className="font-mono">
                              {p.sku} · GST {p.gstRate ?? 5}%
                            </span>
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#F5F0FF] text-[#5B21B6] font-semibold">
                              <ImageIcon className="w-2.5 h-2.5" />
                              {photoCount} Photo{photoCount > 1 ? 's' : ''}
                            </span>
                            {videoCount > 0 && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                                <Film className="w-2.5 h-2.5" />
                                {videoCount} Video{videoCount > 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex px-2.5 py-1 rounded-full bg-[#F5F0FF] text-[#5B21B6] font-semibold capitalize">
                        {p.c} · {p.s}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      <span className="font-bold text-[#1F1638] block">
                        {formatPrice(p.p, currency)}
                      </span>
                      {p.m > p.p && (
                        <span className="text-[10px] text-[#8E82A8] line-through">
                          {formatPrice(p.m, currency)}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">
                      <span
                        className={
                          st <= 0 ? 'text-rose-600' : st <= 5 ? 'text-amber-700' : 'text-emerald-700'
                        }
                      >
                        {st}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isActive}
                        onClick={() => onToggleVisibility(p)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                          isActive
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isActive ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        {isActive ? 'Active' : 'Hidden'}
                      </button>
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`View ${p.n}`}
                          onClick={() => onInspectProduct(p)}
                          className="p-1.5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Edit ${p.n}`}
                          onClick={() => onEditProduct(p)}
                          className="p-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${p.n}`}
                          onClick={() => onDeleteProduct(p)}
                          className="p-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white"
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
        <div className="p-3 text-center text-[11px] text-[#6B5F86] bg-[#FAF8FF] border-t border-[#F0EBFC]">
          Showing all {filtered.length} product(s) — unlimited product listing active.
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// 5. WHOLESALE & BULK WORKSPACE VIEW (Matching screenshot 14-23-35)
// =========================================================================
interface WholesaleManagementViewProps {
  wholesaleProducts: WholesaleProduct[];
  currency: CurrencyCode;
  searchQuery: string;
  catFilter: string;
  statusFilter: string;
  onChangeSearch: (val: string) => void;
  onChangeCatFilter: (val: string) => void;
  onChangeStatusFilter: (val: string) => void;
  onOpenNewWholesale: () => void;
  onEditWholesale: (w: WholesaleProduct) => void;
  onToggleWholesale: (w: WholesaleProduct) => void;
  onDeleteWholesale: (w: WholesaleProduct) => void;
  onNavigateStorefrontWholesale: () => void;
}

export const WholesaleManagementView: React.FC<WholesaleManagementViewProps> = ({
  wholesaleProducts,
  currency,
  searchQuery,
  catFilter,
  statusFilter,
  onChangeSearch,
  onChangeCatFilter,
  onChangeStatusFilter,
  onOpenNewWholesale,
  onEditWholesale,
  onToggleWholesale,
  onDeleteWholesale,
  onNavigateStorefrontWholesale,
}) => {
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return wholesaleProducts.filter((w) => {
      if (catFilter !== 'all' && w.cat !== catFilter) return false;
      if (statusFilter === 'active' && w.on === false) return false;
      if (statusFilter === 'paused' && w.on !== false) return false;
      if (!q) return true;
      return `${w.name} ${w.id} ${w.cat} ${w.sub || ''}`.toLowerCase().includes(q);
    });
  }, [wholesaleProducts, searchQuery, catFilter, statusFilter]);

  const activeLots = wholesaleProducts.filter((w) => w.on !== false).length;
  const avgMoq = Math.round(
    wholesaleProducts.reduce((s, w) => s + Number(w.moq || 10), 0) /
      Math.max(1, wholesaleProducts.length),
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1F1638]">Wholesale &amp; Bulk Catalogue</h1>
          <p className="text-xs text-[#6B5F86]">
            Manage B2B bulk lots, MOQ boxes, factory pricing &amp; wholesale storefront portal
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onNavigateStorefrontWholesale}
            className="h-10 px-3.5 rounded-xl bg-white border border-[#E5DCFA] text-[#5B21B6] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Open B2B Portal</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewWholesale}
            className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Bulk Lot</span>
          </button>
        </div>
      </div>

      <AdminKpiStrip
        items={[
          { label: 'Total Bulk Lots', value: String(wholesaleProducts.length), subtext: 'Synced to /#wholesale', tone: 'violet', icon: Boxes },
          { label: 'Active B2B Lots', value: String(activeLots), subtext: 'Open for quotes', tone: 'emerald', icon: CheckCircle2 },
          { label: 'Wholesale Categories', value: String(WHOLESALE_CATEGORIES.length), subtext: 'Fashion & Home B2B', tone: 'amber', icon: FolderKanban },
          { label: 'Average MOQ', value: `${avgMoq} pcs`, subtext: 'Minimum order qty', tone: 'blue', icon: Package },
        ]}
      />

      <div className="bg-white border border-[#EAE5FA] rounded-2xl p-3.5 shadow-xs flex flex-wrap items-center gap-2.5 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#8E82A8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Search wholesale lot name, fabric..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
          />
        </div>
        <select
          aria-label="Filter wholesale category"
          value={catFilter}
          onChange={(e) => onChangeCatFilter(e.target.value)}
          className="h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
        >
          <option value="all">All 36 B2B Categories</option>
          {WHOLESALE_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.displayName || c.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter wholesale status"
          value={statusFilter}
          onChange={(e) => onChangeStatusFilter(e.target.value)}
          className="h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
        </select>
      </div>

      <div className="bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF8FF] border-b border-[#F0EBFC] text-[#6B5F86] text-[11px] font-semibold">
                <th className="py-3 px-4">Bulk Lot</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3 text-right">Factory Rate</th>
                <th className="py-3 px-3 text-right">MOQ</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFFC]">
              {filtered.map((w) => {
                const img = withBase(w.imgs?.[0] || WHOLESALE_DEF_IMGS[w.cat] || '/assets/zavra/look_1_sarees.jpg');
                return (
                  <tr key={w.id} className="hover:bg-[#FAF8FF]">
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={img}
                          alt={w.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-xl object-cover border border-[#EAE5FA] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-[#1F1638] truncate max-w-[220px]">{w.name}</p>
                          <p className="text-[11px] text-[#6B5F86]">{w.lead || '3-5 Days'} · {w.mfg || 'ZAVRA Atelier'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F5F0FF] text-[#5B21B6] font-semibold">
                        {w.cat}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">
                      {formatPrice(w.price, currency)} / {w.unit || 'pc'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                      {w.moq} {w.unit || 'pcs'}
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => onToggleWholesale(w)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                          w.on !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {w.on !== false ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Edit ${w.name}`}
                          onClick={() => onEditWholesale(w)}
                          className="p-1.5 rounded-lg bg-[#2563EB] text-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${w.name}`}
                          onClick={() => onDeleteWholesale(w)}
                          className="p-1.5 rounded-lg bg-rose-500 text-white"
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
        <div className="p-3 text-center text-[11px] text-[#6B5F86] bg-[#FAF8FF] border-t border-[#F0EBFC]">
          Showing all {filtered.length} wholesale bulk lot(s) — unlimited bulk listing active.
        </div>
      </div>
    </div>
  );
};
