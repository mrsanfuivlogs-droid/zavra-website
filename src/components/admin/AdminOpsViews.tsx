import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Boxes,
  CheckCircle2,
  Download,
  ExternalLink,
  Headphones,
  KeyRound,
  Lock,
  Mail,
  MessageSquare,
  PackageCheck,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Shield,
  ShieldBan,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AdminActivityEntry,
  AdminSectionTab,
  CurrencyCode,
  OrderRecord,
  Product,
  ReturnRequest,
  SupportTicket,
} from '../../types/zavra';
import {
  buildCsvDownload,
  deriveCustomersFromOrders,
  filterReturns,
  filterSupportTickets,
} from '../../utils/adminAnalytics';
import { buildWhatsAppUrl, formatPrice, withBase } from '../../utils/zavraLogic';
import { DEFAULT_ADMIN_EMAILS, normalizeEmailList } from '../../utils/adminSecurity';
import { AdminKpiStrip } from './AdminKpiStrip';

// 1. CUSTOMERS MANAGEMENT VIEW
interface CustomersViewProps {
  orders: OrderRecord[];
  blockedCustomers: Record<string, boolean>;
  currency: CurrencyCode;
  onToggleBlockCustomer: (customerKey: string, name: string) => void;
  onNavigateTab: (tab: AdminSectionTab) => void;
  onToast: (msg: string) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  orders,
  blockedCustomers,
  currency,
  onToggleBlockCustomer,
  onNavigateTab,
  onToast,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Blocked'>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const customers = useMemo(
    () => deriveCustomersFromOrders(orders, blockedCustomers),
    [orders, blockedCustomers],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (!q) return true;
      return `${c.name} ${c.email} ${c.phone} ${c.location}`.toLowerCase().includes(q);
    });
  }, [customers, search, statusFilter]);

  const activeCount = customers.filter((c) => c.status === 'Active').length;
  const blockedCount = customers.filter((c) => c.status === 'Blocked').length;
  const totalRevenue = customers.reduce((s, c) => s + c.totalSpentInr, 0);
  const selected = filtered.find((c) => c.id === selectedId) || filtered[0] || null;

  const handleExportCustomers = () => {
    const csv = buildCsvDownload(
      ['Name', 'Email', 'Phone', 'WhatsApp', 'Full Address', 'Orders', 'Total Spent (INR)', 'Status'],
      filtered.map((c) => [
        c.name,
        c.email,
        c.phone,
        c.whatsapp || c.phone,
        c.address || c.location,
        c.totalOrders,
        c.totalSpentInr,
        c.status,
      ]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zavra-customers.csv';
    a.click();
    URL.revokeObjectURL(url);
    onToast('Exported customers CSV');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1F1638]">Customers Management</h1>
          <p className="text-xs text-[#6B5F86]">
            Live shoppers &amp; wholesale buyers synced from ZAVRA orders
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCustomers}
          className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm"
        >
          <Download className="w-4 h-4" />
          <span>Export Customer List</span>
        </button>
      </div>

      <AdminKpiStrip
        items={[
          { label: 'Total Customers', value: String(customers.length), subtext: 'Synced from orders', tone: 'violet', icon: Users },
          { label: 'Active Customers', value: String(activeCount), subtext: 'Eligible for checkout', tone: 'emerald', icon: UserCheck },
          { label: 'Total Customer Spend', value: formatPrice(totalRevenue, currency), subtext: 'Non-cancelled total', tone: 'amber', icon: PackageCheck },
          { label: 'Blocked Accounts', value: String(blockedCount), subtext: 'Restricted access', tone: 'blue', icon: ShieldBan },
        ]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#F0EBFC] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 bg-[#F5F0FF] p-1 rounded-xl">
              {(['All', 'Active', 'Blocked'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    statusFilter === st
                      ? 'bg-[#7C3AED] text-white'
                      : 'text-[#5B21B6] hover:bg-white/70'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-[#8E82A8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, email, phone..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] text-xs focus:outline-none focus:border-[#7C3AED]"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#6B5F86]">
              No customer records match your filter yet. Placed orders on www.zavra.in automatically populate here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF8FF] border-b border-[#F0EBFC] text-[#6B5F86] text-[11px] font-semibold">
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-3">Location</th>
                    <th className="py-3 px-3 text-right">Orders</th>
                    <th className="py-3 px-3 text-right">Total Spent</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EFFC]">
                  {filtered.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedId(c.id)}
                      className={`cursor-pointer transition-colors ${
                        selected?.id === c.id ? 'bg-[#F5F0FF]/70' : 'hover:bg-[#FAF8FF]'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#1F1638]">{c.name}</p>
                        <p className="text-[11px] text-[#6B5F86]">
                          {c.email} · {c.phone}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-[#4E426B]">
                        <p className="font-medium text-[#1F1638] max-w-[200px] truncate">{c.address || c.location}</p>
                        <p className="text-[10px] text-[#6B5F86]">{c.location}</p>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">
                        {c.totalOrders}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#5B21B6]">
                        {formatPrice(c.totalSpentInr, currency)}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            c.status === 'Active'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleBlockCustomer(c.id, c.name);
                          }}
                          className={`px-3 py-1 rounded-lg text-[11px] font-semibold ${
                            c.status === 'Active'
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {c.status === 'Active' ? 'Block' : 'Unblock'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside className="xl:col-span-4 space-y-4">
          {selected && (
            <div className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-3">
              <h2 className="text-sm font-bold text-[#1F1638]">Selected Customer</h2>
              <div className="p-3.5 rounded-xl bg-[#FAF8FF] border border-[#EAE5FA] space-y-1.5 text-xs">
                <p className="font-bold text-sm text-[#1F1638]">{selected.name}</p>
                <p className="text-[#4E426B]">{selected.address || selected.location}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {selected.phone && selected.phone !== '—' && (
                    <a href={`tel:${selected.phone}`} className="text-[#5B21B6] font-mono font-semibold underline">
                      Call: {selected.phone}
                    </a>
                  )}
                  {selected.whatsapp && selected.whatsapp !== '—' && (
                    <a
                      href={buildWhatsAppUrl(selected.whatsapp, `Hello ${selected.name}, connecting with you from ZAVRA.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-700 font-semibold underline"
                    >
                      WhatsApp
                    </a>
                  )}
                  {selected.email && selected.email !== '—' && (
                    <a href={`mailto:${selected.email}`} className="text-blue-700 font-semibold underline">
                      Email: {selected.email}
                    </a>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-[#F5F0FF]">
                  <p className="text-[#6B5F86]">Orders</p>
                  <p className="text-lg font-bold tabular-nums text-[#5B21B6]">{selected.totalOrders}</p>
                </div>
                <div className="p-3 rounded-xl bg-[#ECFDF5]">
                  <p className="text-[#047857]">Lifetime Spend</p>
                  <p className="text-lg font-bold tabular-nums text-[#047857]">
                    {formatPrice(selected.totalSpentInr, currency)}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-2.5">
            <h3 className="text-sm font-bold text-[#1F1638]">Quick Actions</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="w-full h-10 px-3.5 rounded-xl bg-[#F5F0FF] hover:bg-[#EDE9FE] text-[#5B21B6] text-xs font-semibold flex items-center justify-between"
            >
              <span>Inspect Customer Orders</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('support')}
              className="w-full h-10 px-3.5 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold flex items-center justify-between"
            >
              <span>Open Support Tickets</span>
              <Headphones className="w-3.5 h-3.5" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};

// 2. INVENTORY & STOCK MANAGEMENT VIEW
interface InventoryStockViewProps {
  products: Product[];
  currency: CurrencyCode;
  onQuickUpdateStock: (productId: string, nextStock: number) => void;
  onToast: (msg: string) => void;
}

export const InventoryStockView: React.FC<InventoryStockViewProps> = ({
  products,
  currency,
  onQuickUpdateStock,
  onToast,
}) => {
  const [filter, setFilter] = useState<'all' | 'in' | 'low' | 'out'>('all');
  const [search, setSearch] = useState('');

  const inStockCount = products.filter((p) => (p.st ?? 0) > 5).length;
  const lowStockCount = products.filter((p) => (p.st ?? 0) > 0 && (p.st ?? 0) <= 5).length;
  const outStockCount = products.filter((p) => (p.st ?? 0) <= 0).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const st = Number(p.st ?? 0);
      if (filter === 'in' && st <= 5) return false;
      if (filter === 'low' && (st <= 0 || st > 5)) return false;
      if (filter === 'out' && st > 0) return false;
      if (!q) return true;
      return `${p.n} ${p.sku} ${p.s} ${p.c}`.toLowerCase().includes(q);
    });
  }, [products, filter, search]);

  const lowAlerts = useMemo(
    () => products.filter((p) => (p.st ?? 0) <= 5).slice(0, 6),
    [products],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1F1638]">Inventory &amp; Stock Management</h1>
          <p className="text-xs text-[#6B5F86]">
            Live SKU inventory across Women, Men, Kids &amp; Kitchen departments
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const csv = buildCsvDownload(
              ['SKU', 'Product', 'Department', 'Subcategory', 'Stock', 'Price (INR)'],
              filtered.map((p) => [p.sku, p.n, p.c, p.s, p.st ?? 0, p.p]),
            );
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'zavra-inventory-stock.csv';
            a.click();
            URL.revokeObjectURL(url);
            onToast('Exported Inventory CSV');
          }}
          className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm"
        >
          <Download className="w-4 h-4" />
          <span>Export Stock CSV</span>
        </button>
      </div>

      <AdminKpiStrip
        items={[
          { label: 'Total Products', value: String(products.length), subtext: 'All catalogue SKUs', tone: 'violet', icon: Boxes },
          { label: 'In Stock Products', value: String(inStockCount), subtext: 'Healthy stock (>5)', tone: 'emerald', icon: PackageCheck },
          { label: 'Low Stock Alert', value: String(lowStockCount), subtext: '1 to 5 units left', tone: 'amber', icon: AlertTriangle },
          { label: 'Out of Stock', value: String(outStockCount), subtext: 'Needs restock', tone: 'blue', icon: RotateCcw },
        ]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#F0EBFC] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 bg-[#F5F0FF] p-1 rounded-xl">
              {(
                [
                  ['all', `All (${products.length})`],
                  ['in', `In Stock (${inStockCount})`],
                  ['low', `Low Stock (${lowStockCount})`],
                  ['out', `Out of Stock (${outStockCount})`],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    filter === id
                      ? 'bg-[#7C3AED] text-white'
                      : 'text-[#5B21B6] hover:bg-white/70'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[200px]">
              <Search className="w-4 h-4 text-[#8E82A8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SKU or name..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] text-xs focus:outline-none focus:border-[#7C3AED]"
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-[#FAF8FF] z-10">
                <tr className="border-b border-[#F0EBFC] text-[#6B5F86] text-[11px] font-semibold">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-3">SKU</th>
                  <th className="py-3 px-3">Price</th>
                  <th className="py-3 px-3">Stock Level</th>
                  <th className="py-3 px-4 text-right">Quick Restock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFFC]">
                {filtered.slice(0, 60).map((p) => {
                  const st = Number(p.st ?? 0);
                  return (
                    <tr key={p.id} className="hover:bg-[#FAF8FF]">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={withBase(p.imgs?.[0] || '/assets/zavra/look_1_sarees.jpg')}
                            alt={p.n}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-lg object-cover border border-[#EAE5FA] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#1F1638] truncate max-w-[200px]">{p.n}</p>
                            <p className="text-[11px] text-[#6B5F86] capitalize">
                              {p.c} · {p.s}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[#5B21B6]">{p.sku}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums font-semibold">
                        {formatPrice(p.p, currency)}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                            st <= 0
                              ? 'bg-rose-100 text-rose-700'
                              : st <= 5
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {st <= 0 ? 'Out (0)' : `${st} units`}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onQuickUpdateStock(p.id, st + 10)}
                            className="px-2.5 py-1 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-semibold text-[11px]"
                          >
                            +10
                          </button>
                          <button
                            type="button"
                            onClick={() => onQuickUpdateStock(p.id, st + 25)}
                            className="px-2.5 py-1 rounded-lg bg-[#F5F0FF] hover:bg-[#EDE9FE] text-[#5B21B6] font-semibold text-[11px]"
                          >
                            +25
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

        <aside className="xl:col-span-4 space-y-4">
          <div className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-[#1F1638]">Low Stock Alerts</h2>
            {lowAlerts.length === 0 ? (
              <p className="text-xs text-emerald-700 bg-emerald-50 p-3 rounded-xl">
                All storefront SKUs are stocked above threshold.
              </p>
            ) : (
              <div className="space-y-2">
                {lowAlerts.map((p) => (
                  <div
                    key={p.id}
                    className="p-2.5 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#1F1638] truncate">{p.n}</p>
                      <p className="text-[11px] text-[#B45309] tabular-nums">
                        Only {p.st ?? 0} left
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onQuickUpdateStock(p.id, (p.st ?? 0) + 15)}
                      className="px-2.5 py-1 rounded-lg bg-[#F59E0B] text-white font-semibold shrink-0"
                    >
                      Restock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

// 3. RETURNS & REFUNDS MANAGEMENT VIEW
interface ReturnsRefundsViewProps {
  returns: ReturnRequest[];
  currency: CurrencyCode;
  onUpdateReturnStatus: (id: string, nextStatus: ReturnRequest['status']) => void;
}

export const ReturnsRefundsView: React.FC<ReturnsRefundsViewProps> = ({
  returns,
  currency,
  onUpdateReturnStatus,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | ReturnRequest['status']>('ALL');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(returns[0]?.id || '');

  const filtered = useMemo(
    () => filterReturns(returns, statusFilter, search),
    [returns, statusFilter, search],
  );
  const selected = filtered.find((r) => r.id === selectedId) || filtered[0] || null;

  const pendingCount = returns.filter((r) => r.status === 'Pending').length;
  const approvedCount = returns.filter((r) => r.status === 'Approved').length;
  const refundedCount = returns.filter((r) => r.status === 'Completed').length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1F1638]">Returns &amp; Refunds Management</h1>
        <p className="text-xs text-[#6B5F86]">
          Review return requests, approve pickups, and mark processed customer refunds
        </p>
      </div>

      <AdminKpiStrip
        items={[
          { label: 'Total Return Requests', value: String(returns.length), subtext: 'Synced RMA queue', tone: 'violet', icon: RotateCcw },
          { label: 'Pending Requests', value: String(pendingCount), subtext: 'Awaiting review', tone: 'amber', icon: AlertTriangle },
          { label: 'Approved Pickups', value: String(approvedCount), subtext: 'Courier scheduled', tone: 'blue', icon: PackageCheck },
          { label: 'Completed Refunds', value: String(refundedCount), subtext: 'Credited to client', tone: 'emerald', icon: CheckCircle2 },
        ]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#F0EBFC] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5 bg-[#F5F0FF] p-1 rounded-xl">
              {(['ALL', 'Pending', 'Approved', 'Completed', 'Rejected'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    statusFilter === st ? 'bg-[#7C3AED] text-white' : 'text-[#5B21B6]'
                  }`}
                >
                  {st === 'ALL' ? 'All Requests' : st === 'Completed' ? 'Refunded' : st}
                </button>
              ))}
            </div>

            <div className="relative min-w-[190px]">
              <Search className="w-4 h-4 text-[#8E82A8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search return or order ID..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8FF] border-b border-[#F0EBFC] text-[#6B5F86] text-[11px] font-semibold">
                  <th className="py-3 px-4">Return / Order</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Product</th>
                  <th className="py-3 px-3 text-right">Amount</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFFC]">
                {filtered.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedId(r.id)}
                    className={`cursor-pointer ${
                      selected?.id === r.id ? 'bg-[#F5F0FF]/70' : 'hover:bg-[#FAF8FF]'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <p className="font-mono font-semibold text-[#5B21B6]">{r.id}</p>
                      <p className="text-[11px] text-[#6B5F86]">{r.orderId}</p>
                    </td>
                    <td className="py-3 px-3 font-medium text-[#1F1638]">{r.customerName}</td>
                    <td className="py-3 px-3 text-[#4E426B]">
                      <p className="truncate max-w-[170px]">{r.productName}</p>
                      <p className="text-[11px] text-[#6B5F86] truncate max-w-[170px]">{r.reason}</p>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">
                      {formatPrice(r.amountInr, currency)}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          r.status === 'Completed'
                            ? 'bg-emerald-100 text-emerald-700'
                            : r.status === 'Approved'
                              ? 'bg-blue-100 text-blue-700'
                              : r.status === 'Pending'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {r.status === 'Completed' ? 'Refunded' : r.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(r.id);
                        }}
                        className="px-3 py-1 rounded-lg bg-[#7C3AED] text-white font-semibold"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="xl:col-span-4 bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-[#1F1638]">Return Request Details</h2>
          {selected ? (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-[#FAF8FF] border border-[#EAE5FA] space-y-1">
                <p className="font-mono font-bold text-[#5B21B6]">{selected.id} · {selected.orderId}</p>
                <p className="font-semibold text-[#1F1638]">{selected.customerName}</p>
                <p className="text-[#6B5F86]">{selected.customerPhone}</p>
                <p className="text-[#4E426B] pt-1">{selected.productName}</p>
                <p className="text-[#6B5F86]">Reason: {selected.reason}</p>
                <p className="font-bold text-sm text-[#1F1638] pt-1 tabular-nums">
                  Refund Amount: {formatPrice(selected.amountInr, currency)}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateReturnStatus(selected.id, 'Approved')}
                  className="h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                >
                  Approve Pickup
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateReturnStatus(selected.id, 'Completed')}
                  className="h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  Issue Refund
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateReturnStatus(selected.id, 'Rejected')}
                  className="col-span-2 h-9 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold"
                >
                  Reject Request
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#6B5F86]">Select a return request to inspect and take action.</p>
          )}
        </aside>
      </div>
    </div>
  );
};

// 4. SUPPORT & COMPLAINTS VIEW
interface SupportTicketsViewProps {
  tickets: SupportTicket[];
  onReplyTicket: (ticketId: string, replyText: string, resolve?: boolean) => void;
  onUpdateTicketStatus: (ticketId: string, status: SupportTicket['status']) => void;
}

export const SupportTicketsView: React.FC<SupportTicketsViewProps> = ({
  tickets,
  onReplyTicket,
  onUpdateTicketStatus,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | SupportTicket['status']>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | SupportTicket['priority']>('ALL');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(tickets[0]?.id || '');
  const [replyText, setReplyText] = useState('');

  const filtered = useMemo(
    () => filterSupportTickets(tickets, statusFilter, priorityFilter, search),
    [tickets, statusFilter, priorityFilter, search],
  );
  const selected = filtered.find((t) => t.id === selectedId) || filtered[0] || null;

  const openCount = tickets.filter((t) => t.status === 'New').length;
  const inProgressCount = tickets.filter((t) => t.status === 'In Progress').length;
  const resolvedCount = tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed').length;

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    onReplyTicket(selected.id, replyText.trim(), false);
    setReplyText('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1F1638]">Support &amp; Complaints</h1>
        <p className="text-xs text-[#6B5F86]">
          Resolve customer inquiries, order updates, and wholesale quotes in real time
        </p>
      </div>

      <AdminKpiStrip
        items={[
          { label: 'Total Tickets', value: String(tickets.length), subtext: 'Support inbox', tone: 'violet', icon: MessageSquare },
          { label: 'New / Open', value: String(openCount), subtext: 'Needs response', tone: 'amber', icon: AlertTriangle },
          { label: 'In Progress', value: String(inProgressCount), subtext: 'Being handled', tone: 'blue', icon: RefreshCw },
          { label: 'Resolved Tickets', value: String(resolvedCount), subtext: 'Closed cleanly', tone: 'emerald', icon: CheckCircle2 },
        ]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7 bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#F0EBFC] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5 bg-[#F5F0FF] p-1 rounded-xl">
              {(['ALL', 'New', 'In Progress', 'Resolved'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    statusFilter === st ? 'bg-[#7C3AED] text-white' : 'text-[#5B21B6]'
                  }`}
                >
                  {st === 'ALL' ? 'All Tickets' : st}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Filter ticket priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as 'ALL' | SupportTicket['priority'])}
                className="h-9 px-2.5 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] text-xs"
              >
                <option value="ALL">All Priority</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tickets..."
                className="h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] text-xs w-40"
              />
            </div>
          </div>

          <div className="divide-y divide-[#F3EFFC]">
            {filtered.map((t) => (
              <div
                key={t.id}
                onClick={() => setSelectedId(t.id)}
                className={`p-4 cursor-pointer flex items-center justify-between gap-3 ${
                  selected?.id === t.id ? 'bg-[#F5F0FF]/80' : 'hover:bg-[#FAF8FF]'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#5B21B6]">{t.id}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        t.priority === 'High'
                          ? 'bg-rose-100 text-rose-700'
                          : t.priority === 'Medium'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {t.priority}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#1F1638] truncate">{t.subject}</p>
                  <p className="text-[11px] text-[#6B5F86]">
                    {t.customerName} · {t.createdAt}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                    t.status === 'Resolved' || t.status === 'Closed'
                      ? 'bg-emerald-100 text-emerald-700'
                      : t.status === 'In Progress'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {t.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <aside className="xl:col-span-5 bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-4">
          {selected ? (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-[#F0EBFC] pb-3">
                <div>
                  <p className="font-mono text-xs font-bold text-[#5B21B6]">{selected.id}</p>
                  <h2 className="text-sm font-bold text-[#1F1638]">{selected.subject}</h2>
                  <p className="text-[11px] text-[#6B5F86]">
                    {selected.customerName} · {selected.customerPhone}
                  </p>
                </div>
                <select
                  aria-label="Update ticket status"
                  value={selected.status}
                  onChange={(e) =>
                    onUpdateTicketStatus(selected.id, e.target.value as SupportTicket['status'])
                  }
                  className="h-8 px-2.5 rounded-lg border border-[#E5DCFA] bg-[#FAF8FF] text-xs font-semibold"
                >
                  <option value="New">New</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>

              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {selected.messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl text-xs ${
                      m.sender === 'Admin'
                        ? 'bg-[#7C3AED] text-white ml-6'
                        : 'bg-[#F5F0FF] text-[#1F1638] mr-6'
                    }`}
                  >
                    <p className="font-semibold text-[10px] opacity-80 mb-0.5">
                      {m.sender} · {m.time}
                    </p>
                    <p>{m.text}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendReply} className="space-y-2.5">
                <textarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write an official response to customer..."
                  className="w-full p-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] text-xs focus:outline-none focus:border-[#7C3AED]"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateTicketStatus(selected.id, 'Resolved')}
                    className="h-9 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold"
                  >
                    Mark Resolved
                  </button>
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Reply</span>
                  </button>
                </div>
              </form>
            </>
          ) : (
            <p className="text-xs text-[#6B5F86]">Select a ticket to read and respond.</p>
          )}
        </aside>
      </div>
    </div>
  );
};

// 5. NOTIFICATIONS & ACTIVITY LOG VIEW
interface NotificationsActivityViewProps {
  activityLog: AdminActivityEntry[];
  onMarkAllRead: () => void;
  onToast: (msg: string) => void;
}

export const NotificationsActivityView: React.FC<NotificationsActivityViewProps> = ({
  activityLog,
  onMarkAllRead,
  onToast,
}) => {
  const [catFilter, setCatFilter] = useState<'All' | AdminActivityEntry['category']>('All');

  const filtered = useMemo(
    () => activityLog.filter((a) => catFilter === 'All' || a.category === catFilter),
    [activityLog, catFilter],
  );

  const unreadCount = activityLog.filter((a) => !a.read).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1F1638]">Notifications &amp; Activity Log</h1>
          <p className="text-xs text-[#6B5F86]">
            Real audit trail of catalog edits, category updates, orders &amp; storefront settings
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onMarkAllRead}
            className="h-9 px-3.5 rounded-xl bg-white border border-[#E5DCFA] text-[#5B21B6] text-xs font-semibold hover:bg-[#FAF8FF]"
          >
            Mark All Read ({unreadCount})
          </button>
          <button
            type="button"
            onClick={() => {
              const csv = buildCsvDownload(
                ['Time', 'Actor', 'Category', 'Action', 'Details'],
                filtered.map((a) => [new Date(a.ts).toLocaleString(), a.actor, a.category, a.action, a.details]),
              );
              const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const el = document.createElement('a');
              el.href = url;
              el.download = 'zavra-activity-log.csv';
              el.click();
              URL.revokeObjectURL(url);
              onToast('Exported Activity Log CSV');
            }}
            className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#F0EBFC] flex flex-wrap gap-1.5">
          {(['All', 'Product', 'Order', 'Category', 'Settings', 'Marketing', 'Support'] as const).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                  catFilter === cat
                    ? 'bg-[#7C3AED] text-white'
                    : 'bg-[#F5F0FF] text-[#5B21B6] hover:bg-[#EDE9FE]'
                }`}
              >
                {cat}
              </button>
            ),
          )}
        </div>

        <div className="divide-y divide-[#F3EFFC]">
          {filtered.map((entry) => (
            <div key={entry.id} className="p-4 flex items-start justify-between gap-4 hover:bg-[#FAF8FF]">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#F5F0FF] text-[#7C3AED] flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-[#1F1638]">{entry.action}</p>
                    {!entry.read && (
                      <span className="px-2 py-0.5 rounded-full bg-[#7C3AED] text-white text-[10px] font-semibold">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#4E426B] mt-0.5">{entry.details}</p>
                  <p className="text-[11px] text-[#8E82A8] mt-1">
                    {entry.actor} · {entry.category} · {new Date(entry.ts).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// 6. ADMIN PROFILE & SECURITY VIEW
interface AdminProfileViewProps {
  user: User | null;
  fromFirebase: boolean;
  allowedEmails: string[];
  hasPinConfigured: boolean;
  onChangePin: (currentPin: string, newPin: string, confirmPin: string) => Promise<string | null>;
  onUpdateAllowedEmails: (emails: string[]) => Promise<void>;
  onLockPanel: () => void;
  onRefreshStore: () => Promise<void>;
  onSignOut: () => void;
  onNavigateStorefront: () => void;
  onToast: (msg: string) => void;
}

export const AdminProfileView: React.FC<AdminProfileViewProps> = ({
  user,
  fromFirebase,
  allowedEmails,
  hasPinConfigured,
  onChangePin,
  onUpdateAllowedEmails,
  onLockPanel,
  onRefreshStore,
  onSignOut,
  onNavigateStorefront,
  onToast,
}) => {
  const [adminDisplayName, setAdminDisplayName] = useState(
    user?.displayName || 'Super Admin',
  );
  const [adminPhone, setAdminPhone] = useState('+91 98300 00000');

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinSaving, setPinSaving] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [allowlistBusy, setAllowlistBusy] = useState(false);

  const handlePinUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setPinSaving(true);
    try {
      const err = await onChangePin(currentPin, newPin, confirmPin);
      if (err) {
        setPinError(err);
      } else {
        setCurrentPin('');
        setNewPin('');
        setConfirmPin('');
      }
    } finally {
      setPinSaving(false);
    }
  };

  const handleAddOwnerEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newOwnerEmail.trim().toLowerCase();
    if (!clean || !clean.includes('@')) {
      onToast('Enter a valid owner email address');
      return;
    }
    if (DEFAULT_ADMIN_EMAILS.includes(clean) || allowedEmails.includes(clean)) {
      onToast('Email is already authorized');
      setNewOwnerEmail('');
      return;
    }
    setAllowlistBusy(true);
    try {
      await onUpdateAllowedEmails(normalizeEmailList([...allowedEmails, clean]));
      setNewOwnerEmail('');
    } finally {
      setAllowlistBusy(false);
    }
  };

  const handleRemoveOwnerEmail = async (email: string) => {
    const clean = email.toLowerCase();
    if (clean === user?.email?.toLowerCase()) {
      onToast('Cannot remove the currently signed-in owner email');
      return;
    }
    setAllowlistBusy(true);
    try {
      await onUpdateAllowedEmails(allowedEmails.filter((item) => item.toLowerCase() !== clean));
    } finally {
      setAllowlistBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1F1638]">Admin Profile &amp; Security</h1>
        <p className="text-xs text-[#6B5F86]">
          Manage your two-layer Owner Security PIN, authorized admin emails &amp; storefront access
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white border border-[#EAE5FA] rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-4 pb-4 border-b border-[#F0EBFC]">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white flex items-center justify-center text-2xl font-bold shadow-md">
                {(adminDisplayName[0] || 'Z').toUpperCase()}
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#1F1638]">{adminDisplayName}</h2>
                <p className="text-xs text-[#6B5F86]">
                  {user?.email || 'Owner Account'}
                </p>
                <span className="inline-flex items-center gap-1.5 mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Owner Verified · Two-Layer Lock Active</span>
                </span>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onToast('Admin profile preferences saved');
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs"
            >
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Display Name</label>
                <input
                  type="text"
                  value={adminDisplayName}
                  onChange={(e) => setAdminDisplayName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#8E82A8] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    disabled
                    value={user?.email || 'mrsanfuivlogs@gmail.com'}
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E5DCFA] bg-slate-50 text-[#6B5F86]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={adminPhone}
                  onChange={(e) => setAdminPhone(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Cloud Connection</label>
                <div className="h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] flex items-center gap-2 font-semibold text-[#5B21B6]">
                  <Lock className="w-3.5 h-3.5" />
                  <span>{fromFirebase ? 'Firestore Connected (zavra-7ee42)' : 'Local Sync Mode'}</span>
                </div>
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>

          {/* Owner Security PIN Lock Control */}
          <div className="bg-white border border-[#EAE5FA] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F0EBFC]">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#7C3AED]" />
                <div>
                  <h2 className="text-sm font-bold text-[#1F1638]">Owner Security PIN Lock</h2>
                  <p className="text-[11px] text-[#6B5F86]">
                    Required every time Admin Panel opens (auto-locks after 15 mins idle or refresh)
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                {hasPinConfigured ? 'PIN Active' : 'Setup Pending'}
              </span>
            </div>

            {pinError && (
              <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {pinError}
              </div>
            )}

            <form onSubmit={(e) => void handlePinUpdateSubmit(e)} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {hasPinConfigured && (
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Current PIN *</label>
                  <input
                    type="password"
                    required
                    value={currentPin}
                    onChange={(e) => setCurrentPin(e.target.value)}
                    placeholder="Current PIN"
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                </div>
              )}
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">New PIN *</label>
                <input
                  type="password"
                  required
                  minLength={4}
                  maxLength={12}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="4–12 characters"
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Confirm PIN *</label>
                <input
                  type="password"
                  required
                  minLength={4}
                  maxLength={12}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                  placeholder="Re-enter PIN"
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div className="sm:col-span-3 flex justify-end">
                <button
                  type="submit"
                  disabled={pinSaving}
                  className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#059669] to-[#15803D] text-white font-semibold disabled:opacity-60"
                >
                  {pinSaving ? 'Updating PIN...' : 'Update Security PIN'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-gradient-to-br from-[#3B0CA3] to-[#6D28D9] text-white rounded-2xl p-6 shadow-md space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FDE047]">
              <Sparkles className="w-4 h-4" />
              <span>ZAVRA Storefront Bridge</span>
            </div>
            <h3 className="text-lg font-bold">Live Two-Way Store Sync</h3>
            <p className="text-xs text-purple-100 leading-relaxed">
              Every product, category, payment switch, delivery partner, banner, and setting saved here automatically syncs with your live storefront.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => void onRefreshStore()}
                className="h-9 px-3.5 rounded-xl bg-white text-[#4C1D95] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Force Cloud Refresh</span>
              </button>
              <button
                type="button"
                onClick={onNavigateStorefront}
                className="h-9 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Storefront</span>
              </button>
            </div>
          </div>

          {/* Authorized Admin Emails Allowlist */}
          <div className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-3 text-xs">
            <div className="flex items-center gap-2 border-b border-[#F0EBFC] pb-2.5">
              <Shield className="w-4 h-4 text-[#7C3AED]" />
              <div>
                <h3 className="font-bold text-sm text-[#1F1638]">Authorized Admin Emails</h3>
                <p className="text-[11px] text-[#6B5F86]">Only listed owner accounts can access Admin</p>
              </div>
            </div>

            <div className="space-y-1.5">
              {DEFAULT_ADMIN_EMAILS.map((email) => (
                <div
                  key={email}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAF8FF] border border-[#EAE5FA]"
                >
                  <span className="font-mono text-[11px] text-[#1F1638] truncate">{email}</span>
                  <span className="text-[10px] font-bold text-[#5B21B6] bg-[#F5F0FF] px-2 py-0.5 rounded-full shrink-0">
                    Primary Owner
                  </span>
                </div>
              ))}
              {allowedEmails.map((email) => (
                <div
                  key={email}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-[#E5DCFA]"
                >
                  <span className="font-mono text-[11px] text-[#1F1638] truncate">{email}</span>
                  <button
                    type="button"
                    disabled={allowlistBusy}
                    aria-label={`Remove admin ${email}`}
                    onClick={() => void handleRemoveOwnerEmail(email)}
                    className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={(e) => void handleAddOwnerEmail(e)} className="flex gap-2 pt-1">
              <input
                type="email"
                value={newOwnerEmail}
                onChange={(e) => setNewOwnerEmail(e.target.value)}
                placeholder="Add co-admin email..."
                className="flex-1 h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] text-xs"
              />
              <button
                type="submit"
                disabled={allowlistBusy}
                className="h-9 px-3 rounded-xl bg-[#7C3AED] text-white font-semibold inline-flex items-center gap-1 disabled:opacity-60"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </form>
          </div>

          <div className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-[#1F1638]">Lock &amp; Session Control</p>
                <p className="text-xs text-[#6B5F86]">Lock immediately or sign out on this device</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onLockPanel}
                className="h-9 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock Admin Panel</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="h-9 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
