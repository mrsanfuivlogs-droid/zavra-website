import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  getDoc,
  getDocs,
  onSnapshot,
  type Firestore,
} from 'firebase/firestore';
import type {
  CatalogueItemDoc,
  CategoryGroup,
  HeroSlide,
  HomeSection,
  OrderRecord,
  Product,
  SiteConfig,
  WholesaleBanner,
  WholesaleProduct,
} from '../types/zavra';
import {
  BIZ,
  DEFAULT_HOME_SECTIONS,
  HERO_SLIDES,
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_WHOLESALE_PRODUCTS,
  WHOLESALE_CATEGORIES,
} from '../data/zavraCatalog';
import {
  decodeFirestoreDocument,
  normalizeStoreCategories,
  withBase,
} from '../utils/zavraLogic';
import {
  ADMIN_VAULT_STORAGE_KEY,
  type AdminSecurityVault,
  normalizeEmailList,
} from '../utils/adminSecurity';

// Connected to the user's live ZAVRA Firebase project (zavra-7ee42)
export const FB_CFG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDAJ_vKVVriilP29N__xKGQkrKxZqM7_AU',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'zavra-7ee42.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'zavra-7ee42',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'zavra-7ee42.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '922510514582',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:922510514582:web:2c9455278ce383b218a5b7',
};

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

function ensureAppAndAuth(): { app: FirebaseApp; auth: Auth } {
  if (!appInstance) {
    appInstance = getApps().length ? getApps()[0] : initializeApp(FB_CFG);
    authInstance = getAuth(appInstance);
  } else if (!authInstance) {
    authInstance = getAuth(appInstance);
  }
  return { app: appInstance, auth: authInstance };
}

function ensureFirestore(): Firestore {
  const { app } = ensureAppAndAuth();
  if (!dbInstance) {
    try {
      dbInstance = initializeFirestore(app, {
        experimentalAutoDetectLongPolling: true,
      });
    } catch {
      dbInstance = getFirestore(app);
    }
  }
  return dbInstance;
}

export function getFirebase() {
  const { app, auth } = ensureAppAndAuth();
  const db = ensureFirestore();
  return { app, auth, db };
}

const FIRESTORE_REST_BASE = `https://firestore.googleapis.com/v1/projects/${FB_CFG.projectId}/databases/(default)/documents`;

interface DecodedDoc {
  id: string;
  data: () => Record<string, unknown>;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 6000): Promise<unknown> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Device is offline');
  }
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = {};
    if (authInstance?.currentUser) {
      try {
        const token = await authInstance.currentUser.getIdToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      } catch {
        // Proceed without auth header for public collections
      }
    }
    const res = await fetch(url, { signal: controller.signal, headers });
    if (res.status === 404) {
      return { notFound: true };
    }
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    globalThis.clearTimeout(timer);
  }
}

async function fetchFirestoreCollectionRest(colName: string): Promise<DecodedDoc[]> {
  const docs: DecodedDoc[] = [];
  let pageToken: string | undefined;
  for (let page = 0; page < 5; page += 1) {
    const qp = new URLSearchParams({ pageSize: '100' });
    if (pageToken) qp.set('pageToken', pageToken);
    const payload = (await fetchJsonWithTimeout(
      `${FIRESTORE_REST_BASE}/${encodeURIComponent(colName)}?${qp.toString()}`,
    )) as { documents?: unknown[]; nextPageToken?: string; notFound?: boolean };
    if (payload.notFound) break;
    for (const raw of payload.documents || []) {
      const decoded = decodeFirestoreDocument(raw);
      if (decoded) {
        docs.push({
          id: decoded.id,
          data: () => decoded.data,
        });
      }
    }
    if (!payload.nextPageToken) break;
    pageToken = payload.nextPageToken;
  }
  return docs;
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  storeName: 'ZAVRA',
  tagline: 'International Luxury Fashion House',
  supportEmail: BIZ.email,
  whatsapp: BIZ.wa,
  address: 'Kolkata & Mumbai Atelier, India',
  phones: BIZ.phones,
  codOn: true,
  upiOn: true,
  walletOn: true,
  bankOn: true,
  returnsOn: true,
  featShop: true,
  featWish: true,
  featChat: true,
  featGuest: true,
  featOffers: true,
  featNotif: true,
  autoSmsOnOrder: true,
  freeDeliveryThresholdInr: 999,
  metaPixelId: '',
  metaPixelEnabled: false,
  metaCapiEnabled: false,
  metaDomainVerification: '',
  metaTestEventCode: '',
};

export interface StoreSnapshot {
  products: Product[];
  categories: CategoryGroup[];
  homeSections: HomeSection[];
  heroSlides: HeroSlide[];
  wholesaleProducts: WholesaleProduct[];
  wholesaleBanners: WholesaleBanner[];
  wholesaleSubCats: Record<string, string[]>;
  wholesaleCatImages: Record<string, string>;
  wholesaleCatLinks: Record<string, string>;
  siteConfig: SiteConfig;
  fromFirebase: boolean;
}

export async function loadLiveStore(): Promise<StoreSnapshot> {
  const fallback: StoreSnapshot = {
    products: INITIAL_PRODUCTS,
    categories: INITIAL_CATEGORIES,
    homeSections: DEFAULT_HOME_SECTIONS,
    heroSlides: HERO_SLIDES,
    wholesaleProducts: INITIAL_WHOLESALE_PRODUCTS,
    wholesaleBanners: [],
    wholesaleSubCats: {},
    wholesaleCatImages: {},
    wholesaleCatLinks: {},
    siteConfig: DEFAULT_SITE_CONFIG,
    fromFirebase: false,
  };

  try {
    const [psDocs, ssDocs, stDocs] = await Promise.all([
      fetchFirestoreCollectionRest('products'),
      fetchFirestoreCollectionRest('slides'),
      fetchFirestoreCollectionRest('store'),
    ]);

    const ob = (a: { ord?: number }, b: { ord?: number }) => (a.ord || 0) - (b.ord || 0);

    const bundleDoc = stDocs.find((x) => x.id === 'categoriesBundle')?.data();
    const bundleCategories = Array.isArray(bundleDoc?.categories)
      ? (bundleDoc.categories as CategoryGroup[]).filter((c) => c && c.id && c.n)
      : [];

    const catDocs = stDocs
      .filter((x) => x.id.startsWith('cat_'))
      .map((x) => x.data())
      .sort((a, b) => Number(a.ord || 0) - Number(b.ord || 0));

    // Merge remote categories if present (categoriesBundle preserves full metadata & custom departments)
    let categories = INITIAL_CATEGORIES;
    if (bundleCategories.length > 0) {
      categories = normalizeStoreCategories(bundleCategories);
    } else if (catDocs.length > 0) {
      const grouped = new Map<string, string[]>();
      for (const c of catDocs) {
        const grp = String(c.group || 'women');
        const en = String(c.en || '');
        if (!en) continue;
        if (!grouped.has(grp)) grouped.set(grp, []);
        const arr = grouped.get(grp)!;
        if (!arr.includes(en)) arr.push(en);
      }
      const gn: Record<string, string> = {
        women: 'Women',
        men: 'Men',
        kids: 'Toys',
        kitchen: 'Kitchen Equipment Decoration',
        wholesale: 'Wholesale and Bulk Orders',
      };
      const merged: CategoryGroup[] = [];
      for (const [id, subs] of grouped.entries()) {
        merged.push({ id, n: gn[id] || id, subs });
      }
      if (merged.length > 0) {
        categories = normalizeStoreCategories(merged);
      }
    }

    // Parse remote products
    const remoteProds: Product[] = [];
    for (const d of psDocs) {
      const o = d.data();
      if (o.status === 'pending' || o.status === 'rejected' || o.status === 'Inactive') continue;
      const matchedCat = catDocs.find((x) => x.id === o.cat || x.en === o.cat);
      const grp = String(matchedCat?.group || o.grp || 'women');
      const subName = String(matchedCat?.en || o.cat || 'Sarees');
      const imgsRaw = Array.isArray(o.imgs)
        ? (o.imgs as string[])
        : Array.isArray(o.urls)
          ? (o.urls as string[])
          : o.img
            ? [String(o.img)]
            : [];
      const videosRaw = Array.isArray(o.videos)
        ? (o.videos as string[])
        : o.video
          ? [String(o.video)]
          : [];
      const price = Number(o.price || 0);
      const oldPrice = Number(o.old || 0);

      if (!o.name || !price) continue;
      remoteProds.push({
        id: 'f' + d.id,
        c: grp,
        s: subName,
        n: String(o.name),
        m: oldPrice > price ? oldPrice : price,
        p: price,
        fixedPrice: Boolean(o.fixedPrice),
        gstRate: o.gstRate != null ? Number(o.gstRate) : undefined,
        hsnCode: o.hsnCode ? String(o.hsnCode) : undefined,
        st: o.stock == null ? 10 : Number(o.stock),
        sz: Array.isArray(o.sizes) && o.sizes.length ? (o.sizes as string[]) : ['S', 'M', 'L', 'XL'],
        cl: Array.isArray(o.colors) && o.colors.length ? (o.colors as string[]) : ['Standard'],
        sku: String(o.sku || 'ZV-' + d.id.slice(0, 6).toUpperCase()),
        imgs: imgsRaw.filter(Boolean).map((u) => withBase(String(u))),
        videos: videosRaw.filter(Boolean).map((u) => withBase(String(u))),
        brand: String(o.brand || 'ZAVRA'),
        desc: String(o.desc || ''),
        mat: o.fabric ? String(o.fabric) : undefined,
        occ: o.occ ? String(o.occ) : undefined,
        care: o.care ? String(o.care) : undefined,
        orig: o.madein ? String(o.madein) : 'India',
        status: o.status ? String(o.status) : 'Active',
      });
    }

    // Wholesale docs
    const wsProds: WholesaleProduct[] = stDocs
      .filter((x) => x.id.startsWith('wp_'))
      .map((x) => ({ ...(x.data() as unknown as WholesaleProduct), id: x.id }))
      .filter((p) => p.on !== false)
      .sort((a, b) => (b.ord || 0) - (a.ord || 0));

    const wsBanners: WholesaleBanner[] = stDocs
      .filter((x) => x.id.startsWith('wsl_'))
      .map((x) => {
        const data = x.data() as unknown as WholesaleBanner;
        return {
          ...data,
          id: x.id,
          img: data.img ? withBase(String(data.img)) : '',
        };
      })
      .sort(ob);

    const wscatDoc = stDocs.find((x) => x.id === 'wscat');
    const wholesaleSubCats = wscatDoc ? ((wscatDoc.data().subs || {}) as Record<string, string[]>) : {};

    const wholesaleCatImages: Record<string, string> = {};
    const wholesaleCatLinks: Record<string, string> = {};
    for (const d of stDocs.filter((x) => x.id.startsWith('wc_'))) {
      const data = d.data();
      const cat = String(data.cat || '');
      if (cat && data.img) wholesaleCatImages[cat] = String(data.img);
      if (cat && data.link) wholesaleCatLinks[cat] = String(data.link);
      const found = WHOLESALE_CATEGORIES.find((w) => w.id === cat);
      if (found && data.name) found.displayName = String(data.name);
    }

    // Remote home catalogue
    let homeSections = DEFAULT_HOME_SECTIONS;
    const hcDoc = stDocs.find((x) => x.id === 'homeCatalogue');
    if (hcDoc && Number(hcDoc.data().v || 0) >= 2 && Array.isArray(hcDoc.data().sections)) {
      const remoteSecs = hcDoc.data().sections as HomeSection[];
      if (remoteSecs.length > 0) {
        // Fill missing images from our local curated assets so no broken paths appear
        const localByTile = new Map<string, string>();
        for (const s of DEFAULT_HOME_SECTIONS) {
          for (const t of s.tiles) {
            localByTile.set(t.n.toLowerCase(), t.img);
            t.sub?.forEach((sub) => localByTile.set(sub.n.toLowerCase(), sub.img));
          }
        }
        homeSections = remoteSecs.map((sec) => ({
          ...sec,
          tiles: (sec.tiles || []).map((t) => ({
            ...t,
            img:
              t.img && !t.img.startsWith('assets/')
                ? withBase(t.img)
                : localByTile.get(t.n.toLowerCase()) || withBase(t.img || ''),
            sub: t.sub?.map((stTile) => ({
              ...stTile,
              img:
                stTile.img && !stTile.img.startsWith('assets/')
                  ? withBase(stTile.img)
                  : localByTile.get(stTile.n.toLowerCase()) || withBase(stTile.img || ''),
            })),
          })),
        }));
      }
    }

    // Remote hero slides if configured (preserve full 10-banner curated lineup unless 10+ remote slides exist)
    const remoteHeroes: HeroSlide[] = ssDocs
      .map((x) => ({ docId: x.id, ...x.data() }))
      .filter(
        (s: Record<string, unknown>) =>
          s.grp === 'hero' && s.img && !String(s.img).startsWith('assets/'),
      )
      .map((s: Record<string, unknown>) => ({
        id: String(s.docId || ''),
        title: String(s.title || 'ZAVRA Atelier'),
        sub: String(s.sub || 'INTERNATIONAL LUXURY EDIT'),
        cta: s.cta ? String(s.cta) : 'Buy Now',
        link: String(s.link || '#c-women'),
        img: withBase(String(s.img)),
      }));

    const mergedHeroes =
      remoteHeroes.length >= HERO_SLIDES.length
        ? remoteHeroes
        : [
            ...HERO_SLIDES,
            ...remoteHeroes.filter(
              (rh) => !HERO_SLIDES.some((h) => h.img === rh.img || h.title === rh.title),
            ),
          ];

    const siteDoc = stDocs.find((x) => x.id === 'site')?.data();
    const siteConfig: SiteConfig = siteDoc
      ? {
          storeName: String(siteDoc.storeName || DEFAULT_SITE_CONFIG.storeName),
          tagline: String(siteDoc.tagline || DEFAULT_SITE_CONFIG.tagline),
          supportEmail: String(siteDoc.supportEmail || DEFAULT_SITE_CONFIG.supportEmail),
          whatsapp: String(siteDoc.whatsapp || DEFAULT_SITE_CONFIG.whatsapp),
          address: String(siteDoc.address || DEFAULT_SITE_CONFIG.address),
          phones: Array.isArray(siteDoc.phones)
            ? (siteDoc.phones as string[])
            : DEFAULT_SITE_CONFIG.phones,
          codOn: siteDoc.codOn !== false,
          upiOn: siteDoc.upiOn !== false,
          walletOn: siteDoc.walletOn !== false,
          bankOn: siteDoc.bankOn !== false,
          returnsOn: siteDoc.returnsOn !== false,
          featShop: siteDoc.featShop !== false,
          featWish: siteDoc.featWish !== false,
          featChat: siteDoc.featChat !== false,
          featGuest: siteDoc.featGuest !== false,
          featOffers: siteDoc.featOffers !== false,
          featNotif: siteDoc.featNotif !== false,
          gstin: siteDoc.gstin ? String(siteDoc.gstin) : undefined,
          legalBusinessName: siteDoc.legalBusinessName ? String(siteDoc.legalBusinessName) : undefined,
          announcementText: siteDoc.announcementText ? String(siteDoc.announcementText) : undefined,
          announcementLink: siteDoc.announcementLink ? String(siteDoc.announcementLink) : undefined,
          instagramUrl: siteDoc.instagramUrl ? String(siteDoc.instagramUrl) : undefined,
          facebookUrl: siteDoc.facebookUrl ? String(siteDoc.facebookUrl) : undefined,
          youtubeUrl: siteDoc.youtubeUrl ? String(siteDoc.youtubeUrl) : undefined,
          twitterUrl: siteDoc.twitterUrl ? String(siteDoc.twitterUrl) : undefined,
          linkedinUrl: siteDoc.linkedinUrl ? String(siteDoc.linkedinUrl) : undefined,
          googleMapsUrl: siteDoc.googleMapsUrl ? String(siteDoc.googleMapsUrl) : undefined,
          metaTitle: siteDoc.metaTitle ? String(siteDoc.metaTitle) : undefined,
          metaDescription: siteDoc.metaDescription ? String(siteDoc.metaDescription) : undefined,
          metaKeywords: siteDoc.metaKeywords ? String(siteDoc.metaKeywords) : undefined,
          maintenanceMode: Boolean(siteDoc.maintenanceMode),
          freeDeliveryThresholdInr:
            siteDoc.freeDeliveryThresholdInr != null
              ? Number(siteDoc.freeDeliveryThresholdInr)
              : undefined,
          logoUrl: siteDoc.logoUrl ? String(siteDoc.logoUrl) : undefined,
          metaPixelId: siteDoc.metaPixelId ? String(siteDoc.metaPixelId) : '',
          metaPixelEnabled: Boolean(siteDoc.metaPixelEnabled),
          metaCapiEnabled: Boolean(siteDoc.metaCapiEnabled),
          metaDomainVerification: siteDoc.metaDomainVerification
            ? String(siteDoc.metaDomainVerification)
            : '',
          metaTestEventCode: siteDoc.metaTestEventCode ? String(siteDoc.metaTestEventCode) : '',
        }
      : DEFAULT_SITE_CONFIG;

    return {
      products: remoteProds.length > 0 ? [...remoteProds, ...INITIAL_PRODUCTS] : INITIAL_PRODUCTS,
      categories,
      homeSections,
      heroSlides: mergedHeroes,
      wholesaleProducts: wsProds.length > 0 ? [...wsProds, ...INITIAL_WHOLESALE_PRODUCTS] : INITIAL_WHOLESALE_PRODUCTS,
      wholesaleBanners: wsBanners,
      wholesaleSubCats,
      wholesaleCatImages,
      wholesaleCatLinks,
      siteConfig,
      fromFirebase: true,
    };
  } catch {
    return fallback;
  }
}

export async function loadCatalogueItemDoc(slugName: string): Promise<CatalogueItemDoc | null> {
  try {
    const payload = (await fetchJsonWithTimeout(
      `${FIRESTORE_REST_BASE}/store/${encodeURIComponent('cit_' + slugName)}`,
    )) as { notFound?: boolean; name?: string; fields?: Record<string, unknown> };
    if (payload.notFound) return null;
    const decoded = decodeFirestoreDocument(payload);
    return decoded ? (decoded.data as unknown as CatalogueItemDoc) : null;
  } catch {
    return null;
  }
}

export const LIVE_ORDERS_STORAGE_KEY = 'zv_live_orders_v1';
export const MY_ORDER_IDS_STORAGE_KEY = 'zv_my_order_ids_v1';
export const ORDERS_UPDATED_EVENT = 'zavra-orders-updated';

function dispatchOrdersUpdatedEvent(): void {
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(ORDERS_UPDATED_EVENT));
    }
  } catch {
    // Ignore non-browser environments
  }
}

export function readSavedCustomerOrderIds(): string[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(MY_ORDER_IDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function rememberCustomerOrderId(orderId: string): void {
  try {
    if (typeof localStorage === 'undefined' || !orderId) return;
    const prev = readSavedCustomerOrderIds().filter((id) => id !== orderId);
    localStorage.setItem(MY_ORDER_IDS_STORAGE_KEY, JSON.stringify([orderId, ...prev].slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

export function readLocalLiveOrders(): OrderRecord[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(LIVE_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OrderRecord[]) : [];
  } catch {
    return [];
  }
}

export function writeLocalLiveOrders(orders: OrderRecord[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(LIVE_ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage quota errors
  }
}

function upsertLocalLiveOrder(order: OrderRecord): void {
  const existing = readLocalLiveOrders().filter((o) => o.id !== order.id);
  writeLocalLiveOrders([order, ...existing]);
  dispatchOrdersUpdatedEvent();
}

export async function submitOrderToFirebase(order: OrderRecord): Promise<void> {
  rememberCustomerOrderId(order.id);
  upsertLocalLiveOrder(order);
  const { db } = getFirebase();
  await setDoc(doc(db, 'orders', order.id), order);
}

export async function adminLoadAllOrders(): Promise<OrderRecord[]> {
  const merged = new Map<string, OrderRecord>();
  for (const localOrd of readLocalLiveOrders()) {
    if (localOrd && localOrd.id) merged.set(localOrd.id, localOrd);
  }
  try {
    const { db } = getFirebase();
    const snap = await getDocs(collection(db, 'orders'));
    for (const d of snap.docs) {
      const ord = { ...(d.data() as OrderRecord), id: d.id };
      merged.set(ord.id, ord);
    }
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code !== 'permission-denied' && authInstance?.currentUser) {
      try {
        const restDocs = await fetchFirestoreCollectionRest('orders');
        for (const d of restDocs) {
          const ord = { ...(d.data() as unknown as OrderRecord), id: d.id };
          merged.set(ord.id, ord);
        }
      } catch {
        // Offline or restricted permissions; return local live orders only
      }
    }
  }
  return Array.from(merged.values()).sort((a, b) => (b.ts || 0) - (a.ts || 0));
}

export async function fetchOrderByIdLive(orderId: string): Promise<OrderRecord | null> {
  const cleanId = String(orderId || '').trim().replace(/^#/, '');
  if (!cleanId) return null;
  const localMatch = readLocalLiveOrders().find((o) => o.id.toUpperCase() === cleanId.toUpperCase()) || null;
  try {
    const { db } = getFirebase();
    const snap = await getDoc(doc(db, 'orders', cleanId));
    if (snap.exists()) {
      const remoteOrd = { ...(snap.data() as OrderRecord), id: snap.id };
      upsertLocalLiveOrder(remoteOrd);
      return remoteOrd;
    }
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code !== 'permission-denied' && authInstance?.currentUser) {
      try {
        const payload = (await fetchJsonWithTimeout(
          `${FIRESTORE_REST_BASE}/orders/${encodeURIComponent(cleanId)}`,
        )) as unknown;
        const decoded = decodeFirestoreDocument(payload);
        if (decoded) {
          const remoteOrd = { ...(decoded.data as unknown as OrderRecord), id: decoded.id };
          upsertLocalLiveOrder(remoteOrd);
          return remoteOrd;
        }
      } catch {
        // Fall back to local cache
      }
    }
  }
  return localMatch;
}

export async function loadCustomerOrders(savedIds?: string[]): Promise<OrderRecord[]> {
  const merged = new Map<string, OrderRecord>();
  for (const localOrd of readLocalLiveOrders()) {
    if (localOrd && localOrd.id) merged.set(localOrd.id, localOrd);
  }
  if (authInstance?.currentUser) {
    try {
      const allRemote = await adminLoadAllOrders();
      for (const ord of allRemote) {
        merged.set(ord.id, ord);
      }
    } catch {
      // Fallback to targeted IDs below
    }
    const targetIds = Array.from(new Set([...(savedIds || []), ...readSavedCustomerOrderIds()])).slice(0, 20);
    if (targetIds.length > 0) {
      await Promise.allSettled(
        targetIds.map(async (id) => {
          if (merged.has(id)) return;
          const ord = await fetchOrderByIdLive(id);
          if (ord) merged.set(ord.id, ord);
        }),
      );
    }
  }
  return Array.from(merged.values()).sort((a, b) => (b.ts || 0) - (a.ts || 0));
}

export function subscribeOrderLive(
  orderId: string,
  onUpdate: (order: OrderRecord | null) => void,
): () => void {
  const cleanId = String(orderId || '').trim().replace(/^#/, '');
  if (!cleanId) return () => {};

  const emitFromLocal = () => {
    const found =
      readLocalLiveOrders().find((o) => o.id.toUpperCase() === cleanId.toUpperCase()) || null;
    if (found) onUpdate(found);
  };

  emitFromLocal();

  const onStorage = (e: StorageEvent) => {
    if (e.key === LIVE_ORDERS_STORAGE_KEY || e.key === null) emitFromLocal();
  };
  const onCustom = () => emitFromLocal();

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
    window.addEventListener(ORDERS_UPDATED_EVENT, onCustom);
  }

  let unsubFirestore: (() => void) | null = null;
  try {
    const { db } = getFirebase();
    unsubFirestore = onSnapshot(
      doc(db, 'orders', cleanId),
      (snap) => {
        if (snap.exists()) {
          const remoteOrd = { ...(snap.data() as OrderRecord), id: snap.id };
          const existing = readLocalLiveOrders().filter((o) => o.id !== remoteOrd.id);
          writeLocalLiveOrders([remoteOrd, ...existing]);
          onUpdate(remoteOrd);
        }
      },
      () => {
        // Permission or offline; local listeners remain active
      },
    );
  } catch {
    // Ignore Firebase snapshot failure when offline
  }

  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(ORDERS_UPDATED_EVENT, onCustom);
    }
    if (unsubFirestore) unsubFirestore();
  };
}

export function subscribeOrdersFeedLive(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === LIVE_ORDERS_STORAGE_KEY || e.key === null) onChange();
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
    window.addEventListener(ORDERS_UPDATED_EVENT, onChange);
  }
  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(ORDERS_UPDATED_EVENT, onChange);
    }
  };
}

export function subscribeAdminOrdersLive(
  onOrders: (orders: OrderRecord[]) => void,
): () => void {
  let remoteOrders: Map<string, OrderRecord> = new Map();

  const emitMerged = () => {
    const merged = new Map<string, OrderRecord>();
    for (const localOrd of readLocalLiveOrders()) {
      if (localOrd && localOrd.id) merged.set(localOrd.id, localOrd);
    }
    for (const [id, remoteOrd] of remoteOrders.entries()) {
      merged.set(id, remoteOrd);
    }
    onOrders(Array.from(merged.values()).sort((a, b) => (b.ts || 0) - (a.ts || 0)));
  };

  emitMerged();
  void adminLoadAllOrders().then((initial) => {
    for (const ord of initial) {
      if (ord && ord.id) remoteOrders.set(ord.id, ord);
    }
    emitMerged();
  });

  const onStorage = (e: StorageEvent) => {
    if (e.key === LIVE_ORDERS_STORAGE_KEY || e.key === null) {
      emitMerged();
    }
  };
  const onCustom = () => {
    emitMerged();
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
    window.addEventListener(ORDERS_UPDATED_EVENT, onCustom);
  }

  let unsubFirestore: (() => void) | null = null;
  try {
    const { db } = getFirebase();
    unsubFirestore = onSnapshot(
      collection(db, 'orders'),
      (snap) => {
        const nextRemote = new Map<string, OrderRecord>();
        for (const d of snap.docs) {
          const ord = { ...(d.data() as OrderRecord), id: d.id };
          nextRemote.set(ord.id, ord);
        }
        remoteOrders = nextRemote;
        emitMerged();
      },
      () => {
        // Fallback smoothly to local live orders + REST loader
      },
    );
  } catch {
    // Ignore offline snapshot initialization failures
  }

  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(ORDERS_UPDATED_EVENT, onCustom);
    }
    if (unsubFirestore) unsubFirestore();
  };
}

export async function customerUpdateOrderRecord(
  orderId: string,
  patch: Partial<OrderRecord>,
): Promise<void> {
  const updatedLocal = readLocalLiveOrders().map((o) =>
    o.id === orderId ? { ...o, ...patch } : o,
  );
  writeLocalLiveOrders(updatedLocal);
  dispatchOrdersUpdatedEvent();
  try {
    const { db } = getFirebase();
    await updateDoc(doc(db, 'orders', orderId), patch as Record<string, unknown>);
  } catch {
    // Updated locally; remote Firestore update may fail offline or due to guest security rules
  }
}

export async function adminUpdateOrderStatus(orderId: string, status: string): Promise<void> {
  const updatedLocal = readLocalLiveOrders().map((o) =>
    o.id === orderId ? { ...o, status } : o,
  );
  writeLocalLiveOrders(updatedLocal);
  dispatchOrdersUpdatedEvent();
  const { db } = getFirebase();
  await updateDoc(doc(db, 'orders', orderId), { status });
}

export async function adminUpdateOrderRecord(
  orderId: string,
  patch: Partial<OrderRecord>,
): Promise<void> {
  const updatedLocal = readLocalLiveOrders().map((o) =>
    o.id === orderId ? { ...o, ...patch } : o,
  );
  writeLocalLiveOrders(updatedLocal);
  dispatchOrdersUpdatedEvent();
  const { db } = getFirebase();
  await updateDoc(doc(db, 'orders', orderId), patch as Record<string, unknown>);
}

export async function adminDeleteOrder(orderId: string): Promise<void> {
  const remaining = readLocalLiveOrders().filter((o) => o.id !== orderId);
  writeLocalLiveOrders(remaining);
  dispatchOrdersUpdatedEvent();
  const { db } = getFirebase();
  await deleteDoc(doc(db, 'orders', orderId));
}

export async function adminSaveProduct(prod: {
  id?: string;
  name: string;
  cat: string;
  grp: string;
  price: number;
  old: number;
  stock: number;
  desc: string;
  img: string;
  imgs?: string[];
  videos?: string[];
  fixedPrice?: boolean;
  gstRate?: number;
  hsnCode?: string;
  sku?: string;
  sizes?: string[];
  colors?: string[];
  fabric?: string;
  occ?: string;
  care?: string;
  madein?: string;
  brand?: string;
  status?: string;
}): Promise<string> {
  const { db } = getFirebase();
  const gallery = (
    prod.imgs && prod.imgs.length > 0 ? prod.imgs : prod.img ? [prod.img] : []
  ).filter(Boolean);
  const videos = (prod.videos || []).filter(Boolean);
  const payload = {
    name: prod.name,
    cat: prod.cat,
    grp: prod.grp,
    price: prod.price,
    old: prod.old,
    stock: prod.stock,
    desc: prod.desc,
    img: gallery[0] || prod.img || '',
    imgs: gallery,
    videos,
    fixedPrice: Boolean(prod.fixedPrice),
    gstRate: prod.gstRate ?? 5,
    hsnCode: prod.hsnCode || '6204',
    sku: prod.sku || `ZV-${Date.now().toString().slice(-6)}`,
    sizes: prod.sizes && prod.sizes.length ? prod.sizes : ['S', 'M', 'L', 'XL'],
    colors: prod.colors && prod.colors.length ? prod.colors : ['Standard'],
    fabric: prod.fabric || '',
    occ: prod.occ || '',
    care: prod.care || '',
    madein: prod.madein || 'India',
    brand: prod.brand || 'ZAVRA',
    status: prod.status || 'Active',
    ord: Date.now(),
  };
  if (prod.id && prod.id.startsWith('f')) {
    const cleanId = prod.id.replace(/^f/, '');
    await setDoc(doc(db, 'products', cleanId), payload, { merge: true });
    return cleanId;
  }
  const ref = await addDoc(collection(db, 'products'), payload);
  return ref.id;
}

export async function adminDeleteProduct(id: string): Promise<void> {
  const { db } = getFirebase();
  await deleteDoc(doc(db, 'products', id.replace(/^f/, '')));
}

export async function adminSaveHomeCatalogue(sections: HomeSection[]): Promise<void> {
  const { db } = getFirebase();
  await setDoc(doc(db, 'store', 'homeCatalogue'), { sections, v: 2 });
}

export async function adminSaveWholesaleProduct(prod: WholesaleProduct): Promise<void> {
  const { db } = getFirebase();
  await setDoc(doc(db, 'store', prod.id), prod);
}

export async function adminDeleteWholesaleProduct(id: string): Promise<void> {
  const { db } = getFirebase();
  await deleteDoc(doc(db, 'store', id));
}

export async function adminSaveHeroSlide(
  slide: HeroSlide & { ord?: number },
): Promise<string> {
  const { db } = getFirebase();
  const payload = {
    grp: 'hero',
    title: slide.title,
    sub: slide.sub,
    cta: slide.cta || 'Buy Now',
    link: slide.link || '#c-women',
    img: slide.img || '',
    ord: slide.ord ?? Date.now(),
  };
  if (slide.id) {
    await setDoc(doc(db, 'slides', slide.id), payload, { merge: true });
    return slide.id;
  }
  const ref = await addDoc(collection(db, 'slides'), payload);
  return ref.id;
}

export async function adminDeleteHeroSlide(id: string): Promise<void> {
  const { db } = getFirebase();
  await deleteDoc(doc(db, 'slides', id));
}

export async function adminSaveWholesaleBanner(banner: WholesaleBanner): Promise<void> {
  const { db } = getFirebase();
  await setDoc(doc(db, 'store', banner.id), {
    ...banner,
    ord: banner.ord ?? banner.slot,
  });
}

export async function adminDeleteWholesaleBanner(id: string): Promise<void> {
  const { db } = getFirebase();
  await deleteDoc(doc(db, 'store', id));
}

export async function adminSaveCategoryDoc(
  docId: string,
  payload: { group: string; en: string; ord: number },
): Promise<void> {
  const { db } = getFirebase();
  await setDoc(doc(db, 'store', docId), payload);
}

export async function adminDeleteCategoryDoc(docId: string): Promise<void> {
  const { db } = getFirebase();
  await deleteDoc(doc(db, 'store', docId));
}

export async function adminSaveWholesaleCatOverride(
  catId: string,
  payload: { cat: string; name?: string; img?: string; link?: string },
): Promise<void> {
  const { db } = getFirebase();
  await setDoc(doc(db, 'store', `wc_${catId}`), payload, { merge: true });
}

export async function adminSaveSiteConfig(config: SiteConfig): Promise<void> {
  const { db } = getFirebase();
  await setDoc(doc(db, 'store', 'site'), config, { merge: true });
}

export async function adminSaveCategoriesBundle(categories: CategoryGroup[]): Promise<void> {
  const { db } = getFirebase();
  await setDoc(doc(db, 'store', 'categoriesBundle'), { categories, updatedAt: Date.now() });
}

export async function adminSaveAdminExt(payload: Record<string, unknown>): Promise<void> {
  const { db } = getFirebase();
  await setDoc(doc(db, 'store', 'adminExt'), { ...payload, updatedAt: Date.now() }, { merge: true });
}

export function readLocalAdminVault(): AdminSecurityVault | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(ADMIN_VAULT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminSecurityVault>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      pinSalt: String(parsed.pinSalt || ''),
      pinHash: String(parsed.pinHash || ''),
      allowedEmails: Array.isArray(parsed.allowedEmails)
        ? normalizeEmailList(parsed.allowedEmails)
        : [],
      updatedAt: Number(parsed.updatedAt || 0),
      updatedBy: parsed.updatedBy ? String(parsed.updatedBy) : undefined,
    };
  } catch {
    return null;
  }
}

export function writeLocalAdminVault(vault: AdminSecurityVault): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(ADMIN_VAULT_STORAGE_KEY, JSON.stringify(vault));
  } catch {
    // Ignore storage quota errors
  }
}

export async function saveAdminSecurityVault(vault: AdminSecurityVault): Promise<void> {
  writeLocalAdminVault(vault);
  try {
    const { db, auth } = getFirebase();
    if (auth.currentUser) {
      await setDoc(doc(db, 'store', 'adminSecurity'), vault, { merge: true });
    }
  } catch {
    // Keep local vault active if cloud write is restricted
  }
}

export async function loadAdminSecurityVault(): Promise<AdminSecurityVault | null> {
  const localVault = readLocalAdminVault();
  try {
    const { db, auth } = getFirebase();
    if (!auth.currentUser) {
      return localVault;
    }
    const snap = await getDoc(doc(db, 'store', 'adminSecurity'));
    if (!snap.exists()) return localVault;
    const d = snap.data() as Record<string, unknown>;
    const cloudVault: AdminSecurityVault = {
      pinSalt: String(d.pinSalt || localVault?.pinSalt || ''),
      pinHash: String(d.pinHash || localVault?.pinHash || ''),
      allowedEmails: Array.isArray(d.allowedEmails)
        ? normalizeEmailList(d.allowedEmails as string[])
        : localVault?.allowedEmails || [],
      updatedAt: Number(d.updatedAt || localVault?.updatedAt || 0),
      updatedBy: d.updatedBy ? String(d.updatedBy) : localVault?.updatedBy,
    };
    if (cloudVault.pinHash || cloudVault.allowedEmails.length > 0) {
      writeLocalAdminVault(cloudVault);
    }
    return cloudVault;
  } catch {
    return localVault;
  }
}

export interface CustomerLocalProfile {
  name: string;
  countryCode: string;
  phone: string;
  email: string;
  via: 'phone' | 'whatsapp' | 'email' | 'google';
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  isInternational?: boolean;
  saveAddressForFuture?: boolean;
}

const CUSTOMER_PROFILE_KEY = 'zv_customer_profile_v1';

export function saveCustomerLocalProfile(profile: CustomerLocalProfile): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CUSTOMER_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

export function readCustomerLocalProfile(): CustomerLocalProfile | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(CUSTOMER_PROFILE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CustomerLocalProfile;
  } catch {
    return null;
  }
}

export function clearCustomerLocalProfile(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(CUSTOMER_PROFILE_KEY);
  } catch {
    // Ignore
  }
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  try {
    const { auth } = ensureAppAndAuth();
    getRedirectResult(auth).catch(() => {
      // Ignore non-fatal redirect errors on initial load
    });
    return onAuthStateChanged(auth, cb);
  } catch {
    return () => {};
  }
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const { auth } = ensureAppAndAuth();
  const res = await signInWithEmailAndPassword(auth, email, password);
  return res.user;
}

export async function registerWithEmail(
  name: string,
  email: string,
  password: string,
): Promise<User> {
  const { auth } = ensureAppAndAuth();
  const res = await createUserWithEmailAndPassword(auth, email, password);
  if (name) {
    await updateProfile(res.user, { displayName: name });
  }
  return res.user;
}

export async function loginWithGoogle(): Promise<User> {
  const { auth } = ensureAppAndAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const res = await signInWithPopup(auth, provider);
    return res.user;
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, provider);
    }
    throw err;
  }
}

export async function logoutUser(): Promise<void> {
  clearCustomerLocalProfile();
  const { auth } = ensureAppAndAuth();
  await signOut(auth);
}


