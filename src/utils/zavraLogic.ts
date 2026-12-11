import type {
  CartEntry,
  CategoryGroup,
  CheckoutFormInput,
  CurrencyCode,
  DeliveryPartner,
  HeroSlide,
  OrderRecord,
  OrderStatusHistoryItem,
  Product,
  WholesaleBanner,
  WholesaleProduct,
} from '../types/zavra';

export const CURRENCY_RATES: Record<CurrencyCode, number> = {
  INR: 1,
  USD: 0.012,
  EUR: 0.011,
  GBP: 0.0095,
  AED: 0.044,
  SAR: 0.045,
  QAR: 0.044,
  AUD: 0.018,
  CAD: 0.016,
  SGD: 0.016,
  MYR: 0.054,
  BDT: 1.4,
  NPR: 1.6,
};

export const FREE_COD_THRESHOLD_INR = 2999;
export const PAN_INDIA_SHIPPING_INR = 100;
export const INTL_FREE_THRESHOLD_USD = 400;

export function slugify(input: string): string {
  return String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function normalizeCatalogueKey(input: string): string {
  return String(input || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .replace(/s$/, '');
}

export function discountPercent(product: Pick<Product, 'm' | 'p'>): number {
  if (!product.m || product.m <= product.p) return 0;
  return Math.round(((product.m - product.p) / product.m) * 100);
}

export function formatPrice(
  inrAmount: number,
  currency: CurrencyCode = 'INR',
): string {
  const rate = CURRENCY_RATES[currency] ?? 1;
  const converted = inrAmount * rate;
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'INR' ? 0 : 2,
  }).format(converted);
}

export function matchProductToTileName(
  productSubCategory: string,
  tileName: string,
): boolean {
  const normProd = normalizeCatalogueKey(productSubCategory);
  if (!normProd) return false;
  const cleanedTile = String(tileName || '').replace(/\s*collection$/i, '');
  const normTile = normalizeCatalogueKey(cleanedTile);
  const normRaw = normalizeCatalogueKey(tileName);
  return normProd === normTile || normProd === normRaw;
}

export type ProductSortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount';

export function filterAndSortProducts(
  products: Product[],
  options: {
    category?: string;
    subCategory?: string;
    query?: string;
    sort?: ProductSortOption;
  },
): Product[] {
  const q = (options.query || '').trim().toLowerCase();
  const filtered = products.filter((p) => {
    if (options.category && options.category !== 'all' && p.c !== options.category) {
      return false;
    }
    if (options.subCategory) {
      const targetNorm = normalizeCatalogueKey(options.subCategory);
      const targetSlug = slugify(options.subCategory);
      const prodNorm = normalizeCatalogueKey(p.s);
      const prodSlug = slugify(p.s);
      const isMenPantsGroup =
        targetNorm === 'pant' &&
        (prodNorm === 'pant' || prodNorm === 'jean' || prodNorm === 'trouser');
      const isMenEthnicGroup =
        targetNorm === 'ethnic-wear' &&
        (prodNorm === 'kurta' || prodNorm === 'punjabi' || prodNorm === 'ethnic-wear');
      if (prodNorm !== targetNorm && prodSlug !== targetSlug && !isMenPantsGroup && !isMenEthnicGroup) {
        return false;
      }
    }
    if (q) {
      const hay = `${p.n} ${p.s} ${p.c} ${p.sku} ${p.brand || ''} ${p.mat || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (options.sort) {
    case 'price-asc':
      sorted.sort((a, b) => a.p - b.p);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.p - a.p);
      break;
    case 'discount':
      sorted.sort((a, b) => discountPercent(b) - discountPercent(a));
      break;
    default:
      break;
  }
  return sorted;
}

export function calculateCartTotals(
  entries: CartEntry[],
  products: Product[],
  freeShippingThresholdInr = FREE_COD_THRESHOLD_INR,
): {
  itemCount: number;
  subtotalInr: number;
  shippingInr: number;
  totalInr: number;
  qualifiesForFreeShipping: boolean;
} {
  let itemCount = 0;
  let subtotalInr = 0;

  for (const entry of entries) {
    const prod = products.find((p) => p.id === entry.productId);
    if (!prod || entry.qty <= 0) continue;
    itemCount += entry.qty;
    subtotalInr += prod.p * entry.qty;
  }

  const qualifiesForFreeShipping = subtotalInr >= freeShippingThresholdInr;
  const shippingInr =
    subtotalInr === 0 ? 0 : qualifiesForFreeShipping ? 0 : PAN_INDIA_SHIPPING_INR;

  return {
    itemCount,
    subtotalInr,
    shippingInr,
    totalInr: subtotalInr + shippingInr,
    qualifiesForFreeShipping,
  };
}

export const INDIAN_STATES: string[] = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export interface CountryDialCode {
  code: string;
  country: string;
  flag: string;
  region: 'India' | 'International';
}

export const COUNTRY_DIAL_CODES: CountryDialCode[] = [
  { code: '+91', country: 'India', flag: '🇮🇳', region: 'India' },
  { code: '+1', country: 'USA / Canada', flag: '🇺🇸', region: 'International' },
  { code: '+44', country: 'United Kingdom', flag: '🇬🇧', region: 'International' },
  { code: '+971', country: 'UAE', flag: '🇦🇪', region: 'International' },
  { code: '+49', country: 'Germany (Europe)', flag: '🇩🇪', region: 'International' },
  { code: '+33', country: 'France (Europe)', flag: '🇫🇷', region: 'International' },
  { code: '+39', country: 'Italy (Europe)', flag: '🇮🇹', region: 'International' },
  { code: '+34', country: 'Spain (Europe)', flag: '🇪🇸', region: 'International' },
  { code: '+31', country: 'Netherlands (Europe)', flag: '🇳🇱', region: 'International' },
  { code: '+41', country: 'Switzerland (Europe)', flag: '🇨🇭', region: 'International' },
  { code: '+46', country: 'Sweden (Europe)', flag: '🇸🇪', region: 'International' },
  { code: '+48', country: 'Poland (Europe)', flag: '🇵🇱', region: 'International' },
  { code: '+880', country: 'Bangladesh', flag: '🇧🇩', region: 'International' },
  { code: '+977', country: 'Nepal', flag: '🇳🇵', region: 'International' },
  { code: '+94', country: 'Sri Lanka', flag: '🇱🇰', region: 'International' },
  { code: '+966', country: 'Saudi Arabia', flag: '🇸🇦', region: 'International' },
  { code: '+974', country: 'Qatar', flag: '🇶🇦', region: 'International' },
  { code: '+965', country: 'Kuwait', flag: '🇰🇼', region: 'International' },
  { code: '+968', country: 'Oman', flag: '🇴🇲', region: 'International' },
  { code: '+61', country: 'Australia', flag: '🇦🇺', region: 'International' },
  { code: '+64', country: 'New Zealand', flag: '🇳🇿', region: 'International' },
  { code: '+65', country: 'Singapore', flag: '🇸🇬', region: 'International' },
  { code: '+60', country: 'Malaysia', flag: '🇲🇾', region: 'International' },
  { code: '+81', country: 'Japan', flag: '🇯🇵', region: 'International' },
  { code: '+82', country: 'South Korea', flag: '🇰🇷', region: 'International' },
  { code: '+27', country: 'South Africa', flag: '🇿🇦', region: 'International' },
];

export function normalizePhoneWithCountry(countryCode: string, localPhone: string): string {
  const trimmedLocal = String(localPhone || '').trim();
  if (!trimmedLocal) return '';
  if (trimmedLocal.startsWith('+')) return trimmedLocal.replace(/\s+/g, ' ');
  const digits = trimmedLocal.replace(/\D/g, '');
  const cc = (countryCode || '+91').trim();
  const cleanCc = cc.startsWith('+') ? cc : `+${cc.replace(/\D/g, '')}`;
  return digits ? `${cleanCc} ${digits}` : '';
}

export function buildCustomerPhoneEmail(countryCode: string, localPhone: string): string {
  const ccDigits = String(countryCode || '+91').replace(/\D/g, '') || '91';
  const raw = String(localPhone || '').trim();
  const localDigits = raw.startsWith('+')
    ? raw.replace(/\D/g, '')
    : `${ccDigits}${raw.replace(/\D/g, '')}`;
  return `${localDigits}@phone.zavra.in`;
}

export function formatFriendlyAuthError(
  err: unknown,
  mode: 'login' | 'register',
): { message: string; suggestSwitchToLogin?: boolean } {
  const rawCode =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMsg =
    err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  const combined = `${rawCode} ${rawMsg}`.toLowerCase();

  if (combined.includes('email-already-in-use') || combined.includes('already-in-use')) {
    return {
      message:
        mode === 'register'
          ? 'This email or phone number already has a ZAVRA account. Please sign in with your password instead.'
          : 'Account already exists. Please sign in.',
      suggestSwitchToLogin: true,
    };
  }
  if (
    combined.includes('invalid-credential') ||
    combined.includes('wrong-password') ||
    combined.includes('invalid-login-credentials')
  ) {
    return {
      message: 'Incorrect email/phone or password. Please check your details and try again.',
    };
  }
  if (combined.includes('user-not-found')) {
    return {
      message: 'No account found with those details. Please switch to Create Account to register.',
    };
  }
  if (combined.includes('weak-password')) {
    return {
      message: 'Please choose a stronger password with at least 6 characters.',
    };
  }
  if (combined.includes('invalid-email')) {
    return {
      message: 'Please enter a valid email address or mobile number.',
    };
  }
  if (combined.includes('too-many-requests')) {
    return {
      message: 'Too many sign-in attempts. Please wait a minute and try again.',
    };
  }
  if (combined.includes('popup-closed-by-user') || combined.includes('cancelled-popup-request')) {
    return {
      message: 'Google sign-in window was closed before completing. You can try again or sign in with Phone / Email.',
    };
  }
  if (combined.includes('popup-blocked') || combined.includes('operation-not-supported')) {
    return {
      message: 'Your browser blocked the Google popup. Please continue using Phone / WhatsApp or Email below.',
    };
  }
  if (combined.includes('unauthorized-domain')) {
    return {
      message: 'Google sign-in is being verified for this browser window. Please use Phone / WhatsApp or Email to continue.',
    };
  }
  if (combined.includes('network-request-failed')) {
    return {
      message: 'Network connection looks weak. Please check your internet and try again.',
    };
  }
  return {
    message:
      mode === 'register'
        ? 'Could not complete registration right now. Please check your details and try again.'
        : 'Could not sign in right now. Please check your details and try again.',
  };
}

export interface ClientPaymentOption {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  accent: 'emerald' | 'indigo' | 'amber' | 'sky' | 'rose';
}

export function getClientPaymentOptions(
  isInternational: boolean,
  siteConfig?: { codOn?: boolean; upiOn?: boolean; walletOn?: boolean; bankOn?: boolean },
): ClientPaymentOption[] {
  const opts: ClientPaymentOption[] = [];
  if (!isInternational) {
    if (siteConfig?.upiOn !== false) {
      opts.push({
        id: 'upi',
        title: 'UPI (Google Pay, PhonePe, Paytm)',
        subtitle: 'Instant UPI verification via GPay, PhonePe, or Paytm',
        badge: 'Fastest',
        accent: 'indigo',
      });
    }
    if (siteConfig?.bankOn !== false) {
      opts.push({
        id: 'cards-netbanking',
        title: 'Credit / Debit Card',
        subtitle: 'Visa, Mastercard, RuPay & all major bank cards',
        badge: 'Cards',
        accent: 'amber',
      });
    }
    if (siteConfig?.walletOn !== false) {
      opts.push({
        id: 'wallet',
        title: 'Wallet (Paytm, PhonePe)',
        subtitle: 'Quick checkout using Paytm or PhonePe Wallet',
        badge: 'Wallet',
        accent: 'sky',
      });
    }
    if (siteConfig?.codOn !== false) {
      opts.push({
        id: 'cod',
        title: 'Cash on Delivery (COD)',
        subtitle: 'Pay securely by cash or UPI when your order arrives',
        badge: 'Pay at Door',
        accent: 'emerald',
      });
    }
    if (opts.length === 0) {
      opts.push({
        id: 'cod',
        title: 'Cash on Delivery (COD)',
        subtitle: 'Pay securely by cash or UPI when your order arrives',
        badge: 'Pay at Door',
        accent: 'emerald',
      });
    }
  } else {
    opts.push({
      id: 'paypal',
      title: 'PayPal',
      subtitle: 'Pay globally with your PayPal wallet (USA, UK, Europe & Worldwide)',
      badge: 'Global',
      accent: 'sky',
    });
    opts.push({
      id: 'intl-cards',
      title: 'Credit / Debit Card (Visa · Mastercard · Amex)',
      subtitle: 'International cards accepted across Europe, USA, UK, UAE & APAC',
      badge: 'Cards',
      accent: 'indigo',
    });
    opts.push({
      id: 'intl-wallet',
      title: 'Apple Pay / Google Pay & Bank Transfer',
      subtitle: 'Express global wallet & SEPA / UK Faster Payments / Wire',
      badge: 'Express',
      accent: 'emerald',
    });
    if (siteConfig?.codOn !== false) {
      opts.push({
        id: 'cod',
        title: 'Cash on Delivery ($400+ Orders)',
        subtitle: 'Available on eligible international orders above $400',
        badge: 'Select Regions',
        accent: 'amber',
      });
    }
  }
  return opts;
}

export function validateCheckoutForm(
  input: CheckoutFormInput,
  subtotalInr: number,
  paymentMethod?: string,
): string | null {
  if (!input.name.trim()) return 'Please enter your full name.';
  const rawPhone = input.phone.trim();
  const digitsOnly = rawPhone.replace(/\D/g, '');
  const isIndiaDial = !input.countryCode || input.countryCode.trim() === '+91';
  if (input.isInternational || !isIndiaDial) {
    if (digitsOnly.length < 6) return 'Please enter a valid international phone number.';
  } else if (!/^[6-9]\d{9}$/.test(digitsOnly)) {
    return 'Please enter a valid 10-digit Indian mobile number.';
  }
  if (!input.address.trim() || !input.city.trim() || !input.state.trim()) {
    return 'Please enter your full delivery address, city, and state.';
  }
  const pin = input.pincode.trim();
  if (input.isInternational) {
    if (!pin) return 'Please enter your postal code.';
  } else if (!/^\d{6}$/.test(pin)) {
    return 'Please enter a valid 6-digit pincode.';
  }
  if (input.isInternational && (!paymentMethod || paymentMethod === 'cod')) {
    const minInr = INTL_FREE_THRESHOLD_USD / CURRENCY_RATES.USD;
    if (subtotalInr < minInr) {
      return 'Minimum Cash on Delivery order for international customers is $400.';
    }
  }
  return null;
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const cleanDigits = phoneDigits.replace(/\D/g, '');
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}

export function getBaseUrl(overrideBase?: string): string {
  const metaEnv = (import.meta as { env?: { BASE_URL?: string } })?.env;
  const raw = overrideBase ?? metaEnv?.BASE_URL ?? '/';
  if (!raw) return '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

export function withBase(path: string, overrideBase?: string): string {
  if (!path) return path;
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('blob:') ||
    path.startsWith('#')
  ) {
    return path;
  }
  const base = getBaseUrl(overrideBase);
  if (base !== '/' && path.startsWith(base)) {
    return path;
  }
  const cleaned = path.replace(/^(?:\.\/|\/)+/, '');
  return `${base}${cleaned}`;
}

export function mergeWholesaleHeroSlides(
  remoteBanners: WholesaleBanner[],
  defaults: HeroSlide[],
  targetCount = 10,
): HeroSlide[] {
  const mappedRemote: HeroSlide[] = [];
  for (const [idx, banner] of remoteBanners.entries()) {
    const rawImg = String(banner.img || '').trim();
    if (!rawImg || rawImg.startsWith('assets/')) continue;
    const resolvedImg = withBase(rawImg);
    if (mappedRemote.some((s) => s.img === resolvedImg)) continue;
    const link = String(banner.link || '').trim() || '#ws-catalogue';
    mappedRemote.push({
      id: banner.id || `ws-remote-${idx}`,
      title: `Wholesale Mega Lot #${idx + 1}`,
      sub: `BULK B2B SPECIAL · DIRECT FACTORY PRICING`,
      cta: 'Buy Now · Bulk Lot',
      link: link.startsWith('#') ? link : `#${link}`,
      img: resolvedImg,
    });
  }

  const combined = [...mappedRemote];
  for (const def of defaults) {
    if (combined.length >= targetCount) break;
    const resolvedDefImg = def.img ? withBase(def.img) : undefined;
    if (resolvedDefImg && combined.some((s) => s.img === resolvedDefImg)) continue;
    combined.push({
      ...def,
      img: resolvedDefImg,
    });
  }

  return combined.map((slide, idx) => ({
    ...slide,
    sub:
      slide.sub.includes('/ 10')
        ? slide.sub
        : `${String(idx + 1).padStart(2, '0')} / ${String(combined.length).padStart(2, '0')} · ${slide.sub}`,
  }));
}

export function decodeFirestoreValue(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const val = raw as Record<string, unknown>;
  if ('stringValue' in val) return String(val.stringValue ?? '');
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('nullValue' in val) return null;
  if ('timestampValue' in val) return String(val.timestampValue ?? '');
  if ('bytesValue' in val) return String(val.bytesValue ?? '');
  if ('referenceValue' in val) return String(val.referenceValue ?? '');
  if ('arrayValue' in val) {
    const arr = val.arrayValue as { values?: unknown[] } | undefined;
    return Array.isArray(arr?.values) ? arr.values.map(decodeFirestoreValue) : [];
  }
  if ('mapValue' in val) {
    const map = val.mapValue as { fields?: Record<string, unknown> } | undefined;
    const out: Record<string, unknown> = {};
    if (map?.fields && typeof map.fields === 'object') {
      for (const [k, v] of Object.entries(map.fields)) {
        out[k] = decodeFirestoreValue(v);
      }
    }
    return out;
  }
  return undefined;
}

export function decodeFirestoreDocument(
  rawDoc: unknown,
): { id: string; data: Record<string, unknown> } | null {
  if (!rawDoc || typeof rawDoc !== 'object') return null;
  const docObj = rawDoc as { name?: string; fields?: Record<string, unknown> };
  const name = String(docObj.name || '');
  const id = name.split('/').pop() || '';
  if (!id) return null;
  const data: Record<string, unknown> = {};
  if (docObj.fields && typeof docObj.fields === 'object') {
    for (const [k, v] of Object.entries(docObj.fields)) {
      data[k] = decodeFirestoreValue(v);
    }
  }
  return { id, data };
}

export function parseCsvList(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of String(raw || '').split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

export interface AdminProductFormInput {
  name: string;
  cat: string;
  grp: string;
  price: number;
  old: number;
  stock: number;
}

export function validateAdminProductForm(input: AdminProductFormInput): string | null {
  if (!input.name.trim()) return 'Product name is required.';
  if (!input.grp.trim()) return 'Department group is required.';
  if (!input.cat.trim()) return 'Subcategory is required.';
  if (!Number.isFinite(input.price) || input.price <= 0) {
    return 'Selling price must be greater than ₹0.';
  }
  if (!Number.isFinite(input.stock) || input.stock < 0) {
    return 'Stock quantity cannot be negative.';
  }
  return null;
}

export interface AdminWholesaleFormInput {
  name: string;
  cat: string;
  price: number;
  moq: number;
}

export function validateAdminWholesaleForm(input: AdminWholesaleFormInput): string | null {
  if (!input.name.trim()) return 'Wholesale product name is required.';
  if (!input.cat.trim()) return 'Wholesale category is required.';
  if (!Number.isFinite(input.price) || input.price <= 0) {
    return 'Wholesale rate must be greater than ₹0.';
  }
  if (!Number.isFinite(input.moq) || input.moq < 1) {
    return 'Minimum order quantity (MOQ) must be at least 1.';
  }
  return null;
}

export interface AdminSummaryStats {
  retailCount: number;
  activeRetailCount: number;
  lowStockRetailCount: number;
  outOfStockRetailCount: number;
  wholesaleCount: number;
  activeWholesaleCount: number;
  heroSlideCount: number;
  wholesaleBannerCount: number;
  categoryGroupCount: number;
  subCategoryCount: number;
  orderCount: number;
  pendingOrderCount: number;
  totalOrderRevenueInr: number;
}

export function computeAdminSummary(input: {
  products: Product[];
  wholesaleProducts: WholesaleProduct[];
  heroSlides: HeroSlide[];
  wholesaleBanners: WholesaleBanner[];
  categories: { subs: string[] }[];
  orders: { status?: string; total?: number }[];
}): AdminSummaryStats {
  let activeRetailCount = 0;
  let lowStockRetailCount = 0;
  let outOfStockRetailCount = 0;

  for (const p of input.products) {
    const isActive = !p.status || p.status === 'Active';
    if (isActive) activeRetailCount += 1;
    if ((p.st ?? 0) <= 0) {
      outOfStockRetailCount += 1;
    } else if ((p.st ?? 0) <= 5) {
      lowStockRetailCount += 1;
    }
  }

  const activeWholesaleCount = input.wholesaleProducts.filter((w) => w.on !== false).length;
  const subCategoryCount = input.categories.reduce(
    (sum, group) => sum + (Array.isArray(group.subs) ? group.subs.length : 0),
    0,
  );

  let pendingOrderCount = 0;
  let totalOrderRevenueInr = 0;
  for (const ord of input.orders) {
    const status = String(ord.status || 'Pending').toLowerCase();
    if (status === 'pending' || status === 'confirmed' || status === 'packed') {
      pendingOrderCount += 1;
    }
    if (status !== 'cancelled') {
      totalOrderRevenueInr += Number(ord.total || 0);
    }
  }

  return {
    retailCount: input.products.length,
    activeRetailCount,
    lowStockRetailCount,
    outOfStockRetailCount,
    wholesaleCount: input.wholesaleProducts.length,
    activeWholesaleCount,
    heroSlideCount: input.heroSlides.length,
    wholesaleBannerCount: input.wholesaleBanners.length,
    categoryGroupCount: input.categories.length,
    subCategoryCount,
    orderCount: input.orders.length,
    pendingOrderCount,
    totalOrderRevenueInr,
  };
}

export function isAdminRouteMatch(pathname: string, hash: string): boolean {
  const cleanHash = String(hash || '').replace(/^#/, '').toLowerCase();
  if (cleanHash === 'admin' || cleanHash.startsWith('admin-')) {
    return true;
  }
  const cleanPath = String(pathname || '').toLowerCase().replace(/\/+$/, '');
  return cleanPath.endsWith('/admin') || cleanPath.endsWith('/admin.html');
}

export interface DepartmentStats {
  totalProducts: number;
  activeProducts: number;
  hiddenProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  inventoryValueInr: number;
  subCategoryCounts: { name: string; count: number }[];
}

export function computeDepartmentStats(
  products: Product[],
  deptId?: string,
): DepartmentStats {
  const scoped = deptId && deptId !== 'all' ? products.filter((p) => p.c === deptId) : products;
  let activeProducts = 0;
  let hiddenProducts = 0;
  let lowStockProducts = 0;
  let outOfStockProducts = 0;
  let inventoryValueInr = 0;
  const subMap = new Map<string, number>();

  for (const p of scoped) {
    const isActive = !p.status || p.status === 'Active';
    if (isActive) activeProducts += 1;
    else hiddenProducts += 1;

    const st = Number(p.st ?? 0);
    if (st <= 0) outOfStockProducts += 1;
    else if (st <= 5) lowStockProducts += 1;

    inventoryValueInr += Number(p.p || 0) * Math.max(1, st);
    const sub = p.s || 'General';
    subMap.set(sub, (subMap.get(sub) || 0) + 1);
  }

  const subCategoryCounts = Array.from(subMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  return {
    totalProducts: scoped.length,
    activeProducts,
    hiddenProducts,
    lowStockProducts,
    outOfStockProducts,
    inventoryValueInr,
    subCategoryCounts,
  };
}

export const CANONICAL_CATEGORY_NAMES: Record<string, string> = {
  women: 'Women',
  men: 'Men',
  kids: 'Toys',
  kitchen: 'Kitchen Equipment Decoration',
  wholesale: 'Wholesale and Bulk Orders',
};

export const DEFAULT_SUBCATEGORIES_BY_DEPT: Record<string, string[]> = {
  women: [
    'Sarees',
    'Kurtis',
    'Lehengas',
    'Salwar Suits',
    'Anarkalis',
    'Kurta Sets',
    'Gowns',
    'Western Dresses',
    'Couture Dresses (2L-5L)',
    'Tops',
    'Jeans',
    'Leggings',
    'Blouses',
    'Dupattas',
    'Dupatta Sets',
    'Nightwear',
    'Dress Material',
    'Chikankari',
    'Long Kurti',
    'Naira Cut',
    'Alia Cut',
    'Short Kurti',
    'Sleeveless',
    'Sharara Sets',
    'Pant Sets',
    'Palazzo Sets',
    'Designer Suits',
    'Pakistani',
    'Mirror Work',
    'Patiala',
    'Bridal Wear',
    'Party Wear',
    'Daily Wear',
    'Handbags',
    'Jewellery',
    'Footwear',
    'Makeup & Beauty',
    'Innerwear',
    'Accessories',
  ],
  men: [
    'Shirts',
    'T-Shirts',
    'Kurtas',
    'Punjabi',
    'Pants',
    'Jeans',
    'Trousers',
    'Watches',
    'Ethnic Wear',
    'Shoes',
    'Wallets',
    'Jackets',
    'Innerwear',
    'Accessories',
  ],
  kids: [
    'Toys',
    'Educational Toys',
    'Cars & Vehicles',
    'Outdoor Games',
    'Board Games',
    'Boys Fashion',
    'Girls Fashion',
    'Baby Wear',
    'Baby Accessories',
  ],
  kitchen: [
    'Viral Gadgets',
    'Cookware',
    'Kitchen Tools',
    'Kitchen Storage',
    'Home Appliances',
    'Home Decor',
    'Bedsheets',
    'Furniture',
    'Cleaning Products',
  ],
  wholesale: [
    'Saree Bulk Lots',
    'Kurti Sets Bulk',
    'Lehenga & Bridal Lots',
    'Men Shirts & Kurta Lots',
    'Toys & Baby Bulk Packs',
    'Kitchen Equipment Bulk',
    'Home Decor Bulk Lots',
  ],
};

export const WHOLESALE_DEFAULT_SUBS: string[] = DEFAULT_SUBCATEGORIES_BY_DEPT.wholesale;

function dedupeStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const trimmed = String(item || '').trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

export function normalizeStoreCategories(categories: CategoryGroup[]): CategoryGroup[] {
  const byId = new Map<string, CategoryGroup>();
  const extra: CategoryGroup[] = [];

  for (const raw of categories) {
    if (!raw || !raw.id) continue;
    const canonicalName = CANONICAL_CATEGORY_NAMES[raw.id];
    const normalized: CategoryGroup = {
      ...raw,
      n: canonicalName || raw.n,
      subs: Array.isArray(raw.subs) ? dedupeStrings(raw.subs) : [],
      active: raw.active !== false,
    };
    if (canonicalName) {
      byId.set(raw.id, normalized);
    } else {
      extra.push(normalized);
    }
  }

  const orderedIds = ['women', 'men', 'kids', 'kitchen', 'wholesale'] as const;
  const result: CategoryGroup[] = [];
  for (const id of orderedIds) {
    const existing = byId.get(id);
    const defaultSubs = DEFAULT_SUBCATEGORIES_BY_DEPT[id] || [];
    if (existing) {
      result.push({
        ...existing,
        subs: dedupeStrings([...existing.subs, ...defaultSubs]),
      });
    } else {
      result.push({
        id,
        n: CANONICAL_CATEGORY_NAMES[id],
        subs: [...defaultSubs],
        active: true,
      });
    }
  }

  return [...result, ...extra];
}

export function getSubcategoriesForDepartment(
  categories: CategoryGroup[],
  products: Pick<Product, 'c' | 's'>[],
  deptId: string,
): string[] {
  const catSubs = categories.find((c) => c.id === deptId)?.subs || [];
  const defaultSubs = DEFAULT_SUBCATEGORIES_BY_DEPT[deptId] || [];
  const prodSubs = products
    .filter((p) => p.c === deptId && p.s)
    .map((p) => p.s);
  return dedupeStrings([...catSubs, ...defaultSubs, ...prodSubs]);
}

export function appendUniqueMedia(existing: string[], additions: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...existing, ...additions]) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) continue;
    if (seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

export function parseMediaVideoSource(rawUrl: string): {
  kind: 'youtube' | 'vimeo' | 'direct' | 'unknown';
  url: string;
  embedUrl?: string;
} {
  const url = String(rawUrl || '').trim();
  if (!url) return { kind: 'unknown', url: '' };

  if (
    url.startsWith('data:video/') ||
    url.startsWith('blob:') ||
    /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(url)
  ) {
    return { kind: 'direct', url };
  }

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id) {
        return {
          kind: 'youtube',
          url,
          embedUrl: `https://www.youtube.com/embed/${id}`,
        };
      }
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const watchId = parsed.searchParams.get('v');
      if (watchId) {
        return {
          kind: 'youtube',
          url,
          embedUrl: `https://www.youtube.com/embed/${watchId}`,
        };
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts[0] === 'shorts' || parts[0] === 'embed') {
        const id = parts[1];
        if (id) {
          return {
            kind: 'youtube',
            url,
            embedUrl: `https://www.youtube.com/embed/${id}`,
          };
        }
      }
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      const id = parts[parts.length - 1];
      if (id && /^\d+$/.test(id)) {
        return {
          kind: 'vimeo',
          url,
          embedUrl: `https://player.vimeo.com/video/${id}`,
        };
      }
    }
  } catch {
    // Non-URL string: treat as direct if relative video path
    if (/\.(mp4|webm|ogg|mov|m4v)$/i.test(url)) {
      return { kind: 'direct', url };
    }
  }

  return { kind: 'direct', url };
}

export function pickCheapestDeliveryPartner(
  partners: DeliveryPartner[],
  isInternational: boolean,
): DeliveryPartner | null {
  const targetRegion = isInternational ? 'International' : 'India';
  const eligible = partners.filter((p) => p.active && p.region === targetRegion);
  if (eligible.length === 0) return null;
  return [...eligible].sort((a, b) => Number(a.baseRateInr || 0) - Number(b.baseRateInr || 0))[0];
}

export function buildOrderSmsText(
  order: Pick<OrderRecord, 'id' | 'name' | 'total' | 'status' | 'selectedCourier'>,
): string {
  const courierNote = order.selectedCourier ? ` via ${order.selectedCourier}` : '';
  return `ZAVRA: Hi ${order.name}, your order #${order.id} (₹${Number(order.total || 0).toLocaleString('en-IN')}) is ${order.status || 'Pending'}${courierNote}. Track at www.zavra.in`;
}

export function buildOrderSmsUrl(phoneDigits: string, message: string): string {
  const cleanDigits = String(phoneDigits || '').replace(/[^\d+]/g, '');
  return `sms:${cleanDigits}?body=${encodeURIComponent(message)}`;
}

export function mergeLocalCatalogOverrides<T extends { id: string }>(
  remoteItems: T[],
  cachedItems: T[],
  localPrefix: string,
): T[] {
  if (!Array.isArray(cachedItems) || cachedItems.length === 0) return remoteItems;
  const remoteIds = new Set(remoteItems.map((item) => item.id));
  const localOnly = cachedItems.filter(
    (item) => item && typeof item.id === 'string' && item.id.startsWith(localPrefix) && !remoteIds.has(item.id),
  );
  return localOnly.length > 0 ? [...localOnly, ...remoteItems] : remoteItems;
}

export const WHOLESALE_FREE_SHIP_INR = 25000;

export interface WholesaleCartSummary {
  subtotalInr: number;
  shippingInr: number;
  totalInr: number;
  totalPieces: number;
  lotCount: number;
  qualifiesForFreeShipping: boolean;
}

export function calculateWholesaleCartTotals(
  wholesaleCart: Record<string, number>,
  wholesaleProducts: Array<{ id: string; price: number }>,
  retailProducts: Array<{ id: string; p: number }> = [],
  freeThresholdInr = WHOLESALE_FREE_SHIP_INR,
  shippingChargeInr = 299,
): WholesaleCartSummary {
  const wsMap = new Map(wholesaleProducts.map((w) => [w.id, Number(w.price || 0)]));
  const rpMap = new Map(retailProducts.map((r) => [r.id, Number(r.p || 0)]));

  let subtotalInr = 0;
  let totalPieces = 0;
  let lotCount = 0;

  for (const [id, rawQty] of Object.entries(wholesaleCart || {})) {
    const qty = Math.max(0, Math.floor(Number(rawQty) || 0));
    if (qty <= 0) continue;
    const unitPrice = wsMap.has(id) ? wsMap.get(id)! : rpMap.get(id) ?? 0;
    subtotalInr += unitPrice * qty;
    totalPieces += qty;
    lotCount += 1;
  }

  const qualifiesForFreeShipping = subtotalInr >= freeThresholdInr;
  const shippingInr = subtotalInr === 0 || qualifiesForFreeShipping ? 0 : Math.max(0, shippingChargeInr);

  return {
    subtotalInr,
    shippingInr,
    totalInr: subtotalInr + shippingInr,
    totalPieces,
    lotCount,
    qualifiesForFreeShipping,
  };
}

export const CANCELLATION_REASONS: string[] = [
  'I want to change the delivery address',
  'I want to change the size/color/type',
  'I want to change the payment option',
  'I was hoping for a shorter delivery time',
  'Price of the product has now decreased',
  'My reasons are not listed here',
  "I'm worried about the ratings/reviews",
  'I want to change the contact details',
];

export type CustomerOrderStatusBucket = 'ALL' | 'on_the_way' | 'delivered' | 'cancelled';
export type CustomerOrderChannelFilter = 'ALL' | 'retail' | 'wholesale';

export function normalizeDigitsLast10(raw?: string | null): string {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function isWholesaleOrderRecord(order: Pick<OrderRecord, 'id' | 'pay' | 'items'>): boolean {
  if (String(order.id || '').startsWith('ZWB')) return true;
  if (String(order.pay || '').includes('[BULK]')) return true;
  return (order.items || []).some((it) => String(it.n || '').includes('[BULK]'));
}

export function getOrderStatusBucket(status?: string): Exclude<CustomerOrderStatusBucket, 'ALL'> {
  const norm = String(status || '').trim().toLowerCase();
  if (norm === 'cancelled' || norm === 'canceled') return 'cancelled';
  if (norm === 'delivered') return 'delivered';
  return 'on_the_way';
}

export interface CustomerOrderIdentity {
  uid?: string | null;
  phone?: string | null;
  email?: string | null;
  savedOrderIds?: string[];
}

export function doesOrderBelongToCustomer(
  order: OrderRecord,
  identity: CustomerOrderIdentity,
): boolean {
  if (identity.savedOrderIds && identity.savedOrderIds.includes(order.id)) return true;
  if (identity.uid && identity.uid !== 'guest' && order.uid === identity.uid) return true;
  const targetEmail = String(identity.email || '').trim().toLowerCase();
  const orderEmail = String(order.email || '').trim().toLowerCase();
  if (targetEmail && orderEmail && targetEmail === orderEmail && !targetEmail.endsWith('@phone.zavra.in')) {
    return true;
  }
  const targetPhone10 = normalizeDigitsLast10(identity.phone);
  const orderPhone10 = normalizeDigitsLast10(order.phone);
  if (targetPhone10.length >= 7 && orderPhone10 === targetPhone10) {
    return true;
  }
  return false;
}

export function filterCustomerOrders(
  orders: OrderRecord[],
  opts: {
    identity?: CustomerOrderIdentity;
    scope?: 'mine' | 'all' | 'lookup';
    lookupTerm?: string;
    query?: string;
    statusBucket?: CustomerOrderStatusBucket;
    channel?: CustomerOrderChannelFilter;
  },
): OrderRecord[] {
  const scope = opts.scope || 'all';
  const statusBucket = opts.statusBucket || 'ALL';
  const channel = opts.channel || 'ALL';
  const q = String(opts.query || '').trim().toLowerCase();
  const lookupRaw = String(opts.lookupTerm || '').trim();
  const lookupUpper = lookupRaw.replace(/^#/, '').toUpperCase();
  const lookupDigits = normalizeDigitsLast10(lookupRaw);

  return [...orders]
    .filter((o) => {
      if (scope === 'mine' && opts.identity) {
        if (!doesOrderBelongToCustomer(o, opts.identity)) return false;
      }
      if (scope === 'lookup' && lookupRaw) {
        const cleanId = String(o.id || '').replace(/^#/, '').toUpperCase();
        const phoneDigits = normalizeDigitsLast10(o.phone);
        const idMatches = cleanId.includes(lookupUpper);
        const phoneMatches = lookupDigits.length >= 7 && phoneDigits === lookupDigits;
        if (!idMatches && !phoneMatches) return false;
      }
      if (statusBucket !== 'ALL' && getOrderStatusBucket(o.status) !== statusBucket) {
        return false;
      }
      if (channel === 'wholesale' && !isWholesaleOrderRecord(o)) return false;
      if (channel === 'retail' && isWholesaleOrderRecord(o)) return false;
      if (q) {
        const itemsText = (o.items || []).map((it) => it.n).join(' ');
        const haystack = `${o.id} ${o.name} ${o.phone} ${o.city} ${o.state} ${o.addr} ${o.status} ${itemsText}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => (b.ts || 0) - (a.ts || 0));
}

function formatShortDayDate(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatDayMonth(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export interface OrderTrackingMilestone {
  key: 'confirmed' | 'shipped' | 'delivery';
  label: string;
  dateLabel: string;
  done: boolean;
  active: boolean;
}

export interface OrderTrackingViewModel {
  headline: string;
  shortListHeadline: string;
  subtitle: string;
  isCancelled: boolean;
  isDelivered: boolean;
  isShippedOrBeyond: boolean;
  expectedDeliveryDateLabel: string;
  courierNote: string;
  canEditAddress: boolean;
  canEditPhone: boolean;
  canCancel: boolean;
  isCodUnpaid: boolean;
  progressPercent: number;
  milestones: [OrderTrackingMilestone, OrderTrackingMilestone, OrderTrackingMilestone];
  timelineEvents: OrderStatusHistoryItem[];
}

export function buildOrderTimelineEvents(order: OrderRecord): OrderStatusHistoryItem[] {
  const baseTs = order.ts || Date.now();
  const explicit = Array.isArray(order.statusHistory) ? [...order.statusHistory] : [];
  const existingTitles = new Set(explicit.map((e) => e.title.toLowerCase()));

  const statusNorm = String(order.status || 'Pending').trim().toLowerCase();
  const courierLabel =
    order.selectedCourier && order.selectedCourier !== 'Admin Dispatch Pending'
      ? order.selectedCourier
      : null;

  const synthesized: OrderStatusHistoryItem[] = [];
  if (!existingTitles.has('order placed')) {
    synthesized.push({
      status: 'Pending',
      title: 'Order Placed',
      subtitle: `Order #${order.id} received for ${order.city || 'delivery'}${order.pin ? ` - ${order.pin}` : ''}.`,
      ts: baseTs,
    });
  }

  const confirmedReached = ['confirmed', 'processing', 'packed', 'shipped', 'out for delivery', 'delivered'].includes(statusNorm);
  if (confirmedReached && !existingTitles.has('order confirmed')) {
    synthesized.push({
      status: 'Confirmed',
      title: 'Order Confirmed',
      subtitle: 'Seller has processed your order.',
      ts: baseTs + 15 * 60 * 1000,
    });
  }

  const packedReached = ['packed', 'shipped', 'out for delivery', 'delivered'].includes(statusNorm);
  if (packedReached && !existingTitles.has('packed & quality checked')) {
    synthesized.push({
      status: 'Packed',
      title: 'Packed & Quality Checked',
      subtitle: 'Items inspected and packed at ZAVRA Dispatch Hub.',
      ts: baseTs + 4 * 3600 * 1000,
    });
  }

  const shippedReached = ['shipped', 'out for delivery', 'delivered'].includes(statusNorm);
  if (shippedReached && !existingTitles.has('shipped')) {
    synthesized.push({
      status: 'Shipped',
      title: 'Shipped',
      subtitle: courierLabel
        ? `Dispatched via ${courierLabel} to ${order.city}, ${order.state}.`
        : `Your order has been shipped to ${order.city}, ${order.state}.`,
      ts: baseTs + 24 * 3600 * 1000,
    });
  }

  const outReached = ['out for delivery', 'delivered'].includes(statusNorm);
  if (outReached && !existingTitles.has('out for delivery')) {
    synthesized.push({
      status: 'Out for Delivery',
      title: 'Out for Delivery',
      subtitle: courierLabel
        ? `Executive (${courierLabel}) is delivering to ${order.addr}, ${order.city}.`
        : `Out for delivery to ${order.addr}, ${order.city}.`,
      ts: baseTs + 72 * 3600 * 1000,
    });
  }

  if (statusNorm === 'delivered' && !existingTitles.has('delivered')) {
    synthesized.push({
      status: 'Delivered',
      title: 'Delivered',
      subtitle: `Delivered to ${order.name} at ${order.addr}, ${order.city} - ${order.pin}.`,
      ts: baseTs + 80 * 3600 * 1000,
    });
  }

  if (statusNorm === 'cancelled' && !existingTitles.has('order cancelled')) {
    synthesized.push({
      status: 'Cancelled',
      title: 'Order Cancelled',
      subtitle: order.cancelReason ? `Reason: ${order.cancelReason}` : 'Cancelled upon request.',
      ts: order.cancelledAt || baseTs + 30 * 60 * 1000,
    });
  }

  return [...explicit, ...synthesized].sort((a, b) => a.ts - b.ts);
}

export function getOrderTrackingState(order: OrderRecord, nowTs = Date.now()): OrderTrackingViewModel {
  const placedTs = order.ts || nowTs;
  const isIntl = order.region === 'International';
  const shipTargetTs = placedTs + 2 * 24 * 3600 * 1000;
  const deliveryTargetTs = placedTs + (isIntl ? 10 : 5) * 24 * 3600 * 1000;

  const statusRaw = String(order.status || 'Pending').trim();
  const statusNorm = statusRaw.toLowerCase();

  const isCancelled = statusNorm === 'cancelled' || statusNorm === 'canceled';
  const isDelivered = statusNorm === 'delivered';
  const isOutForDelivery = statusNorm === 'out for delivery';
  const isShipped = statusNorm === 'shipped' || isOutForDelivery || isDelivered;

  const sameDay =
    new Date(placedTs).toDateString() === new Date(nowTs).toDateString();
  const confirmedDateLabel = sameDay ? 'Today' : formatDayMonth(placedTs);
  const expectedDeliveryDay = formatDayMonth(deliveryTargetTs);
  const expectedDeliveryFull = order.etaText || `${formatShortDayDate(deliveryTargetTs)} by 11 PM`;

  const hasAssignedCourier =
    Boolean(order.selectedCourier) && order.selectedCourier !== 'Admin Dispatch Pending';

  let headline = 'Order Confirmed';
  let shortListHeadline = `Delivery expected by ${expectedDeliveryDay}`;
  let subtitle = 'Your Order has been placed.';
  let progressPercent = 12;

  if (isCancelled) {
    headline = 'Cancelled';
    shortListHeadline = `Cancelled on ${formatDayMonth(order.cancelledAt || nowTs)}`;
    subtitle = order.cancelReason
      ? `Order cancelled (${order.cancelReason}).`
      : 'Your order has been cancelled.';
    progressPercent = 50;
  } else if (isDelivered) {
    headline = 'Delivered';
    shortListHeadline = `Delivered on ${expectedDeliveryDay}`;
    subtitle = `Delivered to ${order.city || 'your address'}${order.pin ? ` - ${order.pin}` : ''}.`;
    progressPercent = 100;
  } else if (isOutForDelivery) {
    headline = 'Out for Delivery';
    shortListHeadline = 'Arriving Today · Out for Delivery';
    subtitle = hasAssignedCourier
      ? `Delivery executive from ${order.selectedCourier} is on the way.`
      : 'Delivery executive is on the way to your address.';
    progressPercent = 82;
  } else if (isShipped) {
    headline = 'Shipped';
    shortListHeadline = `Shipped · Expected by ${expectedDeliveryDay}`;
    subtitle = hasAssignedCourier
      ? `Your order has been shipped via ${order.selectedCourier}.`
      : 'Your order has been shipped and is on the way.';
    progressPercent = 54;
  } else if (statusNorm === 'packed' || statusNorm === 'processing') {
    headline = 'Packed & Ready';
    shortListHeadline = `Delivery expected by ${expectedDeliveryDay}`;
    subtitle = 'Your items are packed and awaiting courier pickup.';
    progressPercent = 28;
  }

  const courierNote = isCancelled
    ? order.cancelReason
      ? `Cancellation reason: ${order.cancelReason}`
      : 'No further shipment actions required.'
    : isDelivered
      ? hasAssignedCourier
        ? `Delivered via ${order.selectedCourier}.`
        : 'Package handed over safely.'
      : isShipped && hasAssignedCourier
        ? `Shipping Partner: ${order.selectedCourier} · Live tracking active.`
        : 'Delivery Executive details will be available once the order is out for delivery';

  const isCodUnpaid =
    !isCancelled &&
    !isDelivered &&
    /cash on delivery|\bcod\b/i.test(String(order.pay || ''));

  return {
    headline,
    shortListHeadline,
    subtitle,
    isCancelled,
    isDelivered,
    isShippedOrBeyond: isShipped,
    expectedDeliveryDateLabel: expectedDeliveryFull,
    courierNote,
    canEditAddress: !isCancelled && !isShipped,
    canEditPhone: !isCancelled && !isDelivered,
    canCancel: !isCancelled && !isDelivered,
    isCodUnpaid,
    progressPercent,
    milestones: [
      {
        key: 'confirmed',
        label: 'Order Confirmed',
        dateLabel: confirmedDateLabel,
        done: true,
        active: !isShipped && !isCancelled,
      },
      {
        key: 'shipped',
        label: isCancelled ? 'Cancelled' : 'Shipped',
        dateLabel: isCancelled
          ? formatShortDayDate(order.cancelledAt || nowTs)
          : formatShortDayDate(shipTargetTs),
        done: isShipped || isCancelled,
        active: isShipped && !isDelivered,
      },
      {
        key: 'delivery',
        label: isDelivered ? 'Delivered' : 'Delivery',
        dateLabel: isCancelled ? 'Closed' : expectedDeliveryFull,
        done: isDelivered,
        active: isOutForDelivery || isDelivered,
      },
    ],
    timelineEvents: buildOrderTimelineEvents(order),
  };
}

export function formatLiveDeliveryAddress(order: OrderRecord): {
  label: 'Home' | 'Work' | 'Warehouse';
  fullAddress: string;
  recipientLine: string;
} {
  const label = order.addressLabel || (isWholesaleOrderRecord(order) ? 'Warehouse' : 'Home');
  const fullAddress = [
    order.addr,
    order.city,
    order.state,
    order.pin ? `- ${order.pin}` : '',
    order.region ? `(${order.region})` : '',
  ]
    .filter(Boolean)
    .join(', ')
    .replace(', - ', ' - ')
    .replace(', (', ' (');
  const recipientLine = [order.name, order.phone].filter(Boolean).join(' · ');
  return { label, fullAddress, recipientLine };
}

export function buildCancelledOrderPatch(
  order: OrderRecord,
  reason: string,
  customNote?: string,
  nowTs = Date.now(),
): { patch?: Partial<OrderRecord>; error?: string } {
  const statusNorm = String(order.status || '').trim().toLowerCase();
  if (statusNorm === 'delivered') {
    return { error: 'Delivered orders cannot be cancelled. Request a 7-day return instead.' };
  }
  if (statusNorm === 'cancelled' || statusNorm === 'canceled') {
    return { error: 'This order is already cancelled.' };
  }
  const cleanReason = String(reason || '').trim();
  if (!cleanReason) {
    return { error: 'Please select a reason for cancellation.' };
  }
  const noteText = String(customNote || '').trim();
  const fullReason = noteText ? `${cleanReason}: ${noteText}` : cleanReason;
  const existingHistory = Array.isArray(order.statusHistory) ? order.statusHistory : [];
  const nextHistory: OrderStatusHistoryItem[] = [
    ...existingHistory,
    {
      status: 'Cancelled',
      title: 'Order Cancelled',
      subtitle: `Cancelled by customer · ${fullReason}`,
      ts: nowTs,
    },
  ];
  const smsMessage = `ZAVRA: Hi ${order.name}, your order #${order.id} has been cancelled (${cleanReason}).`;

  return {
    patch: {
      status: 'Cancelled',
      cancelReason: fullReason,
      cancelledAt: nowTs,
      statusHistory: nextHistory,
      smsMessage,
      smsSentAt: nowTs,
    },
  };
}

export function buildCustomerOrderEditPatch(
  order: OrderRecord,
  input: {
    phone?: string;
    addr?: string;
    city?: string;
    state?: string;
    pin?: string;
    addressLabel?: 'Home' | 'Work' | 'Warehouse';
  },
  nowTs = Date.now(),
): { patch?: Partial<OrderRecord>; error?: string } {
  const statusNorm = String(order.status || '').trim().toLowerCase();
  if (statusNorm === 'cancelled' || statusNorm === 'canceled' || statusNorm === 'delivered') {
    return { error: 'Completed or cancelled orders cannot be modified.' };
  }

  const patch: Partial<OrderRecord> = {};
  const changes: string[] = [];

  if (input.phone !== undefined) {
    const cleanPhone = String(input.phone).trim();
    const digits = cleanPhone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      return { error: 'Please enter a valid 7 to 15 digit phone number.' };
    }
    patch.phone = cleanPhone;
    changes.push(`Contact number updated to ${cleanPhone}`);
  }

  const hasAddressUpdate =
    input.addr !== undefined ||
    input.city !== undefined ||
    input.state !== undefined ||
    input.pin !== undefined;

  if (hasAddressUpdate) {
    if (['shipped', 'out for delivery'].includes(statusNorm)) {
      return { error: 'Delivery address cannot be changed after the order is shipped.' };
    }
    const nextAddr = (input.addr ?? order.addr).trim();
    const nextCity = (input.city ?? order.city).trim();
    const nextState = (input.state ?? order.state).trim();
    const nextPin = (input.pin ?? order.pin).trim();
    if (!nextAddr || !nextCity || !nextState || !nextPin) {
      return { error: 'Please complete street address, city, state, and postal code.' };
    }
    patch.addr = nextAddr;
    patch.city = nextCity;
    patch.state = nextState;
    patch.pin = nextPin;
    if (input.addressLabel) patch.addressLabel = input.addressLabel;
    changes.push(`Delivery address updated to ${nextAddr}, ${nextCity}, ${nextState} - ${nextPin}`);
  }

  if (changes.length === 0) {
    return { error: 'No changes detected.' };
  }

  const existingHistory = Array.isArray(order.statusHistory) ? order.statusHistory : [];
  patch.statusHistory = [
    ...existingHistory,
    {
      status: order.status || 'Pending',
      title: hasAddressUpdate ? 'Delivery Address Updated' : 'Contact Phone Updated',
      subtitle: changes.join(' · '),
      ts: nowTs,
    },
  ];

  return { patch };
}


