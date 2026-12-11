import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Banknote,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Globe,
  Headphones,
  Heart,
  Info,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Trash2,
  Truck,
  User as UserIcon,
  Wallet,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  CartEntry,
  CheckoutFormInput,
  CouponCode,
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
  readCustomerLocalProfile,
  registerWithEmail,
  saveCustomerLocalProfile,
  submitOrderToFirebase,
} from '../services/firebaseService';
import {
  computeCouponDiscount,
  INITIAL_COUPONS,
  INITIAL_DELIVERY_PARTNERS,
  INITIAL_PAYMENT_GATEWAYS,
  mergeRequiredLogisticsDefaults,
} from '../utils/adminAnalytics';
import {
  createMetaEventId,
  getStoredUtmAttribution,
  trackMetaConversionEvent,
} from '../utils/metaTracking';
import {
  buildCustomerPhoneEmail,
  buildOrderSmsText,
  buildOrderSmsUrl,
  buildWhatsAppUrl,
  calculateCartTotals,
  COUNTRY_DIAL_CODES,
  formatFriendlyAuthError,
  formatPrice,
  FREE_COD_THRESHOLD_INR,
  getClientPaymentOptions,
  INDIAN_STATES,
  normalizePhoneWithCountry,
  pickCheapestDeliveryPartner,
  validateCheckoutForm,
  withBase,
} from '../utils/zavraLogic';

export function readSyncedLogistics(): {
  deliveryPartners: DeliveryPartner[];
  paymentGateways: PaymentGatewayConfig[];
  coupons: CouponCode[];
} {
  try {
    const raw = localStorage.getItem('zv_admin_ext_v1');
    if (!raw) {
      return {
        ...mergeRequiredLogisticsDefaults(INITIAL_DELIVERY_PARTNERS, INITIAL_PAYMENT_GATEWAYS),
        coupons: INITIAL_COUPONS,
      };
    }
    const parsed = JSON.parse(raw) as {
      deliveryPartners?: DeliveryPartner[];
      paymentGateways?: PaymentGatewayConfig[];
      coupons?: CouponCode[];
    };
    return {
      ...mergeRequiredLogisticsDefaults(
        Array.isArray(parsed.deliveryPartners) ? parsed.deliveryPartners : INITIAL_DELIVERY_PARTNERS,
        Array.isArray(parsed.paymentGateways) ? parsed.paymentGateways : INITIAL_PAYMENT_GATEWAYS,
      ),
      coupons: Array.isArray(parsed.coupons) && parsed.coupons.length > 0 ? parsed.coupons : INITIAL_COUPONS,
    };
  } catch {
    return {
      ...mergeRequiredLogisticsDefaults(INITIAL_DELIVERY_PARTNERS, INITIAL_PAYMENT_GATEWAYS),
      coupons: INITIAL_COUPONS,
    };
  }
}

const GoogleLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

const WhatsAppLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
    <path
      fill="#25D366"
      d="M16.004 3C8.832 3 3 8.832 3 16.004c0 2.29.6 4.525 1.74 6.493L3 29l6.678-1.716A12.94 12.94 0 0 0 16.004 29C23.175 29 29 23.175 29 16.004 29 8.832 23.175 3 16.004 3Z"
    />
    <path
      fill="#FFFFFF"
      d="M22.46 19.633c-.343-.172-2.03-1.002-2.345-1.116-.315-.114-.544-.172-.773.172-.229.343-.887 1.116-1.088 1.345-.2.23-.4.258-.744.086-.343-.172-1.45-.534-2.762-1.704-1.021-.91-1.711-2.034-1.911-2.377-.2-.343-.021-.529.15-.7.155-.154.343-.4.515-.601.172-.2.229-.343.343-.572.114-.229.057-.429-.029-.601-.086-.172-.773-1.86-1.06-2.548-.279-.67-.563-.579-.773-.59-.2-.01-.43-.012-.658-.012a1.26 1.26 0 0 0-.916.43c-.315.343-1.202 1.174-1.202 2.863s1.231 3.321 1.402 3.55c.172.229 2.423 3.7 5.87 5.188.82.354 1.46.566 1.959.724.823.262 1.572.225 2.164.137.66-.099 2.03-.83 2.317-1.632.286-.802.286-1.489.2-1.632-.086-.143-.315-.229-.658-.4Z"
    />
  </svg>
);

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
    <div className="min-h-[75vh] bg-gradient-to-b from-[#FFF5F8] via-[#FFFBEB] to-[#F0FDF4]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-8 sm:py-10">
        <div className="mb-7 pb-5 border-b border-[#FBCFE8] flex flex-wrap items-end justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('')}
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#9D174D] font-semibold hover:text-[#151311] mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Continue Shopping</span>
            </button>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#151311]">
              Shopping Bag ({totals.itemCount})
            </h1>
          </div>
          {resolvedItems.length > 0 && (
            <p className="text-xs sm:text-sm font-semibold text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2 rounded-xl">
              {totals.qualifiesForFreeShipping
                ? 'Free Express Shipping & Cash on Delivery Unlocked'
                : `Add ${formatPrice(remainingForFreeCod, currency)} more for Free Express Shipping`}
            </p>
          )}
        </div>

        {resolvedItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#FBCFE8] p-10 sm:p-12 text-center space-y-5 shadow-sm">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#FCE7F3] to-[#DCFCE7] flex items-center justify-center">
              <ShoppingBag className="w-8 h-8 text-[#047857]" />
            </div>
            <div>
              <h2 className="font-serif text-2xl text-[#151311] mb-1">Your Shopping Bag is Empty</h2>
              <p className="text-sm text-[#6E655B]">
                Discover our Ladies Couture, Menswear, Toys &amp; Kitchen Decor collections.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('c-women')}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#059669] to-[#15803D] text-white text-xs font-bold uppercase tracking-[0.16em] shadow-sm"
              >
                Explore Women Couture
              </button>
              <button
                type="button"
                onClick={() => onNavigate('all')}
                className="px-6 py-3 rounded-xl border border-[#9D174D] text-[#9D174D] hover:bg-[#FFF1F5] text-xs font-bold uppercase tracking-[0.16em]"
              >
                Browse All Products
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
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
                    className="bg-white rounded-2xl border border-[#F3E8FF] p-4 sm:p-5 flex gap-4 sm:gap-6 items-start shadow-xs"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(`p-${product.id}`)}
                      className="w-24 sm:w-28 aspect-[3/4] rounded-xl bg-[#F4EFE6] overflow-hidden shrink-0 border border-[#F2E6DA]"
                    >
                      <img
                        src={img}
                        alt={product.n}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] uppercase tracking-[0.16em] text-[#9D174D] font-bold">
                            {product.s} · {product.sku}
                          </p>
                          <button
                            type="button"
                            onClick={() => onNavigate(`p-${product.id}`)}
                            className="font-serif text-lg sm:text-xl font-semibold text-[#151311] text-left hover:text-[#047857] transition-colors"
                          >
                            {product.n}
                          </button>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${product.n}`}
                          onClick={() => onRemoveEntry(entry.key)}
                          className="p-2 rounded-lg text-[#6E655B] hover:bg-rose-50 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#6E655B]">
                        <span>Size: <strong className="text-[#151311]">{entry.size}</strong></span>
                        <span>Colour: <strong className="text-[#151311]">{entry.color}</strong></span>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                        <div className="inline-flex items-center rounded-xl border border-[#DDD6FE] bg-[#FAF5FF] overflow-hidden">
                          <button
                            type="button"
                            aria-label={`Decrease quantity for ${product.n}`}
                            onClick={() => onUpdateQty(entry.key, entry.qty - 1)}
                            className="w-9 h-9 text-base font-semibold text-[#4C1D95] hover:bg-[#EDE9FE]"
                          >
                            −
                          </button>
                          <span className="w-9 text-center text-xs font-bold tabular-nums text-[#151311]">
                            {entry.qty}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase quantity for ${product.n}`}
                            onClick={() => onUpdateQty(entry.key, entry.qty + 1)}
                            className="w-9 h-9 text-base font-semibold text-[#4C1D95] hover:bg-[#EDE9FE]"
                          >
                            +
                          </button>
                        </div>

                        <div className="text-right tabular-nums">
                          <p className="text-base sm:text-lg font-bold text-[#047857]">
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

            <aside className="lg:col-span-4 rounded-2xl overflow-hidden border border-[#A7F3D0] bg-white shadow-sm lg:sticky lg:top-24">
              <div className="bg-gradient-to-r from-[#4C1D95] via-[#9D174D] to-[#B45309] px-6 py-4 text-white">
                <h2 className="font-serif text-xl font-semibold">Order Summary</h2>
                <p className="text-[11px] text-white/85">100% Authentic Maison ZAVRA Guarantee</p>
              </div>

              <div className="p-6 space-y-5">
                <dl className="space-y-2.5 text-sm tabular-nums">
                  <div className="flex justify-between text-[#6E655B]">
                    <dt>Subtotal ({totals.itemCount} items)</dt>
                    <dd className="text-[#151311] font-semibold">
                      {formatPrice(totals.subtotalInr, currency)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-[#6E655B]">
                    <dt>Standard Delivery</dt>
                    <dd className="text-[#047857] font-semibold">
                      {totals.shippingInr === 0 ? 'Free' : formatPrice(totals.shippingInr, currency)}
                    </dd>
                  </div>
                  <div className="pt-3 border-t border-[#E5DEC9] flex justify-between text-base font-bold text-[#151311]">
                    <dt>Total Payable</dt>
                    <dd className="text-[#047857]">{formatPrice(totals.totalInr, currency)}</dd>
                  </div>
                </dl>

                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('checkout')}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#059669] to-[#15803D] hover:from-[#047857] hover:to-[#166534] text-white text-xs font-bold uppercase tracking-[0.16em] transition-colors shadow-sm"
                  >
                    Buy Now · Proceed to Checkout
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
                    className="w-full py-3 rounded-xl border border-[#16A34A] bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7] text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <WhatsAppLogoIcon className="w-4 h-4" />
                    <span>Order Bag on WhatsApp</span>
                  </a>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};

interface CheckoutViewProps {
  entries: CartEntry[];
  products: Product[];
  currency: CurrencyCode;
  user: User | null;
  siteConfig?: SiteConfig;
  onRemoveEntry?: (key: string) => void;
  onOrderComplete: () => void;
  onNavigate: (hash: string) => void;
  onToast: (msg: string) => void;
}

export const renderPaymentMethodLogos = (optId: string) => {
  if (optId === 'upi') {
    return (
      <div className="flex items-center gap-2 shrink-0">
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3C4043]">
          <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-white border border-slate-200 text-[10px] font-extrabold text-[#4285F4]">
            G
          </span>
          <span>Pay</span>
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5F259F]">
          <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#5F259F] text-white text-[9px] font-bold">
            पे
          </span>
          <span className="hidden sm:inline">PhonePe</span>
        </span>
        <span className="text-[11px] font-extrabold tracking-tight text-[#00BAF2]">
          Pay<span className="text-[#002970]">tm</span>
        </span>
      </div>
    );
  }
  if (optId === 'cards-netbanking' || optId === 'intl-cards') {
    return (
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-[11px] font-black italic tracking-tight text-[#1A1F71]">VISA</span>
        <span className="inline-flex items-center" aria-label="Mastercard">
          <span className="w-3.5 h-3.5 rounded-full bg-[#EB001B] inline-block" />
          <span className="w-3.5 h-3.5 rounded-full bg-[#F79E1B] -ml-1.5 inline-block opacity-90" />
        </span>
        <span className="text-[11px] font-extrabold tracking-tight text-[#094C8D]">
          RuPay<span className="text-[#F47920]">▸</span>
        </span>
      </div>
    );
  }
  if (optId === 'wallet') {
    return (
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-[11px] font-extrabold tracking-tight text-[#00BAF2]">
          pay<span className="text-[#002970]">tm</span>
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5F259F]">
          <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#5F259F] text-white text-[9px] font-bold">
            पे
          </span>
          <span className="hidden sm:inline">PhonePe</span>
        </span>
      </div>
    );
  }
  if (optId === 'paypal') {
    return (
      <span className="text-[11px] font-black italic text-[#003087] shrink-0">
        Pay<span className="text-[#0079C1]">Pal</span>
      </span>
    );
  }
  if (optId === 'intl-wallet') {
    return (
      <div className="flex items-center gap-2 text-[11px] font-bold text-[#111827] shrink-0">
        <span>Apple Pay</span>
        <span className="text-[#4285F4]">G Pay</span>
      </div>
    );
  }
  return (
    <span className="inline-flex items-center justify-center w-8 h-6 rounded border border-[#CBD5E1] bg-[#F8FAFC] text-[#334155] shrink-0">
      <Banknote className="w-4 h-4" />
    </span>
  );
};

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  entries,
  products,
  currency,
  user,
  siteConfig,
  onRemoveEntry,
  onOrderComplete,
  onNavigate,
  onToast,
}) => {
  const logistics = useMemo(() => readSyncedLogistics(), []);
  const savedProfile = useMemo(() => readCustomerLocalProfile(), []);

  const [saveAddressForFuture, setSaveAddressForFuture] = useState<boolean>(
    savedProfile?.saveAddressForFuture !== false,
  );
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);

  const [form, setForm] = useState<CheckoutFormInput>(() => {
    const initialCountry = savedProfile?.countryCode || '+91';
    const isIntlDefault =
      savedProfile?.isInternational ?? (currency !== 'INR' && initialCountry !== '+91');
    return {
      name: user?.displayName || savedProfile?.name || '',
      countryCode: initialCountry,
      phone: savedProfile?.phone || '',
      email:
        user?.email && !user.email.endsWith('@phone.zavra.in')
          ? user.email
          : savedProfile?.email || '',
      address: savedProfile?.address || '',
      city: savedProfile?.city || '',
      state: savedProfile?.state || (isIntlDefault ? '' : 'West Bengal'),
      pincode: savedProfile?.pincode || '',
      isInternational: isIntlDefault,
    };
  });

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      name: prev.name || user.displayName || '',
      email:
        prev.email ||
        (user.email && !user.email.endsWith('@phone.zavra.in') ? user.email : ''),
    }));
  }, [user]);

  const resolvedItems = entries
    .map((entry) => ({
      entry,
      product: products.find((p) => p.id === entry.productId),
    }))
    .filter((x): x is { entry: CartEntry; product: Product } => Boolean(x.product));

  // Admin assigns actual dispatch courier inside Admin Orders (hidden from client checkout)
  const cheapestCourier = useMemo(
    () => pickCheapestDeliveryPartner(logistics.deliveryPartners, form.isInternational),
    [logistics.deliveryPartners, form.isInternational],
  );

  const freeThresholdInr = form.isInternational
    ? cheapestCourier?.freeThresholdInr || 18000
    : siteConfig?.freeDeliveryThresholdInr && siteConfig.freeDeliveryThresholdInr > 0
      ? siteConfig.freeDeliveryThresholdInr
      : 999;

  const baseTotals = calculateCartTotals(entries, products, freeThresholdInr);
  const courierRateInr = cheapestCourier?.baseRateInr ?? (form.isInternational ? 950 : 45);
  const effectiveShipping =
    baseTotals.subtotalInr === 0 || baseTotals.subtotalInr >= freeThresholdInr ? 0 : courierRateInr;

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponCode | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);

  const hasOnlyFixedPrice =
    resolvedItems.length > 0 && resolvedItems.every(({ product }) => Boolean(product.fixedPrice));

  const couponComputation = useMemo(() => {
    if (!appliedCoupon) return { eligible: false, discountInr: 0 };
    return computeCouponDiscount(appliedCoupon, baseTotals.subtotalInr, { hasOnlyFixedPrice });
  }, [appliedCoupon, baseTotals.subtotalInr, hasOnlyFixedPrice]);

  const discountInr = couponComputation.eligible ? couponComputation.discountInr : 0;
  const finalTotalInr = Math.max(0, baseTotals.subtotalInr + effectiveShipping - discountInr);

  const totals = {
    ...baseTotals,
    shippingInr: effectiveShipping,
    discountInr,
    totalInr: finalTotalInr,
  };

  const paymentOptions = useMemo(
    () => getClientPaymentOptions(form.isInternational, siteConfig),
    [form.isInternational, siteConfig],
  );

  const [paymentMethod, setPaymentMethod] = useState<string>(paymentOptions[0]?.id || 'upi');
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

  const handleApplyCoupon = () => {
    const clean = couponInput.trim().toUpperCase();
    if (!clean) {
      setCouponFeedback('Enter a coupon code first (e.g. WELCOME10 or ZAVRA10).');
      return;
    }
    const found = logistics.coupons.find((c) => c.code.toUpperCase() === clean);
    if (!found) {
      setAppliedCoupon(null);
      setCouponFeedback(`Coupon "${clean}" was not found.`);
      return;
    }
    if (
      found.regionScope === 'India' &&
      form.isInternational
    ) {
      setAppliedCoupon(null);
      setCouponFeedback(`Coupon "${clean}" is valid for India orders only.`);
      return;
    }
    if (
      found.regionScope === 'International' &&
      !form.isInternational
    ) {
      setAppliedCoupon(null);
      setCouponFeedback(`Coupon "${clean}" is valid for International orders only.`);
      return;
    }
    const check = computeCouponDiscount(found, baseTotals.subtotalInr, { hasOnlyFixedPrice });
    if (!check.eligible) {
      setAppliedCoupon(null);
      setCouponFeedback(check.reason || 'Coupon is not eligible for this order.');
      return;
    }
    setAppliedCoupon(found);
    setCouponFeedback(null);
    setCouponInput('');
    onToast(`Coupon ${found.code} applied (Save ${formatPrice(check.discountInr, currency)})`);
  };

  useEffect(() => {
    if (resolvedItems.length === 0) return;
    const fp = resolvedItems.map((x) => `${x.product.id}x${x.entry.qty}`).join(',');
    void trackMetaConversionEvent({
      eventName: 'InitiateCheckout',
      dedupeKey: `ic_retail_${fp}_${finalTotalInr}`,
      pixelId: siteConfig?.metaPixelId,
      pixelEnabled: siteConfig?.metaPixelEnabled,
      capiEnabled: siteConfig?.metaCapiEnabled,
      testEventCode: siteConfig?.metaTestEventCode,
      valueInr: finalTotalInr,
      contentIds: resolvedItems.map((x) => x.product.id),
      contentType: 'product',
      numItems: resolvedItems.reduce((sum, x) => sum + x.entry.qty, 0),
    });
  }, [
    resolvedItems.length,
    finalTotalInr,
    siteConfig?.metaPixelId,
    siteConfig?.metaPixelEnabled,
    siteConfig?.metaCapiEnabled,
    siteConfig?.metaTestEventCode,
  ]);

  const handleContinueToPayment = () => {
    const addrErr = validateCheckoutForm(form, totals.subtotalInr, paymentMethod);
    if (addrErr) {
      setError(addrErr);
      return;
    }
    setError(null);
    setActiveStep(2);
    void trackMetaConversionEvent({
      eventName: 'AddPaymentInfo',
      dedupeKey: `api_retail_${paymentMethod}_${totals.totalInr}`,
      pixelId: siteConfig?.metaPixelId,
      pixelEnabled: siteConfig?.metaPixelEnabled,
      capiEnabled: siteConfig?.metaCapiEnabled,
      testEventCode: siteConfig?.metaTestEventCode,
      valueInr: totals.totalInr,
      contentIds: resolvedItems.map((x) => x.product.id),
      contentType: 'product',
      numItems: resolvedItems.reduce((sum, x) => sum + x.entry.qty, 0),
      userData: {
        email: form.email,
        phone: form.phone,
        firstName: form.name.split(' ')[0],
        city: form.city,
        state: form.state,
        zip: form.pincode,
        country: form.isInternational ? form.state : 'IN',
      },
    });
    const el = document.getElementById('checkout-payment-card');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  if (confirmedOrder) {
    const { order, syncedToFirebase } = confirmedOrder;
    const smsText = order.smsMessage || buildOrderSmsText(order);
    return (
      <div className="min-h-[75vh] bg-gradient-to-b from-[#ECFDF5] via-[#F8FAFC] to-[#FFFFFF] py-12 px-4 sm:px-8">
        <div className="max-w-2xl mx-auto rounded-2xl overflow-hidden border border-[#A7F3D0] bg-white shadow-lg">
          <div className="bg-[#0B4696] px-6 sm:px-10 py-8 text-center text-white space-y-2">
            <CheckCircle2 className="w-12 h-12 mx-auto text-[#FDE047]" />
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#DBEAFE] font-bold">
              {syncedToFirebase ? 'Order Confirmed' : 'Order Saved & Queued'}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold">
              Thank You, {order.name}
            </h1>
          </div>

          <div className="p-6 sm:p-10 text-center space-y-5">
            <div className="inline-flex flex-wrap items-center justify-center gap-4 px-5 py-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-sm">
              <span>
                Order ID: <strong className="font-mono text-[#065F46]">#{order.id}</strong>
              </span>
              <span aria-hidden="true" className="text-[#A7F3D0]">·</span>
              <span>
                Total: <strong className="tabular-nums text-[#047857]">{formatPrice(order.total, currency)}</strong>
              </span>
              <span aria-hidden="true" className="text-[#A7F3D0]">·</span>
              <span>
                Payment: <strong className="text-[#151311]">{order.pay}</strong>
              </span>
            </div>

            {order.couponCode && (order.discountInr ?? 0) > 0 && (
              <p className="text-xs font-semibold text-[#047857]">
                Coupon <strong>{order.couponCode}</strong> applied — Saved{' '}
                {formatPrice(order.discountInr || 0, currency)}
              </p>
            )}

            <div className="text-left text-xs rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-1">
              <p className="font-bold text-[#0B4696]">Automatic Order Confirmation SMS:</p>
              <p className="text-[#334155]">{smsText}</p>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate(`order-${order.id}`)}
                className="px-6 py-3 rounded-xl bg-[#2874F0] hover:bg-[#1D4ED8] text-white text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 shadow-sm"
              >
                <Truck className="w-4 h-4" />
                <span>Track Live Order</span>
              </button>
              <a
                href={buildOrderSmsUrl(order.phone, smsText)}
                className="px-5 py-3 rounded-xl bg-[#0B4696] hover:bg-[#093A7D] text-white text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 shadow-sm"
              >
                <MessageSquare className="w-4 h-4" />
                <span>View SMS Receipt</span>
              </a>
              <a
                href={buildWhatsAppUrl(
                  BIZ.wa,
                  `Hi ZAVRA, confirming Order #${order.id}\nName: ${order.name}\nPhone: ${order.phone}\nEmail: ${order.email || '—'}\nPayment: ${order.pay}\nAddress: ${order.addr}, ${order.city}, ${order.state} - ${order.pin}\nTotal: ₹${order.total}\nItems:\n${order.items
                    .map((i) => `• ${i.n} (${i.sz}, ${i.cl}) x${i.q}`)
                    .join('\n')}`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 shadow-sm"
              >
                <WhatsAppLogoIcon className="w-4 h-4" />
                <span>Confirm on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="px-6 py-3 rounded-xl border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F8FAFC] text-xs font-bold uppercase tracking-[0.14em]"
              >
                My Orders
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (resolvedItems.length === 0) {
    return (
      <div className="min-h-[65vh] bg-[#F8FAFC] flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full bg-white rounded-xl border border-[#DCE3EE] p-10 text-center space-y-4 shadow-sm">
          <h1 className="font-serif text-3xl text-[#0F172A]">Your Bag is Empty</h1>
          <p className="text-sm text-[#64748B]">
            Add sarees, kurtis, menswear, toys, or kitchen decor items before checking out.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('c-women')}
            className="px-6 py-3 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold uppercase tracking-[0.16em]"
          >
            Shop Women Collection
          </button>
        </div>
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
    setActiveStep(3);
    setSubmitting(true);

    if (saveAddressForFuture) {
      saveCustomerLocalProfile({
        name: form.name.trim(),
        countryCode: form.countryCode || '+91',
        phone: form.phone.trim(),
        email: (form.email || '').trim(),
        via: savedProfile?.via || 'phone',
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        isInternational: form.isInternational,
        saveAddressForFuture: true,
      });
    } else if (savedProfile) {
      saveCustomerLocalProfile({
        ...savedProfile,
        address: '',
        city: '',
        state: '',
        pincode: '',
        saveAddressForFuture: false,
      });
    }

    const orderId = `ZV${Date.now().toString().slice(-8)}`;
    const payLabel =
      paymentOptions.find((opt) => opt.id === paymentMethod)?.title || 'UPI / COD';
    const fullPhone = normalizePhoneWithCountry(form.countryCode || '+91', form.phone);
    // Courier assignment stays exclusively inside Admin Orders (hidden from client checkout)
    const defaultCourierName = cheapestCourier?.name || 'Admin Dispatch Pending';
    const smsMessage = buildOrderSmsText({
      id: orderId,
      name: form.name.trim(),
      total: totals.totalInr,
      status: 'Pending',
    });

    const purchaseEventId = createMetaEventId('pur');
    const utmAttribution = getStoredUtmAttribution();

    const order: OrderRecord = {
      id: orderId,
      uid: user?.uid || 'guest',
      name: form.name.trim(),
      phone: fullPhone || form.phone.trim(),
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
      selectedCourier: defaultCourierName,
      couponCode: couponComputation.eligible ? appliedCoupon?.code : undefined,
      discountInr: discountInr > 0 ? discountInr : undefined,
      smsSent: siteConfig?.autoSmsOnOrder !== false,
      smsMessage,
      smsSentAt: Date.now(),
      addressLabel: 'Home',
      ...(utmAttribution ? { utmAttribution } : {}),
      metaEventId: purchaseEventId,
      statusHistory: [
        {
          status: 'Pending',
          title: 'Order Placed',
          subtitle: `Order #${orderId} placed for ${form.address.trim()}, ${form.city.trim()} - ${form.pincode.trim()}.`,
          ts: Date.now(),
        },
      ],
      items: resolvedItems.map(({ entry, product }) => {
        const mappedImg = IM_MAP[product.s];
        const fallbackImg = Array.isArray(mappedImg) ? mappedImg[0] : mappedImg;
        return {
          pid: product.id,
          n: product.n,
          sz: entry.size,
          cl: entry.color,
          q: entry.qty,
          p: product.p,
          cat: product.c,
          img: product.imgs?.[0] || fallbackImg || '/assets/zavra/look_1_sarees.jpg',
        };
      }),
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
      onToast(`Order #${order.id} placed successfully`);
    } catch {
      onOrderComplete();
      setConfirmedOrder({ order, syncedToFirebase: false });
      onToast(`Order #${order.id} confirmed`);
    } finally {
      void trackMetaConversionEvent({
        eventName: 'Purchase',
        eventId: purchaseEventId,
        dedupeKey: `pur_${order.id}`,
        pixelId: siteConfig?.metaPixelId,
        pixelEnabled: siteConfig?.metaPixelEnabled,
        capiEnabled: siteConfig?.metaCapiEnabled,
        testEventCode: siteConfig?.metaTestEventCode,
        valueInr: order.total,
        orderId: order.id,
        contentIds: order.items.map((i) => i.pid),
        contentType: 'product',
        numItems: order.items.reduce((sum, i) => sum + i.q, 0),
        userData: {
          email: order.email,
          phone: order.phone,
          firstName: order.name.split(' ')[0],
          city: order.city,
          state: order.state,
          zip: order.pin,
          country: form.isInternational ? form.state : 'IN',
        },
      });
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] pb-32 lg:pb-12">
      {/* Top Royal Blue Shipping Strip matching mockup */}
      <div className="bg-[#0B4696] text-white py-2.5 px-4 text-center">
        <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs sm:text-sm font-medium">
          <button
            type="button"
            onClick={() => onNavigate('cart')}
            className="hidden sm:inline-flex items-center gap-1 text-xs text-[#BFDBFE] hover:text-white mr-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Bag</span>
          </button>
          <span className="inline-flex items-center gap-2 font-semibold text-[#FACC15]">
            <Truck className="w-4 h-4 shrink-0" />
            <span>
              Free Shipping on orders above {formatPrice(freeThresholdInr, currency)}
            </span>
          </span>
          <span aria-hidden="true" className="text-white/40">|</span>
          <span>Easy Returns</span>
          <span aria-hidden="true" className="text-white/40">|</span>
          <span>Secure Payments</span>
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-3 sm:px-6 pt-5 sm:pt-7 space-y-5 sm:space-y-6">
        {/* 3-Step Horizontal Progress Stepper matching mockup */}
        <nav aria-label="Checkout steps" className="max-w-3xl mx-auto">
          <ol className="flex items-center justify-between gap-1.5 sm:gap-4">
            {[
              { step: 1 as const, label: 'Shipping Address', shortLabel: 'Address' },
              { step: 2 as const, label: 'Payment', shortLabel: 'Payment' },
              { step: 3 as const, label: 'Review & Place Order', shortLabel: 'Review' },
            ].map((item, idx) => {
              const isCurrent = activeStep === item.step;
              const isDone = activeStep > item.step;
              return (
                <React.Fragment key={item.step}>
                  <li className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveStep(item.step);
                        if (item.step === 2) {
                          document
                            .getElementById('checkout-payment-card')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                      }}
                      className="inline-flex items-center gap-1.5 sm:gap-2 text-left focus:outline-none"
                    >
                      <span
                        className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full text-[11px] sm:text-xs font-bold flex items-center justify-center transition-colors ${
                          isCurrent || isDone
                            ? 'bg-[#0B4696] text-white'
                            : 'bg-[#9CA3AF] text-white'
                        }`}
                      >
                        {item.step}
                      </span>
                      <span
                        className={`text-[11px] sm:text-sm font-semibold whitespace-nowrap ${
                          isCurrent || isDone ? 'text-[#0B4696]' : 'text-[#6B7280]'
                        }`}
                      >
                        <span className="sm:hidden">{item.shortLabel}</span>
                        <span className="hidden sm:inline">{item.label}</span>
                      </span>
                    </button>
                  </li>
                  {idx < 2 && (
                    <li aria-hidden="true" className="flex-1 h-[2px] bg-[#D1D5DB] min-w-[10px] sm:min-w-[20px]">
                      <div
                        className={`h-full transition-all ${
                          activeStep > item.step ? 'bg-[#0B4696] w-full' : 'w-0'
                        }`}
                      />
                    </li>
                  )}
                </React.Fragment>
              );
            })}
          </ol>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Left Column: Shipping Address Card (matches Screenshot 3) */}
          <form
            id="zavra-checkout-form"
            onSubmit={handleSubmit}
            className="lg:col-span-7 space-y-5"
          >
            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs sm:text-sm font-semibold shadow-2xs"
              >
                {error}
              </div>
            )}

            {/* Card 1: Shipping Address */}
            <section className="rounded-xl overflow-hidden bg-white border border-[#DCE3EE] shadow-xs">
              <div className="bg-[#0B4696] px-4 sm:px-5 py-3 text-white flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Truck className="w-5 h-5 text-white shrink-0" />
                  <h2 className="text-base sm:text-lg font-bold tracking-tight">
                    Shipping Address
                  </h2>
                </div>

                {/* Clean Region Switcher */}
                <div className="inline-flex rounded-lg bg-[#083573] p-0.5 border border-white/20 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        isInternational: false,
                        countryCode: '+91',
                        state: INDIAN_STATES.includes(f.state) ? f.state : 'West Bengal',
                      }))
                    }
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      !form.isInternational
                        ? 'bg-white text-[#0B4696] shadow-2xs'
                        : 'text-white/85 hover:text-white'
                    }`}
                  >
                    🇮🇳 India
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        isInternational: true,
                        countryCode: f.countryCode === '+91' ? '+44' : f.countryCode,
                        state: INDIAN_STATES.includes(f.state) ? '' : f.state,
                      }))
                    }
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      form.isInternational
                        ? 'bg-white text-[#0B4696] shadow-2xs'
                        : 'text-white/85 hover:text-white'
                    }`}
                  >
                    🌍 International
                  </button>
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="checkout-full-name"
                      className="block text-xs font-bold text-[#111827] mb-1.5"
                    >
                      Full Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="checkout-full-name"
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => {
                        setActiveStep(1);
                        setForm({ ...form, name: e.target.value });
                      }}
                      placeholder="e.g. Subhankar Sanfui"
                      className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#0B4696]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="block text-xs font-bold text-[#111827] mb-1.5"
                    >
                      Phone Number <span className="text-rose-600">*</span>
                    </label>
                    <div className="flex h-10 rounded-lg border border-[#D1D5DB] bg-white overflow-hidden focus-within:border-[#0B4696]">
                      <div className="relative flex items-center justify-between gap-1.5 px-2.5 bg-[#F8FAFC] border-r border-[#D1D5DB] min-w-[74px] h-full shrink-0">
                        <span className="text-xs sm:text-sm font-semibold text-[#111827] pointer-events-none select-none">
                          {form.countryCode || '+91'}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 text-[#64748B] pointer-events-none shrink-0" />
                        <select
                          aria-label="Checkout country dial code"
                          value={form.countryCode || '+91'}
                          onChange={(e) => {
                            const nextCode = e.target.value;
                            const match = COUNTRY_DIAL_CODES.find((c) => c.code === nextCode);
                            setForm((f) => ({
                              ...f,
                              countryCode: nextCode,
                              isInternational: match?.region === 'International',
                              state:
                                match?.region === 'International'
                                  ? INDIAN_STATES.includes(f.state)
                                    ? ''
                                    : f.state
                                  : INDIAN_STATES.includes(f.state)
                                    ? f.state
                                    : 'West Bengal',
                            }));
                          }}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        >
                          {COUNTRY_DIAL_CODES.map((c) => (
                            <option key={`${c.code}-${c.country}`} value={c.code}>
                              {c.code} · {c.country}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        id="checkout-phone"
                        type="tel"
                        required
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder={
                          form.countryCode === '+91' ? '9876543210' : 'Mobile / WhatsApp number'
                        }
                        className="flex-1 min-w-0 h-full px-3 text-sm text-[#111827] bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-xs font-bold text-[#111827] mb-1.5"
                  >
                    Address <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    id="checkout-address"
                    required
                    rows={2}
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="House / Flat No., Building, Street, Area"
                    className="w-full p-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#0B4696]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="checkout-state"
                      className="block text-xs font-bold text-[#111827] mb-1.5"
                    >
                      {form.isInternational ? 'Country / Region' : 'State'}{' '}
                      <span className="text-rose-600">*</span>
                    </label>
                    {!form.isInternational ? (
                      <select
                        id="checkout-state"
                        required
                        value={form.state}
                        onChange={(e) => setForm({ ...form, state: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#0B4696]"
                      >
                        <option value="">Select State</option>
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="checkout-state"
                        type="text"
                        required
                        value={form.state}
                        onChange={(e) => setForm({ ...form, state: e.target.value })}
                        placeholder="United Kingdom / USA / Germany"
                        className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#0B4696]"
                      />
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-city"
                      className="block text-xs font-bold text-[#111827] mb-1.5"
                    >
                      City <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="checkout-city"
                      type="text"
                      required
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder={form.isInternational ? 'London / New York' : 'Kolkata / Mumbai'}
                      className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#0B4696]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="checkout-pincode"
                      className="block text-xs font-bold text-[#111827] mb-1.5"
                    >
                      {form.isInternational ? 'Postal / ZIP Code' : 'PIN Code'}{' '}
                      <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="checkout-pincode"
                      type="text"
                      required
                      value={form.pincode}
                      onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                      placeholder={form.isInternational ? 'SW1A 1AA / 10001' : '700084'}
                      className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#0B4696]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-email"
                      className="block text-xs font-bold text-[#111827] mb-1.5"
                    >
                      Email Address (Receipt &amp; Updates)
                    </label>
                    <input
                      id="checkout-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="client@example.com"
                      className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#0B4696]"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#1F2937] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={saveAddressForFuture}
                    onChange={(e) => setSaveAddressForFuture(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#0B4696]"
                  />
                  <span>Use this address for future orders</span>
                </label>

                <button
                  type="button"
                  onClick={handleContinueToPayment}
                  className="w-full h-11 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111827] text-sm font-bold inline-flex items-center justify-center gap-2 shadow-2xs transition-colors"
                >
                  <span>Continue to Payment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          </form>

          {/* Right Column: Order Summary Card + Payment Options Card stacked underneath (matches Screenshot 3) */}
          <aside className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
            {/* Card 1: Order Summary */}
            <div className="rounded-xl overflow-hidden bg-white border border-[#DCE3EE] shadow-xs">
              <div className="bg-[#0B4696] px-4 sm:px-5 py-3 text-white flex items-center gap-2.5">
                <ShoppingCart className="w-5 h-5 text-white shrink-0" />
                <h2 className="text-base sm:text-lg font-bold tracking-tight">Order Summary</h2>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1 divide-y divide-[#F1F5F9]">
                  {resolvedItems.map(({ entry, product }) => {
                    const img = withBase(
                      product.imgs?.[0] ||
                        IM_MAP[`${product.c}|${product.s}`]?.[0] ||
                        '/assets/zavra/look_1_sarees.jpg',
                    );
                    return (
                      <div
                        key={entry.key}
                        className="flex items-start gap-3 pt-3 first:pt-0 text-xs sm:text-sm"
                      >
                        <img
                          src={img}
                          alt={product.n}
                          referrerPolicy="no-referrer"
                          className="w-14 h-16 rounded-lg object-cover object-top bg-[#F1F5F9] border border-[#E2E8F0] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-[#111827] leading-snug line-clamp-2">
                            {product.n}
                          </p>
                          <p className="text-xs text-[#6B7280] mt-1">
                            Size: {entry.size} | Qty: {entry.qty}
                          </p>
                        </div>
                        <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                          <p className="font-bold text-[#111827] tabular-nums">
                            {formatPrice(product.p * entry.qty, currency)}
                          </p>
                          {onRemoveEntry && (
                            <button
                              type="button"
                              aria-label={`Remove ${product.n} from order`}
                              onClick={() => onRemoveEntry(entry.key)}
                              className="p-1 rounded-md text-[#9CA3AF] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <dl className="space-y-2 text-xs sm:text-sm border-t border-[#E5E7EB] pt-3.5 tabular-nums">
                  <div className="flex justify-between text-[#4B5563]">
                    <dt>Subtotal</dt>
                    <dd className="font-semibold text-[#111827]">
                      {formatPrice(totals.subtotalInr, currency)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-[#4B5563]">
                    <dt className="inline-flex items-center gap-1">
                      <span>Shipping Charge</span>
                      <Info className="w-3.5 h-3.5 text-[#9CA3AF]" />
                    </dt>
                    <dd
                      className={`font-semibold ${
                        totals.shippingInr === 0 ? 'text-[#059669]' : 'text-[#111827]'
                      }`}
                    >
                      {totals.shippingInr === 0
                        ? 'Free'
                        : formatPrice(totals.shippingInr, currency)}
                    </dd>
                  </div>
                  {discountInr > 0 && appliedCoupon && (
                    <div className="flex justify-between text-[#059669] font-semibold">
                      <dt>Discount ({appliedCoupon.code})</dt>
                      <dd>-{formatPrice(discountInr, currency)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between items-center font-bold text-base sm:text-lg text-[#111827] pt-3 border-t border-[#E5E7EB]">
                    <dt>Total Amount</dt>
                    <dd className="tabular-nums">{formatPrice(totals.totalInr, currency)}</dd>
                  </div>
                </dl>

                {/* Live Coupon Code Input */}
                <div className="space-y-2.5 pt-1">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      aria-label="Enter coupon code"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleApplyCoupon();
                        }
                      }}
                      placeholder="Enter coupon code"
                      className="flex-1 min-w-0 h-10 px-3 rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] text-xs sm:text-sm text-[#111827] focus:outline-none focus:border-[#0B4696] focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="h-10 px-4 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs sm:text-sm font-bold shrink-0 transition-colors"
                    >
                      Apply
                    </button>
                  </div>

                  {couponFeedback && (
                    <p className="text-xs font-medium text-rose-600">{couponFeedback}</p>
                  )}

                  {discountInr > 0 && appliedCoupon && (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#065F46]">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                        <span>
                          Coupon <strong>{appliedCoupon.code}</strong> applied (Save{' '}
                          {formatPrice(discountInr, currency)})
                        </span>
                      </span>
                      <button
                        type="button"
                        aria-label="Remove coupon"
                        onClick={() => {
                          setAppliedCoupon(null);
                          setCouponFeedback(null);
                        }}
                        className="p-0.5 rounded hover:bg-[#D1FAE5] text-[#065F46]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Card 2: Payment Options (directly under Order Summary, matches Screenshot 3) */}
            <section
              id="checkout-payment-card"
              className="rounded-xl overflow-hidden bg-white border border-[#DCE3EE] shadow-xs"
            >
              <div className="bg-[#0B4696] px-4 sm:px-5 py-3 text-white flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <CreditCard className="w-5 h-5 text-white shrink-0" />
                  <h2 className="text-base sm:text-lg font-bold tracking-tight">
                    Payment Options
                  </h2>
                </div>
                <ShieldCheck className="w-4 h-4 text-[#86EFAC]" />
              </div>

              <div className="p-4 sm:p-5 space-y-3.5">
                <div className="divide-y divide-[#EEF2F6] border border-[#E5E7EB] rounded-xl overflow-hidden">
                  {paymentOptions.map((opt) => {
                    const active = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(opt.id);
                          setActiveStep(2);
                          void trackMetaConversionEvent({
                            eventName: 'AddPaymentInfo',
                            dedupeKey: `api_retail_sel_${opt.id}_${totals.totalInr}`,
                            pixelId: siteConfig?.metaPixelId,
                            pixelEnabled: siteConfig?.metaPixelEnabled,
                            capiEnabled: siteConfig?.metaCapiEnabled,
                            testEventCode: siteConfig?.metaTestEventCode,
                            valueInr: totals.totalInr,
                            contentIds: resolvedItems.map((x) => x.product.id),
                            contentType: 'product',
                          });
                        }}
                        className={`w-full px-3.5 py-2.5 text-left transition-colors flex items-center justify-between gap-2.5 ${
                          active ? 'bg-[#EFF6FF]/90' : 'bg-white hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            aria-hidden="true"
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              active ? 'border-[#0B4696]' : 'border-[#9CA3AF]'
                            }`}
                          >
                            {active && <span className="w-2 h-2 rounded-full bg-[#0B4696]" />}
                          </span>
                          <span className="text-xs sm:text-sm font-semibold text-[#111827] leading-snug">
                            {opt.title}
                          </span>
                        </div>
                        {renderPaymentMethodLogos(opt.id)}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="submit"
                  form="zavra-checkout-form"
                  disabled={submitting}
                  className="w-full h-12 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-60"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Confirming Order...'
                      : `Buy Now · Pay ${formatPrice(totals.totalInr, currency)}`}
                  </span>
                </button>
              </div>
            </section>
          </aside>
        </div>

        {/* Bottom 4-Pillar Trust Strip matching mockup */}
        <section
          aria-label="ZAVRA Buyer Guarantees"
          className="rounded-xl border border-[#DCE3EE] bg-white px-4 py-4 shadow-2xs"
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB]">
            <div className="flex items-center justify-center gap-3 pt-2 lg:pt-0">
              <ShieldCheck className="w-6 h-6 text-[#0B4696] shrink-0" />
              <span className="text-xs sm:text-sm font-semibold text-[#1E3A8A]">
                100% Secure Payments
              </span>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2 lg:pt-0">
              <Truck className="w-6 h-6 text-[#0B4696] shrink-0" />
              <span className="text-xs sm:text-sm font-semibold text-[#1E3A8A]">
                Fast &amp; Reliable Delivery
              </span>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2 lg:pt-0">
              <RotateCcw className="w-6 h-6 text-[#0B4696] shrink-0" />
              <span className="text-xs sm:text-sm font-semibold text-[#1E3A8A]">
                Easy 7 Days Return
              </span>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2 lg:pt-0">
              <Headphones className="w-6 h-6 text-[#0B4696] shrink-0" />
              <span className="text-xs sm:text-sm font-semibold text-[#1E3A8A]">
                Dedicated Support
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Mobile Sticky Green Buy Now Bar */}
      <div className="lg:hidden fixed bottom-14 inset-x-0 z-30 bg-white/95 backdrop-blur-xs border-t border-[#A7F3D0] px-4 py-2.5 flex items-center justify-between gap-3 shadow-lg">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold">
            Total Amount
          </p>
          <p className="text-base font-bold text-[#059669] tabular-nums">
            {formatPrice(totals.totalInr, currency)}
          </p>
        </div>
        <button
          type="submit"
          form="zavra-checkout-form"
          disabled={submitting}
          className="px-6 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold uppercase tracking-wider whitespace-nowrap shadow-sm"
        >
          {submitting ? 'Placing...' : 'Buy Now'}
        </button>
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

      <div className="space-y-8 bg-[#FFFFFF] border border-[#E5DEC9] p-6 sm:p-10 rounded-2xl">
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
              className="px-4 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold uppercase tracking-wider"
            >
              WhatsApp Support
            </a>
            <button
              type="button"
              onClick={() => onNavigate('wholesale')}
              className="px-4 py-2 rounded-lg border border-[#E5DEC9] text-[#151311] text-xs font-semibold uppercase tracking-wider"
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
  const savedProfile = useMemo(() => readCustomerLocalProfile(), [open]);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [authMethod, setAuthMethod] = useState<'phone' | 'email'>('phone');
  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [suggestSignIn, setSuggestSignIn] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const displayPhone = savedProfile?.phone
    ? normalizePhoneWithCountry(savedProfile.countryCode, savedProfile.phone)
    : '';
  const displayEmail =
    user?.email && !user.email.endsWith('@phone.zavra.in')
      ? user.email
      : savedProfile?.email || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setSuggestSignIn(false);

    let loginTargetEmail = email.trim();
    if (authMethod === 'phone') {
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 6) {
        setErr('Please enter a valid mobile or WhatsApp number with your country code.');
        return;
      }
      loginTargetEmail = buildCustomerPhoneEmail(countryCode, phone);
    } else if (!loginTargetEmail.includes('@')) {
      setErr('Please enter a valid Gmail or email address.');
      return;
    }

    if (mode === 'register' && password.length < 6) {
      setErr('Please set a password with at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(loginTargetEmail, password);
        saveCustomerLocalProfile({
          name: name.trim() || savedProfile?.name || 'ZAVRA Client',
          countryCode,
          phone: authMethod === 'phone' ? phone.trim() : savedProfile?.phone || '',
          email: authMethod === 'email' ? loginTargetEmail : savedProfile?.email || '',
          via: authMethod,
        });
        onToast('Welcome back to Maison ZAVRA');
      } else {
        await registerWithEmail(name.trim() || 'ZAVRA Client', loginTargetEmail, password);
        saveCustomerLocalProfile({
          name: name.trim() || 'ZAVRA Client',
          countryCode,
          phone: authMethod === 'phone' ? phone.trim() : '',
          email: authMethod === 'email' ? loginTargetEmail : '',
          via: authMethod,
        });
        onToast('Welcome to Maison ZAVRA! Your account is ready.');
      }
      onClose();
    } catch (eObj: unknown) {
      const friendly = formatFriendlyAuthError(eObj, mode);
      setErr(friendly.message);
      setSuggestSignIn(Boolean(friendly.suggestSwitchToLogin));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setErr(null);
    setSuggestSignIn(false);
    setBusy(true);
    try {
      const u = await loginWithGoogle();
      saveCustomerLocalProfile({
        name: u.displayName || 'ZAVRA Client',
        countryCode,
        phone: savedProfile?.phone || '',
        email: u.email || '',
        via: 'google',
      });
      onToast('Signed in with Google');
      onClose();
    } catch (eObj: unknown) {
      const friendly = formatFriendlyAuthError(eObj, mode);
      setErr(friendly.message);
    } finally {
      setBusy(false);
    }
  };

  const handleWhatsAppConnect = () => {
    setErr(null);
    setSuggestSignIn(false);
    setAuthMethod('phone');
    const digits = phone.replace(/\D/g, '');
    if (digits.length >= 6) {
      const formatted = normalizePhoneWithCountry(countryCode, phone);
      saveCustomerLocalProfile({
        name: name.trim() || 'ZAVRA Client',
        countryCode,
        phone: phone.trim(),
        email: '',
        via: 'whatsapp',
      });
      const waHref = buildWhatsAppUrl(
        BIZ.wa,
        `Hi ZAVRA, I am signing in with WhatsApp (${formatted}). Name: ${name.trim() || 'Customer'}`,
      );
      onToast(`WhatsApp ${formatted} linked · Enter a password to save account`);
      window.open(waHref, '_blank', 'noopener,noreferrer');
    } else {
      setMode('register');
      setErr('Enter your country code & WhatsApp number above, then tap Continue with WhatsApp.');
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
      aria-label="Customer Account"
      className="fixed inset-0 z-50 bg-[#151311]/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl overflow-hidden border border-[#FBCFE8] max-w-md w-full shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Colorful Luxury Atelier Header */}
        <div className="bg-gradient-to-r from-[#4C1D95] via-[#9D174D] to-[#B45309] px-6 py-5 text-white flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#FDE68A] font-bold">
              Maison ZAVRA · Client Concierge
            </p>
            <h2 className="font-serif text-2xl sm:text-[26px] font-semibold leading-tight mt-0.5">
              {user
                ? `Hey, ${user.displayName || savedProfile?.name || 'ZAVRA Client'}`
                : mode === 'login'
                  ? 'Customer Sign In'
                  : 'Create Account'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('orders');
              }}
              className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>Help</span>
            </button>
            <button
              type="button"
              aria-label="Close modal"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-7 space-y-4 bg-gradient-to-b from-[#FFF5F8]/60 via-[#FFFDF9] to-[#F0FDF4]/50">
          {user ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-white border border-[#E9D5FF] flex items-center gap-3.5 shadow-2xs">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#6D28D9] to-[#BE185D] text-white flex items-center justify-center shrink-0">
                  <UserIcon className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-[#151311] truncate">
                    {user.displayName || savedProfile?.name || 'ZAVRA Client'}
                  </p>
                  {displayPhone && (
                    <p className="text-xs font-mono text-[#047857] font-semibold truncate">
                      {displayPhone}
                    </p>
                  )}
                  {displayEmail && (
                    <p className="text-xs text-[#6E655B] truncate">{displayEmail}</p>
                  )}
                </div>
              </div>

              {/* Screenshot 3 Quick Grid: My Orders & Wishlist */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate('orders');
                  }}
                  className="py-3.5 px-4 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1E3A8A] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-2xs"
                >
                  <Truck className="w-4 h-4 text-[#2874F0]" />
                  <span>My Orders</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate('wishlist');
                  }}
                  className="py-3.5 px-4 rounded-2xl border border-[#FBCFE8] bg-white hover:bg-[#FFF1F5] text-[#9D174D] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-2xs"
                >
                  <Heart className="w-4 h-4 text-[#BE185D]" />
                  <span>Wishlist</span>
                </button>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate('cart');
                  }}
                  className="w-full py-3 px-4 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] hover:bg-[#DCFCE7] text-[#047857] text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>My Shopping Bag</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate('orders');
                  }}
                  className="w-full py-3 px-4 rounded-xl border border-[#DDD6FE] bg-[#F5F3FF] hover:bg-[#EDE9FE] text-[#4C1D95] text-xs font-bold uppercase tracking-[0.14em] transition-colors"
                >
                  Track Live Orders &amp; Delivery Address
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-3 px-4 rounded-xl border border-[#151311] text-[#151311] hover:bg-[#FAF7F4] text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Sign In / Create Account Segmented Control */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F3E8FF] border border-[#E9D5FF]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErr(null);
                    setSuggestSignIn(false);
                  }}
                  className={`py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                    mode === 'login'
                      ? 'bg-gradient-to-r from-[#6D28D9] to-[#BE185D] text-white shadow-xs'
                      : 'text-[#4C1D95] hover:text-[#1F1638]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErr(null);
                    setSuggestSignIn(false);
                  }}
                  className={`py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                    mode === 'register'
                      ? 'bg-gradient-to-r from-[#059669] to-[#15803D] text-white shadow-xs'
                      : 'text-[#047857] hover:text-[#065F46]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {/* Phone / WhatsApp vs Email Toggle */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('phone');
                    setErr(null);
                  }}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    authMethod === 'phone'
                      ? 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
                      : 'border-[#E5E7EB] bg-white text-[#6B7280]'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Phone / WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('email');
                    setErr(null);
                  }}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    authMethod === 'email'
                      ? 'border-[#7C3AED] bg-[#F5F3FF] text-[#4C1D95]'
                      : 'border-[#E5E7EB] bg-white text-[#6B7280]'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Gmail / Email</span>
                </button>
              </div>

              {err && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-2"
                >
                  <p className="font-medium leading-relaxed">{err}</p>
                  {suggestSignIn && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setErr(null);
                        setSuggestSignIn(false);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#4C1D95] text-white text-[11px] font-bold uppercase tracking-wider"
                    >
                      Switch to Sign In →
                    </button>
                  )}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'register' && (
                  <div>
                    <label className="block text-[11px] font-bold text-[#4E426B] mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6FE] bg-white text-sm focus:outline-none focus:border-[#059669]"
                    />
                  </div>
                )}

                {authMethod === 'phone' ? (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-[#4E426B] mb-1">
                        Country Code *
                      </label>
                      <select
                        aria-label="Account country code"
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className="w-full h-11 px-3 rounded-xl border border-[#A7F3D0] bg-white text-xs sm:text-sm font-semibold text-[#151311] focus:outline-none focus:border-[#059669]"
                      >
                        {COUNTRY_DIAL_CODES.map((c) => (
                          <option key={`${c.code}-${c.country}`} value={c.code}>
                            {c.flag} {c.code} · {c.country}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#4E426B] mb-1">
                        Phone / WhatsApp Number *
                      </label>
                      <div className="flex items-center rounded-xl border border-[#A7F3D0] bg-white overflow-hidden focus-within:border-[#059669]">
                        <span className="px-3 py-2.5 bg-[#ECFDF5] text-[#065F46] text-xs font-bold border-r border-[#A7F3D0] shrink-0">
                          {countryCode}
                        </span>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder={countryCode === '+91' ? '9876543210' : 'Mobile number'}
                          className="flex-1 h-11 px-3 text-sm bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[11px] font-bold text-[#4E426B] mb-1">
                      Gmail / Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@gmail.com"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6FE] bg-white text-sm focus:outline-none focus:border-[#6D28D9]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-[#4E426B] mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6FE] bg-white text-sm focus:outline-none focus:border-[#059669]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className={`w-full py-3.5 rounded-xl text-white text-xs font-bold uppercase tracking-[0.16em] shadow-sm transition-colors disabled:opacity-60 ${
                    mode === 'register'
                      ? 'bg-gradient-to-r from-[#059669] to-[#15803D] hover:from-[#047857] hover:to-[#166534]'
                      : 'bg-gradient-to-r from-[#6D28D9] to-[#BE185D] hover:opacity-95'
                  }`}
                >
                  {busy
                    ? 'Please wait...'
                    : mode === 'login'
                      ? 'Sign In to ZAVRA'
                      : 'Create ZAVRA Account'}
                </button>
              </form>

              <div className="relative flex items-center justify-center text-[11px] font-bold uppercase tracking-widest text-[#8E82A8]">
                <span className="h-px bg-[#E9D5FF] flex-1" />
                <span className="px-3">Or Quick Connect</span>
                <span className="h-px bg-[#E9D5FF] flex-1" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={busy}
                  className="w-full py-2.5 px-3 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#FAF8FF] text-[#151311] text-xs font-bold inline-flex items-center justify-center gap-2 shadow-2xs transition-colors"
                >
                  <GoogleLogoIcon className="w-4 h-4 shrink-0" />
                  <span>Google</span>
                </button>

                <button
                  type="button"
                  onClick={handleWhatsAppConnect}
                  disabled={busy}
                  className="w-full py-2.5 px-3 rounded-xl border border-[#86EFAC] bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#15803D] text-xs font-bold inline-flex items-center justify-center gap-2 shadow-2xs transition-colors"
                >
                  <WhatsAppLogoIcon className="w-4 h-4 shrink-0" />
                  <span>WhatsApp</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('orders');
                }}
                className="w-full py-3 px-4 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1E3A8A] text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Truck className="w-4 h-4 text-[#2874F0]" />
                <span>My Orders / Track Guest Order</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
