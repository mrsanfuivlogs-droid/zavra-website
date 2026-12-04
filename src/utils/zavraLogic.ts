import type {
  CartEntry,
  CheckoutFormInput,
  CurrencyCode,
  HeroSlide,
  Product,
  WholesaleBanner,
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

  const qualifiesForFreeShipping = subtotalInr >= FREE_COD_THRESHOLD_INR;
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

export function validateCheckoutForm(
  input: CheckoutFormInput,
  subtotalInr: number,
): string | null {
  if (!input.name.trim()) return 'Please enter your full name.';
  const phone = input.phone.trim();
  if (input.isInternational) {
    if (phone.length < 6) return 'Please enter a valid international phone number.';
  } else if (!/^[6-9]\d{9}$/.test(phone)) {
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
  if (input.isInternational) {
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
