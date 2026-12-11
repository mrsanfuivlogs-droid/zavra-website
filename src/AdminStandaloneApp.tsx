import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import type {
  AdminSectionTab,
  CategoryGroup,
  HeroSlide,
  HomeSection,
  Product,
  SiteConfig,
  WholesaleBanner,
  WholesaleProduct,
} from './types/zavra';
import {
  DEFAULT_HOME_SECTIONS,
  HERO_SLIDES,
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_WHOLESALE_PRODUCTS,
} from './data/zavraCatalog';
import {
  DEFAULT_SITE_CONFIG,
  loadLiveStore,
  subscribeAuth,
} from './services/firebaseService';
import { mergeLocalCatalogOverrides, normalizeStoreCategories } from './utils/zavraLogic';
import { AdminPage } from './components/AdminPage';

const ADMIN_CATALOG_CACHE_KEY = 'zv_admin_catalog_overrides_v1';

const VALID_ADMIN_TABS: AdminSectionTab[] = [
  'overview',
  'retail',
  'women-section',
  'men-section',
  'kids-section',
  'kitchen-section',
  'inventory',
  'wholesale',
  'catalogue',
  'orders',
  'customers',
  'sales',
  'logistics',
  'banners',
  'gst',
  'ads',
  'integrations',
  'returns',
  'support',
  'notifications',
  'profile',
  'settings',
];

function readCatalogCache<T>(field: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(ADMIN_CATALOG_CACHE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return (parsed[field] as T) ?? fallback;
  } catch {
    return fallback;
  }
}

export default function AdminStandaloneApp() {
  const [user, setUser] = useState<User | null>(null);
  const [fromFirebase, setFromFirebase] = useState(false);
  const [products, setProducts] = useState<Product[]>(() =>
    readCatalogCache('products', INITIAL_PRODUCTS),
  );
  const [categories, setCategories] = useState<CategoryGroup[]>(() =>
    normalizeStoreCategories(readCatalogCache('categories', INITIAL_CATEGORIES)),
  );
  const [homeSections, setHomeSections] = useState<HomeSection[]>(() =>
    readCatalogCache('homeSections', DEFAULT_HOME_SECTIONS),
  );
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>(() =>
    readCatalogCache('heroSlides', HERO_SLIDES),
  );
  const [wholesaleProducts, setWholesaleProducts] = useState<WholesaleProduct[]>(() =>
    readCatalogCache('wholesaleProducts', INITIAL_WHOLESALE_PRODUCTS),
  );
  const [wholesaleBanners, setWholesaleBanners] = useState<WholesaleBanner[]>(() =>
    readCatalogCache('wholesaleBanners', []),
  );
  const [wholesaleCatImages, setWholesaleCatImages] = useState<Record<string, string>>(() =>
    readCatalogCache('wholesaleCatImages', {}),
  );
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() =>
    readCatalogCache('siteConfig', DEFAULT_SITE_CONFIG),
  );
  const [toast, setToast] = useState<string | null>(null);

  const initialTab = (window.location.hash.replace(/^#(?:admin-?)?/, '') ||
    'overview') as AdminSectionTab;

  const refreshStore = async () => {
    const snap = await loadLiveStore();
    if (snap.fromFirebase) {
      setProducts((prev) => mergeLocalCatalogOverrides(snap.products, prev, 'local-'));
      setCategories(normalizeStoreCategories(snap.categories));
      setHomeSections(snap.homeSections);
      setHeroSlides(snap.heroSlides);
      setWholesaleProducts((prev) => mergeLocalCatalogOverrides(snap.wholesaleProducts, prev, 'wp_'));
      setWholesaleBanners(snap.wholesaleBanners);
      setWholesaleCatImages(snap.wholesaleCatImages);
      setSiteConfig(snap.siteConfig);
    }
    setFromFirebase(snap.fromFirebase);
  };

  useEffect(() => {
    let active = true;
    loadLiveStore().then((snap) => {
      if (!active) return;
      if (snap.fromFirebase) {
        setProducts((prev) => mergeLocalCatalogOverrides(snap.products, prev, 'local-'));
        setCategories((prev) =>
          normalizeStoreCategories(prev.length > INITIAL_CATEGORIES.length ? prev : snap.categories),
        );
        setHomeSections(snap.homeSections);
        setHeroSlides(snap.heroSlides);
        setWholesaleProducts((prev) => mergeLocalCatalogOverrides(snap.wholesaleProducts, prev, 'wp_'));
        setWholesaleBanners(snap.wholesaleBanners);
        setWholesaleCatImages(snap.wholesaleCatImages);
        setSiteConfig(snap.siteConfig);
      }
      setFromFirebase(snap.fromFirebase);
    });
    const unsub = subscribeAuth((u) => setUser(u));
    return () => {
      active = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        ADMIN_CATALOG_CACHE_KEY,
        JSON.stringify({
          products,
          categories,
          homeSections,
          heroSlides,
          wholesaleProducts,
          wholesaleBanners,
          wholesaleCatImages,
          siteConfig,
        }),
      );
    } catch {
      // Ignore quota errors
    }
  }, [
    products,
    categories,
    homeSections,
    heroSlides,
    wholesaleProducts,
    wholesaleBanners,
    wholesaleCatImages,
    siteConfig,
  ]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleNavigateOut = (nextHash: string) => {
    const clean = nextHash.replace(/^#/, '');
    if (clean === 'admin' || clean.startsWith('admin-')) return;
    window.location.href = clean ? `./#${clean}` : './';
  };

  return (
    <>
      <AdminPage
        initialTab={VALID_ADMIN_TABS.includes(initialTab) ? initialTab : 'overview'}
        user={user}
        fromFirebase={fromFirebase}
        currency="INR"
        products={products}
        categories={categories}
        homeSections={homeSections}
        heroSlides={heroSlides}
        wholesaleProducts={wholesaleProducts}
        wholesaleBanners={wholesaleBanners}
        wholesaleCatImages={wholesaleCatImages}
        siteConfig={siteConfig}
        onUpdateProducts={setProducts}
        onUpdateCategories={setCategories}
        onUpdateHomeSections={setHomeSections}
        onUpdateHeroSlides={setHeroSlides}
        onUpdateWholesaleProducts={setWholesaleProducts}
        onUpdateWholesaleBanners={setWholesaleBanners}
        onUpdateWholesaleCatImages={setWholesaleCatImages}
        onUpdateSiteConfig={setSiteConfig}
        onRefreshStore={refreshStore}
        onNavigate={handleNavigateOut}
        onToast={(msg) => setToast(msg)}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#2E0A68] text-white border border-[#A78BFA] px-5 py-3 rounded-xl text-xs font-semibold tracking-wide shadow-xl"
        >
          {toast}
        </div>
      )}
    </>
  );
}
