import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  LogOut,
  MessageCircle,
  MessageSquare,
  ShoppingBag,
  Trash2,
  Truck,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  CartEntry,
  CheckoutFormInput,
  CurrencyCode,
  DeliveryPartner,
  OrderRecord,
  PaymentGatewayConfig,
  Product,
  SiteConfig,
} from '../types/zavra';
import { BIZ, IM_MAP, POLICY_PAGES } from '../data/zavraCatalog';
import {
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  registerWithEmail,
  submitOrderToFirebase,
} from '../services/firebaseService';
import {
  INITIAL_DELIVERY_PARTNERS,
  INITIAL_PAYMENT_GATEWAYS,
  mergeRequiredLogisticsDefaults,
} from '../utils/adminAnalytics';
import {
  buildOrderSmsText,
  buildOrderSmsUrl,
  buildWhatsAppUrl,
  calculateCartTotals,
  FREE_COD_THRESHOLD_INR,
  formatPrice,
  pickCheapestDeliveryPartner,
  validateCheckoutForm,
  withBase,
} from '../utils/zavraLogic';

function readSyncedLogistics(): {
  deliveryPartners: DeliveryPartner[];
  paymentGateways: PaymentGatewayConfig[];
} {
  try {
    const raw = localStorage.getItem('zv_admin_ext_v1');
    if (!raw) {
      return mergeRequiredLogisticsDefaults(INITIAL_DELIVERY_PARTNERS, INITIAL_PAYMENT_GATEWAYS);
    }
    const parsed = JSON.parse(raw) as {
      deliveryPartners?: DeliveryPartner[];
      paymentGateways?: PaymentGatewayConfig[];
    };
    return mergeRequiredLogisticsDefaults(
      Array.isArray(parsed.deliveryPartners) ? parsed.deliveryPartners : INITIAL_DELIVERY_PARTNERS,
      Array.isArray(parsed.paymentGateways) ? parsed.paymentGateways : INITIAL_PAYMENT_GATEWAYS,
    );
  } catch {
    return mergeRequiredLogisticsDefaults(INITIAL_DELIVERY_PARTNERS, INITIAL_PAYMENT_GATEWAYS);
  }
}

interface CartViewProps {
  entries: CartEntry[];
  products: Product[];
  currency: CurrencyCode;
  onUpdateQty: (key: string, qty: number) => void;
  onRemoveEntry: (key: string) => void;
  onNavigate: (hash: string) => void;
}

export const CartView: React.FC<CartViewProps> = ({
  entries,
  products,
  currency,
  onUpdateQty,
  onRemoveEntry,
  onNavigate,
}) => {
  const baseTotals = calculateCartTotals(entries, products);
  const logistics = useMemo(() => readSyncedLogistics(), []);
  const cheapestIndiaPartner = pickCheapestDeliveryPartner(logistics.deliveryPartners, false);
  const shippingRateInr = cheapestIndiaPartner?.baseRateInr ?? 45;
  const freeThreshold = cheapestIndiaPartner?.freeThresholdInr || FREE_COD_THRESHOLD_INR;
  const qualifiesForFreeShipping = baseTotals.subtotalInr >= freeThreshold;
  const effectiveShippingInr =
    baseTotals.subtotalInr === 0 ? 0 : qualifiesForFreeShipping ? 0 : shippingRateInr;
  const totals = {
    ...baseTotals,
    shippingInr: effectiveShippingInr,
    totalInr: baseTotals.subtotalInr + effectiveShippingInr,
    qualifiesForFreeShipping,
  };
  const resolvedItems = entries
    .map((entry) => ({
      entry,
      product: products.find((p) => p.id === entry.productId),
    }))
    .filter((x): x is { entry: CartEntry; product: Product } => Boolean(x.product));

  const remainingForFreeCod = Math.max(0, freeThreshold - totals.subtotalInr);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-10">
      <div className="mb-8 pb-5 border-b border-[#E5DEC9] flex flex-wrap items-end justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('')}
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#6E655B] hover:text-[#151311] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continue Shopping</span>
          </button>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#151311]">
            Shopping Bag ({totals.itemCount})
          </h1>
        </div>
        {resolvedItems.length > 0 && (
          <p className="text-xs font-medium text-[#1B3B32]">
            {totals.qualifiesForFreeShipping
              ? 'Complimentary Pan-India Shipping & Cash on Delivery Unlocked'
              : `Add ${formatPrice(remainingForFreeCod, currency)} more for complimentary COD shipping`}
          </p>
        )}
      </div>

      {resolvedItems.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-12 text-center space-y-5">
          <ShoppingBag className="w-10 h-10 mx-auto text-[#B08B45]" />
          <div>
            <h2 className="font-serif text-2xl text-[#151311] mb-1">Your Shopping Bag is Empty</h2>
            <p className="text-sm text-[#6E655B]">
              Discover our Ladies Couture, Menswear, Kids &amp; Home collections.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('c-women')}
              className="px-6 py-3 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Explore Ladies Couture
            </button>
            <button
              type="button"
              onClick={() => onNavigate('all')}
              className="px-6 py-3 border border-[#151311] text-[#151311] text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Browse All Pieces
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            {resolvedItems.map(({ entry, product }) => {
              const img = withBase(
                product.imgs?.[0] ||
                  IM_MAP[`${product.c}|${product.s}`]?.[0] ||
                  '/assets/zavra/look_1_sarees.jpg',
              );
              return (
                <div
                  key={entry.key}
                  className="bg-[#FFFFFF] border border-[#E5DEC9] p-4 sm:p-5 flex gap-4 sm:gap-6 items-start"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate(`p-${product.id}`)}
                    className="w-24 sm:w-28 aspect-[3/4] bg-[#F4EFE6] overflow-hidden shrink-0"
                  >
                    <img
                      src={img}
                      alt={product.n}
                      className="w-full h-full object-cover object-top"
                    />
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.18em] text-[#B08B45] font-semibold">
                          {product.s} · {product.sku}
                        </p>
                        <button
                          type="button"
                          onClick={() => onNavigate(`p-${product.id}`)}
                          className="font-serif text-lg sm:text-xl font-medium text-[#151311] text-left hover:text-[#B08B45] transition-colors"
                        >
                          {product.n}
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${product.n}`}
                        onClick={() => onRemoveEntry(entry.key)}
                        className="p-1.5 text-[#6E655B] hover:text-[#B91C1C] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#6E655B]">
                      <span>Size: {entry.size}</span>
                      <span>Colour: {entry.color}</span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="inline-flex items-center border border-[#E5DEC9]">
                        <button
                          type="button"
                          aria-label={`Decrease quantity for ${product.n}`}
                          onClick={() => onUpdateQty(entry.key, entry.qty - 1)}
                          className="w-8 h-8 text-sm hover:bg-[#F4EFE6]"
                        >
                          −
                        </button>
                        <span className="w-9 text-center text-xs font-semibold tabular-nums">
                          {entry.qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity for ${product.n}`}
                          onClick={() => onUpdateQty(entry.key, entry.qty + 1)}
                          className="w-8 h-8 text-sm hover:bg-[#F4EFE6]"
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right tabular-nums">
                        <p className="text-base font-semibold text-[#151311]">
                          {formatPrice(product.p * entry.qty, currency)}
                        </p>
                        {entry.qty > 1 && (
                          <p className="text-[11px] text-[#6E655B]">
                            {formatPrice(product.p, currency)} each
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4 bg-[#FFFFFF] border border-[#E5DEC9] p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-serif text-2xl font-medium text-[#151311] pb-3 border-b border-[#E5DEC9]">
              Order Summary
            </h2>

            <dl className="space-y-2.5 text-sm tabular-nums">
              <div className="flex justify-between text-[#6E655B]">
                <dt>Subtotal ({totals.itemCount} items)</dt>
                <dd className="text-[#151311] font-medium">
                  {formatPrice(totals.subtotalInr, currency)}
                </dd>
              </div>
              <div className="flex justify-between text-[#6E655B]">
                <dt>
                  Courier ({cheapestIndiaPartner?.name.split('(')[0].trim() || 'Post Office / Dak'})
                </dt>
                <dd className="text-[#151311] font-medium">
                  {totals.shippingInr === 0 ? 'Complimentary' : formatPrice(totals.shippingInr, currency)}
                </dd>
              </div>
              <div className="pt-3 border-t border-[#E5DEC9] flex justify-between text-base font-semibold text-[#151311]">
                <dt>Total</dt>
                <dd>{formatPrice(totals.totalInr, currency)}</dd>
              </div>
            </dl>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('checkout')}
                className="w-full py-3.5 bg-[#151311] text-[#FAF8F4] hover:bg-[#2A2520] text-xs font-semibold uppercase tracking-[0.18em] transition-colors"
              >
                Proceed to Checkout
              </button>

              <a
                href={buildWhatsAppUrl(
                  BIZ.wa,
                  `Hi ZAVRA, I would like to order from my bag:\n${resolvedItems
                    .map(
                      ({ entry, product }) =>
                        `• ${product.n} (${entry.size}, ${entry.color}) x${entry.qty} = ${formatPrice(product.p * entry.qty, currency)}`,
                    )
                    .join('\n')}\nTotal: ${formatPrice(totals.totalInr, currency)}`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 border border-[#151311] text-[#151311] hover:bg-[#F4EFE6] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Order Bag on WhatsApp</span>
              </a>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

interface CheckoutViewProps {
  entries: CartEntry[];
  products: Product[];
  currency: CurrencyCode;
  user: User | null;
  siteConfig?: SiteConfig;
  onOrderComplete: () => void;
  onNavigate: (hash: string) => void;
  onToast: (msg: string) => void;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  entries,
  products,
  currency,
  user,
  siteConfig,
  onOrderComplete,
  onNavigate,
  onToast,
}) => {
  const [logistics, setLogistics] = useState(readSyncedLogistics);

  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === 'zv_admin_ext_v1') setLogistics(readSyncedLogistics());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const [form, setForm] = useState<CheckoutFormInput>({
    name: user?.displayName || '',
    phone: '',
    email: user?.email || '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    isInternational: false,
  });

  const eligibleCouriers = useMemo(() => {
    const region = form.isInternational ? 'International' : 'India';
    return logistics.deliveryPartners
      .filter((p) => p.active && p.region === region)
      .sort((a, b) => Number(a.baseRateInr || 0) - Number(b.baseRateInr || 0));
  }, [logistics.deliveryPartners, form.isInternational]);

  const cheapestCourier = eligibleCouriers[0] || pickCheapestDeliveryPartner(logistics.deliveryPartners, form.isInternational);
  const [selectedCourierId, setSelectedCourierId] = useState<string>('');

  const selectedCourier =
    eligibleCouriers.find((p) => p.id === selectedCourierId) || cheapestCourier || null;

  useEffect(() => {
    if (cheapestCourier) {
      setSelectedCourierId(cheapestCourier.id);
    }
  }, [form.isInternational, cheapestCourier?.id]);

  const baseTotals = calculateCartTotals(entries, products);
  const freeThreshold =
    selectedCourier?.freeThresholdInr && selectedCourier.freeThresholdInr > 0
      ? selectedCourier.freeThresholdInr
      : siteConfig?.freeDeliveryThresholdInr && siteConfig.freeDeliveryThresholdInr > 0
        ? siteConfig.freeDeliveryThresholdInr
        : FREE_COD_THRESHOLD_INR;
  const courierRateInr = selectedCourier?.baseRateInr ?? (form.isInternational ? 950 : 45);
  const effectiveShipping =
    baseTotals.subtotalInr === 0 || baseTotals.subtotalInr >= freeThreshold ? 0 : courierRateInr;
  const totals = {
    ...baseTotals,
    shippingInr: effectiveShipping,
    totalInr: baseTotals.subtotalInr + effectiveShipping,
  };

  const resolvedItems = entries
    .map((entry) => ({
      entry,
      product: products.find((p) => p.id === entry.productId),
    }))
    .filter((x): x is { entry: CartEntry; product: Product } => Boolean(x.product));

  const nationalActive = logistics.paymentGateways.some(
    (g) => g.active && (g.region === 'India' || g.region === 'Both'),
  );
  const intlActive = logistics.paymentGateways.some(
    (g) => g.active && (g.region === 'International' || g.region === 'Both'),
  );

  const paymentOptions: { id: string; label: string; scope: 'National' | 'International' }[] = useMemo(() => {
    const opts: { id: string; label: string; scope: 'National' | 'International' }[] = [];
    if (!form.isInternational) {
      if (nationalActive) {
        opts.push({
          id: 'national-online',
          label: 'National Payment Partner (UPI / Cards / NetBanking)',
          scope: 'National',
        });
      }
      if (siteConfig?.codOn !== false) {
        opts.push({ id: 'cod', label: 'National · Cash on Delivery (COD)', scope: 'National' });
      }
      if (siteConfig?.upiOn !== false) {
        opts.push({ id: 'upi', label: 'National · UPI / GPay / PhonePe', scope: 'National' });
      }
    } else {
      if (intlActive) {
        opts.push({
          id: 'international-online',
          label: 'International Payment Partner (Visa / Mastercard / PayPal / Apple Pay)',
          scope: 'International',
        });
      }
      opts.push({
        id: 'whatsapp',
        label: 'International · Global Wire / Concierge Transfer',
        scope: 'International',
      });
      if (siteConfig?.codOn !== false) {
        opts.push({
          id: 'cod',
          label: 'International · Cash on Delivery ($400+ Min)',
          scope: 'International',
        });
      }
    }
    return opts;
  }, [form.isInternational, nationalActive, intlActive, siteConfig?.codOn, siteConfig?.upiOn]);

  const [paymentMethod, setPaymentMethod] = useState<string>('national-online');
  useEffect(() => {
    if (paymentOptions.length > 0 && !paymentOptions.some((o) => o.id === paymentMethod)) {
      setPaymentMethod(paymentOptions[0].id);
    }
  }, [paymentOptions, paymentMethod]);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    order: OrderRecord;
    syncedToFirebase: boolean;
  } | null>(null);

  if (confirmedOrder) {
    const { order, syncedToFirebase } = confirmedOrder;
    const smsText = order.smsMessage || buildOrderSmsText(order);
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-8 py-14">
        <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-8 sm:p-10 text-center space-y-5">
          <CheckCircle2 className="w-12 h-12 mx-auto text-[#1B3B32]" />
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#B08B45] font-semibold">
            {syncedToFirebase ? 'Order Confirmed' : 'Order Saved Locally'}
          </p>
          <h1 className="font-serif text-3xl font-medium text-[#151311]">
            Thank You, {order.name}
          </h1>
          <p className="text-sm text-[#6E655B]">
            Reference ID: <span className="font-mono font-semibold text-[#151311]">{order.id}</span> ·
            Total: <strong className="tabular-nums">{formatPrice(order.total, currency)}</strong>
          </p>
          {order.selectedCourier && (
            <p className="text-xs text-[#1B3B32] font-medium">
              Delivery Partner: {order.selectedCourier}
            </p>
          )}
          <div className="text-left text-xs bg-[#FAF8F4] border border-[#E5DEC9] p-4 space-y-1">
            <p className="font-semibold text-[#151311]">Auto-SMS Confirmation Dispatch:</p>
            <p className="text-[#6E655B]">{smsText}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <a
              href={buildOrderSmsUrl(order.phone, smsText)}
              className="px-5 py-3 bg-[#4C1D95] text-white text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Open SMS Confirmation</span>
            </a>
            <a
              href={buildWhatsAppUrl(
                BIZ.wa,
                `Hi ZAVRA, confirming Order #${order.id}\nName: ${order.name}\nPhone: ${order.phone}\nEmail: ${order.email || '—'}\nCourier: ${order.selectedCourier || 'Post Office / Dak'}\nAddress: ${order.addr}, ${order.city}, ${order.state} - ${order.pin}\nTotal: ₹${order.total}\nItems:\n${order.items
                  .map((i) => `• ${i.n} (${i.sz}, ${i.cl}) x${i.q}`)
                  .join('\n')}`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4 text-[#D4B679]" />
              <span>Confirm on WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate('')}
              className="px-6 py-3 border border-[#151311] text-[#151311] text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (resolvedItems.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-serif text-3xl text-[#151311]">Your Bag is Empty</h1>
        <button
          type="button"
          onClick={() => onNavigate('c-women')}
          className="px-6 py-3 bg-[#151311] text-[#FAF8F4] text-xs uppercase tracking-[0.16em]"
        >
          Shop Women Collection
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateCheckoutForm(form, totals.subtotalInr, paymentMethod);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setError(null);
    setSubmitting(true);

    const orderId = `ZV${Date.now().toString().slice(-8)}`;
    const payLabel =
      paymentOptions.find((opt) => opt.id === paymentMethod)?.label || 'National Payment Partner';
    const courierName = selectedCourier?.name || 'Post Office / Dak';
    const smsMessage = buildOrderSmsText({
      id: orderId,
      name: form.name.trim(),
      total: totals.totalInr,
      status: 'Pending',
      selectedCourier: courierName,
    });

    const order: OrderRecord = {
      id: orderId,
      uid: user?.uid || 'guest',
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: (form.email || '').trim(),
      addr: form.address.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pin: form.pincode.trim(),
      pay: payLabel,
      status: 'Pending',
      total: totals.totalInr,
      ship: totals.shippingInr,
      ts: Date.now(),
      region: form.isInternational ? 'International' : 'India',
      selectedCourier: courierName,
      smsSent: siteConfig?.autoSmsOnOrder !== false,
      smsMessage,
      smsSentAt: Date.now(),
      items: resolvedItems.map(({ entry, product }) => ({
        pid: product.id,
        n: product.n,
        sz: entry.size,
        cl: entry.color,
        q: entry.qty,
        p: product.p,
        cat: product.c,
      })),
    };

    if (siteConfig?.autoSmsOnOrder !== false && siteConfig?.smsWebhookUrl) {
      void fetch(siteConfig.smsWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: order.phone, message: smsMessage, orderId: order.id }),
      }).catch(() => {
        // Non-blocking SMS gateway hook
      });
    }

    try {
      await submitOrderToFirebase(order);
      onOrderComplete();
      setConfirmedOrder({ order, syncedToFirebase: true });
      onToast(`Order ${order.id} placed · SMS notification prepared`);
    } catch {
      onOrderComplete();
      setConfirmedOrder({ order, syncedToFirebase: false });
      onToast(`Order ${order.id} saved & SMS confirmation prepared`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-10">
      <button
        type="button"
        onClick={() => onNavigate('cart')}
        className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#6E655B] hover:text-[#151311] mb-4"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Bag</span>
      </button>

      <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#151311] mb-8">
        Client Checkout
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-[#FFFFFF] border border-[#E5DEC9] p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-wrap gap-3 pb-3 border-b border-[#E5DEC9]">
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, isInternational: false }))}
              className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border ${
                !form.isInternational
                  ? 'bg-[#151311] text-[#FAF8F4] border-[#151311]'
                  : 'border-[#E5DEC9] text-[#6E655B]'
              }`}
            >
              National (India Delivery)
            </button>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, isInternational: true }))}
              className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border ${
                form.isInternational
                  ? 'bg-[#151311] text-[#FAF8F4] border-[#151311]'
                  : 'border-[#E5DEC9] text-[#6E655B]'
              }`}
            >
              International Shipping
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#151311] mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Ananya Sen"
                className="w-full h-11 px-3 border border-[#E5DEC9] text-sm focus:outline-none focus:border-[#B08B45]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#151311] mb-1.5">
                {form.isInternational ? 'WhatsApp / Mobile Number *' : 'Mobile & WhatsApp Number *'}
              </label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder={form.isInternational ? '+971 50 123 4567' : '9876543210'}
                className="w-full h-11 px-3 border border-[#E5DEC9] text-sm focus:outline-none focus:border-[#B08B45]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#151311] mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="client@example.com"
              className="w-full h-11 px-3 border border-[#E5DEC9] text-sm focus:outline-none focus:border-[#B08B45]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#151311] mb-1.5">
              Delivery Street Address *
            </label>
            <textarea
              required
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="House / Flat, Street, Landmark"
              className="w-full p-3 border border-[#E5DEC9] text-sm focus:outline-none focus:border-[#B08B45]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#151311] mb-1.5">
                City *
              </label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full h-11 px-3 border border-[#E5DEC9] text-sm focus:outline-none focus:border-[#B08B45]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#151311] mb-1.5">
                {form.isInternational ? 'Country / State *' : 'State *'}
              </label>
              <input
                type="text"
                required
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full h-11 px-3 border border-[#E5DEC9] text-sm focus:outline-none focus:border-[#B08B45]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#151311] mb-1.5">
                {form.isInternational ? 'Postal Code *' : '6-Digit Pincode *'}
              </label>
              <input
                type="text"
                required
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                className="w-full h-11 px-3 border border-[#E5DEC9] text-sm focus:outline-none focus:border-[#B08B45]"
              />
            </div>
          </div>

          {/* Delivery Partner Selection (Cheapest Post Office / Dak Default) */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#151311] inline-flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#1B3B32]" />
                <span>Delivery Partner ({form.isInternational ? 'International' : 'National'})</span>
              </p>
              <span className="text-[11px] font-semibold text-[#1B3B32]">
                Cheapest Selected Automatically
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {eligibleCouriers.map((partner, idx) => {
                const isSelected = selectedCourier?.id === partner.id;
                const isCheapest = idx === 0;
                return (
                  <button
                    key={partner.id}
                    type="button"
                    onClick={() => setSelectedCourierId(partner.id)}
                    className={`p-3 border text-left text-xs flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'border-[#151311] bg-[#FAF8F4] font-semibold'
                        : 'border-[#E5DEC9] text-[#6E655B]'
                    }`}
                  >
                    <div>
                      <span className="text-[#151311]">{partner.name}</span>
                      {isCheapest && (
                        <span className="ml-2 px-1.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          Cheapest Rate
                        </span>
                      )}
                      <span className="block text-[11px] text-[#6E655B] font-normal">
                        ETA: {partner.etaDays} · {partner.zones}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-[#151311] shrink-0">
                      {baseTotals.subtotalInr >= (partner.freeThresholdInr || freeThreshold)
                        ? 'Free'
                        : formatPrice(partner.baseRateInr, currency)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#151311] mb-2">
              Payment Partner ({form.isInternational ? 'International' : 'National'})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {paymentOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaymentMethod(opt.id)}
                  className={`p-3 border text-left text-xs ${
                    paymentMethod === opt.id
                      ? 'border-[#151311] bg-[#FAF8F4] font-semibold'
                      : 'border-[#E5DEC9] text-[#6E655B]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#151311] text-[#FAF8F4] hover:bg-[#2A2520] text-xs font-semibold uppercase tracking-[0.18em] transition-colors disabled:opacity-60"
          >
            {submitting
              ? 'Placing Order...'
              : `Confirm Order · ${formatPrice(totals.totalInr, currency)}`}
          </button>
        </form>

        <aside className="lg:col-span-5 bg-[#FFFFFF] border border-[#E5DEC9] p-6 space-y-4">
          <h2 className="font-serif text-2xl font-medium text-[#151311] pb-3 border-b border-[#E5DEC9]">
            Items in Your Bag
          </h2>
          <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
            {resolvedItems.map(({ entry, product }) => (
              <div key={entry.key} className="flex justify-between gap-3 text-xs border-b border-[#E5DEC9]/60 pb-2.5">
                <div>
                  <p className="font-medium text-[#151311]">{product.n}</p>
                  <p className="text-[#6E655B]">
                    {entry.size} · {entry.color} · Qty {entry.qty}
                  </p>
                </div>
                <p className="font-semibold tabular-nums">
                  {formatPrice(product.p * entry.qty, currency)}
                </p>
              </div>
            ))}
          </div>
          <dl className="space-y-2 text-sm tabular-nums pt-2">
            <div className="flex justify-between text-[#6E655B]">
              <dt>Subtotal</dt>
              <dd>{formatPrice(totals.subtotalInr, currency)}</dd>
            </div>
            <div className="flex justify-between text-[#6E655B]">
              <dt>Shipping</dt>
              <dd>{totals.shippingInr === 0 ? 'Complimentary' : formatPrice(totals.shippingInr, currency)}</dd>
            </div>
            <div className="flex justify-between font-semibold text-base text-[#151311] pt-2 border-t border-[#E5DEC9]">
              <dt>Total Payable</dt>
              <dd>{formatPrice(totals.totalInr, currency)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
};

interface InfoPolicyViewProps {
  slug: string;
  onBack: () => void;
  onNavigate: (hash: string) => void;
}

export const InfoPolicyView: React.FC<InfoPolicyViewProps> = ({ slug, onBack, onNavigate }) => {
  const page = POLICY_PAGES[slug] || POLICY_PAGES['about-us'];
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#6E655B] hover:text-[#151311] mb-4"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back</span>
      </button>

      <p className="text-[11px] uppercase tracking-[0.24em] text-[#B08B45] font-semibold mb-2">
        Maison ZAVRA · Information
      </p>
      <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#151311] mb-8 pb-5 border-b border-[#E5DEC9]">
        {page.title}
      </h1>

      <div className="space-y-8 bg-[#FFFFFF] border border-[#E5DEC9] p-6 sm:p-10">
        {page.sections.map((sec) => (
          <section key={sec.heading} className="space-y-3">
            <h2 className="font-serif text-xl font-medium text-[#151311]">{sec.heading}</h2>
            {sec.body && <p className="text-sm text-[#6E655B] leading-relaxed">{sec.body}</p>}
            {sec.bullets && (
              <ul className="space-y-2 text-sm text-[#6E655B] list-disc pl-5">
                {sec.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <div className="pt-6 border-t border-[#E5DEC9] flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-[#6E655B]">
            Direct Concierge: <strong className="text-[#151311]">{BIZ.phones[0]}</strong> · {BIZ.email}
          </div>
          <div className="flex gap-3">
            <a
              href={buildWhatsAppUrl(BIZ.wa, `Hi ZAVRA, I have a question regarding ${page.title}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider"
            >
              WhatsApp Support
            </a>
            <button
              type="button"
              onClick={() => onNavigate('wholesale')}
              className="px-4 py-2 border border-[#E5DEC9] text-[#151311] text-xs font-semibold uppercase tracking-wider"
            >
              Wholesale Portal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface AccountModalProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onNavigate: (hash: string) => void;
  onToast: (msg: string) => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  user,
  onClose,
  onNavigate,
  onToast,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email.trim(), password);
        onToast('Welcome back to Maison ZAVRA');
      } else {
        await registerWithEmail(name.trim(), email.trim(), password);
        onToast('Account created');
      }
      onClose();
    } catch (eObj: unknown) {
      setErr(eObj instanceof Error ? eObj.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setErr(null);
    setBusy(true);
    try {
      await loginWithGoogle();
      onToast('Signed in with Google');
      onClose();
    } catch (eObj: unknown) {
      setErr(eObj instanceof Error ? eObj.message : 'Google sign-in could not complete.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    onToast('Signed out');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Client Account"
      className="fixed inset-0 z-50 bg-[#151311]/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF8F4] border border-[#E5DEC9] max-w-md w-full p-6 sm:p-8 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#B08B45] font-semibold">
              Maison ZAVRA
            </p>
            <h2 className="font-serif text-2xl font-medium text-[#151311]">
              {user ? 'Client Profile' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="p-1.5 text-[#6E655B] hover:text-[#151311]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="p-4 bg-[#FFFFFF] border border-[#E5DEC9] flex items-center gap-3">
              <div className="w-10 h-10 bg-[#151311] text-[#FAF8F4] flex items-center justify-center">
                <UserIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-sm text-[#151311] truncate">
                  {user.displayName || 'ZAVRA Client'}
                </p>
                <p className="text-xs text-[#6E655B] truncate">{user.email}</p>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('wishlist');
                }}
                className="w-full py-2.5 border border-[#E5DEC9] bg-[#FFFFFF] text-xs font-semibold uppercase tracking-[0.14em]"
              >
                Saved Wishlist
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('i-track-order');
                }}
                className="w-full py-2.5 border border-[#E5DEC9] bg-[#FFFFFF] text-xs font-semibold uppercase tracking-[0.14em]"
              >
                Track Order
              </button>
              <a
                href={withBase('/admin.html')}
                onClick={() => onClose()}
                className="block w-full py-2.5 text-center border border-[#B08B45] bg-[#151311] text-[#D4B679] text-xs font-semibold uppercase tracking-[0.14em]"
              >
                Admin Control Panel
              </a>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2.5 border border-[#151311] text-[#151311] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 border border-[#E5DEC9] bg-[#FFFFFF]">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`py-2 text-xs font-semibold uppercase tracking-wider ${
                  mode === 'login' ? 'bg-[#151311] text-[#FAF8F4]' : 'text-[#6E655B]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`py-2 text-xs font-semibold uppercase tracking-wider ${
                  mode === 'register' ? 'bg-[#151311] text-[#FAF8F4]' : 'text-[#6E655B]'
                }`}
              >
                Register
              </button>
            </div>

            {err && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {err}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'register' && (
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full h-11 px-3 border border-[#E5DEC9] bg-[#FFFFFF] text-sm focus:outline-none focus:border-[#B08B45]"
                />
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full h-11 px-3 border border-[#E5DEC9] bg-[#FFFFFF] text-sm focus:outline-none focus:border-[#B08B45]"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full h-11 px-3 border border-[#E5DEC9] bg-[#FFFFFF] text-sm focus:outline-none focus:border-[#B08B45]"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-[0.18em]"
              >
                {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className="relative text-center text-[11px] uppercase tracking-widest text-[#6E655B]">
              <span className="bg-[#FAF8F4] px-2 relative z-10">Or</span>
              <span className="absolute left-0 right-0 top-1/2 h-px bg-[#E5DEC9]" />
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              disabled={busy}
              className="w-full py-2.5 border border-[#151311] bg-[#FFFFFF] text-[#151311] text-xs font-semibold uppercase tracking-[0.14em]"
            >
              Continue with Google
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
