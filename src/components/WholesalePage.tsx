import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgePercent,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Headphones,
  Info,
  Lock,
  MessageSquare,
  PackageCheck,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  CheckoutFormInput,
  CouponCode,
  CurrencyCode,
  OrderRecord,
  Product,
  SiteConfig,
  WholesaleBanner,
  WholesaleProduct,
} from '../types/zavra';
import {
  BIZ,
  IM_MAP,
  WHOLESALE_CATEGORIES,
  WHOLESALE_COUNTRIES,
  WHOLESALE_DEF_IMGS,
  WHOLESALE_HERO_SLIDES,
  WHOLESALE_SECTIONS,
  WHOLESALE_STAY_IMG,
} from '../data/zavraCatalog';
import {
  readCustomerLocalProfile,
  saveCustomerLocalProfile,
  submitOrderToFirebase,
} from '../services/firebaseService';
import { computeCouponDiscount } from '../utils/adminAnalytics';
import {
  createMetaEventId,
  getStoredUtmAttribution,
  trackMetaConversionEvent,
} from '../utils/metaTracking';
import {
  buildOrderSmsText,
  buildOrderSmsUrl,
  buildWhatsAppUrl,
  calculateWholesaleCartTotals,
  COUNTRY_DIAL_CODES,
  formatPrice,
  getClientPaymentOptions,
  INDIAN_STATES,
  mergeWholesaleHeroSlides,
  normalizePhoneWithCountry,
  parseMediaVideoSource,
  pickCheapestDeliveryPartner,
  validateCheckoutForm,
  WHOLESALE_FREE_SHIP_INR,
  withBase,
} from '../utils/zavraLogic';
import { readSyncedLogistics, renderPaymentMethodLogos } from './CartCheckoutViews';

interface WholesalePageProps {
  mode: 'home' | 'category' | 'product' | 'cart';
  catId?: string;
  productId?: string;
  currency: CurrencyCode;
  user?: User | null;
  siteConfig?: SiteConfig;
  wholesaleProducts: WholesaleProduct[];
  wholesaleBanners: WholesaleBanner[];
  wholesaleSubCats: Record<string, string[]>;
  wholesaleCatImages: Record<string, string>;
  retailProducts: Product[];
  wholesaleCart: Record<string, number>;
  onUpdateWholesaleCart: (id: string, qty: number) => void;
  onClearWholesaleCart: () => void;
  onNavigate: (hash: string) => void;
  onToast: (msg: string) => void;
}

export const WholesalePage: React.FC<WholesalePageProps> = ({
  mode,
  catId,
  productId,
  currency,
  user = null,
  siteConfig,
  wholesaleProducts,
  wholesaleBanners,
  wholesaleSubCats,
  wholesaleCatImages,
  retailProducts,
  wholesaleCart,
  onUpdateWholesaleCart,
  onClearWholesaleCart,
  onNavigate,
  onToast,
}) => {
  const [wsSearch, setWsSearch] = useState('');
  const [slideIndex, setSlideIndex] = useState(0);
  const [selectedSub, setSelectedSub] = useState('');
  const [homeDeptFilter, setHomeDeptFilter] = useState<'all' | 'women' | 'men' | 'kids' | 'kitchen'>('all');
  const [qtyInput, setQtyInput] = useState<number>(1);
  const [wsMediaIdx, setWsMediaIdx] = useState<number>(0);
  const [cartQtyDrafts, setCartQtyDrafts] = useState<Record<string, number>>({});

  // Wholesale Checkout state (Screenshot 3 style)
  const logistics = useMemo(() => readSyncedLogistics(), []);
  const savedProfile = useMemo(() => readCustomerLocalProfile(), []);
  const [saveAddressForFuture, setSaveAddressForFuture] = useState<boolean>(
    savedProfile?.saveAddressForFuture !== false,
  );
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [wsForm, setWsForm] = useState<CheckoutFormInput>(() => {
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
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponCode | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [confirmedBulkOrder, setConfirmedBulkOrder] = useState<{
    order: OrderRecord;
    syncedToFirebase: boolean;
  } | null>(null);

  useEffect(() => {
    setWsMediaIdx(0);
  }, [productId, mode]);

  useEffect(() => {
    if (!user) return;
    setWsForm((prev) => ({
      ...prev,
      name: prev.name || user.displayName || '',
      email:
        prev.email ||
        (user.email && !user.email.endsWith('@phone.zavra.in') ? user.email : ''),
    }));
  }, [user]);

  const slides = useMemo(
    () => mergeWholesaleHeroSlides(wholesaleBanners, WHOLESALE_HERO_SLIDES, 10),
    [wholesaleBanners],
  );

  useEffect(() => {
    if (mode !== 'home' || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [mode, slides.length, slideIndex]);

  const paymentOptions = useMemo(
    () => getClientPaymentOptions(wsForm.isInternational, siteConfig),
    [wsForm.isInternational, siteConfig],
  );
  const [paymentMethod, setPaymentMethod] = useState<string>(paymentOptions[0]?.id || 'upi');
  useEffect(() => {
    if (paymentOptions.length > 0 && !paymentOptions.some((o) => o.id === paymentMethod)) {
      setPaymentMethod(paymentOptions[0].id);
    }
  }, [paymentOptions, paymentMethod]);

  useEffect(() => {
    if (mode !== 'cart') return;
    const entries = Object.entries(wholesaleCart).filter(([, q]) => q > 0);
    if (entries.length === 0) return;
    const totalEstimate = entries.reduce((sum, [id, q]) => {
      const wp = wholesaleProducts.find((p) => p.id === id);
      const rp = !wp ? retailProducts.find((p) => p.id === id) : undefined;
      return sum + (wp?.price ?? rp?.p ?? 0) * q;
    }, 0);
    const fp = entries.map(([id, q]) => `${id}x${q}`).join(',');
    void trackMetaConversionEvent({
      eventName: 'InitiateCheckout',
      dedupeKey: `ic_ws_${fp}_${totalEstimate}`,
      pixelId: siteConfig?.metaPixelId,
      pixelEnabled: siteConfig?.metaPixelEnabled,
      capiEnabled: siteConfig?.metaCapiEnabled,
      testEventCode: siteConfig?.metaTestEventCode,
      valueInr: totalEstimate,
      contentIds: entries.map(([id]) => id),
      contentType: 'product',
      numItems: entries.reduce((sum, [, q]) => sum + q, 0),
    });
  }, [
    mode,
    wholesaleCart,
    wholesaleProducts,
    retailProducts,
    siteConfig?.metaPixelId,
    siteConfig?.metaPixelEnabled,
    siteConfig?.metaCapiEnabled,
    siteConfig?.metaTestEventCode,
  ]);

  const getWsCatImg = (id: string): string => {
    const remote = wholesaleCatImages[id];
    if (remote && (remote.startsWith('https://') || remote.startsWith('http://'))) {
      return remote;
    }
    if (WHOLESALE_DEF_IMGS[id]) return withBase(WHOLESALE_DEF_IMGS[id]);
    const cat = WHOLESALE_CATEGORIES.find((c) => c.id === id);
    if (cat?.mapTo && IM_MAP[cat.mapTo]) return withBase(IM_MAP[cat.mapTo][0]);
    return withBase('/assets/zavra/look_0_kurtis.jpg');
  };

  const wsCartCount = Object.values(wholesaleCart).reduce((a, b) => a + b, 0);

  const openWhatsApp = (msg: string) => {
    window.open(buildWhatsAppUrl(siteConfig?.whatsapp || BIZ.wa, msg), '_blank', 'noopener');
  };

  // Flipkart-style Royal Blue & Golden Yellow Wholesale Header & Nav Chrome
  const renderWholesaleChrome = () => (
    <div className="bg-white border-b border-[#DCE3EE] shadow-2xs w-full max-w-full overflow-x-hidden">
      {/* Top Info Strip */}
      <div className="bg-[#0B4696] text-white px-4 lg:px-10 py-2 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#FFE500]">
            <Truck className="w-4 h-4 shrink-0" />
            <span>Free Shipping All India for Bulk Order above {formatPrice(WHOLESALE_FREE_SHIP_INR, currency)}</span>
          </span>
          <span className="hidden sm:inline border-l border-white/25 pl-5 text-[#DBEAFE]">
            Factory Direct Wholesale Rates
          </span>
          <span className="hidden md:inline border-l border-white/25 pl-5 text-[#86EFAC] font-medium">
            Verified B2B Supplier
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs">
          {BIZ.fb && (
            <a href={BIZ.fb} target="_blank" rel="noopener noreferrer" className="hover:text-[#FFE500]">
              Facebook
            </a>
          )}
          {BIZ.ig && (
            <a href={BIZ.ig} target="_blank" rel="noopener noreferrer" className="hover:text-[#FFE500]">
              Instagram
            </a>
          )}
          <button
            type="button"
            onClick={() => onNavigate('')}
            className="font-semibold text-[#FFE500] hover:underline"
          >
            Back to Retail Store
          </button>
        </div>
      </div>

      {/* Main Flipkart-Blue Brand + Search + Action Row */}
      <div className="bg-[#2874F0] text-white px-4 lg:px-10 py-3.5 flex flex-wrap items-center gap-3 sm:gap-5">
        <button
          type="button"
          onClick={() => onNavigate('wholesale')}
          className="text-left mr-1 shrink-0"
        >
          <span className="block font-serif text-2xl sm:text-3xl font-extrabold text-white tracking-wider leading-none">
            ZAVRA
          </span>
          <small className="text-[11px] font-bold italic text-[#FFE500] tracking-wide">
            Bulk &amp; Wholesale Plus
          </small>
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (mode !== 'home') onNavigate('wholesale');
            window.setTimeout(() => {
              document.getElementById('ws-catalogue')?.scrollIntoView({ behavior: 'smooth' });
            }, 80);
          }}
          className="flex-1 min-w-[200px] max-w-[640px] flex rounded-lg overflow-hidden bg-white shadow-sm"
        >
          <input
            type="search"
            value={wsSearch}
            onChange={(e) => setWsSearch(e.target.value)}
            placeholder="Search wholesale bulk lots, sarees, kurtis, toys, kitchen decor..."
            aria-label="Search wholesale products"
            className="flex-1 min-w-0 px-4 h-11 text-sm bg-white text-[#111827] placeholder-[#6B7280] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search"
            className="px-4 sm:px-5 bg-[#FFE500] hover:bg-[#FACC15] text-[#0B4696] text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            <Search className="w-4 h-4" />
            <span className="hidden sm:inline">Search</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full sm:w-auto sm:ml-auto">
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="px-3 sm:px-3.5 h-10 sm:h-11 rounded-lg bg-[#093A7D] hover:bg-[#072E63] text-white border border-white/25 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap"
          >
            <Truck className="w-4 h-4 text-[#FFE500] shrink-0" />
            <span>My Orders</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('wcart')}
            className="px-3 sm:px-4 h-10 sm:h-11 rounded-lg bg-white text-[#0B4696] hover:bg-[#EFF6FF] font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 sm:gap-2 shadow-xs transition-colors whitespace-nowrap"
          >
            <ShoppingCart className="w-4 h-4 text-[#2874F0] shrink-0" />
            <span>Bulk Cart</span>
            <span className="px-2 py-0.5 rounded-full bg-[#FFE500] text-[#111827] text-xs font-extrabold tabular-nums">
              {wsCartCount}
            </span>
          </button>
          <a
            href={buildWhatsAppUrl(
              siteConfig?.whatsapp || BIZ.wa,
              'Hi ZAVRA, I want to enquire about wholesale bulk orders.',
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 sm:px-5 h-10 sm:h-11 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs sm:text-sm inline-flex items-center shadow-xs whitespace-nowrap transition-colors"
          >
            WhatsApp Enquiry
          </a>
        </div>
      </div>

      {/* Category Sub-Navigation Bar */}
      <nav
        aria-label="Wholesale navigation"
        className="bg-[#0B4696] px-4 lg:px-10 flex items-center gap-1 overflow-x-auto no-scrollbar"
      >
        <button
          type="button"
          onClick={() => onNavigate('wholesale')}
          className={`text-white font-bold text-xs sm:text-sm px-4 py-3 whitespace-nowrap transition-colors ${
            mode === 'home' ? 'border-b-3 border-[#FFE500] text-[#FFE500]' : 'hover:text-[#FFE500]'
          }`}
        >
          ☰ All Bulk Categories
        </button>
        <button
          type="button"
          onClick={() => onNavigate('')}
          className="text-white/90 hover:text-[#FFE500] font-semibold text-xs sm:text-sm px-4 py-3 whitespace-nowrap"
        >
          ⌂ Store Home
        </button>
        <button
          type="button"
          onClick={() => onNavigate('wc-women')}
          className={`text-white font-semibold text-xs sm:text-sm px-4 py-3 whitespace-nowrap ${
            catId === 'women' ? 'border-b-3 border-[#FFE500] text-[#FFE500]' : 'hover:text-[#FFE500]'
          }`}
        >
          Women
        </button>
        <button
          type="button"
          onClick={() => onNavigate('wc-men')}
          className={`text-white font-semibold text-xs sm:text-sm px-4 py-3 whitespace-nowrap ${
            catId === 'men' ? 'border-b-3 border-[#FFE500] text-[#FFE500]' : 'hover:text-[#FFE500]'
          }`}
        >
          Men
        </button>
        <button
          type="button"
          onClick={() => onNavigate('wc-accessories')}
          className={`text-white font-semibold text-xs sm:text-sm px-4 py-3 whitespace-nowrap ${
            catId === 'accessories' ? 'border-b-3 border-[#FFE500] text-[#FFE500]' : 'hover:text-[#FFE500]'
          }`}
        >
          Accessories
        </button>
        <button
          type="button"
          onClick={() => onNavigate('wc-kids')}
          className={`text-white font-semibold text-xs sm:text-sm px-4 py-3 whitespace-nowrap ${
            catId === 'kids' ? 'border-b-3 border-[#FFE500] text-[#FFE500]' : 'hover:text-[#FFE500]'
          }`}
        >
          Toys &amp; Kids
        </button>
        <button
          type="button"
          onClick={() => onNavigate('wc-kitchen')}
          className={`text-white font-semibold text-xs sm:text-sm px-4 py-3 whitespace-nowrap ${
            catId === 'kitchen' ? 'border-b-3 border-[#FFE500] text-[#FFE500]' : 'hover:text-[#FFE500]'
          }`}
        >
          Kitchen &amp; Decor
        </button>
      </nav>
    </div>
  );

  // =========================================================================
  // BULK & WHOLESALE CHECKOUT VIEW (#wcart) — Matches Screenshot 3
  // =========================================================================
  if (mode === 'cart') {
    const entries = Object.entries(wholesaleCart).filter(([, q]) => q > 0);
    const resolvedBulkItems = entries.map(([id, qty]) => {
      const wp = wholesaleProducts.find((p) => p.id === id);
      const rp = !wp ? retailProducts.find((p) => p.id === id) : undefined;
      const name = wp?.name || rp?.n || id;
      const price = wp?.price ?? rp?.p ?? 0;
      const unit = wp?.unit || 'piece';
      const moq = wp?.moq || 1;
      const img = withBase(
        wp?.imgs?.[0] ||
          rp?.imgs?.[0] ||
          (wp ? getWsCatImg(wp.cat) : '/assets/zavra/look_1_sarees.jpg'),
      );
      const cat = wp?.cat || rp?.c || 'wholesale';
      return { id, qty, name, price, unit, moq, img, cat };
    });

    const cheapestCourier = pickCheapestDeliveryPartner(
      logistics.deliveryPartners,
      wsForm.isInternational,
    );
    const bulkFreeThreshold = wsForm.isInternational
      ? Math.max(WHOLESALE_FREE_SHIP_INR, cheapestCourier?.freeThresholdInr || 35000)
      : WHOLESALE_FREE_SHIP_INR;
    const courierCharge = cheapestCourier?.baseRateInr ?? (wsForm.isInternational ? 1250 : 299);
    const baseTotals = calculateWholesaleCartTotals(
      wholesaleCart,
      wholesaleProducts,
      retailProducts,
      bulkFreeThreshold,
      courierCharge,
    );

    const couponComputation = appliedCoupon
      ? computeCouponDiscount(appliedCoupon, baseTotals.subtotalInr, { hasOnlyFixedPrice: false })
      : { eligible: false, discountInr: 0 };
    const discountInr = couponComputation.eligible ? couponComputation.discountInr : 0;
    const finalTotalInr = Math.max(0, baseTotals.subtotalInr + baseTotals.shippingInr - discountInr);

    const handleApplyBulkCoupon = () => {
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
      if (found.regionScope === 'India' && wsForm.isInternational) {
        setAppliedCoupon(null);
        setCouponFeedback(`Coupon "${clean}" is valid for India orders only.`);
        return;
      }
      if (found.regionScope === 'International' && !wsForm.isInternational) {
        setAppliedCoupon(null);
        setCouponFeedback(`Coupon "${clean}" is valid for International orders only.`);
        return;
      }
      const check = computeCouponDiscount(found, baseTotals.subtotalInr, { hasOnlyFixedPrice: false });
      if (!check.eligible) {
        setAppliedCoupon(null);
        setCouponFeedback(check.reason || 'Coupon is not eligible for this bulk order.');
        return;
      }
      setAppliedCoupon(found);
      setCouponFeedback(null);
      setCouponInput('');
      onToast(`Coupon ${found.code} applied (Save ${formatPrice(check.discountInr, currency)})`);
    };

    const handleContinueBulkPayment = () => {
      const err = validateCheckoutForm(wsForm, baseTotals.subtotalInr, paymentMethod);
      if (err) {
        setCheckoutError(err);
        return;
      }
      setCheckoutError(null);
      setActiveStep(2);
      void trackMetaConversionEvent({
        eventName: 'AddPaymentInfo',
        dedupeKey: `api_ws_${paymentMethod}_${finalTotalInr}`,
        pixelId: siteConfig?.metaPixelId,
        pixelEnabled: siteConfig?.metaPixelEnabled,
        capiEnabled: siteConfig?.metaCapiEnabled,
        testEventCode: siteConfig?.metaTestEventCode,
        valueInr: finalTotalInr,
        contentIds: resolvedBulkItems.map((x) => x.id),
        contentType: 'product',
        numItems: resolvedBulkItems.reduce((sum, x) => sum + x.qty, 0),
        userData: {
          email: wsForm.email,
          phone: wsForm.phone,
          firstName: wsForm.name.split(' ')[0],
          city: wsForm.city,
          state: wsForm.state,
          zip: wsForm.pincode,
          country: wsForm.isInternational ? wsForm.state : 'IN',
        },
      });
      document
        .getElementById('ws-checkout-payment-card')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    const handleSubmitBulkOrder = async (e: React.FormEvent) => {
      e.preventDefault();
      const err = validateCheckoutForm(wsForm, baseTotals.subtotalInr, paymentMethod);
      if (err) {
        setCheckoutError(err);
        return;
      }

      setCheckoutError(null);
      setActiveStep(3);
      setSubmittingOrder(true);

      if (saveAddressForFuture) {
        saveCustomerLocalProfile({
          name: wsForm.name.trim(),
          countryCode: wsForm.countryCode || '+91',
          phone: wsForm.phone.trim(),
          email: (wsForm.email || '').trim(),
          via: savedProfile?.via || 'phone',
          address: wsForm.address.trim(),
          city: wsForm.city.trim(),
          state: wsForm.state.trim(),
          pincode: wsForm.pincode.trim(),
          isInternational: wsForm.isInternational,
          saveAddressForFuture: true,
        });
      }

      const orderId = `ZWB${Date.now().toString().slice(-7)}`;
      const payLabel =
        paymentOptions.find((opt) => opt.id === paymentMethod)?.title || 'UPI / Bank / COD';
      const fullPhone = normalizePhoneWithCountry(wsForm.countryCode || '+91', wsForm.phone);
      const defaultCourierName = cheapestCourier?.name || 'Bulk Surface Express';
      const smsMessage = buildOrderSmsText({
        id: orderId,
        name: wsForm.name.trim(),
        total: finalTotalInr,
        status: 'Pending',
      });

      const purchaseEventId = createMetaEventId('wpur');
      const utmAttribution = getStoredUtmAttribution();

      const order: OrderRecord = {
        id: orderId,
        uid: user?.uid || 'guest',
        name: wsForm.name.trim(),
        phone: fullPhone || wsForm.phone.trim(),
        email: (wsForm.email || '').trim(),
        addr: wsForm.address.trim(),
        city: wsForm.city.trim(),
        state: wsForm.state.trim(),
        pin: wsForm.pincode.trim(),
        pay: `[BULK] ${payLabel}`,
        status: 'Pending',
        total: finalTotalInr,
        ship: baseTotals.shippingInr,
        ts: Date.now(),
        region: wsForm.isInternational ? 'International' : 'India',
        selectedCourier: defaultCourierName,
        couponCode: couponComputation.eligible ? appliedCoupon?.code : undefined,
        discountInr: discountInr > 0 ? discountInr : undefined,
        smsSent: siteConfig?.autoSmsOnOrder !== false,
        smsMessage,
        smsSentAt: Date.now(),
        addressLabel: 'Warehouse',
        ...(utmAttribution ? { utmAttribution } : {}),
        metaEventId: purchaseEventId,
        statusHistory: [
          {
            status: 'Pending',
            title: 'Order Placed',
            subtitle: `Bulk Order #${orderId} placed for ${wsForm.address.trim()}, ${wsForm.city.trim()} - ${wsForm.pincode.trim()}.`,
            ts: Date.now(),
          },
        ],
        items: resolvedBulkItems.map((it) => ({
          pid: it.id,
          n: `[BULK] ${it.name}`,
          sz: `Bulk (${it.unit})`,
          cl: 'Assorted Lot',
          q: it.qty,
          p: it.price,
          cat: it.cat,
          img: it.img,
        })),
      };

      if (siteConfig?.autoSmsOnOrder !== false && siteConfig?.smsWebhookUrl) {
        void fetch(siteConfig.smsWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ to: order.phone, message: smsMessage, orderId: order.id }),
        }).catch(() => {
          // Non-blocking SMS hook
        });
      }

      try {
        await submitOrderToFirebase(order);
        onClearWholesaleCart();
        setConfirmedBulkOrder({ order, syncedToFirebase: true });
        onToast(`Bulk Order #${order.id} placed successfully`);
      } catch {
        onClearWholesaleCart();
        setConfirmedBulkOrder({ order, syncedToFirebase: false });
        onToast(`Bulk Order #${order.id} confirmed`);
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
            country: wsForm.isInternational ? wsForm.state : 'IN',
          },
        });
        setSubmittingOrder(false);
      }
    };

    if (confirmedBulkOrder) {
      const { order, syncedToFirebase } = confirmedBulkOrder;
      const smsText = order.smsMessage || buildOrderSmsText(order);
      return (
        <div className="min-h-screen bg-[#F1F3F6] text-[#111827] pb-12 overflow-x-hidden">
          {renderWholesaleChrome()}
          <div className="max-w-2xl mx-auto px-4 py-10">
            <div className="rounded-2xl overflow-hidden border border-[#A7F3D0] bg-white shadow-lg">
              <div className="bg-[#0B4696] px-6 sm:px-10 py-8 text-center text-white space-y-2">
                <CheckCircle2 className="w-12 h-12 mx-auto text-[#FFE500]" />
                <p className="text-[11px] uppercase tracking-[0.24em] text-[#DBEAFE] font-bold">
                  {syncedToFirebase ? 'Bulk Order Confirmed' : 'Bulk Order Saved & Queued'}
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
                    Payment: <strong className="text-[#111827]">{order.pay}</strong>
                  </span>
                </div>

                <div className="text-left text-xs rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-1">
                  <p className="font-bold text-[#0B4696]">Automatic Bulk Order Confirmation SMS:</p>
                  <p className="text-[#334155]">{smsText}</p>
                </div>

                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate(`order-${order.id}`)}
                    className="px-6 py-3 rounded-xl bg-[#2874F0] hover:bg-[#1D4ED8] text-white text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 shadow-sm"
                  >
                    <Truck className="w-4 h-4" />
                    <span>Track Live Bulk Order</span>
                  </button>
                  <a
                    href={buildOrderSmsUrl(order.phone, smsText)}
                    className="px-5 py-3 rounded-xl bg-[#0B4696] hover:bg-[#2874F0] text-white text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 shadow-sm"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>View SMS Receipt</span>
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      openWhatsApp(
                        `Hi ZAVRA, confirming Bulk Order #${order.id}\nName: ${order.name}\nPhone: ${order.phone}\nAddress: ${order.addr}, ${order.city}, ${order.state} - ${order.pin}\nTotal: ₹${order.total}\nItems:\n${order.items
                          .map((i) => `• ${i.n} x${i.q}`)
                          .join('\n')}`,
                      )
                    }
                    className="px-6 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 shadow-sm"
                  >
                    <span>Confirm on WhatsApp</span>
                  </button>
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
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#F1F3F6] text-[#111827] pb-28 lg:pb-12 overflow-x-hidden">
        {renderWholesaleChrome()}

        {/* Sub-strip matching Screenshot 3 */}
        <div className="bg-[#093A7D] text-white py-2 px-4 text-center border-t border-white/10">
          <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs sm:text-sm font-medium">
            <button
              type="button"
              onClick={() => onNavigate('wholesale')}
              className="inline-flex items-center gap-1 text-xs text-[#BFDBFE] hover:text-white mr-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Wholesale</span>
            </button>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#FFE500]">
              <Truck className="w-4 h-4 shrink-0" />
              <span>
                Free Bulk Shipping above {formatPrice(bulkFreeThreshold, currency)}
              </span>
            </span>
            <span aria-hidden="true" className="text-white/40">|</span>
            <span>Factory Direct Rates</span>
            <span aria-hidden="true" className="text-white/40">|</span>
            <span>Secure B2B Payments</span>
          </div>
        </div>

        {resolvedBulkItems.length === 0 ? (
          <div className="max-w-lg mx-auto px-4 py-14">
            <div className="bg-white rounded-2xl border border-[#DCE3EE] p-10 text-center space-y-4 shadow-sm">
              <ShoppingBag className="w-12 h-12 mx-auto text-[#2874F0]" />
              <h1 className="font-serif text-3xl text-[#111827]">Your Wholesale Cart is Empty</h1>
              <p className="text-sm text-[#64748B]">
                Add bulk lots across sarees, kurtis, menswear, toys, or kitchen decor to begin checkout.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('wholesale')}
                className="px-6 py-3 rounded-xl bg-[#2874F0] hover:bg-[#0B4696] text-white font-bold text-sm shadow-sm transition-colors"
              >
                Browse Wholesale Catalogues
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-[1200px] mx-auto px-3 sm:px-6 pt-5 sm:pt-7 space-y-5 sm:space-y-6">
            {/* 3-Step Stepper matching Screenshot 3 */}
            <nav aria-label="Wholesale checkout steps" className="max-w-3xl mx-auto">
              <ol className="flex items-center justify-between gap-1.5 sm:gap-4">
                {[
                  { step: 1 as const, label: 'Shipping Address', shortLabel: 'Address' },
                  { step: 2 as const, label: 'Payment', shortLabel: 'Payment' },
                  { step: 3 as const, label: 'Review & Place Bulk Order', shortLabel: 'Review' },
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
                                .getElementById('ws-checkout-payment-card')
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
              {/* Left Column: Bulk Shipping Address Card (7 cols) */}
              <form
                id="zavra-wholesale-checkout-form"
                onSubmit={handleSubmitBulkOrder}
                className="lg:col-span-7 space-y-5"
              >
                {checkoutError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs sm:text-sm font-semibold shadow-2xs"
                  >
                    {checkoutError}
                  </div>
                )}

                <section className="rounded-xl overflow-hidden bg-white border border-[#DCE3EE] shadow-xs">
                  <div className="bg-[#0B4696] px-4 sm:px-5 py-3 text-white flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Truck className="w-5 h-5 text-white shrink-0" />
                      <h1 className="text-base sm:text-lg font-bold tracking-tight">
                        Shipping Address
                      </h1>
                    </div>

                    <div className="inline-flex rounded-lg bg-[#083573] p-0.5 border border-white/20 text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() =>
                          setWsForm((f) => ({
                            ...f,
                            isInternational: false,
                            countryCode: '+91',
                            state: INDIAN_STATES.includes(f.state) ? f.state : 'West Bengal',
                          }))
                        }
                        className={`px-2.5 py-1 rounded-md transition-colors ${
                          !wsForm.isInternational
                            ? 'bg-white text-[#0B4696] shadow-2xs'
                            : 'text-white/85 hover:text-white'
                        }`}
                      >
                        🇮🇳 India
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setWsForm((f) => ({
                            ...f,
                            isInternational: true,
                            countryCode: f.countryCode === '+91' ? '+44' : f.countryCode,
                            state: INDIAN_STATES.includes(f.state) ? '' : f.state,
                          }))
                        }
                        className={`px-2.5 py-1 rounded-md transition-colors ${
                          wsForm.isInternational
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
                          htmlFor="ws-checkout-name"
                          className="block text-xs font-bold text-[#111827] mb-1.5"
                        >
                          Full Name / Business Name <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="ws-checkout-name"
                          type="text"
                          required
                          value={wsForm.name}
                          onChange={(e) => {
                            setActiveStep(1);
                            setWsForm({ ...wsForm, name: e.target.value });
                          }}
                          placeholder="e.g. Subhankar Sanfui / Boutique Store"
                          className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#0B4696]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="ws-checkout-phone"
                          className="block text-xs font-bold text-[#111827] mb-1.5"
                        >
                          Phone / WhatsApp Number <span className="text-rose-600">*</span>
                        </label>
                        <div className="flex h-10 rounded-lg border border-[#D1D5DB] bg-white overflow-hidden focus-within:border-[#0B4696]">
                          <div className="relative flex items-center justify-between gap-1.5 px-2.5 bg-[#F8FAFC] border-r border-[#D1D5DB] min-w-[74px] h-full shrink-0">
                            <span className="text-xs sm:text-sm font-semibold text-[#111827] pointer-events-none select-none">
                              {wsForm.countryCode || '+91'}
                            </span>
                            <ChevronDown className="w-3.5 h-3.5 text-[#64748B] pointer-events-none shrink-0" />
                            <select
                              aria-label="Bulk checkout country dial code"
                              value={wsForm.countryCode || '+91'}
                              onChange={(e) => {
                                const nextCode = e.target.value;
                                const match = COUNTRY_DIAL_CODES.find((c) => c.code === nextCode);
                                setWsForm((f) => ({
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
                            id="ws-checkout-phone"
                            type="tel"
                            required
                            value={wsForm.phone}
                            onChange={(e) => setWsForm({ ...wsForm, phone: e.target.value })}
                            placeholder={
                              wsForm.countryCode === '+91' ? '9876543210' : 'Mobile / WhatsApp number'
                            }
                            className="flex-1 min-w-0 h-full px-3 text-sm text-[#111827] bg-white focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="ws-checkout-address"
                        className="block text-xs font-bold text-[#111827] mb-1.5"
                      >
                        Shop / Warehouse Address <span className="text-rose-600">*</span>
                      </label>
                      <textarea
                        id="ws-checkout-address"
                        required
                        rows={2}
                        value={wsForm.address}
                        onChange={(e) => setWsForm({ ...wsForm, address: e.target.value })}
                        placeholder="Shop / Warehouse No., Market Road, Area"
                        className="w-full p-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#0B4696]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="ws-checkout-state"
                          className="block text-xs font-bold text-[#111827] mb-1.5"
                        >
                          {wsForm.isInternational ? 'Country / Region' : 'State'}{' '}
                          <span className="text-rose-600">*</span>
                        </label>
                        {!wsForm.isInternational ? (
                          <select
                            id="ws-checkout-state"
                            required
                            value={wsForm.state}
                            onChange={(e) => setWsForm({ ...wsForm, state: e.target.value })}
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
                            id="ws-checkout-state"
                            type="text"
                            required
                            value={wsForm.state}
                            onChange={(e) => setWsForm({ ...wsForm, state: e.target.value })}
                            placeholder="United Kingdom / USA / UAE"
                            className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#0B4696]"
                          />
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="ws-checkout-city"
                          className="block text-xs font-bold text-[#111827] mb-1.5"
                        >
                          City <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="ws-checkout-city"
                          type="text"
                          required
                          value={wsForm.city}
                          onChange={(e) => setWsForm({ ...wsForm, city: e.target.value })}
                          placeholder={wsForm.isInternational ? 'London / Dubai' : 'Kolkata / Surat'}
                          className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#0B4696]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="ws-checkout-pin"
                          className="block text-xs font-bold text-[#111827] mb-1.5"
                        >
                          {wsForm.isInternational ? 'Postal / ZIP Code' : 'PIN Code'}{' '}
                          <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="ws-checkout-pin"
                          type="text"
                          required
                          value={wsForm.pincode}
                          onChange={(e) => setWsForm({ ...wsForm, pincode: e.target.value })}
                          placeholder={wsForm.isInternational ? 'SW1A 1AA / 10001' : '700084'}
                          className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#0B4696]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="ws-checkout-email"
                          className="block text-xs font-bold text-[#111827] mb-1.5"
                        >
                          Email Address (GST Invoice &amp; Tracking)
                        </label>
                        <input
                          id="ws-checkout-email"
                          type="email"
                          value={wsForm.email}
                          onChange={(e) => setWsForm({ ...wsForm, email: e.target.value })}
                          placeholder="buyer@store.com"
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
                      <span>Use this address for future wholesale orders</span>
                    </label>

                    <button
                      type="button"
                      onClick={handleContinueBulkPayment}
                      className="w-full h-11 rounded-full bg-[#FFE500] hover:bg-[#FACC15] text-[#111827] text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-2xs transition-colors"
                    >
                      <span>Continue to Payment</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </section>
              </form>

              {/* Right Column: Order Summary Card + Payment Options Card stacked underneath (5 cols) */}
              <aside className="lg:col-span-5 space-y-5 lg:sticky lg:top-6">
                {/* Order Summary Card */}
                <div className="rounded-xl overflow-hidden bg-white border border-[#DCE3EE] shadow-xs">
                  <div className="bg-[#0B4696] px-4 sm:px-5 py-3 text-white flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <ShoppingCart className="w-5 h-5 text-white shrink-0" />
                      <h2 className="text-base sm:text-lg font-bold tracking-tight">Order Summary</h2>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FFE500] text-[#0B4696] tabular-nums">
                      {baseTotals.totalPieces} pcs
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 space-y-4">
                    <div className="space-y-3 max-h-[290px] overflow-y-auto pr-1 divide-y divide-[#F1F5F9]">
                      {resolvedBulkItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-start gap-3 pt-3 first:pt-0 text-xs sm:text-sm"
                        >
                          <img
                            src={item.img}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-14 h-16 rounded-lg object-cover object-top bg-[#F1F5F9] border border-[#E2E8F0] shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-[#111827] leading-snug line-clamp-2">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-[#6B7280] mt-0.5">
                              {formatPrice(item.price, currency)} / {item.unit}
                            </p>
                            <div className="mt-2 inline-flex items-center rounded-lg border border-[#D1D5DB] bg-[#F8FAFC] overflow-hidden">
                              <button
                                type="button"
                                aria-label={`Decrease quantity for ${item.name}`}
                                onClick={() => onUpdateWholesaleCart(item.id, Math.max(0, item.qty - 1))}
                                className="w-7 h-7 text-sm font-bold text-[#0B4696] hover:bg-[#EFF6FF]"
                              >
                                −
                              </button>
                              <span className="w-9 text-center text-xs font-bold tabular-nums text-[#111827]">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                aria-label={`Increase quantity for ${item.name}`}
                                onClick={() => onUpdateWholesaleCart(item.id, item.qty + 1)}
                                className="w-7 h-7 text-sm font-bold text-[#0B4696] hover:bg-[#EFF6FF]"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                            <p className="font-bold text-[#111827] tabular-nums">
                              {formatPrice(item.price * item.qty, currency)}
                            </p>
                            <button
                              type="button"
                              aria-label={`Remove ${item.name} from bulk order`}
                              onClick={() => onUpdateWholesaleCart(item.id, 0)}
                              className="p-1 rounded-md text-[#9CA3AF] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={onClearWholesaleCart}
                        className="text-xs text-rose-600 font-semibold hover:underline"
                      >
                        Clear Bulk Cart
                      </button>
                    </div>

                    <dl className="space-y-2 text-xs sm:text-sm border-t border-[#E5E7EB] pt-3.5 tabular-nums">
                      <div className="flex justify-between text-[#4B5563]">
                        <dt>Subtotal ({baseTotals.totalPieces} units)</dt>
                        <dd className="font-semibold text-[#111827]">
                          {formatPrice(baseTotals.subtotalInr, currency)}
                        </dd>
                      </div>
                      <div className="flex justify-between text-[#4B5563]">
                        <dt className="inline-flex items-center gap-1">
                          <span>Bulk Logistics Charge</span>
                          <Info className="w-3.5 h-3.5 text-[#9CA3AF]" />
                        </dt>
                        <dd
                          className={`font-semibold ${
                            baseTotals.shippingInr === 0 ? 'text-[#059669]' : 'text-[#111827]'
                          }`}
                        >
                          {baseTotals.shippingInr === 0
                            ? 'Free'
                            : formatPrice(baseTotals.shippingInr, currency)}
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
                        <dd className="tabular-nums">{formatPrice(finalTotalInr, currency)}</dd>
                      </div>
                    </dl>

                    {/* Coupon Input */}
                    <div className="space-y-2.5 pt-1">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          aria-label="Enter bulk coupon code"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleApplyBulkCoupon();
                            }
                          }}
                          placeholder="Enter coupon code"
                          className="flex-1 min-w-0 h-10 px-3 rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] text-xs sm:text-sm text-[#111827] focus:outline-none focus:border-[#0B4696] focus:bg-white"
                        />
                        <button
                          type="button"
                          onClick={handleApplyBulkCoupon}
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
                            aria-label="Remove bulk coupon"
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

                {/* Payment Options Card (stacked directly below Order Summary) */}
                <section
                  id="ws-checkout-payment-card"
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
                                dedupeKey: `api_ws_sel_${opt.id}_${finalTotalInr}`,
                                pixelId: siteConfig?.metaPixelId,
                                pixelEnabled: siteConfig?.metaPixelEnabled,
                                capiEnabled: siteConfig?.metaCapiEnabled,
                                testEventCode: siteConfig?.metaTestEventCode,
                                valueInr: finalTotalInr,
                                contentIds: resolvedBulkItems.map((x) => x.id),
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
                      form="zavra-wholesale-checkout-form"
                      disabled={submittingOrder}
                      className="w-full h-12 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-60"
                    >
                      <Lock className="w-4 h-4" />
                      <span>
                        {submittingOrder
                          ? 'Placing Bulk Order...'
                          : `Buy Now · Pay ${formatPrice(finalTotalInr, currency)}`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const lines = resolvedBulkItems.map(
                          (it) => `• ${it.name} — Qty: ${it.qty} (${formatPrice(it.price, currency)}/${it.unit})`,
                        );
                        openWhatsApp(
                          `Hi ZAVRA, I want to place a wholesale order (Total ${formatPrice(finalTotalInr, currency)}):\n${lines.join('\n')}`,
                        );
                      }}
                      className="w-full h-10 rounded-xl border border-[#16A34A] text-[#15803D] bg-[#F0FDF4] hover:bg-[#DCFCE7] text-xs font-bold uppercase tracking-wider transition-colors"
                    >
                      Send Bulk Quote on WhatsApp
                    </button>
                  </div>
                </section>
              </aside>
            </div>

            {/* Bottom 4-Pillar Trust Strip */}
            <section
              aria-label="ZAVRA Wholesale Buyer Guarantees"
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
                    Fast &amp; Reliable Dispatch
                  </span>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2 lg:pt-0">
                  <RotateCcw className="w-6 h-6 text-[#0B4696] shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold text-[#1E3A8A]">
                    Factory Replacement Guarantee
                  </span>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2 lg:pt-0">
                  <Headphones className="w-6 h-6 text-[#0B4696] shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold text-[#1E3A8A]">
                    Dedicated B2B Support
                  </span>
                </div>
              </div>
            </section>
          </div>
        )}

        {resolvedBulkItems.length > 0 && (
          <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xs border-t border-[#A7F3D0] px-4 py-2.5 flex items-center justify-between gap-3 shadow-lg">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold">
                Bulk Total ({baseTotals.totalPieces} pcs)
              </p>
              <p className="text-base font-bold text-[#059669] tabular-nums">
                {formatPrice(finalTotalInr, currency)}
              </p>
            </div>
            <button
              type="submit"
              form="zavra-wholesale-checkout-form"
              disabled={submittingOrder}
              className="px-6 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold uppercase tracking-wider whitespace-nowrap shadow-sm"
            >
              {submittingOrder ? 'Placing...' : 'Buy Now'}
            </button>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // SINGLE WHOLESALE PRODUCT DETAIL VIEW (#wp-*)
  // =========================================================================
  if (mode === 'product' && productId) {
    const wp = wholesaleProducts.find((p) => p.id === productId);
    const rp = !wp ? retailProducts.find((p) => p.id === productId) : undefined;
    if (!wp && !rp) {
      return (
        <div className="min-h-screen bg-[#F1F3F6] text-[#111827] overflow-x-hidden">
          {renderWholesaleChrome()}
          <div className="max-w-4xl mx-auto p-8 text-center">
            <p className="text-lg font-semibold mb-4">Wholesale item not found.</p>
            <button
              type="button"
              onClick={() => onNavigate('wholesale')}
              className="px-5 py-2.5 rounded-xl bg-[#2874F0] text-white font-bold text-sm"
            >
              Back to Wholesale
            </button>
          </div>
        </div>
      );
    }

    const name = wp?.name || rp!.n;
    const price = wp?.price ?? rp!.p;
    const unit = wp?.unit || 'piece';
    const moq = wp?.moq || 10;
    const imgs = (
      (wp?.imgs?.length ? wp.imgs : rp?.imgs) || [getWsCatImg(wp?.cat || 'kurti')]
    ).map((u) => withBase(u));
    const videos = (wp?.videos?.length ? wp.videos : rp?.videos) || [];
    const mediaSlides: Array<
      | { type: 'image'; src: string }
      | { type: 'video'; src: string; parsed: ReturnType<typeof parseMediaVideoSource> }
    > = [
      ...imgs.map((src) => ({ type: 'image' as const, src })),
      ...videos.map((src) => ({
        type: 'video' as const,
        src,
        parsed: parseMediaVideoSource(src),
      })),
    ];
    const activeMedia = mediaSlides[wsMediaIdx % Math.max(1, mediaSlides.length)] || mediaSlides[0];

    return (
      <div className="min-h-screen bg-[#F1F3F6] text-[#111827] overflow-x-hidden">
        {renderWholesaleChrome()}
        <div className="max-w-5xl mx-auto p-4 sm:p-8">
          <button
            type="button"
            onClick={() => onNavigate('wholesale')}
            className="mb-4 px-3.5 py-2 rounded-xl border border-[#DCE3EE] bg-white text-sm font-semibold text-[#0B4696]"
          >
            ← Back to Wholesale
          </button>
          <div className="bg-white rounded-2xl border border-[#DCE3EE] p-6 grid grid-cols-1 md:grid-cols-2 gap-8 shadow-xs">
            <div className="space-y-3">
              <div className="aspect-[4/5] rounded-xl overflow-hidden bg-[#F8FAFC] relative border border-[#DCE3EE]">
                {activeMedia?.type === 'video' ? (
                  activeMedia.parsed.embedUrl ? (
                    <iframe
                      src={activeMedia.parsed.embedUrl}
                      title={`${name} video`}
                      allowFullScreen
                      className="w-full h-full border-0 bg-black"
                    />
                  ) : (
                    <video
                      src={withBase(activeMedia.parsed.url)}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-contain bg-black"
                    />
                  )
                ) : (
                  <img
                    src={activeMedia?.src || imgs[0]}
                    alt={name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
                {mediaSlides.length > 1 && (
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#0B4696]/90 text-[#FFE500] text-[11px] font-bold">
                    {(wsMediaIdx % mediaSlides.length) + 1} / {mediaSlides.length}
                  </span>
                )}
              </div>
              {mediaSlides.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {mediaSlides.map((s, idx) => (
                    <button
                      key={`${s.src}-${idx}`}
                      type="button"
                      onClick={() => setWsMediaIdx(idx)}
                      className={`w-16 h-20 rounded-lg overflow-hidden border-2 shrink-0 ${
                        idx === wsMediaIdx % mediaSlides.length
                          ? 'border-[#2874F0]'
                          : 'border-[#DCE3EE]'
                      }`}
                    >
                      {s.type === 'image' ? (
                        <img src={s.src} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-[#0B4696] text-white text-[10px] font-bold flex items-center justify-center">
                          ▶ Video
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-4">
              <h1 className="font-sans text-2xl sm:text-3xl font-extrabold text-[#111827]">
                {name}
              </h1>
              <div className="text-2xl font-extrabold text-[#0B4696] tabular-nums">
                {formatPrice(price, currency)}{' '}
                <span className="text-sm font-normal text-[#64748B]">/ {unit}</span>
              </div>
              <p className="text-sm font-bold text-[#059669]">
                Minimum Order Quantity (MOQ): {moq} {unit}s
              </p>
              {wp?.desc && <p className="text-sm text-[#475569] leading-relaxed">{wp.desc}</p>}
              <div className="space-y-1 text-sm border-t border-[#E2E8F0] pt-3">
                {wp?.fabric && (
                  <p>
                    <b>Fabric / Quality:</b> {wp.fabric}
                  </p>
                )}
                {wp?.sizes && (
                  <p>
                    <b>Sizes:</b> {wp.sizes}
                  </p>
                )}
                {wp?.colors && (
                  <p>
                    <b>Colours:</b> {wp.colors}
                  </p>
                )}
                {wp?.lead && (
                  <p>
                    <b>Dispatch Lead Time:</b> {wp.lead}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 pt-2">
                <label className="text-sm font-semibold">
                  Order Qty:
                  <input
                    type="number"
                    min={moq}
                    value={Math.max(moq, qtyInput)}
                    onChange={(e) => setQtyInput(Math.max(1, Number(e.target.value) || moq))}
                    className="ml-2 w-24 h-10 border border-[#CBD5E1] rounded-lg px-3 font-bold tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const q = Math.max(moq, qtyInput);
                    onUpdateWholesaleCart(productId, (wholesaleCart[productId] || 0) + q);
                    onToast(`Added ${q} ${unit}s to Bulk Cart`);
                  }}
                  className="h-12 rounded-xl bg-[#FB641B] hover:bg-[#E85810] text-white font-bold text-sm shadow-sm transition-colors"
                >
                  Add to Bulk Cart
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const q = Math.max(moq, qtyInput);
                    onUpdateWholesaleCart(productId, (wholesaleCart[productId] || 0) + q);
                    onNavigate('wcart');
                  }}
                  className="h-12 rounded-xl bg-[#2874F0] hover:bg-[#0B4696] text-white font-bold text-sm shadow-sm transition-colors"
                >
                  Buy Bulk Now →
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const q = Math.max(moq, qtyInput);
                    openWhatsApp(
                      `Hi ZAVRA, I want to place a wholesale order:\n${name}\nPrice: ${formatPrice(price, currency)} / ${unit}\nQuantity: ${q}`,
                    );
                  }}
                  className="sm:col-span-2 h-11 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-sm shadow-xs transition-colors"
                >
                  Order on WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // WHOLESALE CATEGORY VIEW (#wc-*)
  // =========================================================================
  if (mode === 'category' && catId) {
    const groupSection = WHOLESALE_SECTIONS.find((s) => s.id === catId);
    const singleCat = WHOLESALE_CATEGORIES.find((c) => c.id === catId);
    const title = groupSection?.label || singleCat?.displayName || singleCat?.name || 'Wholesale';

    const catIdsToMatch = groupSection ? groupSection.catIds : [catId];
    const matchingWs = wholesaleProducts.filter(
      (p) => catIdsToMatch.includes(p.cat) && (!selectedSub || p.sub === selectedSub),
    );
    const subChips = !groupSection ? wholesaleSubCats[catId] || [] : [];

    const mappedRetail = retailProducts.filter((rp) =>
      catIdsToMatch.some((cid) => {
        const wc = WHOLESALE_CATEGORIES.find((x) => x.id === cid);
        if (!wc) return false;
        if (wc.mapTo) {
          const [g, s] = wc.mapTo.split('|');
          return rp.c === g && rp.s === s;
        }
        return rp.c === cid;
      }),
    );

    return (
      <div className="min-h-screen bg-[#F1F3F6] text-[#111827] overflow-x-hidden">
        {renderWholesaleChrome()}
        <div className="max-w-7xl mx-auto p-4 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('wholesale')}
                className="px-3.5 py-2 rounded-xl border border-[#DCE3EE] bg-white text-sm font-semibold text-[#0B4696]"
              >
                ← Wholesale Home
              </button>
              <h1 className="font-sans text-2xl sm:text-3xl font-extrabold text-[#0B4696]">
                {title} — Bulk &amp; Wholesale
              </h1>
            </div>
            <button
              type="button"
              onClick={() =>
                openWhatsApp(`Hi ZAVRA, I want bulk rates and catalogue for ${title}.`)
              }
              className="px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-sm shadow-xs"
            >
              Get Wholesale Quote on WhatsApp
            </button>
          </div>

          {groupSection && (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 mb-8">
              {groupSection.catIds.map((cid) => {
                const c = WHOLESALE_CATEGORIES.find((x) => x.id === cid);
                if (!c) return null;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => {
                      setSelectedSub('');
                      onNavigate(`wc-${cid}`);
                    }}
                    className="bg-white border border-[#DCE3EE] rounded-xl overflow-hidden text-center hover:border-[#2874F0] shadow-2xs"
                  >
                    <img
                      src={getWsCatImg(cid)}
                      alt={c.displayName || c.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full aspect-[3/4] object-cover object-top"
                    />
                    <span className="block p-2 text-xs font-bold text-[#111827]">
                      {c.displayName || c.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {subChips.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              <button
                type="button"
                onClick={() => setSelectedSub('')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold border ${
                  !selectedSub
                    ? 'bg-[#2874F0] text-white border-[#2874F0]'
                    : 'bg-white text-[#0B4696] border-[#DCE3EE]'
                }`}
              >
                All
              </button>
              {subChips.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSelectedSub(sub)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold border ${
                    selectedSub === sub
                      ? 'bg-[#2874F0] text-white border-[#2874F0]'
                      : 'bg-white text-[#0B4696] border-[#DCE3EE]'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}

          {matchingWs.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {matchingWs.map((p) => {
                const qtyVal = cartQtyDrafts[p.id] ?? p.moq ?? 10;
                return (
                  <div
                    key={p.id}
                    className="bg-white border border-[#DCE3EE] hover:border-[#2874F0] rounded-2xl overflow-hidden flex flex-col justify-between p-3 gap-2.5 shadow-2xs hover:shadow-md transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(`wp-${p.id}`)}
                      className="text-left group"
                    >
                      <div className="aspect-[3/4] rounded-xl overflow-hidden bg-[#F8FAFC] mb-2">
                        <img
                          src={p.imgs?.[0] || getWsCatImg(p.cat)}
                          alt={p.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <b className="block text-sm font-bold text-[#111827] leading-snug line-clamp-2">
                        {p.name}
                      </b>
                      <div className="text-base font-extrabold text-[#0B4696] tabular-nums mt-1">
                        {formatPrice(p.price, currency)}
                        {p.unit ? ` / ${p.unit}` : ''}
                      </div>
                      <small className="text-xs text-[#64748B]">
                        MOQ: {p.moq} {p.unit || 'pcs'} · {p.fabric || 'Factory Direct'}
                      </small>
                    </button>
                    <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
                      <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#334155]">
                        <span>Order Qty</span>
                        <input
                          type="number"
                          min={p.moq || 1}
                          value={qtyVal}
                          onChange={(e) =>
                            setCartQtyDrafts((prev) => ({
                              ...prev,
                              [p.id]: Math.max(1, Number(e.target.value) || 1),
                            }))
                          }
                          aria-label={`Quantity for ${p.name}`}
                          className="w-20 h-9 border border-[#CBD5E1] rounded-lg px-2 text-center text-xs font-bold tabular-nums bg-white text-[#111827]"
                        />
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateWholesaleCart(p.id, (wholesaleCart[p.id] || 0) + qtyVal);
                            onToast(`Added ${qtyVal} ${p.unit || 'pcs'} to Bulk Cart`);
                          }}
                          className="w-full h-9 px-2.5 rounded-lg bg-[#FB641B] hover:bg-[#E85810] text-white text-xs font-bold whitespace-nowrap"
                        >
                          Add to Cart
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateWholesaleCart(p.id, (wholesaleCart[p.id] || 0) + qtyVal);
                            onNavigate('wcart');
                          }}
                          className="w-full h-9 px-2.5 rounded-lg bg-[#2874F0] hover:bg-[#0B4696] text-white text-xs font-bold whitespace-nowrap"
                        >
                          Buy Bulk Now
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div>
              <p className="text-sm text-[#64748B] mb-4">
                Bulk inquiries are open for all {title} styles. Select an item below or message us for factory wholesale pricing:
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {mappedRetail.map((rp) => (
                  <div
                    key={rp.id}
                    className="bg-white border border-[#DCE3EE] rounded-2xl overflow-hidden flex flex-col justify-between p-3 gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(`wp-${rp.id}`)}
                      className="text-left"
                    >
                      <img
                        src={rp.imgs?.[0] || getWsCatImg(catId)}
                        alt={rp.n}
                        loading="lazy"
                        decoding="async"
                        className="w-full aspect-[4/5] object-cover rounded-xl mb-2"
                      />
                      <b className="block text-sm font-bold text-[#111827]">{rp.n}</b>
                      <div className="text-xs text-[#64748B]">Retail MRP: {formatPrice(rp.m, currency)}</div>
                      <div className="text-sm font-bold text-[#2874F0]">Bulk Rate on Enquiry</div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openWhatsApp(
                          `Hi ZAVRA, please share wholesale bulk rate and MOQ for: ${rp.n} (SKU ${rp.sku})`,
                        )
                      }
                      className="w-full h-10 rounded-xl bg-[#16A34A] text-white text-xs font-bold"
                    >
                      Enquire Bulk Rate
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // WHOLESALE HOME PORTAL (#wholesale) — Flipkart Colorful Blue & Yellow + Huge Desktop Banner
  // =========================================================================
  const activeSlide = slides[slideIndex % slides.length] || slides[0];

  const handleSlideNavigate = (link: string) => {
    const clean = (link || '').replace(/^#/, '').trim();
    if (!clean) {
      document.getElementById('ws-catalogue')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (clean === 'ws-catalogue' || clean === 'wscats') {
      document.getElementById(clean)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (clean.startsWith('http')) {
      window.open(clean, '_blank', 'noopener');
      return;
    }
    onNavigate(clean);
  };

  return (
    <div className="min-h-screen bg-[#F1F3F6] text-[#111827] overflow-x-hidden">
      {renderWholesaleChrome()}

      {/* HUGE Full-Width Desktop Showcase Banner Section */}
      <div className="max-w-[1640px] mx-auto px-3 sm:px-4 lg:px-6 pt-4 sm:pt-5">
        <section
          aria-label="Wholesale featured banners"
          className="rounded-2xl overflow-hidden border border-[#DCE3EE] bg-white shadow-md"
        >
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleSlideNavigate(activeSlide?.link || '#ws-catalogue')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSlideNavigate(activeSlide?.link || '#ws-catalogue');
              }
            }}
            aria-label={`Explore ${activeSlide?.title || 'Wholesale Bulk Catalogue'}`}
            className="relative w-full h-[360px] sm:h-[500px] lg:h-[650px] xl:h-[720px] bg-[#0B4696] cursor-pointer overflow-hidden"
          >
            {activeSlide?.img ? (
              <img
                src={activeSlide.img}
                alt={activeSlide.title}
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top transition-transform duration-700 hover:scale-[1.01]"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0B4696] via-[#2874F0] to-[#1D4ED8]" />
            )}
          </div>

          <div className="bg-gradient-to-r from-[#EFF6FF] via-[#FFFFFF] to-[#FEF9C3]/60 px-4 sm:px-7 py-5 border-t border-[#DCE3EE] space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] sm:text-xs tracking-[0.2em] uppercase text-[#2874F0] font-extrabold">
                  {activeSlide?.sub || '01 / 10 · BULK B2B CATALOGUE'}
                </p>
                <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#0B4696] leading-tight">
                  {activeSlide?.title || 'ZAVRA Wholesale Bulk Lots'}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {slides.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Previous wholesale slide"
                      onClick={() =>
                        setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length)
                      }
                      className="w-10 h-10 rounded-full border border-[#BFDBFE] bg-white hover:border-[#2874F0] text-[#0B4696] flex items-center justify-center shadow-2xs"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next wholesale slide"
                      onClick={() => setSlideIndex((prev) => (prev + 1) % slides.length)}
                      className="w-10 h-10 rounded-full border border-[#BFDBFE] bg-white hover:border-[#2874F0] text-[#0B4696] flex items-center justify-center shadow-2xs"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleSlideNavigate(activeSlide?.link || '#ws-catalogue')}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#FFE500] hover:bg-[#FACC15] text-[#0B4696] text-xs sm:text-sm font-extrabold uppercase tracking-[0.12em] whitespace-nowrap shadow-sm flex-1 sm:flex-initial transition-colors"
                >
                  <span>{activeSlide?.cta || 'Buy Bulk Now'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {slides.length > 1 && (
              <div className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
                <div
                  role="tablist"
                  aria-label="Wholesale catalogue banners"
                  className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
                >
                  {slides.map((s, idx) => {
                    const active = idx === slideIndex % slides.length;
                    return (
                      <button
                        key={s.id || `${s.title}-${idx}`}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        onClick={() => setSlideIndex(idx)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 border ${
                          active
                            ? 'bg-[#2874F0] text-white border-transparent shadow-xs'
                            : 'bg-white border-[#DCE3EE] text-[#0B4696] hover:border-[#2874F0]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')} · {s.title}
                      </button>
                    );
                  })}
                </div>

                <div
                  className="flex items-center justify-center gap-1.5"
                  aria-label="Wholesale slide indicators"
                >
                  {slides.map((s, idx) => (
                    <button
                      key={`ws-dot-${s.id || idx}`}
                      type="button"
                      aria-label={`Show wholesale banner ${idx + 1}: ${s.title}`}
                      onClick={() => setSlideIndex(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === slideIndex % slides.length
                          ? 'w-7 bg-[#2874F0]'
                          : 'w-2 bg-[#CBD5E1] hover:bg-[#2874F0]/50'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Main Sidebar + Content Grid */}
      <div className="max-w-[1640px] mx-auto px-3 sm:px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-5">
        {/* Left Sidebar: Flipkart-Blue Category Navigator */}
        <aside className="hidden lg:block bg-white rounded-2xl shadow-xs border border-[#DCE3EE] overflow-hidden self-start">
          <div className="bg-[#2874F0] text-white font-bold text-lg px-4 py-3.5 flex items-center justify-between">
            <span>▦ Our Categories</span>
            <span className="text-[11px] font-extrabold px-2 py-0.5 rounded bg-[#FFE500] text-[#0B4696]">
              B2B
            </span>
          </div>
          {WHOLESALE_SECTIONS.map((sec) => (
            <div key={sec.id}>
              <div className="px-3.5 py-2 text-[11px] font-extrabold tracking-wider uppercase text-[#0B4696] bg-[#EFF6FF] border-b border-[#DCE3EE]">
                {sec.label}
              </div>
              {sec.catIds.map((cid) => {
                const c = WHOLESALE_CATEGORIES.find((x) => x.id === cid);
                if (!c) return null;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => onNavigate(`wc-${cid}`)}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 border-b border-[#F1F5F9] text-left text-sm text-[#111827] hover:bg-[#EFF6FF]"
                  >
                    <img
                      src={getWsCatImg(cid)}
                      alt={c.name}
                      loading="lazy"
                      decoding="async"
                      className="w-8 h-8 rounded-full object-cover object-top shrink-0 border border-[#DBEAFE]"
                    />
                    <span className="flex-1 truncate font-medium">{c.name}</span>
                    <span className="text-[#2874F0] font-bold">›</span>
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        {/* Main Wholesale Content */}
        <div className="space-y-5 min-w-0">
          {/* Quick Category Pills */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
            {WHOLESALE_CATEGORIES.slice(0, 16).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onNavigate(`wc-${c.id}`)}
                className="shrink-0 border border-[#2874F0] text-[#0B4696] bg-white rounded-full px-3.5 py-2 text-xs sm:text-sm font-bold hover:bg-[#2874F0] hover:text-white transition-colors"
              >
                {c.name}
              </button>
            ))}
          </div>

          {/* Colorful 5 Feature Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 bg-gradient-to-r from-[#0B4696] via-[#2874F0] to-[#0B4696] text-white rounded-2xl p-3.5 text-center gap-2.5 shadow-sm">
            {[
              { icon: BadgePercent, lbl: 'Wholesale Price', accent: 'text-[#FFE500]' },
              { icon: Truck, lbl: 'Fast Bulk Delivery', accent: 'text-[#86EFAC]' },
              { icon: ShieldCheck, lbl: 'Secure Payment', accent: 'text-[#FFE500]' },
              { icon: Headphones, lbl: '24/7 B2B Support', accent: 'text-[#93C5FD]' },
              { icon: PackageCheck, lbl: 'Easy Factory Return', accent: 'text-[#FFE500]' },
            ].map(({ icon: Icon, lbl, accent }) => (
              <div key={lbl} className="flex flex-col items-center gap-1.5 text-xs font-bold">
                <Icon className={`w-5 h-5 ${accent}`} />
                <span>{lbl}</span>
              </div>
            ))}
          </div>

          {/* Grouped Categories + Stay Connected Column */}
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_220px] gap-4">
            <div id="wscats" className="space-y-6 bg-white rounded-2xl border border-[#DCE3EE] p-4 sm:p-5 shadow-2xs">
              {WHOLESALE_SECTIONS.map((sec) => (
                <div key={sec.id}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="bg-[#2874F0] text-white rounded-xl px-3.5 py-2 text-sm sm:text-base font-bold inline-flex items-center gap-1.5 shadow-2xs">
                      <span className="text-[#FFE500]">★</span>
                      <span>{sec.label}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate(`wc-${sec.id}`)}
                      className="text-xs sm:text-sm font-bold text-[#2874F0] hover:underline"
                    >
                      View All →
                    </button>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-2.5">
                    {sec.catIds.map((cid) => {
                      const c = WHOLESALE_CATEGORIES.find((x) => x.id === cid);
                      if (!c) return null;
                      return (
                        <button
                          key={cid}
                          type="button"
                          onClick={() => onNavigate(`wc-${cid}`)}
                          className="flex flex-col rounded-xl overflow-hidden bg-[#EFF6FF] border border-[#DBEAFE] text-[#111827] hover:border-[#2874F0] hover:shadow-md transition-all"
                        >
                          <img
                            src={getWsCatImg(cid)}
                            alt={c.displayName || c.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full aspect-[3/4] object-cover object-top"
                          />
                          <span className="text-xs font-bold p-2 min-h-[40px] flex items-center justify-center text-center leading-tight">
                            {c.displayName || c.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <div className="bg-[#0B4696] text-white rounded-2xl p-3.5 text-center shadow-xs">
                <b className="block mb-2 text-sm text-[#FFE500]">Follow ZAVRA Wholesale</b>
                <div className="flex justify-center gap-2">
                  <a
                    href={buildWhatsAppUrl(siteConfig?.whatsapp || BIZ.wa, 'Hi ZAVRA Wholesale Desk')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-9 h-9 rounded-full bg-[#16A34A] text-white grid place-items-center font-bold text-xs shadow-xs"
                    aria-label="WhatsApp"
                  >
                    WA
                  </a>
                  <button
                    type="button"
                    onClick={() => onToast('Follow ZAVRA @www.zavra.in')}
                    className="w-9 h-9 rounded-full bg-white text-[#0B4696] grid place-items-center font-bold text-xs shadow-xs"
                  >
                    IG
                  </button>
                  <button
                    type="button"
                    onClick={() => onToast('Follow ZAVRA @www.zavra.in')}
                    className="w-9 h-9 rounded-full bg-[#FFE500] text-[#0B4696] grid place-items-center font-bold text-xs shadow-xs"
                  >
                    f
                  </button>
                </div>
              </div>

              <a
                href={buildWhatsAppUrl(
                  siteConfig?.whatsapp || BIZ.wa,
                  'Hi ZAVRA, I want to place a bulk order.',
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block rounded-2xl overflow-hidden border border-[#BFDBFE] bg-gradient-to-br from-[#EFF6FF] to-[#FEF9C3]/60 shadow-xs hover:shadow-md transition-shadow aspect-[4/3]"
              >
                <img
                  src={WHOLESALE_STAY_IMG}
                  alt="Stay Connected with ZAVRA — Follow Now"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-right-top group-hover:scale-[1.03] transition-transform duration-500"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-[#EFF6FF]/95 via-[#EFF6FF]/60 to-transparent"
                />
                <div className="absolute inset-y-0 left-0 w-[62%] p-4 sm:p-5 xl:p-3 flex flex-col justify-center items-start gap-3 xl:gap-2">
                  <p className="font-sans text-[22px] sm:text-[26px] xl:text-[15px] font-extrabold text-[#111827] leading-[1.12] tracking-tight">
                    Stay Connected
                    <span className="block mt-0.5">
                      with <span className="text-[#0B4696] tracking-wide">ZAVRA</span>
                    </span>
                  </p>
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 xl:px-3 xl:py-1.5 rounded-full bg-[#2874F0] text-white text-xs sm:text-sm xl:text-[11px] font-bold shadow-sm whitespace-nowrap">
                    <span>Connect Now</span>
                    <ArrowRight className="w-3.5 h-3.5 xl:w-3 xl:h-3 text-[#FFE500]" />
                  </span>
                </div>
              </a>
            </div>
          </div>

          {/* FULL LONG WHOLESALE PRODUCTS CATALOGUE (Unlimited List, Flipkart-Blue & Orange Action Buttons) */}
          <section id="ws-catalogue" className="bg-white border border-[#DCE3EE] rounded-2xl p-4 sm:p-6 space-y-5 shadow-2xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="font-sans text-xl sm:text-2xl font-extrabold text-[#0B4696]">
                  Full Wholesale &amp; Bulk Products Catalogue
                </h2>
                <p className="text-xs sm:text-sm text-[#64748B]">
                  All factory bulk lots across Women, Men&apos;s, Toys &amp; Kids, and Kitchen &amp; Decor — synced live with Admin Panel
                </p>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {(
                  [
                    ['all', 'All Categories'],
                    ['women', 'Women'],
                    ['men', "Men's Wear"],
                    ['kids', 'Toys & Kids'],
                    ['kitchen', 'Kitchen & Decor'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setHomeDeptFilter(key)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors ${
                      homeDeptFilter === key
                        ? 'bg-[#2874F0] text-white border-[#2874F0] shadow-2xs'
                        : 'bg-[#F8FAFC] text-[#0B4696] border-[#DCE3EE] hover:border-[#2874F0]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const q = wsSearch.trim().toLowerCase();
              const visibleLots = wholesaleProducts.filter((p) => {
                if (homeDeptFilter !== 'all') {
                  const catObj = WHOLESALE_CATEGORIES.find((c) => c.id === p.cat);
                  const grp = catObj?.group === 'accessories' ? 'men' : catObj?.group;
                  if (grp !== homeDeptFilter) return false;
                }
                if (q) {
                  const hay = `${p.name} ${p.cat} ${p.sub || ''} ${p.fabric || ''}`.toLowerCase();
                  if (!hay.includes(q)) return false;
                }
                return true;
              });
              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-xs font-semibold text-[#0B4696]">
                    <span>
                      Showing all <strong>{visibleLots.length}</strong> wholesale bulk product(s)
                      {wholesaleProducts.length !== visibleLots.length ? ` of ${wholesaleProducts.length} total` : ''}
                    </span>
                    {wsSearch && (
                      <button
                        type="button"
                        onClick={() => setWsSearch('')}
                        className="text-xs font-bold text-[#2874F0] hover:underline"
                      >
                        Clear Search
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {visibleLots.map((p) => {
                      const qtyVal = cartQtyDrafts[p.id] ?? p.moq ?? 10;
                      const catObj = WHOLESALE_CATEGORIES.find((c) => c.id === p.cat);
                      return (
                        <article
                          key={p.id}
                          className="bg-white border border-[#DCE3EE] hover:border-[#2874F0] rounded-2xl overflow-hidden flex flex-col justify-between p-3 gap-2.5 transition-all shadow-2xs hover:shadow-md"
                        >
                          <button
                            type="button"
                            onClick={() => onNavigate(`wp-${p.id}`)}
                            className="text-left group"
                          >
                            <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#F8FAFC] mb-2">
                              <img
                                src={p.imgs?.[0] || getWsCatImg(p.cat)}
                                alt={p.name}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                              />
                              <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#FFE500] text-[#0B4696] text-[10px] font-extrabold uppercase tracking-wide shadow-2xs">
                                MOQ {p.moq}
                              </span>
                            </div>
                            <span className="inline-block px-2 py-0.5 rounded bg-[#EFF6FF] text-[#2874F0] text-[10px] font-bold uppercase tracking-wider mb-1">
                              {catObj?.displayName || catObj?.name || p.sub || p.cat}
                            </span>
                            <b className="block text-sm font-bold text-[#111827] leading-snug line-clamp-2 min-h-[2.5rem]">
                              {p.name}
                            </b>
                            <div className="text-base font-extrabold text-[#0B4696] tabular-nums mt-1">
                              {formatPrice(p.price, currency)}
                              <span className="text-xs font-normal text-[#64748B]">
                                {p.unit ? ` / ${p.unit}` : ''}
                              </span>
                            </div>
                            <small className="text-[11px] text-[#059669] font-semibold">
                              {p.fabric || 'Direct Factory Lot'} · {p.lead || '2-4 Days Dispatch'}
                            </small>
                          </button>

                          <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
                            <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#334155]">
                              <span>Order Qty</span>
                              <input
                                type="number"
                                min={p.moq || 1}
                                value={qtyVal}
                                onChange={(e) =>
                                  setCartQtyDrafts((prev) => ({
                                    ...prev,
                                    [p.id]: Math.max(1, Number(e.target.value) || 1),
                                  }))
                                }
                                aria-label={`Quantity for ${p.name}`}
                                className="w-20 h-9 border border-[#CBD5E1] rounded-lg px-2 text-center text-xs font-bold tabular-nums bg-white text-[#111827]"
                              />
                            </label>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateWholesaleCart(p.id, (wholesaleCart[p.id] || 0) + qtyVal);
                                  onToast(`Added ${qtyVal} ${p.unit || 'pcs'} to Bulk Cart`);
                                }}
                                className="w-full h-9 px-2 rounded-lg bg-[#FB641B] hover:bg-[#E85810] text-white text-xs font-bold whitespace-nowrap transition-colors"
                              >
                                Add Cart
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateWholesaleCart(p.id, (wholesaleCart[p.id] || 0) + qtyVal);
                                  onNavigate('wcart');
                                }}
                                className="w-full h-9 px-2 rounded-lg bg-[#2874F0] hover:bg-[#0B4696] text-white text-xs font-bold whitespace-nowrap transition-colors"
                              >
                                Buy Bulk
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                openWhatsApp(
                                  `Hi ZAVRA, I want to place a wholesale order:\n${p.name}\nPrice: ${formatPrice(p.price, currency)}\nQuantity: ${qtyVal}`,
                                )
                              }
                              className="w-full h-8 px-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-bold whitespace-nowrap transition-colors"
                            >
                              WhatsApp Order
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </section>

          {/* International Delivery Box (Flipkart Royal Blue & Yellow Styled) */}
          <div
            id="wsintl"
            className="border border-[#BFDBFE] rounded-2xl p-5 bg-gradient-to-r from-[#EFF6FF] via-[#FFFFFF] to-[#FEF9C3]/50 space-y-3 shadow-2xs"
          >
            <span className="inline-block bg-[#0B4696] text-[#FFE500] rounded-xl px-3.5 py-2 text-sm font-bold">
              🌍 International Bulk Delivery
            </span>
            <p className="text-sm text-[#111827]">
              We deliver wholesale &amp; bulk lots outside India too. Tap your country to get an instant shipping quote or checkout directly.
            </p>
            <div className="flex flex-wrap gap-2">
              {WHOLESALE_COUNTRIES.map(([flag, country]) => (
                <button
                  key={country}
                  type="button"
                  onClick={() =>
                    openWhatsApp(
                      `Hi ZAVRA, I want a bulk order delivered to ${country}. Please share the delivery details and rates.`,
                    )
                  }
                  className="bg-white border border-[#2874F0] text-[#0B4696] rounded-full px-4 py-2 text-xs sm:text-sm font-semibold hover:bg-[#2874F0] hover:text-white transition-colors"
                >
                  {flag} {country}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#475569]">
              Cheapest international air/sea freight rates applied automatically based on parcel weight &amp; destination.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
