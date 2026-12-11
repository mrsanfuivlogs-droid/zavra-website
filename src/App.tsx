/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Home, MessageCircle, Search, User as UserIcon } from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AdminSectionTab,
  CartEntry,
  CategoryGroup,
  CurrencyCode,
  HeroSlide,
  HomeSection,
  Product,
  SiteConfig,
  WholesaleBanner,
  WholesaleProduct,
} from './types/zavra';
import {
  BIZ,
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
import {
  buildWhatsAppUrl,
  isAdminRouteMatch,
  mergeLocalCatalogOverrides,
  normalizeStoreCategories,
  withBase,
} from './utils/zavraLogic';
import { Header } from './components/Header';
import { HomePage } from './components/HomePage';
import { CatalogViews } from './components/CatalogViews';
import { ProductDetailPage } from './components/ProductDetailPage';
import { WholesalePage } from './components/WholesalePage';
import { AdminPage } from './components/AdminPage';
import {
  AccountModal,
  CartView,
  CheckoutView,
  InfoPolicyView,
} from './components/CartCheckoutViews';
import { CustomerOrdersView } from './components/CustomerOrdersView';
import { Footer } from './components/Footer';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import {
  COOKIE_CONSENT_EVENT,
  captureUtmFromUrl,
  getTrackingConsent,
  initMetaPixel,
  parseProductDeepLinkFromSearch,
  saveUtmAttribution,
  syncDomainVerificationMetaTag,
  trackMetaConversionEvent,
} from './utils/metaTracking';

const STORAGE_KEYS = {
  cart: 'zv_cart_v2',
  wishlist: 'zv_wl_v2',
  wholesaleCart: 'zv_wc_v2',
  currency: 'zv_cur_v2',
};

function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorageJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode write errors
  }
}

export default function App() {
  const [hash, setHash] = useState<string>(() =>
    window.location.hash.replace(/^#/, ''),
  );
  const [currency, setCurrency] = useState<CurrencyCode>(() =>
    readStorageJson<CurrencyCode>(STORAGE_KEYS.currency, 'INR'),
  );
  const [searchQuery, setSearchQuery] = useState('');

  // Store catalog state (initialized with demo products across Ladies, Men's, Baby & Kids, Kitchen & Home Decor)
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState<CategoryGroup[]>(INITIAL_CATEGORIES);
  const [homeSections, setHomeSections] = useState<HomeSection[]>(DEFAULT_HOME_SECTIONS);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>(HERO_SLIDES);
  const [wholesaleProducts, setWholesaleProducts] = useState<WholesaleProduct[]>(INITIAL_WHOLESALE_PRODUCTS);
  const [wholesaleBanners, setWholesaleBanners] = useState<WholesaleBanner[]>([]);
  const [wholesaleSubCats, setWholesaleSubCats] = useState<Record<string, string[]>>({});
  const [wholesaleCatImages, setWholesaleCatImages] = useState<Record<string, string>>({});
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [fromFirebase, setFromFirebase] = useState(false);

  // User cart, wishlist & wholesale cart
  const [cart, setCart] = useState<CartEntry[]>(() =>
    readStorageJson<CartEntry[]>(STORAGE_KEYS.cart, []),
  );
  const [wishlist, setWishlist] = useState<string[]>(() =>
    readStorageJson<string[]>(STORAGE_KEYS.wishlist, []),
  );
  const [wholesaleCart, setWholesaleCart] = useState<Record<string, number>>(() =>
    readStorageJson<Record<string, number>>(STORAGE_KEYS.wholesaleCart, {}),
  );

  // Auth & UI modals
  const [user, setUser] = useState<User | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Listen to browser hash navigation & capture initial ?product= / UTM query links
  useEffect(() => {
    const utm = captureUtmFromUrl(window.location.search, `${window.location.pathname}${window.location.hash}`);
    if (utm) saveUtmAttribution(utm);

    const deepProductId = parseProductDeepLinkFromSearch(window.location.search);
    if (deepProductId && !window.location.hash) {
      const nextHash = `p-${deepProductId}`;
      window.location.hash = nextHash;
      setHash(nextHash);
    }

    const onHashChange = () => {
      setHash(window.location.hash.replace(/^#/, ''));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Hydrate server-side Meta public config fallback (never contains tokens)
  useEffect(() => {
    let active = true;
    fetch('/api/meta/public-config')
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg: {
        pixelId?: string;
        pixelEnabled?: boolean;
        capiEnabled?: boolean;
        domainVerification?: string;
      } | null) => {
        if (!active || !cfg) return;
        setSiteConfig((prev) => ({
          ...prev,
          metaPixelId: prev.metaPixelId || cfg.pixelId || '',
          metaPixelEnabled: prev.metaPixelEnabled || Boolean(cfg.pixelEnabled),
          metaCapiEnabled: prev.metaCapiEnabled ?? Boolean(cfg.capiEnabled),
          metaDomainVerification: prev.metaDomainVerification || cfg.domainVerification || '',
        }));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const readAdminCatalogCache = <T,>(field: string, fallback: T): T => {
    try {
      const raw = localStorage.getItem('zv_admin_catalog_overrides_v1');
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      return (parsed[field] as T) ?? fallback;
    } catch {
      return fallback;
    }
  };

  const applyStoreSnapshot = (snap: Awaited<ReturnType<typeof loadLiveStore>>) => {
    if (snap.fromFirebase) {
      const cachedProducts = readAdminCatalogCache<Product[]>('products', []);
      const cachedWsProducts = readAdminCatalogCache<WholesaleProduct[]>('wholesaleProducts', []);
      setProducts(mergeLocalCatalogOverrides(snap.products, cachedProducts, 'local-'));
      setCategories(normalizeStoreCategories(snap.categories));
      setHomeSections(snap.homeSections);
      setHeroSlides(snap.heroSlides);
      setWholesaleProducts(
        mergeLocalCatalogOverrides(snap.wholesaleProducts, cachedWsProducts, 'wp_'),
      );
      setWholesaleBanners(snap.wholesaleBanners);
      setWholesaleSubCats(snap.wholesaleSubCats);
      setWholesaleCatImages(snap.wholesaleCatImages);
      setSiteConfig(snap.siteConfig);
    } else {
      setProducts(readAdminCatalogCache('products', snap.products));
      setCategories(normalizeStoreCategories(readAdminCatalogCache('categories', snap.categories)));
      setHomeSections(readAdminCatalogCache('homeSections', snap.homeSections));
      setHeroSlides(readAdminCatalogCache('heroSlides', snap.heroSlides));
      setWholesaleProducts(readAdminCatalogCache('wholesaleProducts', snap.wholesaleProducts));
      setWholesaleBanners(readAdminCatalogCache('wholesaleBanners', snap.wholesaleBanners));
      setWholesaleSubCats(snap.wholesaleSubCats);
      setWholesaleCatImages(readAdminCatalogCache('wholesaleCatImages', snap.wholesaleCatImages));
      setSiteConfig(readAdminCatalogCache('siteConfig', snap.siteConfig));
    }
    setFromFirebase(snap.fromFirebase);
  };

  const refreshStore = async () => {
    const snap = await loadLiveStore();
    applyStoreSnapshot(snap);
  };

  // Load live Firebase store data while preserving demo/local admin overrides
  useEffect(() => {
    let active = true;
    loadLiveStore().then((snap) => {
      if (!active) return;
      applyStoreSnapshot(snap);
    });

    const applyOverrideObject = (parsed: Record<string, unknown>) => {
      if (Array.isArray(parsed.products)) setProducts(parsed.products as Product[]);
      if (Array.isArray(parsed.categories)) {
        setCategories(normalizeStoreCategories(parsed.categories as CategoryGroup[]));
      }
      if (Array.isArray(parsed.homeSections)) setHomeSections(parsed.homeSections as HomeSection[]);
      if (Array.isArray(parsed.heroSlides)) setHeroSlides(parsed.heroSlides as HeroSlide[]);
      if (Array.isArray(parsed.wholesaleProducts)) {
        setWholesaleProducts(parsed.wholesaleProducts as WholesaleProduct[]);
      }
      if (Array.isArray(parsed.wholesaleBanners)) {
        setWholesaleBanners(parsed.wholesaleBanners as WholesaleBanner[]);
      }
      if (parsed.wholesaleCatImages && typeof parsed.wholesaleCatImages === 'object') {
        setWholesaleCatImages(parsed.wholesaleCatImages as Record<string, string>);
      }
      if (parsed.siteConfig && typeof parsed.siteConfig === 'object') {
        setSiteConfig(parsed.siteConfig as SiteConfig);
      }
    };

    const onStorageSync = (e: StorageEvent) => {
      if (e.key !== 'zv_admin_catalog_overrides_v1' || !e.newValue) return;
      try {
        applyOverrideObject(JSON.parse(e.newValue) as Record<string, unknown>);
      } catch {
        // Ignore malformed cache updates
      }
    };
    window.addEventListener('storage', onStorageSync);

    const unsub = subscribeAuth((u) => {
      setUser(u);
    });

    return () => {
      active = false;
      window.removeEventListener('storage', onStorageSync);
      unsub();
    };
  }, []);

  // Persist user preferences & carts
  useEffect(() => {
    writeStorageJson(STORAGE_KEYS.cart, cart);
  }, [cart]);

  useEffect(() => {
    writeStorageJson(STORAGE_KEYS.wishlist, wishlist);
  }, [wishlist]);

  useEffect(() => {
    writeStorageJson(STORAGE_KEYS.wholesaleCart, wholesaleCart);
  }, [wholesaleCart]);

  useEffect(() => {
    writeStorageJson(STORAGE_KEYS.currency, currency);
  }, [currency]);

  useEffect(() => {
    if (!isAdminRouteMatch(window.location.pathname, hash)) return;
    writeStorageJson('zv_admin_catalog_overrides_v1', {
      products,
      categories,
      homeSections,
      heroSlides,
      wholesaleProducts,
      wholesaleBanners,
      wholesaleCatImages,
      siteConfig,
    });
  }, [
    hash,
    products,
    categories,
    homeSections,
    heroSlides,
    wholesaleProducts,
    wholesaleBanners,
    wholesaleCatImages,
    siteConfig,
  ]);

  const navigate = (nextHash: string) => {
    const clean = nextHash.replace(/^#/, '');
    if (clean === 'admin') {
      window.location.assign(withBase('/admin.html'));
      return;
    }
    if (clean === '' || clean === 'home') {
      if (isAdminRouteMatch(window.location.pathname, '')) {
        window.location.assign(withBase('/'));
        return;
      }
      window.location.hash = '';
      setHash('');
    } else {
      if (isAdminRouteMatch(window.location.pathname, '')) {
        window.location.assign(`${withBase('/')}#${clean}`);
        return;
      }
      window.location.hash = clean;
      setHash(clean);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    if (window.history.length > 1 && hash) {
      window.history.back();
    } else {
      navigate('');
    }
  };

  const toggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const handleAddToCart = (
    product: Product,
    size: string,
    color: string,
    qty: number,
    goCheckout = false,
  ) => {
    const key = `${product.id}|${size}|${color}`;
    setCart((prev) => {
      const existing = prev.find((x) => x.key === key);
      if (existing) {
        return prev.map((x) =>
          x.key === key ? { ...x, qty: x.qty + qty } : x,
        );
      }
      return [...prev, { key, productId: product.id, size, color, qty }];
    });
    void trackMetaConversionEvent({
      eventName: 'AddToCart',
      dedupeKey: `${key}_${Date.now()}_${cartCount}`,
      pixelId: siteConfig.metaPixelId,
      pixelEnabled: siteConfig.metaPixelEnabled,
      capiEnabled: siteConfig.metaCapiEnabled,
      testEventCode: siteConfig.metaTestEventCode,
      valueInr: product.p * qty,
      contentIds: [product.id],
      contentType: 'product',
      contentName: product.n,
      numItems: qty,
    });
    if (goCheckout) {
      navigate('checkout');
    } else {
      showToast(`${product.n} added to bag`);
    }
  };

  const handleQuickBuyNow = (product: Product) => {
    const defaultSize = product.sz?.[0] || 'Standard';
    const defaultColor = product.cl?.[0] || 'Standard';
    handleAddToCart(product, defaultSize, defaultColor, 1, true);
  };

  const handleUpdateCartQty = (key: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((x) => x.key !== key));
      return;
    }
    setCart((prev) => prev.map((x) => (x.key === key ? { ...x, qty } : x)));
  };

  const handleRemoveCartEntry = (key: string) => {
    setCart((prev) => prev.filter((x) => x.key !== key));
    showToast('Removed from shopping bag');
  };

  const handleUpdateWholesaleCart = (id: string, qty: number) => {
    const prevQty = wholesaleCart[id] || 0;
    setWholesaleCart((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });
    if (qty > prevQty) {
      const addedQty = qty - prevQty;
      const wp = wholesaleProducts.find((p) => p.id === id);
      const rp = !wp ? products.find((p) => p.id === id) : undefined;
      const unitPrice = wp?.price ?? rp?.p ?? 0;
      const itemName = wp?.name || rp?.n || id;
      void trackMetaConversionEvent({
        eventName: 'AddToCart',
        dedupeKey: `ws_${id}_${qty}_${Date.now()}`,
        pixelId: siteConfig.metaPixelId,
        pixelEnabled: siteConfig.metaPixelEnabled,
        capiEnabled: siteConfig.metaCapiEnabled,
        testEventCode: siteConfig.metaTestEventCode,
        valueInr: unitPrice * addedQty,
        contentIds: [id],
        contentType: 'product',
        contentName: itemName,
        numItems: addedQty,
      });
    }
  };

  const isAdminRoute = isAdminRouteMatch(window.location.pathname, hash);
  const adminTabFromHash = (hash.startsWith('admin-') ? hash.slice(6) : 'overview') as AdminSectionTab;

  const isWholesaleRoute =
    hash === 'wholesale' ||
    hash.startsWith('wc-') ||
    hash.startsWith('wp-') ||
    hash === 'wcart';

  const cartCount = cart.reduce((sum, entry) => sum + entry.qty, 0);
  const visibleProducts = React.useMemo(
    () => products.filter((p) => p.status !== 'Hidden' && p.status !== 'Inactive'),
    [products],
  );
  const visibleCategories = React.useMemo(
    () => categories.filter((c) => c.active !== false),
    [categories],
  );

  useEffect(() => {
    if (!isAdminRoute && siteConfig.metaTitle) {
      document.title = siteConfig.metaTitle;
    }
    syncDomainVerificationMetaTag(siteConfig.metaDomainVerification);
  }, [isAdminRoute, siteConfig.metaTitle, siteConfig.metaDomainVerification]);

  // Global Meta Pixel initialization + PageView tracking (strictly gated on Cookie Consent)
  const [consentTick, setConsentTick] = useState(0);
  useEffect(() => {
    const bump = () => setConsentTick((v) => v + 1);
    window.addEventListener(COOKIE_CONSENT_EVENT, bump);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, bump);
  }, []);

  useEffect(() => {
    if (isAdminRoute) return;
    if (getTrackingConsent() !== 'accepted') return;
    initMetaPixel(siteConfig.metaPixelId, Boolean(siteConfig.metaPixelEnabled));
    const pageKey = `${window.location.pathname}#${hash || 'home'}`;
    void trackMetaConversionEvent({
      eventName: 'PageView',
      dedupeKey: `pv_${pageKey}_${consentTick}`,
      pixelId: siteConfig.metaPixelId,
      pixelEnabled: siteConfig.metaPixelEnabled,
      capiEnabled: siteConfig.metaCapiEnabled,
      testEventCode: siteConfig.metaTestEventCode,
    });
  }, [
    isAdminRoute,
    hash,
    consentTick,
    siteConfig.metaPixelId,
    siteConfig.metaPixelEnabled,
    siteConfig.metaCapiEnabled,
    siteConfig.metaTestEventCode,
  ]);

  const renderMainContent = () => {
    if (!isAdminRoute && siteConfig.maintenanceMode) {
      return (
        <div className="min-h-[70vh] flex items-center justify-center px-6 py-16 bg-[#FAF8F4]">
          <div className="max-w-lg w-full bg-white border border-[#E5DEC9] p-8 sm:p-10 text-center space-y-4">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#B08B45] font-semibold">
              Scheduled Atelier Maintenance
            </p>
            <h1 className="font-serif text-3xl text-[#151311]">
              {siteConfig.storeName || 'ZAVRA'} Will Return Shortly
            </h1>
            <p className="text-sm text-[#6E655B]">
              We are curating new collections on www.zavra.in. For urgent orders or wholesale quotes, reach our concierge directly.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <a
                href={buildWhatsAppUrl(
                  siteConfig.whatsapp || BIZ.wa,
                  'Hi ZAVRA, I would like assistance while the store is updating.',
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 bg-[#151311] text-white text-xs font-semibold uppercase tracking-wider"
              >
                WhatsApp Concierge
              </a>
            </div>
          </div>
        </div>
      );
    }
    if (isAdminRoute) {
      return (
        <AdminPage
          initialTab={adminTabFromHash}
          user={user}
          fromFirebase={fromFirebase}
          currency={currency}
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
          onNavigate={navigate}
          onToast={showToast}
        />
      );
    }

    if (isWholesaleRoute) {
      if (hash === 'wcart') {
        return (
          <WholesalePage
            mode="cart"
            currency={currency}
            user={user}
            siteConfig={siteConfig}
            wholesaleProducts={wholesaleProducts}
            wholesaleBanners={wholesaleBanners}
            wholesaleSubCats={wholesaleSubCats}
            wholesaleCatImages={wholesaleCatImages}
            retailProducts={visibleProducts}
            wholesaleCart={wholesaleCart}
            onUpdateWholesaleCart={handleUpdateWholesaleCart}
            onClearWholesaleCart={() => setWholesaleCart({})}
            onNavigate={navigate}
            onToast={showToast}
          />
        );
      }
      if (hash.startsWith('wp-')) {
        return (
          <WholesalePage
            mode="product"
            productId={hash.slice(3)}
            currency={currency}
            user={user}
            siteConfig={siteConfig}
            wholesaleProducts={wholesaleProducts}
            wholesaleBanners={wholesaleBanners}
            wholesaleSubCats={wholesaleSubCats}
            wholesaleCatImages={wholesaleCatImages}
            retailProducts={visibleProducts}
            wholesaleCart={wholesaleCart}
            onUpdateWholesaleCart={handleUpdateWholesaleCart}
            onClearWholesaleCart={() => setWholesaleCart({})}
            onNavigate={navigate}
            onToast={showToast}
          />
        );
      }
      if (hash.startsWith('wc-')) {
        return (
          <WholesalePage
            mode="category"
            catId={hash.slice(3)}
            currency={currency}
            user={user}
            siteConfig={siteConfig}
            wholesaleProducts={wholesaleProducts}
            wholesaleBanners={wholesaleBanners}
            wholesaleSubCats={wholesaleSubCats}
            wholesaleCatImages={wholesaleCatImages}
            retailProducts={visibleProducts}
            wholesaleCart={wholesaleCart}
            onUpdateWholesaleCart={handleUpdateWholesaleCart}
            onClearWholesaleCart={() => setWholesaleCart({})}
            onNavigate={navigate}
            onToast={showToast}
          />
        );
      }
      return (
        <WholesalePage
          mode="home"
          currency={currency}
          user={user}
          siteConfig={siteConfig}
          wholesaleProducts={wholesaleProducts}
          wholesaleBanners={wholesaleBanners}
          wholesaleSubCats={wholesaleSubCats}
          wholesaleCatImages={wholesaleCatImages}
          retailProducts={visibleProducts}
          wholesaleCart={wholesaleCart}
          onUpdateWholesaleCart={handleUpdateWholesaleCart}
          onClearWholesaleCart={() => setWholesaleCart({})}
          onNavigate={navigate}
          onToast={showToast}
        />
      );
    }

    if (hash === '' || hash === 'home') {
      return (
        <HomePage
          heroSlides={heroSlides}
          homeSections={homeSections}
          products={visibleProducts}
          categories={visibleCategories}
          wholesaleProducts={wholesaleProducts}
          currency={currency}
          wishlist={wishlist}
          onToggleWishlist={toggleWishlist}
          onBuyNow={handleQuickBuyNow}
          onNavigate={navigate}
        />
      );
    }

    if (hash.startsWith('p-')) {
      return (
        <ProductDetailPage
          productId={hash.slice(2)}
          products={visibleProducts}
          currency={currency}
          wishlist={wishlist}
          siteConfig={siteConfig}
          onToggleWishlist={toggleWishlist}
          onAddToCart={handleAddToCart}
          onNavigate={navigate}
          onBack={handleBack}
        />
      );
    }

    if (hash === 'cart') {
      return (
        <CartView
          entries={cart}
          products={visibleProducts}
          currency={currency}
          onUpdateQty={handleUpdateCartQty}
          onRemoveEntry={handleRemoveCartEntry}
          onNavigate={navigate}
        />
      );
    }

    if (hash === 'checkout') {
      return (
        <CheckoutView
          entries={cart}
          products={visibleProducts}
          currency={currency}
          user={user}
          siteConfig={siteConfig}
          onRemoveEntry={handleRemoveCartEntry}
          onOrderComplete={() => setCart([])}
          onNavigate={navigate}
          onToast={showToast}
        />
      );
    }

    if (hash === 'orders' || hash === 'track' || hash === 'i-track-order' || hash.startsWith('order-')) {
      const selectedOrderId = hash.startsWith('order-') ? hash.slice(6) : null;
      return (
        <CustomerOrdersView
          selectedOrderId={selectedOrderId}
          currency={currency}
          user={user}
          products={visibleProducts}
          wholesaleProducts={wholesaleProducts}
          siteConfig={siteConfig}
          onNavigate={navigate}
          onToast={showToast}
        />
      );
    }

    if (hash.startsWith('i-')) {
      return (
        <InfoPolicyView
          slug={hash.slice(2)}
          onBack={handleBack}
          onNavigate={navigate}
        />
      );
    }

    return (
      <CatalogViews
        hash={hash}
        products={visibleProducts}
        categories={visibleCategories}
        homeSections={homeSections}
        currency={currency}
        wishlist={wishlist}
        searchQuery={searchQuery}
        onToggleWishlist={toggleWishlist}
        onBuyNow={handleQuickBuyNow}
        onNavigate={navigate}
        onBack={handleBack}
      />
    );
  };

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#FFFFFF] text-[#151311] font-sans ${
        isAdminRoute ? '' : 'pb-16 lg:pb-0'
      }`}
    >
      {!isWholesaleRoute && !isAdminRoute && (
        <Header
          currentHash={hash}
          currency={currency}
          onChangeCurrency={setCurrency}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={() => {
            if (searchQuery.trim()) {
              void trackMetaConversionEvent({
                eventName: 'Search',
                dedupeKey: `search_${searchQuery.trim().toLowerCase()}_${Math.floor(Date.now() / 3000)}`,
                pixelId: siteConfig.metaPixelId,
                pixelEnabled: siteConfig.metaPixelEnabled,
                capiEnabled: siteConfig.metaCapiEnabled,
                testEventCode: siteConfig.metaTestEventCode,
                searchString: searchQuery.trim(),
              });
            }
            navigate('search');
          }}
          cartCount={cartCount}
          wishlistCount={wishlist.length}
          userLabel={user?.displayName || user?.email?.split('@')[0] || null}
          categories={visibleCategories}
          siteConfig={siteConfig}
          onNavigate={navigate}
          onOpenAccount={() => setAccountOpen(true)}
        />
      )}

      <main className="flex-1">{renderMainContent()}</main>

      {!isAdminRoute && (
        <Footer
          siteConfig={siteConfig}
          isWholesaleRoute={isWholesaleRoute}
          onNavigate={navigate}
        />
      )}

      {/* Mobile Bottom Quick Bar (Matches Reference Screenshots) */}
      {!isWholesaleRoute && !isAdminRoute && (
        <nav
          aria-label="Mobile quick actions"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FFFFFF] border-t border-[#E8E1D9] grid grid-cols-4 h-14 text-[11px] font-medium"
        >
          <button
            type="button"
            onClick={() => navigate('')}
            className={`flex flex-col items-center justify-center gap-0.5 ${
              hash === '' || hash === 'home' ? 'text-[#B83B22] font-semibold' : 'text-[#6B6259]'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('all')}
            className={`flex flex-col items-center justify-center gap-0.5 ${
              hash === 'all' || hash === 'search' ? 'text-[#B83B22] font-semibold' : 'text-[#6B6259]'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>Search</span>
          </button>
          <button
            type="button"
            onClick={() => setAccountOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[#6B6259]"
          >
            <UserIcon className="w-4 h-4" />
            <span>{user ? 'Account' : 'Login'}</span>
          </button>
          <a
            href={buildWhatsAppUrl(siteConfig.whatsapp || BIZ.wa, 'Hi ZAVRA, I need help with an order.')}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center gap-0.5 text-[#15803D]"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Contact Us</span>
          </a>
        </nav>
      )}

      <AccountModal
        open={accountOpen}
        user={user}
        onClose={() => setAccountOpen(false)}
        onNavigate={navigate}
        onToast={showToast}
      />

      {!isAdminRoute && <CookieConsentBanner onNavigate={navigate} />}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 lg:bottom-5 right-5 z-50 bg-[#151311] text-white border border-[#B83B22] px-5 py-3 rounded-md text-xs font-medium tracking-wide shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
