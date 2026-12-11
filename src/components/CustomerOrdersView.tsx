import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  HelpCircle,
  Home,
  Info,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Star,
  Truck,
  User as UserIcon,
  X,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  CurrencyCode,
  OrderRecord,
  Product,
  SiteConfig,
  WholesaleProduct,
} from '../types/zavra';
import { BIZ } from '../data/zavraCatalog';
import {
  buildCancelledOrderPatch,
  buildCustomerOrderEditPatch,
  buildWhatsAppUrl,
  CANCELLATION_REASONS,
  type CustomerOrderChannelFilter,
  type CustomerOrderStatusBucket,
  filterCustomerOrders,
  formatLiveDeliveryAddress,
  formatPrice,
  getOrderTrackingState,
  isWholesaleOrderRecord,
  withBase,
} from '../utils/zavraLogic';
import {
  customerUpdateOrderRecord,
  fetchOrderByIdLive,
  loadCustomerOrders,
  readSavedCustomerOrderIds,
  rememberCustomerOrderId,
  subscribeOrderLive,
  subscribeOrdersFeedLive,
} from '../services/firebaseService';

interface CustomerOrdersViewProps {
  selectedOrderId?: string | null;
  currency: CurrencyCode;
  user: User | null;
  products: Product[];
  wholesaleProducts: WholesaleProduct[];
  siteConfig?: SiteConfig;
  onNavigate: (hash: string) => void;
  onToast: (msg: string) => void;
}

type OrderSubScreen = 'details' | 'cancel_form' | 'cancel_confirmed';

function readSavedProfileIdentity(): {
  phone?: string;
  email?: string;
  name?: string;
} {
  try {
    const raw = localStorage.getItem('zv_cust_profile_v1');
    if (!raw) return {};
    const parsed = JSON.parse(raw) as { phone?: string; countryCode?: string; email?: string; name?: string };
    return {
      phone: parsed.phone ? `${parsed.countryCode || ''}${parsed.phone}` : undefined,
      email: parsed.email,
      name: parsed.name,
    };
  } catch {
    return {};
  }
}

export const CustomerOrdersView: React.FC<CustomerOrdersViewProps> = ({
  selectedOrderId,
  currency,
  user,
  products,
  wholesaleProducts,
  siteConfig,
  onNavigate,
  onToast,
}) => {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);

  // List filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusBucket, setStatusBucket] = useState<CustomerOrderStatusBucket>('ALL');
  const [channelFilter, setChannelFilter] = useState<CustomerOrderChannelFilter>('ALL');
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Lookup by Order ID / Phone
  const [lookupInput, setLookupInput] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);

  // Details / Modals / Sub-screens
  const [subScreen, setSubScreen] = useState<OrderSubScreen>('details');
  const [trackingExpanded, setTrackingExpanded] = useState(true);
  const [deliveryExpanded, setDeliveryExpanded] = useState(true);
  const [priceExpanded, setPriceExpanded] = useState(true);
  const [updatesDrawerOpen, setUpdatesDrawerOpen] = useState(false);
  const [helpSheetOpen, setHelpSheetOpen] = useState(false);
  const [editPhoneOpen, setEditPhoneOpen] = useState(false);
  const [editAddrOpen, setEditAddrOpen] = useState(false);
  const [payPromptOpen, setPayPromptOpen] = useState(false);

  // Edit forms
  const [phoneDraft, setPhoneDraft] = useState('');
  const [addrDraft, setAddrDraft] = useState('');
  const [cityDraft, setCityDraft] = useState('');
  const [stateDraft, setStateDraft] = useState('');
  const [pinDraft, setPinDraft] = useState('');
  const [addrLabelDraft, setAddrLabelDraft] = useState<'Home' | 'Work' | 'Warehouse'>('Home');
  const [editErr, setEditErr] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Cancel form
  const [cancelReason, setCancelReason] = useState('');
  const [cancelCustomNote, setCancelCustomNote] = useState('');
  const [cancelSubmitting, setCancelSubmitting] = useState(false);

  const savedProfile = useMemo(() => readSavedProfileIdentity(), []);
  const savedOrderIds = useMemo(() => readSavedCustomerOrderIds(), []);

  const refreshOrders = async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const list = await loadCustomerOrders(savedOrderIds);
      setOrders(list);
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    void refreshOrders(true);
    const unsubFeed = subscribeOrdersFeedLive(() => {
      void refreshOrders(false);
    });
    return () => unsubFeed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Subscribe live to selected order ID
  useEffect(() => {
    setSubScreen('details');
    setHelpSheetOpen(false);
    setUpdatesDrawerOpen(false);
    setEditPhoneOpen(false);
    setEditAddrOpen(false);
    setPayPromptOpen(false);
    setCancelReason('');
    setCancelCustomNote('');

    if (!selectedOrderId) {
      setActiveOrder(null);
      return;
    }

    const fromList =
      orders.find((o) => o.id.toUpperCase() === selectedOrderId.toUpperCase()) || null;
    if (fromList) setActiveOrder(fromList);

    void fetchOrderByIdLive(selectedOrderId).then((fetched) => {
      if (fetched) setActiveOrder(fetched);
    });

    const unsub = subscribeOrderLive(selectedOrderId, (liveOrd) => {
      if (liveOrd) {
        setActiveOrder(liveOrd);
        setOrders((prev) => {
          const exists = prev.some((o) => o.id === liveOrd.id);
          return exists
            ? prev.map((o) => (o.id === liveOrd.id ? liveOrd : o))
            : [liveOrd, ...prev];
        });
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOrderId]);

  const resolveItemImage = (item?: OrderRecord['items'][number]): string => {
    if (item?.img) return withBase(item.img);
    if (item?.pid) {
      const rp = products.find((p) => p.id === item.pid);
      if (rp?.imgs?.[0]) return withBase(rp.imgs[0]);
      const wp = wholesaleProducts.find((w) => w.id === item.pid);
      if (wp?.imgs?.[0]) return withBase(wp.imgs[0]);
    }
    return withBase('/assets/zavra/look_1_sarees.jpg');
  };

  const resolveItemHash = (item?: OrderRecord['items'][number], order?: OrderRecord): string | null => {
    if (!item?.pid) return null;
    if (order && isWholesaleOrderRecord(order)) return `wp-${item.pid}`;
    return `p-${item.pid}`;
  };

  const myIdentity = useMemo(
    () => ({
      uid: user?.uid || null,
      phone: savedProfile.phone || null,
      email: user?.email || savedProfile.email || null,
      savedOrderIds,
    }),
    [user?.uid, user?.email, savedProfile.phone, savedProfile.email, savedOrderIds],
  );

  // Show customer's matched orders; if guest has none saved locally yet but lookup/all exists, allow instant lookup
  const customerVisibleOrders = useMemo(() => {
    const mine = filterCustomerOrders(orders, {
      scope: 'mine',
      identity: myIdentity,
      query: searchQuery,
      statusBucket,
      channel: channelFilter,
    });
    // If logged in or has local saved IDs, use mine; if completely fresh guest with orders in local session, show matched or fallback if any local live orders exist
    if (mine.length > 0 || (user && !searchQuery)) return mine;
    return filterCustomerOrders(orders, {
      scope: savedOrderIds.length > 0 || savedProfile.phone ? 'mine' : 'all',
      identity: myIdentity,
      query: searchQuery,
      statusBucket,
      channel: channelFilter,
    });
  }, [orders, myIdentity, searchQuery, statusBucket, channelFilter, user, savedOrderIds.length, savedProfile.phone]);

  const handleLookupOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = lookupInput.trim();
    if (!raw) return;
    setLookupBusy(true);
    try {
      const cleanId = raw.replace(/^#/, '');
      const direct = await fetchOrderByIdLive(cleanId);
      if (direct) {
        rememberCustomerOrderId(direct.id);
        setOrders((prev) => (prev.some((o) => o.id === direct.id) ? prev : [direct, ...prev]));
        onNavigate(`order-${direct.id}`);
        return;
      }
      const matches = filterCustomerOrders(orders, {
        scope: 'lookup',
        lookupTerm: raw,
      });
      if (matches.length === 1) {
        rememberCustomerOrderId(matches[0].id);
        onNavigate(`order-${matches[0].id}`);
        return;
      }
      if (matches.length > 1) {
        matches.forEach((m) => rememberCustomerOrderId(m.id));
        setSearchQuery(raw);
        onToast(`Found ${matches.length} orders matching "${raw}"`);
        return;
      }
      onToast(`No order found for "${raw}". Check your Order ID or phone number.`);
    } finally {
      setLookupBusy(false);
    }
  };

  const handleRateOrder = async (order: OrderRecord, stars: number) => {
    const patch: Partial<OrderRecord> = { rating: stars };
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, ...patch } : o)));
    if (activeOrder?.id === order.id) setActiveOrder({ ...activeOrder, ...patch });
    await customerUpdateOrderRecord(order.id, patch);
    onToast(`Rated ${stars}★ — thank you for your feedback!`);
  };

  const openEditPhoneModal = (order: OrderRecord) => {
    setPhoneDraft(order.phone || '');
    setEditErr(null);
    setHelpSheetOpen(false);
    setEditPhoneOpen(true);
  };

  const openEditAddressModal = (order: OrderRecord) => {
    setAddrDraft(order.addr || '');
    setCityDraft(order.city || '');
    setStateDraft(order.state || '');
    setPinDraft(order.pin || '');
    setAddrLabelDraft(order.addressLabel || (isWholesaleOrderRecord(order) ? 'Warehouse' : 'Home'));
    setEditErr(null);
    setHelpSheetOpen(false);
    setEditAddrOpen(true);
  };

  const handleSavePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    const { patch, error } = buildCustomerOrderEditPatch(activeOrder, { phone: phoneDraft });
    if (error || !patch) {
      setEditErr(error || 'Invalid phone number');
      return;
    }
    setSavingEdit(true);
    try {
      await customerUpdateOrderRecord(activeOrder.id, patch);
      setActiveOrder((prev) => (prev ? { ...prev, ...patch } : prev));
      setEditPhoneOpen(false);
      onToast('Delivery contact number updated live');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    const { patch, error } = buildCustomerOrderEditPatch(activeOrder, {
      addr: addrDraft,
      city: cityDraft,
      state: stateDraft,
      pin: pinDraft,
      addressLabel: addrLabelDraft,
    });
    if (error || !patch) {
      setEditErr(error || 'Please check address fields');
      return;
    }
    setSavingEdit(true);
    try {
      await customerUpdateOrderRecord(activeOrder.id, patch);
      setActiveOrder((prev) => (prev ? { ...prev, ...patch } : prev));
      setEditAddrOpen(false);
      onToast('Live delivery address updated');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSubmitCancellation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    const { patch, error } = buildCancelledOrderPatch(
      activeOrder,
      cancelReason,
      cancelReason === 'My reasons are not listed here' ? cancelCustomNote : undefined,
    );
    if (error || !patch) {
      onToast(error || 'Select a cancellation reason');
      return;
    }
    setCancelSubmitting(true);
    try {
      await customerUpdateOrderRecord(activeOrder.id, patch);
      setActiveOrder((prev) => (prev ? { ...prev, ...patch } : prev));
      setOrders((prev) => prev.map((o) => (o.id === activeOrder.id ? { ...o, ...patch } : o)));
      setSubScreen('cancel_confirmed');
      onToast(`Order #${activeOrder.id} cancelled`);
    } finally {
      setCancelSubmitting(false);
    }
  };

  const copyOrderId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      onToast(`Copied Order #${id}`);
    } catch {
      onToast(`Order #${id}`);
    }
  };

  const storeWhatsApp = siteConfig?.whatsapp || BIZ.wa;

  // =========================================================================
  // SUB-VIEW A: SELECTED ORDER DETAILS / CANCELLATION FLOW (#order-<id>)
  // =========================================================================
  if (selectedOrderId) {
    if (!activeOrder && loading) {
      return (
        <div className="min-h-[70vh] bg-[#F1F3F6] flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] px-8 py-6 text-center space-y-2 shadow-xs">
            <RefreshCw className="w-6 h-6 text-[#2874F0] animate-spin mx-auto" />
            <p className="text-sm font-semibold text-[#111827]">Loading live order details...</p>
          </div>
        </div>
      );
    }

    if (!activeOrder) {
      return (
        <div className="min-h-[70vh] bg-[#F1F3F6] py-10 px-4">
          <div className="max-w-lg mx-auto bg-white rounded-2xl border border-[#E2E8F0] p-8 text-center space-y-4 shadow-xs">
            <Package className="w-10 h-10 text-[#64748B] mx-auto" />
            <h1 className="text-xl font-bold text-[#111827]">
              Order #{selectedOrderId} Not Found
            </h1>
            <p className="text-sm text-[#64748B]">
              Verify your Order ID or search with the phone number used during checkout.
            </p>
            <form onSubmit={handleLookupOrder} className="flex gap-2">
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Enter Order ID (ZV...) or Phone"
                className="flex-1 h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm"
              />
              <button
                type="submit"
                disabled={lookupBusy}
                className="px-4 h-11 rounded-xl bg-[#2874F0] text-white text-xs font-bold uppercase tracking-wider"
              >
                Track
              </button>
            </form>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="text-sm font-semibold text-[#2874F0] hover:underline"
            >
              ← Back to My Orders
            </button>
          </div>
        </div>
      );
    }

    const tracking = getOrderTrackingState(activeOrder);
    const addressInfo = formatLiveDeliveryAddress(activeOrder);
    const primaryItem = activeOrder.items?.[0];
    const primaryImg = resolveItemImage(primaryItem);
    const extraItemsCount = Math.max(0, (activeOrder.items?.length || 0) - 1);
    const itemsSubtotal = (activeOrder.items || []).reduce(
      (sum, it) => sum + Number(it.p || 0) * Number(it.q || 1),
      0,
    );
    const listingMrpEstimate = Math.round(itemsSubtotal * 1.35);

    // -----------------------------------------------------------------------
    // SCREENSHOT 8: CANCELLATION CONFIRMED
    // -----------------------------------------------------------------------
    if (subScreen === 'cancel_confirmed') {
      return (
        <div className="min-h-[82vh] bg-white text-[#111827]">
          <div className="max-w-xl mx-auto px-4 sm:px-6 pt-5 pb-12">
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              aria-label="Close cancellation confirmation"
              className="p-2 -ml-2 rounded-full hover:bg-[#F1F5F9] text-[#111827]"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="mt-6 flex items-center justify-between gap-4 pb-6 border-b border-[#E5E7EB]">
              <div className="space-y-1.5">
                <h1 className="text-2xl font-bold text-[#111827]">Cancellation Confirmed</h1>
                <button
                  type="button"
                  onClick={() => setSubScreen('details')}
                  className="inline-flex items-center gap-1 text-base font-semibold text-[#2874F0] hover:underline"
                >
                  <span>Check Status</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <p className="text-xs text-[#6B7280]">
                  Order #{activeOrder.id} · {activeOrder.cancelReason}
                </p>
              </div>
              <div className="w-16 h-16 rounded-full bg-[#DCFCE7] flex items-center justify-center shrink-0">
                <div className="w-11 h-11 rounded-full bg-[#16A34A] text-white flex items-center justify-center shadow-xs">
                  <Check className="w-6 h-6 stroke-[3]" />
                </div>
              </div>
            </div>

            <div className="divide-y divide-[#E5E7EB]">
              <button
                type="button"
                onClick={() => onNavigate('')}
                className="w-full py-4 flex items-center justify-between text-left hover:bg-[#F8FAFC] transition-colors"
              >
                <span className="text-base font-medium text-[#111827]">Keep Shopping</span>
                <ChevronRight className="w-5 h-5 text-[#64748B]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="w-full py-4 flex items-center justify-between text-left hover:bg-[#F8FAFC] transition-colors"
              >
                <span className="text-base font-medium text-[#111827]">View All Orders</span>
                <ChevronRight className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
          </div>
        </div>
      );
    }

    // -----------------------------------------------------------------------
    // SCREENSHOT 6: REQUEST CANCELLATION
    // -----------------------------------------------------------------------
    if (subScreen === 'cancel_form') {
      return (
        <div className="min-h-[85vh] bg-[#F1F3F6] text-[#111827] pb-24">
          {/* Top Bar */}
          <div className="bg-white border-b border-[#E5E7EB]">
            <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSubScreen('details')}
                aria-label="Back to Order Details"
                className="p-1.5 -ml-1.5 rounded-full hover:bg-[#F1F5F9] text-[#111827]"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-lg font-bold text-[#111827]">Request Cancellation</h1>
            </div>
          </div>

          <form onSubmit={handleSubmitCancellation} className="max-w-2xl mx-auto space-y-2.5">
            {/* Compact Product Summary Card */}
            <div className="bg-white px-4 sm:px-6 py-4 flex items-center justify-between gap-4 border-b border-[#E5E7EB]">
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-medium text-[#111827] truncate">
                  {primaryItem?.n || `Order #${activeOrder.id}`}
                  {extraItemsCount > 0 ? ` (+${extraItemsCount} more)` : ''}
                </p>
                <p className="text-xs text-[#6B7280]">
                  Qty: {(activeOrder.items || []).reduce((s, it) => s + (it.q || 1), 0)}
                </p>
                <p className="text-lg font-bold text-[#111827] tabular-nums pt-1">
                  {formatPrice(activeOrder.total, currency)}
                </p>
              </div>
              <img
                src={primaryImg}
                alt={primaryItem?.n || 'Order item'}
                className="w-16 h-16 rounded-lg object-cover border border-[#E5E7EB] shrink-0 bg-[#F8FAFC]"
              />
            </div>

            {/* Reason Radio List */}
            <div className="bg-white px-4 sm:px-6 py-5 space-y-3 border-y border-[#E5E7EB]">
              <h2 className="text-base font-bold text-[#111827]">Reason For Cancellation</h2>
              <div className="space-y-1">
                {CANCELLATION_REASONS.map((reason) => {
                  const selected = cancelReason === reason;
                  return (
                    <label
                      key={reason}
                      className={`flex items-center gap-3.5 py-2.5 px-2 rounded-xl cursor-pointer transition-colors ${
                        selected ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="cancelReason"
                        value={reason}
                        checked={selected}
                        onChange={() => setCancelReason(reason)}
                        className="w-5 h-5 accent-[#2874F0] cursor-pointer shrink-0"
                      />
                      <span className="text-sm text-[#1F2937] font-medium">{reason}</span>
                    </label>
                  );
                })}
              </div>

              {cancelReason === 'My reasons are not listed here' && (
                <div className="pt-2">
                  <textarea
                    rows={3}
                    value={cancelCustomNote}
                    onChange={(e) => setCancelCustomNote(e.target.value)}
                    placeholder="Share a brief note for your cancellation..."
                    className="w-full p-3 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2874F0]"
                  />
                </div>
              )}
            </div>

            {/* Submit Button Bar */}
            <div className="bg-white px-4 sm:px-6 py-4 border-t border-[#E5E7EB]">
              <button
                type="submit"
                disabled={!cancelReason || cancelSubmitting}
                className={`w-full h-12 rounded-xl text-sm font-bold transition-colors ${
                  cancelReason && !cancelSubmitting
                    ? 'bg-[#2874F0] hover:bg-[#1D4ED8] text-white shadow-sm'
                    : 'bg-[#D1D5DB] text-white cursor-not-allowed'
                }`}
              >
                {cancelSubmitting ? 'Cancelling Order...' : 'Submit Request'}
              </button>
            </div>
          </form>
        </div>
      );
    }

    // -----------------------------------------------------------------------
    // SCREENSHOTS 2, 4, 7: ORDER DETAILS & LIVE TRACKING
    // -----------------------------------------------------------------------
    return (
      <div className="min-h-screen bg-[#F1F3F6] text-[#111827] pb-24">
        {/* Top Bar: ← Order Details + Help + Share */}
        <div className="bg-white border-b border-[#E5E7EB]">
          <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                aria-label="Back to My Orders"
                className="p-1.5 -ml-1.5 rounded-full hover:bg-[#F1F5F9] text-[#111827] shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-lg font-bold text-[#111827] truncate">Order Details</h1>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setHelpSheetOpen(true)}
                className="h-9 px-4 rounded-xl border border-[#D1D5DB] bg-white hover:bg-[#F8FAFC] text-sm font-semibold text-[#111827]"
              >
                Help
              </button>
              <button
                type="button"
                onClick={() => {
                  const shareUrl = `${window.location.origin}/#order-${activeOrder.id}`;
                  void navigator.clipboard?.writeText(shareUrl).catch(() => {});
                  onToast('Live order tracking link copied');
                }}
                aria-label="Share tracking link"
                className="p-2 rounded-full hover:bg-[#F1F5F9] text-[#111827]"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-3 sm:px-4 py-4 space-y-3">
          {/* Product Header Summary + COD Pay Online Prompt */}
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-4 space-y-3.5 shadow-2xs">
            <div className="flex items-start gap-3.5">
              <button
                type="button"
                onClick={() => {
                  const h = resolveItemHash(primaryItem, activeOrder);
                  if (h) onNavigate(h);
                }}
                className="shrink-0"
              >
                <img
                  src={primaryImg}
                  alt={primaryItem?.n || 'Order item'}
                  className="w-16 h-16 rounded-xl object-cover border border-[#E5E7EB] bg-[#F8FAFC]"
                />
              </button>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm sm:text-base font-semibold text-[#111827] leading-snug">
                  {primaryItem?.n || `Order #${activeOrder.id}`}
                </p>
                <p className="text-xs text-[#6B7280]">
                  Size: {primaryItem?.sz || 'Standard'} · Color: {primaryItem?.cl || 'Classic'} · Qty:{' '}
                  {primaryItem?.q || 1}
                  {extraItemsCount > 0 ? ` (+${extraItemsCount} more items)` : ''}
                </p>
                {activeOrder.items.length > 1 && (
                  <div className="pt-1.5 space-y-1 border-t border-[#F1F5F9]">
                    {activeOrder.items.slice(1).map((extra, idx) => (
                      <p key={idx} className="text-xs text-[#475569] truncate">
                        • {extra.n} ({extra.sz}, {extra.cl}) × {extra.q}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {tracking.isCodUnpaid && (
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 flex items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-[#1F2937] leading-snug">
                  Pay online for a smooth doorstep experience
                </p>
                <button
                  type="button"
                  onClick={() => setPayPromptOpen(true)}
                  className="px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#EFF6FF] text-[#2874F0] text-xs sm:text-sm font-bold whitespace-nowrap shrink-0"
                >
                  Pay {formatPrice(activeOrder.total, currency)}
                </button>
              </div>
            )}
          </div>

          {/* Copyable Order ID Row */}
          <div className="px-1 flex items-center justify-between gap-2 text-xs text-[#6B7280]">
            <div className="inline-flex items-center gap-1.5">
              <span>Order #{activeOrder.id}</span>
              <button
                type="button"
                onClick={() => copyOrderId(activeOrder.id)}
                aria-label="Copy order ID"
                className="p-1 text-[#2874F0] hover:bg-white rounded"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#16A34A]">
              <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
              Live Updates On
            </span>
          </div>

          {/* LIVE TRACKING CARD (Screenshot 2) */}
          <section className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden shadow-2xs">
            <button
              type="button"
              onClick={() => setTrackingExpanded((v) => !v)}
              className="w-full px-4 sm:px-5 py-4 flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-2.5">
                {tracking.isCancelled ? (
                  <XCircle className="w-5 h-5 text-[#DC2626] shrink-0" />
                ) : (
                  <Truck className="w-5 h-5 text-[#16A34A] shrink-0" />
                )}
                <h2
                  className={`text-lg sm:text-xl font-bold ${
                    tracking.isCancelled ? 'text-[#DC2626]' : 'text-[#111827]'
                  }`}
                >
                  {tracking.headline}
                </h2>
              </div>
              {trackingExpanded ? (
                <ChevronUp className="w-5 h-5 text-[#4B5563]" />
              ) : (
                <ChevronDown className="w-5 h-5 text-[#4B5563]" />
              )}
            </button>

            {trackingExpanded && (
              <div className="px-4 sm:px-5 pb-4 space-y-4">
                <p className="text-sm text-[#374151]">{tracking.subtitle}</p>

                {/* 3-Node Stepper */}
                <div className="pt-1">
                  <div className="relative flex items-center justify-between">
                    <div className="absolute left-3 right-3 top-3 h-1 bg-[#E5E7EB] rounded-full" />
                    <div
                      className={`absolute left-3 top-3 h-1 rounded-full transition-all duration-500 ${
                        tracking.isCancelled ? 'bg-[#DC2626]' : 'bg-[#15803D]'
                      }`}
                      style={{
                        width: `calc(${tracking.progressPercent}% - 12px)`,
                      }}
                    />

                    {tracking.milestones.map((m, idx) => {
                      const isBad = tracking.isCancelled && idx === 1;
                      return (
                        <div key={m.key} className="relative z-10 flex flex-col items-center">
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center border-2 ${
                              isBad
                                ? 'bg-[#DC2626] border-[#DC2626] text-white'
                                : m.done
                                  ? 'bg-[#15803D] border-[#15803D] text-white'
                                  : 'bg-[#F3F4F6] border-[#9CA3AF] text-transparent'
                            }`}
                          >
                            {isBad ? (
                              <X className="w-3.5 h-3.5 stroke-[3]" />
                            ) : m.done ? (
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            ) : (
                              <span className="w-2 h-2 rounded-full" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
                    {tracking.milestones.map((m, idx) => (
                      <div
                        key={m.key}
                        className={
                          idx === 0
                            ? 'text-left'
                            : idx === 1
                              ? 'text-center'
                              : 'text-right'
                        }
                      >
                        <p className="font-semibold text-[#4B5563]">{m.label}</p>
                        <p className="text-[11px] text-[#6B7280] mt-0.5">{m.dateLabel}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Courier / Executive Info Banner */}
                <div className="rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] p-3.5 flex items-start gap-2.5 text-xs text-[#4B5563]">
                  <Info className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{tracking.courierNote}</p>
                </div>

                {/* Live Destination Summary Strip inside Tracking Card */}
                <div className="rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] p-3 flex items-start gap-2.5 text-xs">
                  <MapPin className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-bold text-[#065F46]">
                      {tracking.isCancelled
                        ? 'Delivery address (Cancelled):'
                        : tracking.isDelivered
                          ? 'Delivered to:'
                          : 'Delivering to:'}{' '}
                      ({addressInfo.label})
                    </p>
                    <p className="text-[#047857] leading-snug break-words">
                      {addressInfo.fullAddress}
                    </p>
                  </div>
                </div>

                {/* See All Updates CTA */}
                <div className="border-t border-[#E5E7EB] pt-3 text-center">
                  <button
                    type="button"
                    onClick={() => setUpdatesDrawerOpen(true)}
                    className="text-sm font-bold text-[#2874F0] hover:underline py-1"
                  >
                    See all updates
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* ZAVRA Promise: Easy Returns */}
          <div className="space-y-2">
            <h2 className="text-base font-bold text-[#111827] px-1">ZAVRA&apos;s promise</h2>
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-4 flex items-center gap-3.5 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2874F0] flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#111827]">Easy 7-Day Returns</p>
                <p className="text-xs text-[#6B7280]">
                  {tracking.isDelivered
                    ? 'Eligible for exchange or return within 7 days of delivery.'
                    : 'Available after delivery.'}
                </p>
              </div>
            </div>
          </div>

          {/* LIVE DELIVERY DETAILS CARD (Screenshot 7) */}
          <section className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden shadow-2xs">
            <button
              type="button"
              onClick={() => setDeliveryExpanded((v) => !v)}
              className="w-full px-4 sm:px-5 py-4 flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[#111827]">Delivery details</h2>
                <span className="px-2 py-0.5 rounded-md bg-[#ECFDF5] text-[#15803D] text-[10px] font-bold uppercase tracking-wider">
                  Live Address
                </span>
              </div>
              {deliveryExpanded ? (
                <ChevronUp className="w-5 h-5 text-[#4B5563]" />
              ) : (
                <ChevronDown className="w-5 h-5 text-[#4B5563]" />
              )}
            </button>

            {deliveryExpanded && (
              <div className="px-4 sm:px-5 pb-4">
                <div className="rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] divide-y divide-[#E5E7EB]">
                  <button
                    type="button"
                    onClick={() => {
                      if (tracking.canEditAddress) openEditAddressModal(activeOrder);
                      else onToast('Delivery address is locked once shipped.');
                    }}
                    className="w-full p-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F1F5F9] transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <Home className="w-4 h-4 text-[#111827] shrink-0 mt-0.5" />
                      <div className="min-w-0 text-xs sm:text-sm">
                        <span className="font-bold text-[#111827] mr-1.5">{addressInfo.label}</span>
                        <span className="text-[#4B5563] break-words">{addressInfo.fullAddress}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (tracking.canEditPhone) openEditPhoneModal(activeOrder);
                      else onToast('Contact details cannot be changed on completed/cancelled orders.');
                    }}
                    className="w-full p-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F1F5F9] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserIcon className="w-4 h-4 text-[#111827] shrink-0" />
                      <div className="min-w-0 text-xs sm:text-sm">
                        <span className="font-bold text-[#111827] mr-2">{activeOrder.name}</span>
                        <span className="font-mono text-[#4B5563]">{activeOrder.phone}</span>
                        {activeOrder.email && !activeOrder.email.endsWith('@phone.zavra.in') && (
                          <span className="block text-[11px] text-[#6B7280] truncate">
                            {activeOrder.email}
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0" />
                  </button>
                </div>

                {tracking.canCancel && (
                  <div className="pt-3 flex flex-wrap gap-2">
                    {tracking.canEditAddress && (
                      <button
                        type="button"
                        onClick={() => openEditAddressModal(activeOrder)}
                        className="px-3.5 py-2 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#1E293B] hover:bg-[#F8FAFC]"
                      >
                        Change delivery address
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSubScreen('cancel_form')}
                      className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700"
                    >
                      Cancel Order
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* PRICE DETAILS ACCORDION CARD (Screenshot 7) */}
          <section className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden shadow-2xs">
            <button
              type="button"
              onClick={() => setPriceExpanded((v) => !v)}
              className="w-full px-4 sm:px-5 py-4 flex items-center justify-between text-left"
            >
              <h2 className="text-base sm:text-lg font-bold text-[#111827]">Price details</h2>
              {priceExpanded ? (
                <ChevronUp className="w-5 h-5 text-[#4B5563]" />
              ) : (
                <ChevronDown className="w-5 h-5 text-[#4B5563]" />
              )}
            </button>

            {priceExpanded && (
              <div className="px-4 sm:px-5 pb-4">
                <div className="rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] p-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between text-[#4B5563]">
                    <span>Listing price</span>
                    <span className="line-through tabular-nums">
                      {formatPrice(listingMrpEstimate, currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#111827]">
                    <span>Selling price</span>
                    <span className="tabular-nums font-medium">
                      {formatPrice(itemsSubtotal, currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#111827]">
                    <span>Delivery charge</span>
                    <span
                      className={`tabular-nums font-semibold ${
                        activeOrder.ship === 0 ? 'text-[#15803D]' : ''
                      }`}
                    >
                      {activeOrder.ship === 0 ? 'FREE' : formatPrice(activeOrder.ship, currency)}
                    </span>
                  </div>
                  {(activeOrder.discountInr ?? 0) > 0 && (
                    <div className="flex items-center justify-between text-[#15803D]">
                      <span>Coupon ({activeOrder.couponCode})</span>
                      <span className="tabular-nums font-semibold">
                        −{formatPrice(activeOrder.discountInr || 0, currency)}
                      </span>
                    </div>
                  )}
                  <div className="border-t border-dashed border-[#CBD5E1] pt-2.5 flex items-center justify-between font-bold text-base text-[#111827]">
                    <span>Total amount</span>
                    <span className="tabular-nums">{formatPrice(activeOrder.total, currency)}</span>
                  </div>
                  <div className="pt-1 flex items-center justify-between text-xs text-[#6B7280]">
                    <span>Payment mode</span>
                    <span className="font-semibold text-[#111827]">{activeOrder.pay}</span>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Rate Experience */}
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
            <div>
              <p className="text-sm font-bold text-[#111827]">Rate your experience</p>
              <p className="text-xs text-[#6B7280]">
                {activeOrder.rating
                  ? `You rated ${activeOrder.rating}/5 stars`
                  : 'Tap stars to review this order'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = (activeOrder.rating || 0) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onClick={() => handleRateOrder(activeOrder, star)}
                    className="p-1"
                  >
                    <Star
                      className={`w-6 h-6 transition-colors ${
                        filled ? 'fill-[#FACC15] text-[#EAB308]' : 'text-[#9CA3AF]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* =================================================================
            SCREENSHOT 1: NEED HELP? BOTTOM SHEET
           ================================================================= */}
        {helpSheetOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Need help?"
            className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setHelpSheetOpen(false)}
          >
            <div
              className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#111827]">Need help?</h2>
                <button
                  type="button"
                  aria-label="Close help sheet"
                  onClick={() => setHelpSheetOpen(false)}
                  className="p-1.5 rounded-full hover:bg-[#F1F5F9] text-[#111827]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="divide-y divide-[#F1F5F9]">
                <button
                  type="button"
                  onClick={() => {
                    if (tracking.canEditPhone) openEditPhoneModal(activeOrder);
                    else onToast('Phone number cannot be edited after delivery or cancellation.');
                  }}
                  className="w-full px-5 py-4 flex items-center justify-between hover:bg-[#F8FAFC] text-left"
                >
                  <span className="flex items-center gap-3.5 text-sm font-medium text-[#111827]">
                    <Phone className="w-5 h-5 text-[#1F2937]" />
                    <span>Change Phone Number</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#6B7280]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (tracking.canEditAddress) openEditAddressModal(activeOrder);
                    else onToast('Address can only be changed before the order is shipped.');
                  }}
                  className="w-full px-5 py-4 flex items-center justify-between hover:bg-[#F8FAFC] text-left"
                >
                  <span className="flex items-center gap-3.5 text-sm font-medium text-[#111827]">
                    <MapPin className="w-5 h-5 text-[#1F2937]" />
                    <span>Change delivery address</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#6B7280]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (tracking.canCancel) {
                      setHelpSheetOpen(false);
                      setSubScreen('cancel_form');
                    } else {
                      onToast(
                        tracking.isCancelled
                          ? 'This order is already cancelled.'
                          : 'Delivered orders are eligible for 7-day returns instead of cancellation.',
                      );
                    }
                  }}
                  className="w-full px-5 py-4 flex items-center justify-between hover:bg-[#F8FAFC] text-left"
                >
                  <span className="flex items-center gap-3.5 text-sm font-medium text-[#111827]">
                    <XCircle className="w-5 h-5 text-[#1F2937]" />
                    <span>Cancel Order</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#6B7280]" />
                </button>

                <a
                  href={buildWhatsAppUrl(
                    storeWhatsApp,
                    `Hi ZAVRA Helpdesk, I need help with Order #${activeOrder.id}\nStatus: ${activeOrder.status}\nDeliver to: ${addressInfo.fullAddress}\nName: ${activeOrder.name} (${activeOrder.phone})`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setHelpSheetOpen(false)}
                  className="w-full px-5 py-4 flex items-center justify-between hover:bg-[#F8FAFC] text-left"
                >
                  <span className="flex items-center gap-3.5 text-sm font-medium text-[#111827]">
                    <MessageCircle className="w-5 h-5 text-[#16A34A]" />
                    <span>Chat with us</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#6B7280]" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* SEE ALL UPDATES DRAWER */}
        {updatesDrawerOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="All Tracking Updates"
            className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setUpdatesDrawerOpen(false)}
          >
            <div
              className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[82vh] overflow-y-auto shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between sticky top-0 bg-white">
                <div>
                  <h2 className="text-base font-bold text-[#111827]">Live Order Updates</h2>
                  <p className="text-xs text-[#6B7280]">Order #{activeOrder.id}</p>
                </div>
                <button
                  type="button"
                  aria-label="Close updates"
                  onClick={() => setUpdatesDrawerOpen(false)}
                  className="p-1.5 rounded-full hover:bg-[#F1F5F9]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 space-y-5">
                {tracking.timelineEvents.map((ev, idx) => {
                  const isCancelledEvt = ev.status.toLowerCase() === 'cancelled';
                  return (
                    <div key={`${ev.title}-${idx}`} className="flex gap-3.5">
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                            isCancelledEvt
                              ? 'bg-[#DC2626] text-white'
                              : 'bg-[#15803D] text-white'
                          }`}
                        >
                          {isCancelledEvt ? (
                            <X className="w-3.5 h-3.5" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                        </div>
                        {idx < tracking.timelineEvents.length - 1 && (
                          <div className="w-0.5 flex-1 bg-[#D1FAE5] mt-1" />
                        )}
                      </div>
                      <div className="pb-2 space-y-0.5">
                        <p className="text-sm font-bold text-[#111827]">{ev.title}</p>
                        {ev.subtitle && (
                          <p className="text-xs text-[#4B5563] leading-relaxed">{ev.subtitle}</p>
                        )}
                        <p className="text-[11px] text-[#6B7280]">
                          {new Date(ev.ts).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* EDIT PHONE MODAL */}
        {editPhoneOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Change Phone Number"
            className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setEditPhoneOpen(false)}
          >
            <form
              onSubmit={handleSavePhone}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111827]">Change Phone Number</h2>
                <button
                  type="button"
                  onClick={() => setEditPhoneOpen(false)}
                  className="p-1.5 rounded-full hover:bg-[#F1F5F9]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {editErr && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {editErr}
                </p>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#4B5563] mb-1">
                  Delivery Contact Phone *
                </label>
                <input
                  type="tel"
                  required
                  value={phoneDraft}
                  onChange={(e) => setPhoneDraft(e.target.value)}
                  placeholder="+91 9876543210"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingEdit}
                className="w-full h-11 rounded-xl bg-[#2874F0] hover:bg-[#1D4ED8] text-white text-sm font-bold"
              >
                {savingEdit ? 'Saving...' : 'Update Phone Number'}
              </button>
            </form>
          </div>
        )}

        {/* EDIT DELIVERY ADDRESS MODAL */}
        {editAddrOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Change Delivery Address"
            className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setEditAddrOpen(false)}
          >
            <form
              onSubmit={handleSaveAddress}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111827]">Change delivery address</h2>
                <button
                  type="button"
                  onClick={() => setEditAddrOpen(false)}
                  className="p-1.5 rounded-full hover:bg-[#F1F5F9]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {editErr && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {editErr}
                </p>
              )}
              <div className="flex gap-2">
                {(['Home', 'Work', 'Warehouse'] as const).map((lbl) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setAddrLabelDraft(lbl)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                      addrLabelDraft === lbl
                        ? 'bg-[#2874F0] text-white border-[#2874F0]'
                        : 'bg-white text-[#4B5563] border-[#D1D5DB]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B5563] mb-1">
                  Street / House / Landmark *
                </label>
                <input
                  type="text"
                  required
                  value={addrDraft}
                  onChange={(e) => setAddrDraft(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#4B5563] mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={cityDraft}
                    onChange={(e) => setCityDraft(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4B5563] mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={stateDraft}
                    onChange={(e) => setStateDraft(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B5563] mb-1">
                  PIN / Postal Code *
                </label>
                <input
                  type="text"
                  required
                  value={pinDraft}
                  onChange={(e) => setPinDraft(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingEdit}
                className="w-full h-11 rounded-xl bg-[#2874F0] hover:bg-[#1D4ED8] text-white text-sm font-bold"
              >
                {savingEdit ? 'Saving Address...' : 'Save Delivery Address'}
              </button>
            </form>
          </div>
        )}

        {/* PAY ONLINE MODAL FOR COD ORDERS */}
        {payPromptOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pay Online for Order"
            className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setPayPromptOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111827]">
                  Pay {formatPrice(activeOrder.total, currency)} Online
                </h2>
                <button
                  type="button"
                  onClick={() => setPayPromptOpen(false)}
                  className="p-1.5 rounded-full hover:bg-[#F1F5F9]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-[#4B5563] leading-relaxed">
                Complete instant UPI / Card payment via ZAVRA Concierge so your Cash on Delivery order #
                <strong>{activeOrder.id}</strong> is marked prepaid for priority doorstep handoff.
              </p>
              <a
                href={buildWhatsAppUrl(
                  storeWhatsApp,
                  `Hi ZAVRA, I want to pay online ₹${activeOrder.total} for COD Order #${activeOrder.id} (${activeOrder.name}, ${activeOrder.phone}).`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-11 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Request Instant UPI Payment Link</span>
              </a>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // SUB-VIEW B: MY ORDERS LIST PAGE (#orders) — Matches Screenshot 5
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#F1F3F6] text-[#111827] pb-24">
      {/* Top Bar: ← My Orders */}
      <div className="bg-white border-b border-[#E5E7EB]">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('')}
              aria-label="Back to store home"
              className="p-1.5 -ml-1.5 rounded-full hover:bg-[#F1F5F9] text-[#111827]"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold text-[#111827]">My Orders</h1>
          </div>
          <button
            type="button"
            onClick={() => void refreshOrders(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#111827] hover:bg-[#F8FAFC]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync Live</span>
          </button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-3 sm:px-4 py-4 space-y-3.5">
        {/* Search + Filters Bar */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-3.5 space-y-3 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search your order..."
                aria-label="Search your order"
                className="w-full h-10 pl-10 pr-3 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2874F0]"
              />
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className={`h-10 px-3.5 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 shrink-0 ${
                filtersOpen
                  ? 'border-[#2874F0] bg-[#EFF6FF] text-[#2874F0]'
                  : 'border-[#CBD5E1] bg-white text-[#111827]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
            </button>
          </div>

          {/* Primary Category / Status Quick Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['ALL', 'All'],
                ['on_the_way', 'On the way'],
                ['delivered', 'Delivered'],
                ['cancelled', 'Cancelled'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusBucket(key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  statusBucket === key
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white text-[#374151] border-[#D1D5DB] hover:bg-[#F8FAFC]'
                }`}
              >
                {label}
              </button>
            ))}

            {filtersOpen && (
              <div className="w-full pt-2 mt-1 border-t border-[#F1F5F9] flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mr-1">
                  Channel:
                </span>
                {(
                  [
                    ['ALL', 'All Orders'],
                    ['retail', 'Retail Store'],
                    ['wholesale', 'Bulk & Wholesale'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setChannelFilter(key)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                      channelFilter === key
                        ? 'bg-[#2874F0] text-white border-[#2874F0]'
                        : 'bg-[#F8FAFC] text-[#374151] border-[#E2E8F0]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Track Any Order by ID or Phone Lookup Card */}
        <form
          onSubmit={handleLookupOrder}
          className="bg-white rounded-2xl border border-[#E5E7EB] p-3.5 flex flex-wrap sm:flex-nowrap items-center gap-2.5 shadow-2xs"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0B4696] shrink-0">
            <Truck className="w-4 h-4 text-[#2874F0]" />
            <span>Track by ID / Phone:</span>
          </div>
          <input
            type="text"
            value={lookupInput}
            onChange={(e) => setLookupInput(e.target.value)}
            placeholder="e.g. ZV12345678 or 9876543210"
            className="flex-1 min-w-[170px] h-9 px-3 rounded-xl border border-[#CBD5E1] text-xs sm:text-sm focus:outline-none focus:border-[#2874F0]"
          />
          <button
            type="submit"
            disabled={lookupBusy}
            className="h-9 px-4 rounded-xl bg-[#2874F0] hover:bg-[#1D4ED8] text-white text-xs font-bold whitespace-nowrap"
          >
            {lookupBusy ? 'Finding...' : 'Track Live'}
          </button>
        </form>

        {/* Order Cards List */}
        {loading && customerVisibleOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-10 text-center space-y-2">
            <RefreshCw className="w-6 h-6 text-[#2874F0] animate-spin mx-auto" />
            <p className="text-sm text-[#6B7280]">Fetching your live orders...</p>
          </div>
        ) : customerVisibleOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-10 text-center space-y-4 shadow-2xs">
            <Package className="w-12 h-12 text-[#9CA3AF] mx-auto" />
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#111827]">No Orders Found Yet</h2>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                Place an order from ZAVRA Store or Bulk Wholesale to track live delivery status, edit your address, or manage cancellations here.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('c-women')}
                className="px-5 py-2.5 rounded-xl bg-[#2874F0] text-white text-xs font-bold uppercase tracking-wider"
              >
                Start Shopping
              </button>
              <button
                type="button"
                onClick={() => onNavigate('wholesale')}
                className="px-5 py-2.5 rounded-xl border border-[#CBD5E1] text-[#111827] text-xs font-bold uppercase tracking-wider"
              >
                Wholesale Portal
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {customerVisibleOrders.map((ord) => {
              const tr = getOrderTrackingState(ord);
              const addr = formatLiveDeliveryAddress(ord);
              const firstItem = ord.items?.[0];
              const thumb = resolveItemImage(firstItem);

              return (
                <div
                  key={ord.id}
                  className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate(`order-${ord.id}`)}
                    className="w-full p-4 flex items-center gap-3.5 text-left hover:bg-[#FAFBFD] transition-colors"
                  >
                    <img
                      src={thumb}
                      alt={firstItem?.n || ord.id}
                      className="w-16 h-16 rounded-xl object-cover border border-[#E5E7EB] bg-[#F8FAFC] shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            tr.isCancelled
                              ? 'bg-[#DC2626]'
                              : tr.isDelivered
                                ? 'bg-[#16A34A]'
                                : 'bg-[#2874F0]'
                          }`}
                        />
                        <p
                          className={`text-sm sm:text-base font-bold truncate ${
                            tr.isCancelled ? 'text-[#DC2626]' : 'text-[#111827]'
                          }`}
                        >
                          {tr.shortListHeadline}
                        </p>
                      </div>
                      <p className="text-xs sm:text-sm text-[#4B5563] truncate">
                        {firstItem?.n || `Order #${ord.id}`}
                        {ord.items.length > 1 ? ` +${ord.items.length - 1} more` : ''}
                      </p>
                      <p className="text-[11px] text-[#6B7280] flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-[#16A34A] shrink-0" />
                        <span className="truncate">
                          {addr.label}: {ord.addr}, {ord.city}, {ord.state} - {ord.pin}
                        </span>
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-[#6B7280] shrink-0" />
                  </button>

                  {tr.isCodUnpaid && (
                    <div className="mx-3.5 mb-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-xs text-[#374151]">
                        Pay right now for smooth doorstep handoff
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate(`order-${ord.id}`)}
                        className="px-3.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-[#2874F0] text-xs font-bold whitespace-nowrap"
                      >
                        Pay {formatPrice(ord.total, currency)}
                      </button>
                    </div>
                  )}

                  {tr.isDelivered && (
                    <div className="mx-3.5 mb-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#111827]">Rate &amp; Review</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            aria-label={`Rate order ${ord.id} ${star} stars`}
                            onClick={() => handleRateOrder(ord, star)}
                            className="p-0.5"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                (ord.rating || 0) >= star
                                  ? 'fill-[#FACC15] text-[#EAB308]'
                                  : 'text-[#9CA3AF]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Quick Help Footer Card */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-[#4B5563]">
            <HelpCircle className="w-4 h-4 text-[#2874F0] shrink-0" />
            <span>Need support with any shipment or bulk dispatch?</span>
          </div>
          <a
            href={buildWhatsAppUrl(storeWhatsApp, 'Hi ZAVRA Concierge, I need help with my order.')}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-bold text-[#2874F0] hover:underline whitespace-nowrap"
          >
            Chat with us ›
          </a>
        </div>
      </div>
    </div>
  );
};
