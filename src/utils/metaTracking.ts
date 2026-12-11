import type { OrderRecord, Product, UtmAttribution } from '../types/zavra';

export const CONSENT_STORAGE_KEY = 'zv_cookie_consent_v1';
export const COOKIE_CONSENT_EVENT = 'zavra-consent-updated';
export const UTM_STORAGE_KEY = 'zv_utm_attribution_v1';
export const META_ANALYTICS_KEY = 'zv_meta_analytics_v1';
export const META_ANALYTICS_EVENT = 'zavra-meta-analytics-updated';

export type TrackingConsentState = 'accepted' | 'essential' | 'unset';

export type MetaEventName =
  | 'PageView'
  | 'ViewContent'
  | 'Search'
  | 'AddToCart'
  | 'InitiateCheckout'
  | 'AddPaymentInfo'
  | 'Purchase';

export interface MetaTrackedEventRecord {
  eventId: string;
  eventName: MetaEventName;
  valueInr: number;
  currency: 'INR';
  contentIds: string[];
  contentName?: string;
  orderId?: string;
  utmCampaign?: string;
  pixelFired: boolean;
  capiDispatched: boolean;
  ts: number;
}

export interface MetaAnalyticsState {
  pageViews: number;
  productViews: number;
  addToCart: number;
  initiateCheckout: number;
  addPaymentInfo: number;
  purchases: number;
  conversionValueInr: number;
  eventLog: MetaTrackedEventRecord[];
}

export interface MetaCatalogFeedItem {
  id: string;
  title: string;
  description: string;
  availability: 'in stock' | 'out of stock';
  condition: 'new';
  price: string;
  link: string;
  image_link: string;
  brand: string;
  google_product_category: string;
  product_type: string;
}

export interface UtmCampaignSummary {
  campaign: string;
  source: string;
  medium: string;
  orders: number;
  revenueInr: number;
}

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void;
      queue?: unknown[];
      loaded?: boolean;
      version?: string;
      push?: (...args: unknown[]) => void;
    };
    _fbq?: unknown;
    __zavraInitializedPixels?: Record<string, boolean>;
  }
}

const DEFAULT_META_ANALYTICS: MetaAnalyticsState = {
  pageViews: 0,
  productViews: 0,
  addToCart: 0,
  initiateCheckout: 0,
  addPaymentInfo: 0,
  purchases: 0,
  conversionValueInr: 0,
  eventLog: [],
};

const firedDedupeKeys = new Set<string>();
const MAX_DEDUPE_CACHE = 400;

function rememberDedupeKey(key: string): boolean {
  if (!key) return true;
  if (firedDedupeKeys.has(key)) return false;
  if (firedDedupeKeys.size >= MAX_DEDUPE_CACHE) {
    const first = firedDedupeKeys.values().next().value;
    if (first) firedDedupeKeys.delete(first);
  }
  firedDedupeKeys.add(key);
  return true;
}

export function clearTrackingDedupeCache(): void {
  firedDedupeKeys.clear();
}

export function createMetaEventId(prefix = 'zv'): string {
  const clean = String(prefix || 'zv')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 16);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${clean}_${Date.now()}_${rand}`;
}

export function parseProductDeepLinkFromSearch(searchStr?: string): string | null {
  const raw =
    typeof searchStr === 'string'
      ? searchStr
      : typeof window !== 'undefined'
        ? window.location.search
        : '';
  if (!raw) return null;
  try {
    const params = new URLSearchParams(raw.startsWith('?') ? raw : `?${raw}`);
    const prod = (params.get('product') || params.get('pid') || '').trim();
    return prod || null;
  } catch {
    return null;
  }
}

export function captureUtmFromUrl(searchStr?: string, pathname?: string): UtmAttribution | null {
  const raw =
    typeof searchStr === 'string'
      ? searchStr
      : typeof window !== 'undefined'
        ? window.location.search
        : '';
  if (!raw) return null;
  try {
    const params = new URLSearchParams(raw.startsWith('?') ? raw : `?${raw}`);
    const utm_source = params.get('utm_source')?.trim() || undefined;
    const utm_medium = params.get('utm_medium')?.trim() || undefined;
    const utm_campaign = params.get('utm_campaign')?.trim() || undefined;
    const utm_content = params.get('utm_content')?.trim() || undefined;
    const utm_term = params.get('utm_term')?.trim() || undefined;
    const fbclid = params.get('fbclid')?.trim() || undefined;

    if (!utm_source && !utm_medium && !utm_campaign && !utm_content && !utm_term && !fbclid) {
      return null;
    }

    return {
      ...(utm_source ? { utm_source } : {}),
      ...(utm_medium ? { utm_medium } : {}),
      ...(utm_campaign ? { utm_campaign } : {}),
      ...(utm_content ? { utm_content } : {}),
      ...(utm_term ? { utm_term } : {}),
      ...(fbclid ? { fbclid } : {}),
      landingPath:
        pathname ?? (typeof window !== 'undefined' ? `${window.location.pathname}${window.location.hash}` : '/'),
      capturedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveUtmAttribution(utm: UtmAttribution | null): void {
  if (!utm || typeof window === 'undefined') return;
  try {
    const existing = getStoredUtmAttribution();
    const merged: UtmAttribution = {
      ...(existing || {}),
      ...utm,
      capturedAt: utm.capturedAt || Date.now(),
    };
    window.localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage quota failures
  }
}

export function getStoredUtmAttribution(): UtmAttribution | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const raw = window.localStorage.getItem(UTM_STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as UtmAttribution;
    if (
      !parsed.utm_source &&
      !parsed.utm_medium &&
      !parsed.utm_campaign &&
      !parsed.utm_content &&
      !parsed.utm_term &&
      !parsed.fbclid
    ) {
      return undefined;
    }
    return parsed;
  } catch {
    return undefined;
  }
}

export function getTrackingConsent(): TrackingConsentState {
  if (typeof window === 'undefined') return 'unset';
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw === 'accepted' || raw === 'essential') return raw;
    return 'unset';
  } catch {
    return 'unset';
  }
}

export function setTrackingConsent(state: 'accepted' | 'essential'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, state);
    window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: state }));
  } catch {
    // ignore
  }
}

export function readMetaAnalyticsCounters(): MetaAnalyticsState {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_META_ANALYTICS, eventLog: [] };
  }
  try {
    const raw = window.localStorage.getItem(META_ANALYTICS_KEY);
    if (!raw) return { ...DEFAULT_META_ANALYTICS, eventLog: [] };
    const parsed = JSON.parse(raw) as Partial<MetaAnalyticsState>;
    return {
      pageViews: Number(parsed.pageViews || 0),
      productViews: Number(parsed.productViews || 0),
      addToCart: Number(parsed.addToCart || 0),
      initiateCheckout: Number(parsed.initiateCheckout || 0),
      addPaymentInfo: Number(parsed.addPaymentInfo || 0),
      purchases: Number(parsed.purchases || 0),
      conversionValueInr: Number(parsed.conversionValueInr || 0),
      eventLog: Array.isArray(parsed.eventLog) ? parsed.eventLog.slice(0, 40) : [],
    };
  } catch {
    return { ...DEFAULT_META_ANALYTICS, eventLog: [] };
  }
}

export function recordMetaEventMetric(entry: MetaTrackedEventRecord): MetaAnalyticsState {
  const current = readMetaAnalyticsCounters();
  const next: MetaAnalyticsState = {
    ...current,
    eventLog: [entry, ...current.eventLog].slice(0, 40),
  };

  if (entry.eventName === 'PageView') next.pageViews += 1;
  else if (entry.eventName === 'ViewContent') next.productViews += 1;
  else if (entry.eventName === 'AddToCart') next.addToCart += 1;
  else if (entry.eventName === 'InitiateCheckout') next.initiateCheckout += 1;
  else if (entry.eventName === 'AddPaymentInfo') next.addPaymentInfo += 1;
  else if (entry.eventName === 'Purchase') {
    next.purchases += 1;
    next.conversionValueInr += Math.max(0, Number(entry.valueInr || 0));
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(META_ANALYTICS_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(META_ANALYTICS_EVENT, { detail: next }));
    } catch {
      // ignore
    }
  }
  return next;
}

export function resetMetaAnalyticsCounters(): MetaAnalyticsState {
  const blank: MetaAnalyticsState = { ...DEFAULT_META_ANALYTICS, eventLog: [] };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(META_ANALYTICS_KEY, JSON.stringify(blank));
      window.dispatchEvent(new CustomEvent(META_ANALYTICS_EVENT, { detail: blank }));
    } catch {
      // ignore
    }
  }
  return blank;
}

function escapeXml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeCsvCell(value: string | number): string {
  const s = String(value ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function resolveAbsoluteUrl(baseUrl: string, maybeRelative: string): string {
  const cleanBase = String(baseUrl || 'https://www.zavra.in').replace(/\/+$/, '');
  const path = String(maybeRelative || '').trim();
  if (!path) return `${cleanBase}/assets/zavra/hero_atelier.jpg`;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  if (path.startsWith('data:') || path.startsWith('blob:')) {
    return `${cleanBase}/assets/zavra/hero_atelier.jpg`;
  }
  return `${cleanBase}${path.startsWith('/') ? '' : '/'}${path}`;
}

function mapGoogleProductCategory(product: Product): string {
  const cat = String(product.c || '').toLowerCase();
  const sub = String(product.s || '').toLowerCase();
  if (cat === 'kitchen') return 'Home & Garden > Kitchen & Dining > Cookware';
  if (cat === 'kids' && sub.includes('toy')) return 'Toys & Games > Toys';
  if (cat === 'kids') return 'Apparel & Accessories > Clothing > Baby & Toddler Clothing';
  if (cat === 'men') return 'Apparel & Accessories > Clothing > Shirts & Tops';
  if (sub.includes('saree') || sub.includes('lehenga') || sub.includes('anarkali')) {
    return 'Apparel & Accessories > Clothing > Traditional & Ceremonial Clothing';
  }
  return 'Apparel & Accessories > Clothing > Dresses';
}

export function buildMetaCatalogItems(
  products: Product[],
  baseUrl = 'https://www.zavra.in',
): MetaCatalogFeedItem[] {
  const cleanBase = String(baseUrl || 'https://www.zavra.in').replace(/\/+$/, '');
  return products
    .filter((p) => {
      const status = String(p.status || 'Active').toLowerCase();
      return status !== 'hidden' && status !== 'inactive';
    })
    .map((p) => {
      const primaryImg = p.imgs && p.imgs.length > 0 ? p.imgs[0] : '/assets/zavra/hero_atelier.jpg';
      const priceInr = Math.max(0, Number(p.p || 0)).toFixed(2);
      const stock = Number(p.st ?? 0);
      const desc =
        String(p.desc || '').trim() ||
        `${p.n} — Handcrafted luxury piece by ${p.brand || 'ZAVRA'} (${p.s || p.c}).`;
      return {
        id: p.id,
        title: p.n,
        description: desc,
        availability: stock > 0 ? 'in stock' : 'out of stock',
        condition: 'new',
        price: `${priceInr} INR`,
        link: `${cleanBase}/?product=${encodeURIComponent(p.id)}#p-${encodeURIComponent(p.id)}`,
        image_link: resolveAbsoluteUrl(cleanBase, primaryImg),
        brand: p.brand || 'ZAVRA',
        google_product_category: mapGoogleProductCategory(p),
        product_type: `${p.c || 'couture'} > ${p.s || 'atelier'}`,
      };
    });
}

export function buildMetaCatalogXml(
  products: Product[],
  baseUrl = 'https://www.zavra.in',
): string {
  const items = buildMetaCatalogItems(products, baseUrl);
  const cleanBase = String(baseUrl || 'https://www.zavra.in').replace(/\/+$/, '');
  const itemBlocks = items
    .map(
      (item) => `    <item>
      <g:id>${escapeXml(item.id)}</g:id>
      <g:title>${escapeXml(item.title)}</g:title>
      <g:description>${escapeXml(item.description)}</g:description>
      <g:link>${escapeXml(item.link)}</g:link>
      <g:image_link>${escapeXml(item.image_link)}</g:image_link>
      <g:brand>${escapeXml(item.brand)}</g:brand>
      <g:condition>${item.condition}</g:condition>
      <g:availability>${item.availability}</g:availability>
      <g:price>${escapeXml(item.price)}</g:price>
      <g:google_product_category>${escapeXml(item.google_product_category)}</g:google_product_category>
      <g:product_type>${escapeXml(item.product_type)}</g:product_type>
    </item>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>ZAVRA Meta Product Catalog</title>
    <link>${escapeXml(cleanBase)}</link>
    <description>Live ZAVRA retail product catalog feed for Meta Commerce Manager (INR)</description>
${itemBlocks}
  </channel>
</rss>`;
}

export function buildMetaCatalogCsv(
  products: Product[],
  baseUrl = 'https://www.zavra.in',
): string {
  const items = buildMetaCatalogItems(products, baseUrl);
  const headers = [
    'id',
    'title',
    'description',
    'availability',
    'condition',
    'price',
    'link',
    'image_link',
    'brand',
    'google_product_category',
    'product_type',
  ];
  const rows = items.map((item) =>
    [
      item.id,
      item.title,
      item.description,
      item.availability,
      item.condition,
      item.price,
      item.link,
      item.image_link,
      item.brand,
      item.google_product_category,
      item.product_type,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}

export function initMetaPixel(pixelId: string | undefined, enabled: boolean): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const cleanId = String(pixelId || '').trim();
  if (!enabled || !cleanId || !/^\d{6,24}$/.test(cleanId)) return false;
  if (getTrackingConsent() !== 'accepted') return false;

  if (!window.__zavraInitializedPixels) {
    window.__zavraInitializedPixels = {};
  }
  if (window.__zavraInitializedPixels[cleanId]) {
    return true;
  }

  if (!window.fbq) {
    type FbqFn = NonNullable<Window['fbq']>;
    const fbqShim: FbqFn = function (...args: unknown[]) {
      if (fbqShim.callMethod) {
        fbqShim.callMethod(...args);
      } else {
        fbqShim.queue = fbqShim.queue || [];
        fbqShim.queue.push(args);
      }
    };
    fbqShim.push = (...args: unknown[]) => fbqShim(...args);
    fbqShim.loaded = true;
    fbqShim.version = '2.0';
    fbqShim.queue = [];
    window.fbq = fbqShim;
    if (!window._fbq) window._fbq = fbqShim;

    const existingScript = document.getElementById('zavra-meta-pixel-script');
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = 'zavra-meta-pixel-script';
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      const firstScript = document.getElementsByTagName('script')[0];
      if (firstScript && firstScript.parentNode) {
        firstScript.parentNode.insertBefore(script, firstScript);
      } else {
        document.head.appendChild(script);
      }
    }
  }

  window.fbq('init', cleanId);
  window.__zavraInitializedPixels[cleanId] = true;
  return true;
}

export interface TrackMetaEventOptions {
  eventName: MetaEventName;
  eventId?: string;
  dedupeKey?: string;
  pixelId?: string;
  pixelEnabled?: boolean;
  capiEnabled?: boolean;
  testEventCode?: string;
  valueInr?: number;
  contentIds?: string[];
  contentType?: 'product' | 'product_group';
  contentName?: string;
  numItems?: number;
  searchString?: string;
  orderId?: string;
  userData?: {
    email?: string;
    phone?: string;
    firstName?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  };
}

export async function trackMetaConversionEvent(options: TrackMetaEventOptions): Promise<{
  fired: boolean;
  eventId: string;
  pixelFired: boolean;
  capiDispatched: boolean;
}> {
  const eventId = options.eventId || createMetaEventId(options.eventName.slice(0, 4));
  const dedupeKey = options.dedupeKey ? `${options.eventName}:${options.dedupeKey}` : '';
  if (dedupeKey && !rememberDedupeKey(dedupeKey)) {
    return { fired: false, eventId, pixelFired: false, capiDispatched: false };
  }

  const consent = getTrackingConsent();
  if (consent !== 'accepted') {
    return { fired: false, eventId, pixelFired: false, capiDispatched: false };
  }

  const cleanPixelId = String(options.pixelId || '').trim();
  const valueInr = Math.max(0, Number(options.valueInr || 0));
  const contentIds = (options.contentIds || []).filter(Boolean);
  const contentType = options.contentType || 'product';
  const utm = getStoredUtmAttribution();

  let pixelFired = false;
  if (typeof window !== 'undefined' && options.pixelEnabled && cleanPixelId) {
    const initialized = initMetaPixel(cleanPixelId, true);
    if (initialized && window.fbq) {
      const customData: Record<string, unknown> = {
        currency: 'INR',
      };
      if (valueInr > 0 || options.eventName === 'Purchase' || options.eventName === 'InitiateCheckout') {
        customData.value = Number(valueInr.toFixed(2));
      }
      if (contentIds.length > 0) {
        customData.content_ids = contentIds;
        customData.content_type = contentType;
      }
      if (options.contentName) customData.content_name = options.contentName;
      if (typeof options.numItems === 'number') customData.num_items = options.numItems;
      if (options.searchString) customData.search_string = options.searchString;
      if (options.orderId) customData.order_id = options.orderId;
      if (utm?.utm_campaign) customData.utm_campaign = utm.utm_campaign;

      window.fbq('track', options.eventName, customData, { eventID: eventId });
      pixelFired = true;
    }
  }

  let capiDispatched = false;
  if (typeof window !== 'undefined' && options.capiEnabled !== false) {
    capiDispatched = true;
    void fetch('/api/meta/capi/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        eventName: options.eventName,
        eventId,
        pixelId: cleanPixelId,
        consentGranted: true,
        eventSourceUrl: window.location.href,
        valueInr,
        currency: 'INR',
        contentIds,
        contentType,
        contentName: options.contentName,
        numItems: options.numItems,
        searchString: options.searchString,
        orderId: options.orderId,
        testEventCode: options.testEventCode || undefined,
        utmAttribution: utm,
        userData: options.userData,
      }),
    }).catch(() => undefined);
  }

  recordMetaEventMetric({
    eventId,
    eventName: options.eventName,
    valueInr,
    currency: 'INR',
    contentIds,
    contentName: options.contentName,
    orderId: options.orderId,
    utmCampaign: utm?.utm_campaign,
    pixelFired,
    capiDispatched,
    ts: Date.now(),
  });

  return { fired: true, eventId, pixelFired, capiDispatched };
}

export function aggregateUtmAttribution(orders: OrderRecord[]): UtmCampaignSummary[] {
  const map = new Map<string, UtmCampaignSummary>();
  for (const order of orders) {
    if (String(order.status || '').toLowerCase() === 'cancelled') continue;
    const attr = order.utmAttribution;
    if (!attr || (!attr.utm_campaign && !attr.utm_source && !attr.fbclid)) continue;
    const campaign = attr.utm_campaign || (attr.fbclid ? 'Meta Click (fbclid)' : 'Direct Campaign');
    const source = attr.utm_source || (attr.fbclid ? 'meta' : 'direct');
    const medium = attr.utm_medium || (attr.fbclid ? 'paid_social' : 'referral');
    const key = `${source}|${medium}|${campaign}`;
    const existing = map.get(key) || {
      campaign,
      source,
      medium,
      orders: 0,
      revenueInr: 0,
    };
    existing.orders += 1;
    existing.revenueInr += Number(order.total || 0);
    map.set(key, existing);
  }
  return Array.from(map.values()).sort((a, b) => b.revenueInr - a.revenueInr);
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function syncDomainVerificationMetaTag(code?: string): void {
  upsertMetaTag('name', 'facebook-domain-verification', String(code || '').trim());
}

const DEFAULT_OG = {
  title: 'ZAVRA — International Luxury Fashion House',
  description:
    'ZAVRA (www.zavra.in) — International luxury Indian & Western couture, curated ladies catalogues, menswear, and global wholesale atelier.',
  image: '/assets/zavra/hero_atelier.jpg',
  url: 'https://www.zavra.in/',
};

export function setProductOpenGraphTags(opts: {
  title: string;
  description: string;
  image: string;
  url: string;
  priceInr: number;
  availability: 'in stock' | 'out of stock';
}): void {
  if (typeof document === 'undefined') return;
  document.title = `${opts.title} — ZAVRA`;
  upsertMetaTag('property', 'og:type', 'product');
  upsertMetaTag('property', 'og:title', `${opts.title} — ZAVRA`);
  upsertMetaTag('property', 'og:description', opts.description);
  upsertMetaTag('property', 'og:image', opts.image);
  upsertMetaTag('property', 'og:url', opts.url);
  upsertMetaTag('property', 'product:price:amount', Number(opts.priceInr || 0).toFixed(2));
  upsertMetaTag('property', 'product:price:currency', 'INR');
  upsertMetaTag('property', 'product:availability', opts.availability);
}

export function restoreDefaultOpenGraphTags(): void {
  if (typeof document === 'undefined') return;
  document.title = DEFAULT_OG.title;
  upsertMetaTag('property', 'og:type', 'website');
  upsertMetaTag('property', 'og:title', DEFAULT_OG.title);
  upsertMetaTag('property', 'og:description', DEFAULT_OG.description);
  upsertMetaTag('property', 'og:image', DEFAULT_OG.image);
  upsertMetaTag('property', 'og:url', DEFAULT_OG.url);
}
