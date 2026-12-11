import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  Boxes,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Crown,
  Edit3,
  ExternalLink,
  Film,
  FolderTree,
  Globe,
  Headphones,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Plus,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Upload,
  User as UserIcon,
  Users,
  Video,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AdCampaign,
  AdPixelConfig,
  AdminActivityEntry,
  AdminSectionTab,
  CategoryGroup,
  CouponCode,
  CurrencyCode,
  DeliveryPartner,
  GstSettlementRecord,
  HeroSlide,
  HomeSection,
  MarketingLink,
  OrderRecord,
  PaymentGatewayConfig,
  Product,
  ReturnRequest,
  SiteConfig,
  SupportTicket,
  WholesaleBanner,
  WholesaleProduct,
} from '../types/zavra';
import {
  IM_MAP,
  WHOLESALE_CATEGORIES,
  WHOLESALE_DEF_IMGS,
} from '../data/zavraCatalog';
import {
  adminDeleteHeroSlide,
  adminDeleteOrder,
  adminDeleteProduct,
  adminDeleteWholesaleBanner,
  adminDeleteWholesaleProduct,
  adminLoadAllOrders,
  adminSaveAdminExt,
  adminSaveCategoriesBundle,
  adminSaveCategoryDoc,
  adminSaveHeroSlide,
  adminSaveHomeCatalogue,
  adminSaveProduct,
  adminSaveSiteConfig,
  adminSaveWholesaleBanner,
  adminSaveWholesaleCatOverride,
  adminSaveWholesaleProduct,
  adminUpdateOrderRecord,
  adminUpdateOrderStatus,
  LIVE_ORDERS_STORAGE_KEY,
  loadAdminSecurityVault,
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  readLocalAdminVault,
  readLocalLiveOrders,
  saveAdminSecurityVault,
  subscribeAdminOrdersLive,
} from '../services/firebaseService';
import {
  appendUniqueMedia,
  buildOrderSmsText,
  computeAdminSummary,
  discountPercent,
  formatPrice,
  getSubcategoriesForDepartment,
  parseCsvList,
  parseMediaVideoSource,
  slugify,
  validateAdminProductForm,
  validateAdminWholesaleForm,
  withBase,
} from '../utils/zavraLogic';
import {
  deriveCustomersFromOrders,
  INITIAL_ACTIVITY_LOG,
  INITIAL_AD_CAMPAIGNS,
  INITIAL_AD_PIXEL_CONFIG,
  INITIAL_COUPONS,
  INITIAL_DELIVERY_PARTNERS,
  INITIAL_GST_SETTLEMENTS,
  INITIAL_MARKETING_LINKS,
  INITIAL_PAYMENT_GATEWAYS,
  mergeRealCouponUsage,
  mergeRequiredLogisticsDefaults,
} from '../utils/adminAnalytics';
import {
  ADMIN_IDLE_TIMEOUT_MS,
  ADMIN_LOCKOUT_MS,
  ADMIN_MAX_FAILED_ATTEMPTS,
  type AdminSecurityVault,
  computeLockoutRemainingMs,
  generateSecuritySalt,
  hashSecurityPin,
  isAuthorizedAdminEmail,
  normalizeEmailList,
  validateAdminPinSetup,
  verifySecurityPin,
} from '../utils/adminSecurity';
import { ZavraShoppingLogo } from './admin/ZavraLogo';
import { AdminLoginScreen, type AdminGateMode } from './admin/AdminLoginScreen';
import {
  AdminDashboardOverview,
  OrdersManagementView,
  ProductsDepartmentView,
  WebsiteSettingsView,
  WholesaleManagementView,
} from './admin/AdminMainSections';
import {
  AdminProfileView,
  CustomersView,
  InventoryStockView,
  NotificationsActivityView,
  ReturnsRefundsView,
  SupportTicketsView,
} from './admin/AdminOpsViews';
import { SalesReportView } from './admin/SalesReportView';
import { DeliveryPaymentView } from './admin/DeliveryPaymentView';
import { CouponsBannersLinksView } from './admin/CouponsBannersLinksView';
import { GstSettlementView } from './admin/GstSettlementView';
import { AdManagerView } from './admin/AdManagerView';
import { CategoriesCatalogueView } from './admin/CategoriesCatalogueView';
import { MarketingIntegrationsView } from './admin/MarketingIntegrationsView';

interface AdminPageProps {
  initialTab?: AdminSectionTab;
  user: User | null;
  fromFirebase: boolean;
  currency: CurrencyCode;
  products: Product[];
  categories: CategoryGroup[];
  homeSections: HomeSection[];
  heroSlides: HeroSlide[];
  wholesaleProducts: WholesaleProduct[];
  wholesaleBanners: WholesaleBanner[];
  wholesaleCatImages: Record<string, string>;
  siteConfig: SiteConfig;
  onUpdateProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  onUpdateCategories: React.Dispatch<React.SetStateAction<CategoryGroup[]>>;
  onUpdateHomeSections: React.Dispatch<React.SetStateAction<HomeSection[]>>;
  onUpdateHeroSlides: React.Dispatch<React.SetStateAction<HeroSlide[]>>;
  onUpdateWholesaleProducts: React.Dispatch<React.SetStateAction<WholesaleProduct[]>>;
  onUpdateWholesaleBanners: React.Dispatch<React.SetStateAction<WholesaleBanner[]>>;
  onUpdateWholesaleCatImages: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onUpdateSiteConfig: React.Dispatch<React.SetStateAction<SiteConfig>>;
  onRefreshStore: () => Promise<void>;
  onNavigate: (hash: string) => void;
  onToast: (msg: string) => void;
}

const ADMIN_EXT_STORAGE_KEY = 'zv_admin_ext_v1';

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage quota errors
  }
}

async function compressImageFile(file: File, maxWidth = 820, quality = 0.76): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

async function readVideoFileAsDataUrl(file: File, maxBytes = 8 * 1024 * 1024): Promise<string> {
  if (file.size > maxBytes) {
    throw new Error(
      `Video "${file.name}" is ${(file.size / (1024 * 1024)).toFixed(1)} MB. Keep uploaded clips under 8 MB or paste a YouTube / MP4 video URL.`,
    );
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Could not read video "${file.name}".`));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

function getProductPreviewImage(p: Product): string {
  return withBase(
    p.imgs?.[0] ||
      IM_MAP[`${p.c}|${p.s}`]?.[0] ||
      '/assets/zavra/look_1_sarees.jpg',
  );
}

function describeSyncResult(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || '');
  if (msg.toLowerCase().includes('permission')) {
    return 'Saved locally; Firestore write permission denied for this account.';
  }
  return 'Updated in workspace preview; verify Firebase authentication to sync cloud.';
}

export const AdminPage: React.FC<AdminPageProps> = ({
  initialTab = 'overview',
  user,
  fromFirebase,
  currency,
  products,
  categories,
  homeSections,
  heroSlides,
  wholesaleProducts,
  wholesaleBanners,
  wholesaleCatImages,
  siteConfig,
  onUpdateProducts,
  onUpdateCategories,
  onUpdateHomeSections,
  onUpdateHeroSlides,
  onUpdateWholesaleProducts,
  onUpdateWholesaleBanners,
  onUpdateWholesaleCatImages,
  onUpdateSiteConfig,
  onRefreshStore,
  onNavigate,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<AdminSectionTab>(initialTab);
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [productsMenuOpen, setProductsMenuOpen] = useState(true);
  const [ordersMenuOpen, setOrdersMenuOpen] = useState(true);
  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [inspectingProduct, setInspectingProduct] = useState<Product | null>(null);

  // Strict in-memory admin unlock state (never persisted in URL/localStorage so panel never auto-opens)
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminVault, setAdminVault] = useState<AdminSecurityVault | null>(() =>
    readLocalAdminVault(),
  );
  const [failedGateAttempts, setFailedGateAttempts] = useState(0);
  const [lockoutUntilMs, setLockoutUntilMs] = useState<number | null>(null);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  // Auth gate inputs
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Extended A-to-Z Modules State (persisted locally + synced to Firestore when signed in)
  // Version 2 removes all seeded fake rupee numbers / fake analytics until real orders/campaigns occur.
  const initialExt = useMemo(() => {
    const stored = readLocalJson<Record<string, unknown>>(ADMIN_EXT_STORAGE_KEY, {});
    const isCleanV2 = Number(stored.cleanRealVersion || 0) >= 2;
    const mergedLogistics = mergeRequiredLogisticsDefaults(
      (stored.deliveryPartners as DeliveryPartner[]) || INITIAL_DELIVERY_PARTNERS,
      (stored.paymentGateways as PaymentGatewayConfig[]) || INITIAL_PAYMENT_GATEWAYS,
    );
    const baseCoupons = Array.isArray(stored.coupons)
      ? (stored.coupons as CouponCode[])
      : INITIAL_COUPONS;
    return {
      deliveryPartners: mergedLogistics.deliveryPartners,
      paymentGateways: mergedLogistics.paymentGateways,
      coupons: isCleanV2
        ? baseCoupons
        : baseCoupons.map((c) => ({ ...c, usedCount: 0 })),
      marketingLinks: isCleanV2 && Array.isArray(stored.marketingLinks)
        ? (stored.marketingLinks as MarketingLink[])
        : [],
      gstSettlements: isCleanV2 && Array.isArray(stored.gstSettlements)
        ? (stored.gstSettlements as GstSettlementRecord[])
        : [],
      adCampaigns: isCleanV2 && Array.isArray(stored.adCampaigns)
        ? (stored.adCampaigns as AdCampaign[])
        : [],
      adPixelConfig: isCleanV2 && stored.adPixelConfig
        ? (stored.adPixelConfig as AdPixelConfig)
        : {
            instagramHandle: '@zavra_couture',
            metaPixelId: '',
            metaCatalogSync: true,
            googleAdsId: '',
            googleConversionLabel: '',
            googleMerchantSync: false,
          },
      returns: Array.isArray(stored.returns) ? (stored.returns as ReturnRequest[]) : [],
      supportTickets: Array.isArray(stored.supportTickets)
        ? (stored.supportTickets as SupportTicket[])
        : [],
      blockedCustomers: (stored.blockedCustomers as Record<string, boolean>) || {},
      activityLog: isCleanV2 && Array.isArray(stored.activityLog)
        ? (stored.activityLog as AdminActivityEntry[])
        : [],
    };
  }, []);

  const [deliveryPartners, setDeliveryPartners] = useState<DeliveryPartner[]>(
    initialExt.deliveryPartners,
  );
  const [paymentGateways, setPaymentGateways] = useState<PaymentGatewayConfig[]>(
    initialExt.paymentGateways,
  );
  const [coupons, setCoupons] = useState<CouponCode[]>(initialExt.coupons);
  const [marketingLinks, setMarketingLinks] = useState<MarketingLink[]>(
    initialExt.marketingLinks,
  );
  const [gstSettlements, setGstSettlements] = useState<GstSettlementRecord[]>(
    initialExt.gstSettlements,
  );
  const [adCampaigns, setAdCampaigns] = useState<AdCampaign[]>(initialExt.adCampaigns);
  const [adPixelConfig, setAdPixelConfig] = useState<AdPixelConfig>(initialExt.adPixelConfig);
  const [returns, setReturns] = useState<ReturnRequest[]>(initialExt.returns);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(
    initialExt.supportTickets,
  );
  const [blockedCustomers, setBlockedCustomers] = useState<Record<string, boolean>>(
    initialExt.blockedCustomers,
  );
  const [activityLog, setActivityLog] = useState<AdminActivityEntry[]>(initialExt.activityLog);

  const logActivity = (
    action: string,
    details: string,
    category: AdminActivityEntry['category'],
  ) => {
    const entry: AdminActivityEntry = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor: user?.displayName || user?.email || 'Super Admin',
      action,
      details,
      category,
      ts: Date.now(),
      read: false,
    };
    setActivityLog((prev) => [entry, ...prev].slice(0, 60));
  };

  useEffect(() => {
    const payload = {
      cleanRealVersion: 2,
      deliveryPartners,
      paymentGateways,
      coupons,
      marketingLinks,
      gstSettlements,
      adCampaigns,
      adPixelConfig,
      returns,
      supportTickets,
      blockedCustomers,
      activityLog,
    };
    writeLocalJson(ADMIN_EXT_STORAGE_KEY, payload);

    if (!user) return;
    const timer = window.setTimeout(() => {
      void adminSaveAdminExt({
        deliveryPartners,
        paymentGateways,
        coupons,
        marketingLinks,
        gstSettlements,
        adCampaigns,
        adPixelConfig,
        returns,
        supportTickets,
        blockedCustomers,
      }).catch(() => {
        // Ignore background cloud sync failures in local preview
      });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [
    user,
    deliveryPartners,
    paymentGateways,
    coupons,
    marketingLinks,
    gstSettlements,
    adCampaigns,
    adPixelConfig,
    returns,
    supportTickets,
    blockedCustomers,
    activityLog,
  ]);

  // Clear any legacy preview bypass key on mount, and sync owner PIN vault once signed in
  useEffect(() => {
    try {
      localStorage.removeItem('zv_admin_preview_v1');
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    if (!user?.email) return;
    let mounted = true;
    void loadAdminSecurityVault().then((vault) => {
      if (mounted && vault) {
        setAdminVault(vault);
      }
    });
    return () => {
      mounted = false;
    };
  }, [user?.email]);

  const isAuthorizedOwner = Boolean(
    user?.email && isAuthorizedAdminEmail(user.email, adminVault?.allowedEmails || []),
  );

  // Immediately lock admin panel whenever user signs out or changes to a non-owner account
  useEffect(() => {
    if (!user || !isAuthorizedOwner) {
      setAdminUnlocked(false);
    }
  }, [user, isAuthorizedOwner]);

  // Countdown ticker for PIN/login lockout cooldown
  useEffect(() => {
    if (!lockoutUntilMs) {
      setLockoutSeconds(0);
      return;
    }
    const updateRemaining = () => {
      const remaining = Math.max(0, Math.ceil((lockoutUntilMs - Date.now()) / 1000));
      setLockoutSeconds(remaining);
      if (remaining <= 0) {
        setLockoutUntilMs(null);
        setFailedGateAttempts(0);
      }
    };
    updateRemaining();
    const intervalId = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(intervalId);
  }, [lockoutUntilMs]);

  // Auto-lock admin panel after 15 minutes of inactivity
  useEffect(() => {
    if (!adminUnlocked) return;
    let idleTimer: number | undefined;
    const resetIdleTimer = () => {
      if (idleTimer !== undefined) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        setAdminUnlocked(false);
        onToast('Admin panel auto-locked after inactivity');
      }, ADMIN_IDLE_TIMEOUT_MS);
    };
    resetIdleTimer();
    const events: Array<keyof WindowEventMap> = ['mousemove', 'keydown', 'pointerdown', 'scroll'];
    for (const ev of events) {
      window.addEventListener(ev, resetIdleTimer, { passive: true });
    }
    return () => {
      if (idleTimer !== undefined) window.clearTimeout(idleTimer);
      for (const ev of events) {
        window.removeEventListener(ev, resetIdleTimer);
      }
    };
  }, [adminUnlocked, onToast]);

  // Live Orders state
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // Store refresh & sync banner
  const [refreshing, setRefreshing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Retail Products filters & editor
  const [retailSearch, setRetailSearch] = useState('');
  const [retailDeptFilter, setRetailDeptFilter] = useState<string>('all');
  const [retailStockFilter, setRetailStockFilter] = useState<string>('all');
  const [retailVisibilityFilter, setRetailVisibilityFilter] = useState<string>('all');
  const [retailEditorOpen, setRetailEditorOpen] = useState(false);
  const [retailBulkModalOpen, setRetailBulkModalOpen] = useState(false);
  const [retailBulkCsv, setRetailBulkCsv] = useState('');
  const [retailEditingId, setRetailEditingId] = useState<string | null>(null);
  const [retailFormError, setRetailFormError] = useState<string | null>(null);
  const [retailSaving, setRetailSaving] = useState(false);
  const [retailForm, setRetailForm] = useState({
    name: '',
    grp: 'women',
    cat: 'Sarees',
    price: '1999',
    old: '2999',
    fixedPrice: false,
    gstRate: '5',
    hsnCode: '5007',
    stock: '15',
    sku: '',
    brand: 'ZAVRA',
    sizes: 'S, M, L, XL',
    colors: 'Ivory, Gold',
    fabric: '',
    occ: '',
    care: '',
    madein: 'India',
    status: 'Active',
    imgs: [] as string[],
    videos: [] as string[],
    desc: '',
  });
  const [retailPhotoUrlInput, setRetailPhotoUrlInput] = useState('');
  const [retailVideoUrlInput, setRetailVideoUrlInput] = useState('');
  const [retailCustomSubMode, setRetailCustomSubMode] = useState(false);

  // Wholesale Products filters & editor
  const [wsSearch, setWsSearch] = useState('');
  const [wsCatFilter, setWsCatFilter] = useState<string>('all');
  const [wsStatusFilter, setWsStatusFilter] = useState<string>('all');
  const [wsEditorOpen, setWsEditorOpen] = useState(false);
  const [wsEditingId, setWsEditingId] = useState<string | null>(null);
  const [wsFormError, setWsFormError] = useState<string | null>(null);
  const [wsSaving, setWsSaving] = useState(false);
  const [wsForm, setWsForm] = useState({
    name: '',
    cat: WHOLESALE_CATEGORIES[0]?.id || 'saree',
    sub: '',
    price: '550',
    unit: 'piece',
    moq: '10',
    lead: '3-5 Days',
    fabric: '',
    sizes: 'Free Size',
    colors: 'Assorted Set',
    mfg: 'ZAVRA Atelier Surat',
    madein: 'India',
    on: true,
    imgs: [] as string[],
    videos: [] as string[],
    desc: '',
  });
  const [wsPhotoUrlInput, setWsPhotoUrlInput] = useState('');
  const [wsVideoUrlInput, setWsVideoUrlInput] = useState('');

  // Banners & Slides state
  const [slideEditorOpen, setSlideEditorOpen] = useState(false);
  const [slideEditIndex, setSlideEditIndex] = useState<number | null>(null);
  const [slideForm, setSlideForm] = useState<HeroSlide>({
    id: '',
    title: '',
    sub: '',
    cta: 'Buy Now',
    link: '#c-women',
    img: '',
  });
  const [wsBannerEditorOpen, setWsBannerEditorOpen] = useState(false);
  const [wsBannerForm, setWsBannerForm] = useState<WholesaleBanner>({
    id: '',
    slot: 1,
    img: '',
    link: '#wc-saree',
  });

  // Home Catalogue & Wholesale Cover modals
  const [selectedHomeSectionId, setSelectedHomeSectionId] = useState<string>(
    homeSections[0]?.id || '',
  );
  const [tileEditorOpen, setTileEditorOpen] = useState(false);
  const [tileEditIdx, setTileEditIdx] = useState<number | null>(null);
  const [tileForm, setTileForm] = useState({
    n: '',
    subtitle: '',
    img: '',
    link: '',
  });
  const [wsCatEditId, setWsCatEditId] = useState<string | null>(null);
  const [wsCatEditForm, setWsCatEditForm] = useState({
    displayName: '',
    img: '',
    link: '',
  });

  // Site Settings form state
  const [settingsForm, setSettingsForm] = useState<SiteConfig>(siteConfig);
  const [phonesInput, setPhonesInput] = useState<string>(siteConfig.phones.join(', '));
  const [settingsSaving, setSettingsSaving] = useState(false);

  useEffect(() => {
    setSettingsForm(siteConfig);
    setPhonesInput(siteConfig.phones.join(', '));
  }, [siteConfig]);

  useEffect(() => {
    if (!homeSections.some((s) => s.id === selectedHomeSectionId) && homeSections.length > 0) {
      setSelectedHomeSectionId(homeSections[0].id);
    }
  }, [homeSections, selectedHomeSectionId]);

  const loadOrders = async () => {
    setOrdersLoading(true);
    try {
      const list = await adminLoadAllOrders();
      setOrders(list);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (!user || !isAuthorizedOwner || !adminUnlocked) return;
    setOrdersLoading(true);
    let initialLoadDone = false;
    const seenIds = new Set<string>();
    const unsub = subscribeAdminOrdersLive((list) => {
      if (!initialLoadDone) {
        for (const o of list) seenIds.add(o.id);
        initialLoadDone = true;
      } else {
        const fresh = list.filter((o) => !seenIds.has(o.id));
        if (fresh.length > 0) {
          for (const o of fresh) seenIds.add(o.id);
          setActivityLog((prev) =>
            [
              ...fresh.map((o) => ({
                id: `act-ord-${o.id}-${Date.now()}`,
                actor: o.name || 'Customer',
                action: 'New Live Order Received',
                details: `#${o.id} · ₹${o.total} · ${o.city || 'India'}`,
                category: 'Order' as const,
                ts: o.ts || Date.now(),
                read: false,
              })),
              ...prev,
            ].slice(0, 60),
          );
        }
      }
      setOrders(list);
      setOrdersLoading(false);
    });
    return () => unsub();
  }, [user, isAuthorizedOwner, adminUnlocked]);

  const syncServerCatalog = async (
    nextProducts: Product[] = products,
  ): Promise<{ ok: boolean; count?: number; lastSyncAt?: number }> => {
    if (!user) return { ok: false };
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/meta/catalog', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ products: nextProducts }),
      });
      if (!res.ok) return { ok: false };
      return (await res.json()) as { ok: boolean; count?: number; lastSyncAt?: number };
    } catch {
      return { ok: false };
    }
  };

  useEffect(() => {
    if (!user || !isAuthorizedOwner || !adminUnlocked) return;
    const timer = window.setTimeout(() => {
      void syncServerCatalog(products);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [user, isAuthorizedOwner, adminUnlocked, products]);

  const customers = useMemo(
    () => deriveCustomersFromOrders(orders, blockedCustomers),
    [orders, blockedCustomers],
  );

  const liveCoupons = useMemo(
    () => mergeRealCouponUsage(coupons, orders),
    [coupons, orders],
  );

  const summary = useMemo(
    () =>
      computeAdminSummary({
        products,
        wholesaleProducts,
        heroSlides,
        wholesaleBanners,
        categories,
        orders,
      }),
    [products, wholesaleProducts, heroSlides, wholesaleBanners, categories, orders],
  );

  const handleRefreshAll = async () => {
    setRefreshing(true);
    try {
      await Promise.all([onRefreshStore(), loadOrders()]);
      logActivity('Store & Orders Refreshed', 'Synced latest Firebase catalog & order records', 'Settings');
      onToast('Store & orders refreshed');
    } finally {
      setRefreshing(false);
    }
  };

  // --- Retail CRUD handlers ---
  const openNewRetailModal = (defaultDept?: string, defaultSubCat?: string) => {
    setRetailEditingId(null);
    setRetailFormError(null);
    const defaultGrp = defaultDept || categories[0]?.id || 'women';
    const subs = getSubcategoriesForDepartment(categories, products, defaultGrp);
    const initialSub =
      defaultSubCat && defaultSubCat !== 'ALL' ? defaultSubCat : subs[0] || 'Sarees';
    setRetailCustomSubMode(Boolean(initialSub && !subs.includes(initialSub)));
    setRetailPhotoUrlInput('');
    setRetailVideoUrlInput('');
    setRetailForm({
      name: '',
      grp: defaultGrp,
      cat: initialSub,
      price: '1999',
      old: '2999',
      fixedPrice: false,
      gstRate: defaultGrp === 'kitchen' ? '18' : '5',
      hsnCode: defaultGrp === 'kitchen' ? '7323' : '5007',
      stock: '15',
      sku: `ZV-${Date.now().toString().slice(-6)}`,
      brand: settingsForm.storeName || 'ZAVRA',
      sizes: 'S, M, L, XL',
      colors: 'Ivory, Gold',
      fabric: '',
      occ: '',
      care: 'Dry Clean Recommended',
      madein: 'India',
      status: 'Active',
      imgs: [],
      videos: [],
      desc: '',
    });
    setRetailEditorOpen(true);
  };

  const openEditRetailModal = (p: Product) => {
    setRetailEditingId(p.id);
    setRetailFormError(null);
    const grp = p.c || 'women';
    const sub = p.s || 'Sarees';
    const subs = getSubcategoriesForDepartment(categories, products, grp);
    setRetailCustomSubMode(Boolean(sub && !subs.includes(sub)));
    setRetailPhotoUrlInput('');
    setRetailVideoUrlInput('');
    setRetailForm({
      name: p.n,
      grp,
      cat: sub,
      price: String(p.p),
      old: String(p.m || p.p),
      fixedPrice: Boolean(p.fixedPrice),
      gstRate: String(p.gstRate ?? 5),
      hsnCode: p.hsnCode || (grp === 'kitchen' ? '7323' : '6204'),
      stock: String(p.st ?? 10),
      sku: p.sku || '',
      brand: p.brand || 'ZAVRA',
      sizes: (p.sz || []).join(', '),
      colors: (p.cl || []).join(', '),
      fabric: p.mat || '',
      occ: p.occ || '',
      care: p.care || '',
      madein: p.orig || 'India',
      status: p.status || 'Active',
      imgs: Array.isArray(p.imgs) ? [...p.imgs] : [],
      videos: Array.isArray(p.videos) ? [...p.videos] : [],
      desc: p.desc || '',
    });
    setRetailEditorOpen(true);
  };

  const handleSaveRetailProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(retailForm.price);
    const old = Number(retailForm.old) || price;
    const stock = Number(retailForm.stock);

    const err = validateAdminProductForm({
      name: retailForm.name,
      cat: retailForm.cat,
      grp: retailForm.grp,
      price,
      old,
      stock,
    });
    if (err) {
      setRetailFormError(err);
      return;
    }

    setRetailFormError(null);
    setRetailSaving(true);

    const sizes = parseCsvList(retailForm.sizes);
    const colors = parseCsvList(retailForm.colors);
    const gallery = appendUniqueMedia(
      retailForm.imgs,
      retailPhotoUrlInput.trim() ? [retailPhotoUrlInput.trim()] : [],
    );
    const resolvedGallery =
      gallery.length > 0
        ? gallery
        : [IM_MAP[`${retailForm.grp}|${retailForm.cat}`]?.[0] || '/assets/zavra/look_1_sarees.jpg'];
    const resolvedVideos = appendUniqueMedia(
      retailForm.videos,
      retailVideoUrlInput.trim() ? [retailVideoUrlInput.trim()] : [],
    );

    const trimmedGrp = retailForm.grp.trim();
    const trimmedSub = retailForm.cat.trim();

    // Ensure any newly entered custom subcategory is registered in the category list too
    if (trimmedSub) {
      onUpdateCategories((prev) =>
        prev.map((c) => {
          if (c.id !== trimmedGrp) return c;
          const exists = c.subs.some((s) => s.toLowerCase() === trimmedSub.toLowerCase());
          return exists ? c : { ...c, subs: [...c.subs, trimmedSub] };
        }),
      );
    }

    let finalId = retailEditingId || `local-${Date.now()}`;
    let syncedCloud = false;

    if (user) {
      try {
        const cloudId = await adminSaveProduct({
          id: retailEditingId || undefined,
          name: retailForm.name.trim(),
          cat: trimmedSub,
          grp: trimmedGrp,
          price,
          old: retailForm.fixedPrice ? price : old > price ? old : price,
          stock,
          desc: retailForm.desc.trim(),
          img: resolvedGallery[0],
          imgs: resolvedGallery,
          videos: resolvedVideos,
          fixedPrice: retailForm.fixedPrice,
          gstRate: Number(retailForm.gstRate) || 5,
          hsnCode: retailForm.hsnCode.trim() || '6204',
          sku: retailForm.sku.trim() || `ZV-${Date.now().toString().slice(-6)}`,
          sizes: sizes.length ? sizes : ['S', 'M', 'L', 'XL'],
          colors: colors.length ? colors : ['Standard'],
          fabric: retailForm.fabric.trim(),
          occ: retailForm.occ.trim(),
          care: retailForm.care.trim(),
          madein: retailForm.madein.trim() || 'India',
          brand: retailForm.brand.trim() || 'ZAVRA',
          status: retailForm.status,
        });
        finalId = retailEditingId?.startsWith('f') ? retailEditingId : `f${cloudId}`;
        syncedCloud = true;
        setSyncNotice(null);
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    } else {
      setSyncNotice('Updated in local preview mode. Sign in with Firebase Admin to sync live.');
    }

    const updatedProduct: Product = {
      id: finalId,
      c: trimmedGrp,
      s: trimmedSub,
      n: retailForm.name.trim(),
      m: retailForm.fixedPrice ? price : old > price ? old : price,
      p: price,
      fixedPrice: retailForm.fixedPrice,
      gstRate: Number(retailForm.gstRate) || 5,
      hsnCode: retailForm.hsnCode.trim() || '6204',
      st: stock,
      sz: sizes.length ? sizes : ['S', 'M', 'L', 'XL'],
      cl: colors.length ? colors : ['Standard'],
      sku: retailForm.sku.trim() || `ZV-${Date.now().toString().slice(-6)}`,
      imgs: resolvedGallery,
      videos: resolvedVideos,
      brand: retailForm.brand.trim() || 'ZAVRA',
      mat: retailForm.fabric.trim() || undefined,
      occ: retailForm.occ.trim() || undefined,
      care: retailForm.care.trim() || undefined,
      orig: retailForm.madein.trim() || 'India',
      desc: retailForm.desc.trim(),
      status: retailForm.status,
    };

    onUpdateProducts((prev) => {
      if (retailEditingId && retailEditingId === finalId) {
        return prev.map((item) => (item.id === retailEditingId ? updatedProduct : item));
      }
      if (retailEditingId) {
        return [updatedProduct, ...prev.filter((item) => item.id !== retailEditingId)];
      }
      return [updatedProduct, ...prev];
    });

    logActivity(
      retailEditingId ? 'Product Updated' : 'Product Added',
      `${updatedProduct.n} (${updatedProduct.c}/${updatedProduct.s}) · ₹${updatedProduct.p} · ${resolvedGallery.length} photo(s), ${resolvedVideos.length} video(s)`,
      'Product',
    );
    setRetailSaving(false);
    setRetailEditorOpen(false);
    onToast(syncedCloud ? `Saved "${updatedProduct.n}" to Cloud` : `Saved "${updatedProduct.n}"`);
  };

  const handleToggleProductVisibility = async (p: Product) => {
    const nextStatus = !p.status || p.status === 'Active' ? 'Hidden' : 'Active';
    onUpdateProducts((prev) =>
      prev.map((item) => (item.id === p.id ? { ...item, status: nextStatus } : item)),
    );
    if (user) {
      try {
        await adminSaveProduct({
          id: p.id,
          name: p.n,
          cat: p.s,
          grp: p.c,
          price: p.p,
          old: p.m,
          stock: p.st ?? 0,
          desc: p.desc || '',
          img: p.imgs?.[0] || '',
          imgs: p.imgs || [],
          videos: p.videos || [],
          fixedPrice: p.fixedPrice,
          gstRate: p.gstRate,
          hsnCode: p.hsnCode,
          sku: p.sku,
          sizes: p.sz,
          colors: p.cl,
          fabric: p.mat,
          occ: p.occ,
          care: p.care,
          madein: p.orig,
          brand: p.brand,
          status: nextStatus,
        });
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    }
    logActivity('Product Visibility Changed', `"${p.n}" set to ${nextStatus}`, 'Product');
    onToast(`"${p.n}" is now ${nextStatus === 'Active' ? 'Visible on Storefront' : 'Hidden'}`);
  };

  const handleQuickUpdateStock = async (productId: string, nextStock: number) => {
    const cleanStock = Math.max(0, nextStock);
    const target = products.find((p) => p.id === productId);
    onUpdateProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, st: cleanStock } : p)),
    );
    if (user && target) {
      try {
        await adminSaveProduct({
          id: target.id,
          name: target.n,
          cat: target.s,
          grp: target.c,
          price: target.p,
          old: target.m,
          stock: cleanStock,
          desc: target.desc || '',
          img: target.imgs?.[0] || '',
          imgs: target.imgs || [],
          videos: target.videos || [],
          fixedPrice: target.fixedPrice,
          gstRate: target.gstRate,
          hsnCode: target.hsnCode,
          sku: target.sku,
          sizes: target.sz,
          colors: target.cl,
          status: target.status || 'Active',
        });
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    }
    if (target) {
      logActivity('Stock Restocked', `${target.n} stock updated to ${cleanStock} units`, 'Product');
    }
    onToast(`Updated stock to ${cleanStock} units`);
  };

  const handleBulkRetailUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = retailBulkCsv
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const created: Product[] = [];
    for (const [idx, line] of lines.entries()) {
      const [name, grp, cat, priceStr, mrpStr, stockStr, fixedStr, gstStr, desc] = line
        .split(',')
        .map((s) => (s || '').trim());
      if (!name) continue;
      const price = Math.max(1, Number(priceStr) || 1499);
      const mrp = Math.max(price, Number(mrpStr) || price);
      const stock = Math.max(0, Number(stockStr) || 10);
      const fixedPrice = ['yes', 'true', 'fixed', '1'].includes((fixedStr || '').toLowerCase());
      const gstRate = Number(gstStr) || 5;
      const cleanGrp = grp || 'women';
      const cleanCat = cat || 'Sarees';
      const sku = `ZV-CSV-${Date.now().toString().slice(-4)}-${idx + 1}`;
      const imgUrl = IM_MAP[`${cleanGrp}|${cleanCat}`]?.[0] || '/assets/zavra/look_1_sarees.jpg';
      let id = `local-csv-${Date.now()}-${idx}`;
      if (user) {
        try {
          const cloudId = await adminSaveProduct({
            name,
            cat: cleanCat,
            grp: cleanGrp,
            price,
            old: fixedPrice ? price : mrp,
            stock,
            desc: desc || `${name} crafted by ZAVRA.`,
            img: imgUrl,
            imgs: [imgUrl],
            sku,
            sizes: ['S', 'M', 'L', 'XL'],
            colors: ['Standard'],
            brand: 'ZAVRA',
            status: 'Active',
          });
          id = `f${cloudId}`;
        } catch {
          // Fallback to local id
        }
      }
      created.push({
        id,
        n: name,
        c: cleanGrp,
        s: cleanCat,
        p: price,
        m: fixedPrice ? price : mrp,
        fixedPrice,
        gstRate,
        hsnCode: cleanGrp === 'kitchen' ? '7323' : '6204',
        st: stock,
        sz: ['S', 'M', 'L', 'XL'],
        cl: ['Standard'],
        sku,
        imgs: [imgUrl],
        brand: 'ZAVRA',
        desc: desc || `${name} crafted by ZAVRA.`,
        status: 'Active',
      });
    }
    if (created.length === 0) {
      onToast('No valid product rows found.');
      return;
    }
    onUpdateProducts((prev) => [...created, ...prev]);
    logActivity('Bulk CSV Upload', `Added ${created.length} retail SKUs via CSV`, 'Product');
    setRetailBulkCsv('');
    setRetailBulkModalOpen(false);
    onToast(`Uploaded ${created.length} product(s) to catalogue`);
  };

  const handleDeleteRetailProduct = async (p: Product) => {
    onUpdateProducts((prev) => prev.filter((item) => item.id !== p.id));
    logActivity('Product Deleted', `Removed "${p.n}" (${p.sku})`, 'Product');
    if (user && p.id.startsWith('f')) {
      try {
        await adminDeleteProduct(p.id);
        setSyncNotice(null);
        onToast(`Deleted "${p.n}" from Firebase`);
        return;
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    }
    onToast(`Removed "${p.n}"`);
  };

  // --- Wholesale CRUD handlers ---
  const openNewWholesaleModal = () => {
    setWsEditingId(null);
    setWsFormError(null);
    setWsPhotoUrlInput('');
    setWsVideoUrlInput('');
    setWsForm({
      name: '',
      cat: wsCatFilter !== 'all' ? wsCatFilter : WHOLESALE_CATEGORIES[0]?.id || 'saree',
      sub: '',
      price: '550',
      unit: 'piece',
      moq: '10',
      lead: '3-5 Days',
      fabric: '',
      sizes: 'Free Size',
      colors: 'Assorted Set',
      mfg: 'ZAVRA Atelier Surat',
      madein: 'India',
      on: true,
      imgs: [],
      videos: [],
      desc: '',
    });
    setWsEditorOpen(true);
  };

  const openEditWholesaleModal = (w: WholesaleProduct) => {
    setWsEditingId(w.id);
    setWsFormError(null);
    setWsPhotoUrlInput('');
    setWsVideoUrlInput('');
    setWsForm({
      name: w.name,
      cat: w.cat,
      sub: w.sub || '',
      price: String(w.price),
      unit: w.unit || 'piece',
      moq: String(w.moq || 10),
      lead: w.lead || '3-5 Days',
      fabric: w.fabric || '',
      sizes: w.sizes || '',
      colors: w.colors || '',
      mfg: w.mfg || 'ZAVRA Atelier',
      madein: w.madein || 'India',
      on: w.on !== false,
      imgs: Array.isArray(w.imgs) ? [...w.imgs] : [],
      videos: Array.isArray(w.videos) ? [...w.videos] : [],
      desc: w.desc || '',
    });
    setWsEditorOpen(true);
  };

  const handleSaveWholesaleProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(wsForm.price);
    const moq = Number(wsForm.moq);
    const err = validateAdminWholesaleForm({
      name: wsForm.name,
      cat: wsForm.cat,
      price,
      moq,
    });
    if (err) {
      setWsFormError(err);
      return;
    }

    setWsFormError(null);
    setWsSaving(true);

    const id = wsEditingId || `wp_${Date.now()}`;
    const gallery = appendUniqueMedia(
      wsForm.imgs,
      wsPhotoUrlInput.trim() ? [wsPhotoUrlInput.trim()] : [],
    );
    const fallbackImg = WHOLESALE_DEF_IMGS[wsForm.cat] || '';
    const resolvedImgs = gallery.length > 0 ? gallery : fallbackImg ? [fallbackImg] : [];
    const resolvedVideos = appendUniqueMedia(
      wsForm.videos,
      wsVideoUrlInput.trim() ? [wsVideoUrlInput.trim()] : [],
    );

    const saved: WholesaleProduct = {
      id,
      name: wsForm.name.trim(),
      cat: wsForm.cat,
      sub: wsForm.sub.trim(),
      price,
      unit: wsForm.unit.trim() || 'piece',
      moq,
      lead: wsForm.lead.trim() || '3-5 Days',
      fabric: wsForm.fabric.trim(),
      sizes: wsForm.sizes.trim(),
      colors: wsForm.colors.trim(),
      mfg: wsForm.mfg.trim(),
      madein: wsForm.madein.trim() || 'India',
      on: wsForm.on,
      imgs: resolvedImgs,
      videos: resolvedVideos,
      desc: wsForm.desc.trim(),
      ord: Date.now(),
    };

    let synced = false;
    if (user) {
      try {
        await adminSaveWholesaleProduct(saved);
        synced = true;
        setSyncNotice(null);
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    }

    onUpdateWholesaleProducts((prev) => {
      const exists = prev.some((x) => x.id === id);
      return exists ? prev.map((x) => (x.id === id ? saved : x)) : [saved, ...prev];
    });
    logActivity(
      wsEditingId ? 'Wholesale Lot Updated' : 'Wholesale Lot Added',
      `${saved.name} · MOQ ${saved.moq} ${saved.unit || 'pcs'}`,
      'Product',
    );

    setWsSaving(false);
    setWsEditorOpen(false);
    onToast(synced ? `Saved bulk lot "${saved.name}" to Cloud` : `Saved bulk lot "${saved.name}"`);
  };

  const handleToggleWholesaleActive = async (w: WholesaleProduct) => {
    const next = { ...w, on: w.on === false };
    onUpdateWholesaleProducts((prev) => prev.map((x) => (x.id === w.id ? next : x)));
    if (user) {
      try {
        await adminSaveWholesaleProduct(next);
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    }
    logActivity('Wholesale Status Updated', `${w.name} marked ${next.on ? 'Active' : 'Paused'}`, 'Product');
    onToast(`${w.name} marked ${next.on ? 'Active' : 'Paused'}`);
  };

  const handleDeleteWholesaleProduct = async (w: WholesaleProduct) => {
    onUpdateWholesaleProducts((prev) => prev.filter((x) => x.id !== w.id));
    logActivity('Wholesale Lot Removed', `Deleted "${w.name}"`, 'Product');
    if (user && w.id.startsWith('wp_')) {
      try {
        await adminDeleteWholesaleProduct(w.id);
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    }
    onToast(`Removed bulk lot "${w.name}"`);
  };

  // --- Banners & Slides handlers ---
  const openSlideEditor = (slide?: HeroSlide, idx?: number) => {
    setSlideEditIndex(typeof idx === 'number' ? idx : null);
    setSlideForm(
      slide || {
        id: '',
        title: '',
        sub: 'ZAVRA EXCLUSIVE COLLECTION',
        cta: 'Buy Now',
        link: '#c-women',
        img: '',
      },
    );
    setSlideEditorOpen(true);
  };

  const handleSaveHeroSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slideForm.title.trim()) return;
    let finalId = slideForm.id;
    if (user) {
      try {
        finalId = await adminSaveHeroSlide(slideForm);
        setSyncNotice(null);
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    }
    const nextSlide: HeroSlide = {
      ...slideForm,
      id: finalId || `slide-${Date.now()}`,
      img: slideForm.img ? withBase(slideForm.img) : undefined,
    };
    onUpdateHeroSlides((prev) => {
      if (slideEditIndex !== null) {
        return prev.map((s, idx) => (idx === slideEditIndex ? nextSlide : s));
      }
      return [...prev, nextSlide];
    });
    logActivity('Hero Banner Saved', `Updated hero banner "${nextSlide.title}"`, 'Marketing');
    setSlideEditorOpen(false);
    onToast(`Saved hero slide "${nextSlide.title}"`);
  };

  const handleDeleteHeroSlide = async (slide: HeroSlide, idx: number) => {
    onUpdateHeroSlides((prev) => prev.filter((_, i) => i !== idx));
    logActivity('Hero Banner Deleted', `Deleted hero banner "${slide.title}"`, 'Marketing');
    if (user && slide.id && !slide.id.startsWith('women-') && !slide.id.startsWith('men-') && !slide.id.startsWith('slide-')) {
      try {
        await adminDeleteHeroSlide(slide.id);
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    }
    onToast(`Deleted hero slide "${slide.title}"`);
  };

  const openWsBannerEditor = (banner?: WholesaleBanner) => {
    setWsBannerForm(
      banner || {
        id: `wsl_${Date.now()}`,
        slot: wholesaleBanners.length + 1,
        img: '',
        link: '#wc-saree',
      },
    );
    setWsBannerEditorOpen(true);
  };

  const handleSaveWsBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsBannerForm.img.trim()) return;
    const saved: WholesaleBanner = {
      ...wsBannerForm,
      id: wsBannerForm.id || `wsl_${Date.now()}`,
      img: withBase(wsBannerForm.img.trim()),
    };
    if (user) {
      try {
        await adminSaveWholesaleBanner(saved);
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    }
    onUpdateWholesaleBanners((prev) => {
      const exists = prev.some((b) => b.id === saved.id);
      return exists ? prev.map((b) => (b.id === saved.id ? saved : b)) : [...prev, saved];
    });
    logActivity('Wholesale Banner Saved', `Slot #${saved.slot} updated`, 'Marketing');
    setWsBannerEditorOpen(false);
    onToast('Saved wholesale banner');
  };

  const handleDeleteWsBanner = async (id: string) => {
    onUpdateWholesaleBanners((prev) => prev.filter((b) => b.id !== id));
    logActivity('Wholesale Banner Removed', `Removed banner ${id}`, 'Marketing');
    if (user) {
      try {
        await adminDeleteWholesaleBanner(id);
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    }
    onToast('Removed wholesale banner');
  };

  // --- Categories & Home Catalogue handlers ---
  const syncCategoriesToCloud = async (nextCats: CategoryGroup[]) => {
    if (!user) return;
    try {
      await adminSaveCategoriesBundle(nextCats);
    } catch (errObj) {
      setSyncNotice(describeSyncResult(errObj));
    }
  };

  const handleAddMainCategory = ({ name, img }: { name: string; img?: string }) => {
    const id = slugify(name) || `cat-${Date.now()}`;
    if (categories.some((c) => c.id === id)) {
      onToast(`Category "${name}" already exists`);
      return;
    }
    const nextCats = [...categories, { id, n: name, subs: [], img, active: true }];
    onUpdateCategories(nextCats);
    void syncCategoriesToCloud(nextCats);
    logActivity('Category Created', `Added main category "${name}"`, 'Category');
    onToast(`Created category "${name}"`);
  };

  const handleRemoveMainCategory = (grpId: string) => {
    const nextCats = categories.filter((c) => c.id !== grpId);
    onUpdateCategories(nextCats);
    void syncCategoriesToCloud(nextCats);
    logActivity('Category Removed', `Removed department "${grpId}"`, 'Category');
    onToast('Removed category');
  };

  const handleAddSubCategory = async ({
    grpId,
    name,
    img,
    desc,
  }: {
    grpId: string;
    name: string;
    img?: string;
    desc?: string;
  }) => {
    const docId = `cat_${slugify(`${grpId}-${name}`)}`;
    const nextCats = categories.map((grp) => {
      if (grp.id !== grpId) return grp;
      const subs = grp.subs.includes(name) ? grp.subs : [...grp.subs, name];
      return {
        ...grp,
        subs,
        subMeta: {
          ...(grp.subMeta || {}),
          [name]: { img, desc, active: true },
        },
      };
    });
    onUpdateCategories(nextCats);
    if (user) {
      try {
        await Promise.all([
          adminSaveCategoryDoc(docId, {
            group: grpId,
            en: name,
            ord: Date.now(),
          }),
          adminSaveCategoriesBundle(nextCats),
        ]);
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    }
    logActivity('Subcategory Added', `Added "${name}" under ${grpId}`, 'Category');
    onToast(`Added "${name}" subcategory`);
  };

  const handleBulkAddSubCategories = (
    rows: { grpId: string; name: string; desc?: string }[],
  ) => {
    const nextCats = categories.map((grp) => {
      const matching = rows.filter((r) => r.grpId === grp.id);
      if (matching.length === 0) return grp;
      const nextSubs = [...grp.subs];
      const nextMeta = { ...(grp.subMeta || {}) };
      for (const r of matching) {
        if (!nextSubs.includes(r.name)) nextSubs.push(r.name);
        if (r.desc) nextMeta[r.name] = { ...(nextMeta[r.name] || {}), desc: r.desc };
      }
      return { ...grp, subs: nextSubs, subMeta: nextMeta };
    });
    onUpdateCategories(nextCats);
    void syncCategoriesToCloud(nextCats);
    logActivity('Bulk Subcategories Uploaded', `Added ${rows.length} subcategories via CSV`, 'Category');
    onToast(`Uploaded ${rows.length} subcategories`);
  };

  const handleRemoveSubCategory = (grpId: string, subName: string) => {
    const nextCats = categories.map((grp) =>
      grp.id === grpId
        ? { ...grp, subs: grp.subs.filter((s) => s !== subName) }
        : grp,
    );
    onUpdateCategories(nextCats);
    void syncCategoriesToCloud(nextCats);
    logActivity('Subcategory Removed', `Removed "${subName}" from ${grpId}`, 'Category');
    onToast(`Removed subcategory "${subName}"`);
  };

  const currentHomeSection = useMemo(
    () => homeSections.find((s) => s.id === selectedHomeSectionId) || homeSections[0],
    [homeSections, selectedHomeSectionId],
  );

  const openTileEditor = (idx: number | null) => {
    setTileEditIdx(idx);
    if (idx !== null && currentHomeSection?.tiles[idx]) {
      const t = currentHomeSection.tiles[idx];
      setTileForm({
        n: t.n,
        subtitle: t.subtitle || '',
        img: t.img,
        link: t.link || `#t-${slugify(t.n)}`,
      });
    } else {
      setTileForm({
        n: '',
        subtitle: '',
        img: '',
        link: '',
      });
    }
    setTileEditorOpen(true);
  };

  const handleSaveHomeTile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentHomeSection || !tileForm.n.trim()) return;
    const nextTile = {
      n: tileForm.n.trim(),
      subtitle: tileForm.subtitle.trim() || undefined,
      img: withBase(tileForm.img.trim() || '/assets/zavra/look_1_sarees.jpg'),
      link: tileForm.link.trim() || `#t-${slugify(tileForm.n)}`,
    };
    const nextSections = homeSections.map((sec) => {
      if (sec.id !== currentHomeSection.id) return sec;
      const tiles = [...sec.tiles];
      if (tileEditIdx !== null) {
        tiles[tileEditIdx] = { ...tiles[tileEditIdx], ...nextTile };
      } else {
        tiles.push(nextTile);
      }
      return { ...sec, tiles };
    });
    onUpdateHomeSections(nextSections);
    setTileEditorOpen(false);
    if (user) {
      try {
        await adminSaveHomeCatalogue(nextSections);
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    }
    logActivity('Homepage Tile Saved', `Updated "${nextTile.n}" in ${currentHomeSection.t}`, 'Category');
    onToast(`Updated catalogue section "${currentHomeSection.t}"`);
  };

  const handleDeleteHomeTile = async (secId: string, tileIdx: number) => {
    const nextSections = homeSections.map((sec) =>
      sec.id === secId
        ? { ...sec, tiles: sec.tiles.filter((_, idx) => idx !== tileIdx) }
        : sec,
    );
    onUpdateHomeSections(nextSections);
    if (user) {
      try {
        await adminSaveHomeCatalogue(nextSections);
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    }
    logActivity('Homepage Tile Removed', `Removed tile #${tileIdx + 1} from ${secId}`, 'Category');
    onToast('Removed catalogue tile');
  };

  const handleSaveWholesaleCatCover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsCatEditId) return;
    const found = WHOLESALE_CATEGORIES.find((c) => c.id === wsCatEditId);
    if (found && wsCatEditForm.displayName.trim()) {
      found.displayName = wsCatEditForm.displayName.trim();
    }
    if (wsCatEditForm.img.trim()) {
      onUpdateWholesaleCatImages((prev) => ({
        ...prev,
        [wsCatEditId]: withBase(wsCatEditForm.img.trim()),
      }));
    }
    if (user) {
      try {
        await adminSaveWholesaleCatOverride(wsCatEditId, {
          cat: wsCatEditId,
          name: wsCatEditForm.displayName.trim() || undefined,
          img: wsCatEditForm.img.trim() || undefined,
          link: wsCatEditForm.link.trim() || undefined,
        });
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    }
    logActivity('Wholesale Cover Updated', `Updated cover for ${wsCatEditId}`, 'Category');
    setWsCatEditId(null);
    onToast('Updated wholesale category cover');
  };

  // --- Orders, Returns, Support & Customer Handlers ---
  const handleOrderStatusChange = async (orderId: string, nextStatus: string) => {
    const target = orders.find((o) => o.id === orderId);
    const smsText = target
      ? buildOrderSmsText({ ...target, status: nextStatus })
      : `ZAVRA: Your order #${orderId} is now ${nextStatus}.`;
    const nowTs = Date.now();
    const prevHistory = Array.isArray(target?.statusHistory) ? target.statusHistory : [];
    const nextHistory = [
      ...prevHistory,
      {
        status: nextStatus,
        title: nextStatus === 'Confirmed' ? 'Order Confirmed' : nextStatus,
        subtitle:
          target?.selectedCourier && target.selectedCourier !== 'Admin Dispatch Pending'
            ? `Updated by ZAVRA Dispatch (${target.selectedCourier})`
            : `Order marked ${nextStatus} by ZAVRA Dispatch`,
        ts: nowTs,
      },
    ];
    const patch: Partial<OrderRecord> = {
      status: nextStatus,
      statusHistory: nextHistory,
      smsSent: settingsForm.autoSmsOnOrder !== false,
      smsMessage: smsText,
      smsSentAt: nowTs,
    };
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, ...patch } : o)),
    );
    logActivity(
      'Order Status Updated',
      `Order #${orderId} → ${nextStatus}${settingsForm.autoSmsOnOrder !== false ? ' (Auto-SMS queued)' : ''}`,
      'Order',
    );
    try {
      await adminUpdateOrderRecord(orderId, patch).catch(() =>
        adminUpdateOrderStatus(orderId, nextStatus),
      );
      onToast(`Order #${orderId} → ${nextStatus}`);
    } catch (errObj) {
      setSyncNotice(describeSyncResult(errObj));
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    if (expandedOrderId === orderId) setExpandedOrderId(null);
    logActivity('Order Removed', `Deleted order #${orderId}`, 'Order');
    try {
      await adminDeleteOrder(orderId);
      onToast(`Removed order #${orderId}`);
    } catch (errObj) {
      setSyncNotice(describeSyncResult(errObj));
      onToast(`Removed order #${orderId} locally`);
    }
  };

  const handleMarkSmsSent = async (orderId: string, smsMessage: string) => {
    const patch: Partial<OrderRecord> = {
      smsSent: true,
      smsMessage,
      smsSentAt: Date.now(),
    };
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...patch } : o)));
    logActivity('Customer SMS Dispatched', `Sent SMS for order #${orderId}`, 'Order');
    try {
      await adminUpdateOrderRecord(orderId, patch);
    } catch {
      // Updated locally
    }
    onToast(`SMS prepared for order #${orderId}`);
  };

  const handleOrderCourierChange = async (orderId: string, courierName: string) => {
    if (!courierName) return;
    const target = orders.find((o) => o.id === orderId);
    const prevHistory = Array.isArray(target?.statusHistory) ? target.statusHistory : [];
    const patch: Partial<OrderRecord> = {
      selectedCourier: courierName,
      statusHistory: [
        ...prevHistory,
        {
          status: target?.status || 'Confirmed',
          title: 'Delivery Partner Assigned',
          subtitle: `Assigned courier: ${courierName}`,
          ts: Date.now(),
        },
      ],
    };
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...patch } : o)));
    logActivity('Delivery Partner Assigned', `Order #${orderId} → ${courierName}`, 'Order');
    try {
      await adminUpdateOrderRecord(orderId, patch);
      onToast(`Delivery Partner set to ${courierName}`);
    } catch (errObj) {
      setSyncNotice(describeSyncResult(errObj));
      onToast(`Assigned ${courierName} locally`);
    }
  };

  const handleUpdateReturnStatus = (id: string, nextStatus: ReturnRequest['status']) => {
    setReturns((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)),
    );
    logActivity('Return Request Updated', `${id} marked ${nextStatus}`, 'Order');
    onToast(`Return ${id} → ${nextStatus === 'Completed' ? 'Refunded' : nextStatus}`);
  };

  const handleReplyTicket = (ticketId: string, replyText: string, resolve = false) => {
    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setSupportTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: resolve ? 'Resolved' : t.status === 'New' ? 'In Progress' : t.status,
              messages: [...t.messages, { sender: 'Admin', text: replyText, time: timeLabel }],
            }
          : t,
      ),
    );
    logActivity('Support Reply Sent', `Replied to ticket ${ticketId}`, 'Support');
    onToast(`Sent reply on ${ticketId}`);
  };

  const handleUpdateTicketStatus = (ticketId: string, nextStatus: SupportTicket['status']) => {
    setSupportTickets((prev) =>
      prev.map((t) => (t.id === ticketId ? { ...t, status: nextStatus } : t)),
    );
    logActivity('Support Ticket Updated', `Ticket ${ticketId} → ${nextStatus}`, 'Support');
    onToast(`Ticket ${ticketId} → ${nextStatus}`);
  };

  const handleToggleBlockCustomer = (customerKey: string, name: string) => {
    const currentlyBlocked = Boolean(blockedCustomers[customerKey]);
    setBlockedCustomers((prev) => ({ ...prev, [customerKey]: !currentlyBlocked }));
    logActivity(
      currentlyBlocked ? 'Customer Unblocked' : 'Customer Blocked',
      `${name} (${customerKey})`,
      'Support',
    );
    onToast(`${name} is now ${currentlyBlocked ? 'Active' : 'Blocked'}`);
  };

  // --- Settings & Backup handlers ---
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSaving(true);
    const updated: SiteConfig = {
      ...settingsForm,
      phones: parseCsvList(phonesInput),
    };
    onUpdateSiteConfig(updated);
    logActivity('Website Settings Saved', `Updated live config for ${updated.storeName}`, 'Settings');
    if (user) {
      try {
        await adminSaveSiteConfig(updated);
        setSyncNotice(null);
        onToast('Site settings saved to live store');
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
        onToast('Settings saved locally');
      }
    } else {
      onToast('Settings applied in local preview');
    }
    setSettingsSaving(false);
  };

  const handleExportBackup = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      store: settingsForm.storeName || 'ZAVRA',
      products,
      categories,
      homeSections,
      heroSlides,
      wholesaleProducts,
      wholesaleBanners,
      wholesaleCatImages,
      siteConfig: settingsForm,
      adminExt: {
        deliveryPartners,
        paymentGateways,
        coupons,
        marketingLinks,
        gstSettlements,
        adCampaigns,
        adPixelConfig,
        returns,
        supportTickets,
      },
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `zavra-store-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    logActivity('JSON Backup Exported', 'Downloaded complete ZAVRA storefront backup', 'Settings');
    onToast('Downloaded full JSON backup');
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (Array.isArray(parsed.products)) onUpdateProducts(parsed.products as Product[]);
      if (Array.isArray(parsed.categories)) {
        const nextCats = parsed.categories as CategoryGroup[];
        onUpdateCategories(nextCats);
        void syncCategoriesToCloud(nextCats);
      }
      if (Array.isArray(parsed.homeSections)) {
        onUpdateHomeSections(parsed.homeSections as HomeSection[]);
      }
      if (Array.isArray(parsed.heroSlides)) {
        onUpdateHeroSlides(parsed.heroSlides as HeroSlide[]);
      }
      if (Array.isArray(parsed.wholesaleProducts)) {
        onUpdateWholesaleProducts(parsed.wholesaleProducts as WholesaleProduct[]);
      }
      if (parsed.siteConfig && typeof parsed.siteConfig === 'object') {
        const cfg = parsed.siteConfig as SiteConfig;
        onUpdateSiteConfig(cfg);
        setSettingsForm(cfg);
        if (user) void adminSaveSiteConfig(cfg);
      }
      logActivity('Backup Restored', `Imported snapshot from ${file.name}`, 'Settings');
      onToast('Restored store configuration from JSON backup');
    } catch {
      onToast('Invalid JSON backup file');
    }
  };

  // --- Strict 2-Layer Admin Security Gate Handlers ---
  const triggerFailedGateAttempt = () => {
    const nextAttempts = failedGateAttempts + 1;
    setFailedGateAttempts(nextAttempts);
    const remainingMs = computeLockoutRemainingMs(nextAttempts, Date.now());
    if (remainingMs > 0 || nextAttempts >= ADMIN_MAX_FAILED_ATTEMPTS) {
      setLockoutUntilMs(Date.now() + ADMIN_LOCKOUT_MS);
    }
  };

  const handleAdminEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSeconds > 0) return;
    setAuthError(null);
    const emailClean = loginEmail.trim().toLowerCase();
    if (!isAuthorizedAdminEmail(emailClean, adminVault?.allowedEmails || [])) {
      triggerFailedGateAttempt();
      setAuthError('Access denied: This email is not in the authorized ZAVRA owner list.');
      return;
    }
    setAuthBusy(true);
    try {
      await loginWithEmail(emailClean, loginPassword);
      setFailedGateAttempts(0);
      setLockoutUntilMs(null);
      onToast('Owner verified — complete Security PIN verification to enter');
    } catch (errObj) {
      triggerFailedGateAttempt();
      setAuthError(errObj instanceof Error ? errObj.message : 'Sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminGoogleLogin = async () => {
    if (lockoutSeconds > 0) return;
    setAuthError(null);
    setAuthBusy(true);
    try {
      const signedIn = await loginWithGoogle();
      if (!isAuthorizedAdminEmail(signedIn.email, adminVault?.allowedEmails || [])) {
        setAuthError('Access denied: Customer Google accounts cannot access ZAVRA Admin.');
      } else {
        setFailedGateAttempts(0);
        setLockoutUntilMs(null);
        onToast('Owner Google account verified — verify Security PIN');
      }
    } catch (errObj) {
      setAuthError(errObj instanceof Error ? errObj.message : 'Google sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSetupPin = async (pin: string, confirmPin: string) => {
    setAuthError(null);
    const validationErr = validateAdminPinSetup(pin, confirmPin);
    if (validationErr) {
      setAuthError(validationErr);
      return;
    }
    setAuthBusy(true);
    try {
      const salt = generateSecuritySalt();
      const pinHash = await hashSecurityPin(pin, salt);
      const nextVault: AdminSecurityVault = {
        pinSalt: salt,
        pinHash,
        allowedEmails: adminVault?.allowedEmails || [],
        updatedAt: Date.now(),
        updatedBy: user?.email || 'Owner',
      };
      await saveAdminSecurityVault(nextVault);
      setAdminVault(nextVault);
      setFailedGateAttempts(0);
      setLockoutUntilMs(null);
      setAdminUnlocked(true);
      logActivity('Owner PIN Vault Activated', 'Two-layer owner PIN lock configured', 'Settings');
      onToast('Owner Security PIN lock activated');
    } catch (errObj) {
      setAuthError(errObj instanceof Error ? errObj.message : 'Could not save Security PIN.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyPin = async (pin: string) => {
    if (lockoutSeconds > 0 || !adminVault?.pinHash) return;
    setAuthError(null);
    setAuthBusy(true);
    try {
      const ok = await verifySecurityPin(pin, adminVault.pinSalt, adminVault.pinHash);
      if (!ok) {
        triggerFailedGateAttempt();
        setAuthError('Incorrect Owner Security PIN.');
        return;
      }
      setFailedGateAttempts(0);
      setLockoutUntilMs(null);
      setAdminUnlocked(true);
      onToast('Admin panel unlocked');
    } catch {
      setAuthError('Security verification failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUpdateAdminPin = async (
    currentPin: string,
    newPin: string,
    confirmPin: string,
  ): Promise<string | null> => {
    if (adminVault?.pinHash) {
      const validCurrent = await verifySecurityPin(
        currentPin,
        adminVault.pinSalt,
        adminVault.pinHash,
      );
      if (!validCurrent) {
        return 'Current Security PIN is incorrect.';
      }
    }
    const validationErr = validateAdminPinSetup(newPin, confirmPin);
    if (validationErr) return validationErr;

    const salt = generateSecuritySalt();
    const pinHash = await hashSecurityPin(newPin, salt);
    const nextVault: AdminSecurityVault = {
      pinSalt: salt,
      pinHash,
      allowedEmails: adminVault?.allowedEmails || [],
      updatedAt: Date.now(),
      updatedBy: user?.email || 'Owner',
    };
    await saveAdminSecurityVault(nextVault);
    setAdminVault(nextVault);
    logActivity('Owner PIN Changed', 'Updated two-layer Admin Security PIN', 'Settings');
    onToast('Admin Security PIN updated');
    return null;
  };

  const handleUpdateAllowedEmails = async (emails: string[]) => {
    const clean = normalizeEmailList(emails);
    const nextVault: AdminSecurityVault = {
      pinSalt: adminVault?.pinSalt || '',
      pinHash: adminVault?.pinHash || '',
      allowedEmails: clean,
      updatedAt: Date.now(),
      updatedBy: user?.email || 'Owner',
    };
    await saveAdminSecurityVault(nextVault);
    setAdminVault(nextVault);
    logActivity('Owner Allowlist Updated', `${clean.length} additional owner email(s) saved`, 'Settings');
    onToast('Authorized admin email list saved');
  };

  const handleLockAdminPanel = () => {
    setAdminUnlocked(false);
    setAuthError(null);
    onToast('Admin panel locked');
  };

  const handleAdminSignOut = () => {
    setAdminUnlocked(false);
    setAuthError(null);
    void logoutUser();
    onToast('Signed out & locked Admin Panel');
  };

  const gateMode: AdminGateMode = !user
    ? 'login'
    : !isAuthorizedOwner
      ? 'denied'
      : !adminVault?.pinHash
        ? 'pin-setup'
        : 'pin-verify';

  // Strictly block automatic entry into Admin Panel until both Owner Auth & PIN Lock pass
  if (!user || !isAuthorizedOwner || !adminUnlocked) {
    return (
      <AdminLoginScreen
        gateMode={gateMode}
        signedInEmail={user?.email}
        loginEmail={loginEmail}
        loginPassword={loginPassword}
        authBusy={authBusy}
        authError={authError}
        lockoutSeconds={lockoutSeconds}
        onEmailChange={setLoginEmail}
        onPasswordChange={setLoginPassword}
        onSubmitEmail={(e) => void handleAdminEmailLogin(e)}
        onGoogleLogin={() => void handleAdminGoogleLogin()}
        onSetupPin={handleSetupPin}
        onVerifyPin={handleVerifyPin}
        onSignOut={handleAdminSignOut}
        onNavigate={onNavigate}
      />
    );
  }

  const unreadNotifCount = activityLog.filter((a) => !a.read).length;

  const PRODUCT_SUB_LINKS: { id: AdminSectionTab; label: string; count?: number }[] = [
    { id: 'retail', label: 'All Products', count: products.length },
    { id: 'women-section', label: 'Women' },
    { id: 'men-section', label: 'Men' },
    { id: 'kids-section', label: 'Toys' },
    { id: 'kitchen-section', label: 'Kitchen Equipment Decoration' },
    { id: 'wholesale', label: 'Wholesale and Bulk Orders', count: wholesaleProducts.length },
    { id: 'inventory', label: 'Inventory & Stock' },
  ];

  const NAV_PRIMARY: {
    id: AdminSectionTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }[] = [
    { id: 'catalogue', label: 'Categories', icon: <FolderTree className="w-4 h-4" />, count: summary.subCategoryCount },
    { id: 'wholesale', label: 'Wholesale and Bulk Orders', icon: <Boxes className="w-4 h-4" />, count: summary.wholesaleCount },
    { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
    { id: 'logistics', label: 'Payment & Delivery', icon: <CreditCard className="w-4 h-4" />, count: paymentGateways.filter((g) => g.active).length },
    { id: 'ads', label: 'Ads Campaign', icon: <Megaphone className="w-4 h-4" />, count: adCampaigns.filter((a) => a.status === 'Active').length },
    { id: 'integrations', label: 'Marketing & Integrations', icon: <Globe className="w-4 h-4" /> },
    { id: 'banners', label: 'Coupons & Banners', icon: <Tag className="w-4 h-4" />, count: coupons.filter((c) => c.active).length },
    { id: 'sales', label: 'Sales Reports', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'gst', label: 'GST & Settlements', icon: <ReceiptText className="w-4 h-4" /> },
    { id: 'support', label: 'Support Tickets', icon: <Headphones className="w-4 h-4" />, count: supportTickets.filter((t) => t.status === 'New').length || undefined },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" />, count: unreadNotifCount || undefined },
    { id: 'settings', label: 'Website Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'profile', label: 'Admin Profile', icon: <UserIcon className="w-4 h-4" /> },
  ];

  const isProductTab = [
    'retail',
    'women-section',
    'men-section',
    'kids-section',
    'kitchen-section',
    'inventory',
  ].includes(activeTab);

  const isOrderTab = activeTab === 'orders' || activeTab === 'returns';

  const selectTab = (tab: AdminSectionTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setNotifPopoverOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalSearch.trim();
    if (!q) return;
    setRetailSearch(q);
    selectTab('retail');
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#2E0A68] via-[#4C1D95] to-[#37107A] text-white">
      <div className="px-4 h-16 border-b border-white/10 flex items-center justify-between shrink-0">
        <ZavraShoppingLogo
          variant="light"
          size="md"
          subtitle="Shop Smart, Live Better"
        />
        <button
          type="button"
          aria-label="Close admin sidebar"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-purple-100 hover:bg-white/10 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label="Admin sections" className="flex-1 px-3 py-3 space-y-1 overflow-y-auto text-xs">
        {/* Dashboard */}
        <button
          type="button"
          onClick={() => selectTab('overview')}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl font-semibold transition-all ${
            activeTab === 'overview'
              ? 'bg-white text-[#4C1D95] shadow-md'
              : 'text-purple-100 hover:bg-white/10 hover:text-white'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </span>
        </button>

        {/* Products Collapsible Group */}
        <div className="pt-0.5">
          <button
            type="button"
            onClick={() => setProductsMenuOpen((v) => !v)}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl font-semibold transition-all ${
              isProductTab
                ? 'bg-white/20 text-white'
                : 'text-purple-100 hover:bg-white/10 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <ShoppingBag className="w-4 h-4" />
              <span>Products</span>
            </span>
            {productsMenuOpen ? (
              <ChevronDown className="w-3.5 h-3.5 opacity-80" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 opacity-80" />
            )}
          </button>

          {productsMenuOpen && (
            <div className="mt-1 ml-3 pl-3 border-l border-white/15 space-y-0.5">
              {PRODUCT_SUB_LINKS.map((sub) => {
                const active = activeTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => selectTab(sub.id)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-white text-[#4C1D95] font-bold shadow-xs'
                        : 'text-purple-100/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="truncate">{sub.label}</span>
                    {typeof sub.count === 'number' && (
                      <span className="font-mono text-[10px] opacity-80 tabular-nums">
                        {sub.count}
                      </span>
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openNewRetailModal();
                }}
                className="w-full flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-semibold text-[#FDE047] hover:bg-white/10"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Product</span>
              </button>
            </div>
          )}
        </div>

        {/* Orders Collapsible Group */}
        <div>
          <button
            type="button"
            onClick={() => setOrdersMenuOpen((v) => !v)}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl font-semibold transition-all ${
              isOrderTab
                ? 'bg-white/20 text-white'
                : 'text-purple-100 hover:bg-white/10 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Package className="w-4 h-4" />
              <span>Orders</span>
            </span>
            {ordersMenuOpen ? (
              <ChevronDown className="w-3.5 h-3.5 opacity-80" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 opacity-80" />
            )}
          </button>

          {ordersMenuOpen && (
            <div className="mt-1 ml-3 pl-3 border-l border-white/15 space-y-0.5">
              <button
                type="button"
                onClick={() => selectTab('orders')}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[11px] font-medium ${
                  activeTab === 'orders'
                    ? 'bg-white text-[#4C1D95] font-bold shadow-xs'
                    : 'text-purple-100/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span>All Orders</span>
                <span className="font-mono text-[10px] tabular-nums">{orders.length}</span>
              </button>
              <button
                type="button"
                onClick={() => selectTab('returns')}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[11px] font-medium ${
                  activeTab === 'returns'
                    ? 'bg-white text-[#4C1D95] font-bold shadow-xs'
                    : 'text-purple-100/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span>Returns &amp; Refunds</span>
                <span className="font-mono text-[10px] tabular-nums">{returns.length}</span>
              </button>
            </div>
          )}
        </div>

        {/* Remaining Modules */}
        {NAV_PRIMARY.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl font-semibold transition-all ${
                active
                  ? 'bg-white text-[#4C1D95] shadow-md'
                  : 'text-purple-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0 truncate">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && (
                <span
                  className={`font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-md ${
                    active ? 'bg-[#F5F0FF] text-[#5B21B6]' : 'bg-white/15 text-purple-100'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}

        {/* Lock & Logout inside Nav */}
        <button
          type="button"
          onClick={handleLockAdminPanel}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-semibold text-amber-200 hover:bg-white/10 hover:text-white transition-colors"
        >
          <Lock className="w-4 h-4" />
          <span>Lock Panel</span>
        </button>

        <button
          type="button"
          onClick={handleAdminSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-semibold text-rose-200 hover:bg-rose-500/20 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </nav>

      {/* Bottom Version Card (Matches user screenshot 14-23-32) */}
      <div className="p-3 border-t border-white/10 shrink-0">
        <div className="rounded-xl bg-white/10 border border-white/15 p-3 text-center space-y-1">
          <div className="w-7 h-7 rounded-lg bg-[#FDE047] text-[#3B0CA3] flex items-center justify-center mx-auto shadow-xs">
            <Crown className="w-4 h-4" />
          </div>
          <p className="text-[11px] font-bold text-white tracking-wide">ZAVRA Admin Panel</p>
          <p className="text-[10px] text-purple-200">Version 1.0.0</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F1FC] text-[#1F1638] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen shadow-xl shadow-[#2E0A68]/15">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#1F1638]/60 backdrop-blur-xs flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside className="w-64 h-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Workspace Main Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Purple-White Admin Header Bar (Matching screenshots) */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#EAE5FA] px-4 sm:px-6 h-16 flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open admin navigation"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#E5DCFA] text-[#4C1D95] hover:bg-[#F5F0FF] shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Owner Verified</span>
            </span>

            <button
              type="button"
              onClick={handleLockAdminPanel}
              aria-label="Lock Admin Panel"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-semibold text-amber-800 whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lock</span>
            </button>

            <button
              type="button"
              onClick={() => void handleRefreshAll()}
              disabled={refreshing}
              aria-label="Sync live store"
              title="Sync live store"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FAF8FF] hover:bg-[#F3EEFE] border border-[#E5DCFA] text-xs font-semibold text-[#5B21B6]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>
          </div>

          {/* Center Global Search */}
          <form
            onSubmit={handleGlobalSearchSubmit}
            className="hidden md:flex items-center flex-1 max-w-md relative"
          >
            <Search className="w-4 h-4 text-[#8E82A8] absolute left-3.5" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search products, SKU, orders..."
              className="w-full h-10 pl-10 pr-4 rounded-full border border-[#E5DCFA] bg-[#FAF8FF] text-xs focus:outline-none focus:border-[#7C3AED]"
            />
          </form>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('')}
              className="h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] hover:bg-[#F3EEFE] text-[#5B21B6] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">View Store</span>
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label="Open notifications"
                onClick={() => setNotifPopoverOpen((v) => !v)}
                className="relative p-2 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] hover:bg-[#F3EEFE] text-[#5B21B6]"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {notifPopoverOpen && (
                <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-16 sm:top-auto sm:mt-2 w-auto sm:w-80 bg-white border border-[#EAE5FA] rounded-2xl shadow-xl p-4 z-50 space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-2">
                    <span className="font-bold text-[#1F1638]">Recent Store Alerts</span>
                    <button
                      type="button"
                      onClick={() =>
                        setActivityLog((prev) => prev.map((a) => ({ ...a, read: true })))
                      }
                      className="text-[11px] font-semibold text-[#7C3AED] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {activityLog.slice(0, 5).map((act) => (
                      <div key={act.id} className="p-2 rounded-xl bg-[#FAF8FF]">
                        <p className="font-bold text-[#1F1638]">{act.action}</p>
                        <p className="text-[11px] text-[#6B5F86] truncate">{act.details}</p>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTab('notifications')}
                    className="w-full h-8 rounded-xl bg-[#F5F0FF] text-[#5B21B6] font-semibold"
                  >
                    Open Full Activity Log
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => selectTab('profile')}
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full border border-[#EAE5FA] bg-[#FAF8FF] hover:bg-[#F3EEFE] transition-colors"
            >
              <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white text-xs font-bold flex items-center justify-center">
                {(user?.displayName?.[0] || 'Z').toUpperCase()}
              </span>
              <span className="hidden sm:block text-left leading-tight">
                <span className="block text-xs font-bold text-[#1F1638]">
                  {user?.displayName || 'Super Admin'}
                </span>
                <span className="block text-[10px] text-[#6B5F86] max-w-[130px] truncate">
                  {user?.email || 'admin@zavra.in'}
                </span>
              </span>
            </button>
          </div>
        </header>

        {syncNotice && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-2.5 text-xs text-amber-900 flex items-center justify-between gap-4">
            <span>{syncNotice}</span>
            <button
              type="button"
              onClick={() => setSyncNotice(null)}
              className="font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activeTab === 'overview' && (
            <AdminDashboardOverview
              products={products}
              wholesaleProducts={wholesaleProducts}
              categories={categories}
              orders={orders}
              activityLog={activityLog}
              currency={currency}
              onNavigateTab={selectTab}
              onOpenPendingOrders={() => {
                setOrderStatusFilter('Pending');
                const firstPending = orders.find((o) => o.status === 'Pending');
                if (firstPending) setExpandedOrderId(firstPending.id);
                selectTab('orders');
              }}
              onOpenNewProduct={(dept, subCat) => openNewRetailModal(dept, subCat)}
              onEditProduct={openEditRetailModal}
              onDeleteProduct={(p) => void handleDeleteRetailProduct(p)}
              onToggleVisibility={(p) => void handleToggleProductVisibility(p)}
              onInspectProduct={(p) => setInspectingProduct(p)}
              onInspectOrder={(orderId) => {
                setOrderStatusFilter('ALL');
                setExpandedOrderId(orderId);
                selectTab('orders');
              }}
            />
          )}

          {activeTab === 'retail' && (
            <ProductsDepartmentView
              title="Products Management"
              subtitle="Full A–Z retail catalogue synced live to www.zavra.in"
              deptScope="all"
              selectedDeptFilter={retailDeptFilter}
              allProducts={products}
              categories={categories}
              currency={currency}
              searchQuery={retailSearch}
              stockFilter={retailStockFilter}
              visibilityFilter={retailVisibilityFilter}
              onChangeSearch={setRetailSearch}
              onChangeDeptFilter={setRetailDeptFilter}
              onChangeStockFilter={setRetailStockFilter}
              onChangeVisibilityFilter={setRetailVisibilityFilter}
              onResetFilters={() => {
                setRetailSearch('');
                setRetailDeptFilter('all');
                setRetailStockFilter('all');
                setRetailVisibilityFilter('all');
              }}
              onOpenNewProduct={(dept, subCat) => openNewRetailModal(dept, subCat)}
              onOpenBulkUpload={() => setRetailBulkModalOpen(true)}
              onInspectProduct={(p) => setInspectingProduct(p)}
              onEditProduct={openEditRetailModal}
              onDeleteProduct={(p) => void handleDeleteRetailProduct(p)}
              onToggleVisibility={(p) => void handleToggleProductVisibility(p)}
            />
          )}

          {activeTab === 'women-section' && (
            <ProductsDepartmentView
              title="Women"
              subtitle="Sarees, Kurtis, Lehengas, Ethnic & Luxury Couture"
              deptScope="women"
              allProducts={products}
              categories={categories}
              currency={currency}
              searchQuery={retailSearch}
              stockFilter={retailStockFilter}
              visibilityFilter={retailVisibilityFilter}
              onChangeSearch={setRetailSearch}
              onChangeStockFilter={setRetailStockFilter}
              onChangeVisibilityFilter={setRetailVisibilityFilter}
              onResetFilters={() => {
                setRetailSearch('');
                setRetailStockFilter('all');
                setRetailVisibilityFilter('all');
              }}
              onOpenNewProduct={(_dept, subCat) => openNewRetailModal('women', subCat)}
              onOpenBulkUpload={() => setRetailBulkModalOpen(true)}
              onInspectProduct={(p) => setInspectingProduct(p)}
              onEditProduct={openEditRetailModal}
              onDeleteProduct={(p) => void handleDeleteRetailProduct(p)}
              onToggleVisibility={(p) => void handleToggleProductVisibility(p)}
            />
          )}

          {activeTab === 'men-section' && (
            <ProductsDepartmentView
              title="Men"
              subtitle="Kurtas, Bandhgalas, Linen Shirts, Footwear & Accessories"
              deptScope="men"
              allProducts={products}
              categories={categories}
              currency={currency}
              searchQuery={retailSearch}
              stockFilter={retailStockFilter}
              visibilityFilter={retailVisibilityFilter}
              onChangeSearch={setRetailSearch}
              onChangeStockFilter={setRetailStockFilter}
              onChangeVisibilityFilter={setRetailVisibilityFilter}
              onResetFilters={() => {
                setRetailSearch('');
                setRetailStockFilter('all');
                setRetailVisibilityFilter('all');
              }}
              onOpenNewProduct={(_dept, subCat) => openNewRetailModal('men', subCat)}
              onOpenBulkUpload={() => setRetailBulkModalOpen(true)}
              onInspectProduct={(p) => setInspectingProduct(p)}
              onEditProduct={openEditRetailModal}
              onDeleteProduct={(p) => void handleDeleteRetailProduct(p)}
              onToggleVisibility={(p) => void handleToggleProductVisibility(p)}
            />
          )}

          {activeTab === 'kids-section' && (
            <ProductsDepartmentView
              title="Toys"
              subtitle="Toys, Educational Sets, Kids Frocks, Ethnic & Playtime"
              deptScope="kids"
              allProducts={products}
              categories={categories}
              currency={currency}
              searchQuery={retailSearch}
              stockFilter={retailStockFilter}
              visibilityFilter={retailVisibilityFilter}
              onChangeSearch={setRetailSearch}
              onChangeStockFilter={setRetailStockFilter}
              onChangeVisibilityFilter={setRetailVisibilityFilter}
              onResetFilters={() => {
                setRetailSearch('');
                setRetailStockFilter('all');
                setRetailVisibilityFilter('all');
              }}
              onOpenNewProduct={(_dept, subCat) => openNewRetailModal('kids', subCat)}
              onOpenBulkUpload={() => setRetailBulkModalOpen(true)}
              onInspectProduct={(p) => setInspectingProduct(p)}
              onEditProduct={openEditRetailModal}
              onDeleteProduct={(p) => void handleDeleteRetailProduct(p)}
              onToggleVisibility={(p) => void handleToggleProductVisibility(p)}
            />
          )}

          {activeTab === 'kitchen-section' && (
            <ProductsDepartmentView
              title="Kitchen Equipment Decoration"
              subtitle="Cookware, Appliances, Dinnerware, Viral Gadgets & Home Decor"
              deptScope="kitchen"
              allProducts={products}
              categories={categories}
              currency={currency}
              searchQuery={retailSearch}
              stockFilter={retailStockFilter}
              visibilityFilter={retailVisibilityFilter}
              onChangeSearch={setRetailSearch}
              onChangeStockFilter={setRetailStockFilter}
              onChangeVisibilityFilter={setRetailVisibilityFilter}
              onResetFilters={() => {
                setRetailSearch('');
                setRetailStockFilter('all');
                setRetailVisibilityFilter('all');
              }}
              onOpenNewProduct={(_dept, subCat) => openNewRetailModal('kitchen', subCat)}
              onOpenBulkUpload={() => setRetailBulkModalOpen(true)}
              onInspectProduct={(p) => setInspectingProduct(p)}
              onEditProduct={openEditRetailModal}
              onDeleteProduct={(p) => void handleDeleteRetailProduct(p)}
              onToggleVisibility={(p) => void handleToggleProductVisibility(p)}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryStockView
              products={products}
              currency={currency}
              onQuickUpdateStock={(id, next) => void handleQuickUpdateStock(id, next)}
              onToast={onToast}
            />
          )}

          {activeTab === 'wholesale' && (
            <WholesaleManagementView
              wholesaleProducts={wholesaleProducts}
              currency={currency}
              searchQuery={wsSearch}
              catFilter={wsCatFilter}
              statusFilter={wsStatusFilter}
              onChangeSearch={setWsSearch}
              onChangeCatFilter={setWsCatFilter}
              onChangeStatusFilter={setWsStatusFilter}
              onOpenNewWholesale={openNewWholesaleModal}
              onEditWholesale={openEditWholesaleModal}
              onToggleWholesale={(w) => void handleToggleWholesaleActive(w)}
              onDeleteWholesale={(w) => void handleDeleteWholesaleProduct(w)}
              onNavigateStorefrontWholesale={() => onNavigate('wholesale')}
            />
          )}

          {activeTab === 'catalogue' && (
            <CategoriesCatalogueView
              categories={categories}
              products={products}
              homeSections={homeSections}
              wholesaleCatImages={wholesaleCatImages}
              selectedHomeSectionId={selectedHomeSectionId}
              onSelectHomeSectionId={setSelectedHomeSectionId}
              onAddMainCategory={handleAddMainCategory}
              onRemoveMainCategory={handleRemoveMainCategory}
              onAddSubCategory={(input) => void handleAddSubCategory(input)}
              onBulkAddSubCategories={handleBulkAddSubCategories}
              onRemoveSubCategory={handleRemoveSubCategory}
              onOpenTileEditor={openTileEditor}
              onDeleteHomeTile={(secId, tileIdx) => void handleDeleteHomeTile(secId, tileIdx)}
              onOpenWsCatEditor={(catId, displayName, cover) => {
                setWsCatEditId(catId);
                setWsCatEditForm({ displayName, img: cover, link: `#wc-${catId}` });
              }}
              onCompressImage={compressImageFile}
              onNavigate={onNavigate}
              onToast={onToast}
            />
          )}

          {activeTab === 'orders' && (
            <OrdersManagementView
              orders={orders}
              ordersLoading={ordersLoading}
              orderStatusFilter={orderStatusFilter}
              orderSearch={orderSearch}
              expandedOrderId={expandedOrderId}
              currency={currency}
              orderStatuses={ORDER_STATUSES}
              deliveryPartners={deliveryPartners}
              totalCustomersCount={customers.length}
              totalRevenueInr={summary.totalOrderRevenueInr}
              totalProductsCount={products.length}
              onNavigateTab={selectTab}
              onChangeStatusFilter={setOrderStatusFilter}
              onChangeSearch={setOrderSearch}
              onSelectOrder={setExpandedOrderId}
              onRefreshOrders={() => void loadOrders()}
              onUpdateOrderStatus={(id, st) => void handleOrderStatusChange(id, st)}
              onUpdateOrderCourier={(id, dp) => void handleOrderCourierChange(id, dp)}
              onDeleteOrder={(id) => void handleDeleteOrder(id)}
              onMarkSmsSent={(id, msg) => void handleMarkSmsSent(id, msg)}
            />
          )}

          {activeTab === 'customers' && (
            <CustomersView
              orders={orders}
              blockedCustomers={blockedCustomers}
              currency={currency}
              onToggleBlockCustomer={handleToggleBlockCustomer}
              onNavigateTab={selectTab}
              onToast={onToast}
            />
          )}

          {activeTab === 'returns' && (
            <ReturnsRefundsView
              returns={returns}
              currency={currency}
              onUpdateReturnStatus={handleUpdateReturnStatus}
            />
          )}

          {activeTab === 'support' && (
            <SupportTicketsView
              tickets={supportTickets}
              onReplyTicket={handleReplyTicket}
              onUpdateTicketStatus={handleUpdateTicketStatus}
            />
          )}

          {activeTab === 'notifications' && (
            <NotificationsActivityView
              activityLog={activityLog}
              onMarkAllRead={() => {
                setActivityLog((prev) => prev.map((a) => ({ ...a, read: true })));
                onToast('Marked all notifications read');
              }}
              onToast={onToast}
            />
          )}

          {activeTab === 'sales' && (
            <SalesReportView orders={orders} products={products} currency={currency} onToast={onToast} />
          )}

          {activeTab === 'logistics' && (
            <DeliveryPaymentView
              deliveryPartners={deliveryPartners}
              paymentGateways={paymentGateways}
              siteConfig={settingsForm}
              onUpdateDeliveryPartners={setDeliveryPartners}
              onUpdatePaymentGateways={setPaymentGateways}
              onUpdateSiteConfig={(updater) => {
                onUpdateSiteConfig(updater);
                setSettingsForm(updater);
              }}
              onToast={onToast}
            />
          )}

          {activeTab === 'banners' && (
            <CouponsBannersLinksView
              coupons={liveCoupons}
              marketingLinks={marketingLinks}
              heroSlides={heroSlides}
              wholesaleBanners={wholesaleBanners}
              siteConfig={settingsForm}
              onUpdateCoupons={setCoupons}
              onUpdateMarketingLinks={setMarketingLinks}
              onUpdateSiteConfig={(updater) => {
                onUpdateSiteConfig(updater);
                setSettingsForm(updater);
              }}
              onOpenSlideEditor={openSlideEditor}
              onDeleteHeroSlide={(slide, idx) => void handleDeleteHeroSlide(slide, idx)}
              onOpenWsBannerEditor={openWsBannerEditor}
              onDeleteWsBanner={(id) => void handleDeleteWsBanner(id)}
              onToast={onToast}
            />
          )}

          {activeTab === 'gst' && (
            <GstSettlementView
              orders={orders}
              settlements={gstSettlements}
              products={products}
              siteConfig={settingsForm}
              currency={currency}
              onUpdateSettlements={setGstSettlements}
              onUpdateSiteConfig={(updater) => {
                onUpdateSiteConfig(updater);
                setSettingsForm(updater);
              }}
              onToast={onToast}
            />
          )}

          {activeTab === 'ads' && (
            <AdManagerView
              campaigns={adCampaigns}
              pixelConfig={adPixelConfig}
              currency={currency}
              onUpdateCampaigns={setAdCampaigns}
              onUpdatePixelConfig={setAdPixelConfig}
              onToast={onToast}
            />
          )}

          {activeTab === 'integrations' && (
            <MarketingIntegrationsView
              user={user}
              products={products}
              orders={orders}
              siteConfig={settingsForm}
              currency={currency}
              onSaveMetaSiteConfig={async (patch) => {
                const updated: SiteConfig = { ...settingsForm, ...patch };
                setSettingsForm(updated);
                onUpdateSiteConfig(updated);
                if (user) {
                  await adminSaveSiteConfig(updated);
                }
              }}
              onSyncServerCatalog={() => syncServerCatalog(products)}
              onToast={onToast}
            />
          )}

          {activeTab === 'settings' && (
            <WebsiteSettingsView
              settingsForm={settingsForm}
              phonesInput={phonesInput}
              settingsSaving={settingsSaving}
              onChangeForm={setSettingsForm}
              onChangePhones={setPhonesInput}
              onSaveSettings={(e) => void handleSaveSettings(e)}
              onExportBackup={handleExportBackup}
              onImportBackup={(file) => void handleImportBackup(file)}
              onCompressLogo={(file) => compressImageFile(file, 420, 0.86)}
            />
          )}

          {activeTab === 'profile' && (
            <AdminProfileView
              user={user}
              fromFirebase={fromFirebase}
              allowedEmails={adminVault?.allowedEmails || []}
              hasPinConfigured={Boolean(adminVault?.pinHash)}
              onChangePin={handleUpdateAdminPin}
              onUpdateAllowedEmails={handleUpdateAllowedEmails}
              onLockPanel={handleLockAdminPanel}
              onRefreshStore={handleRefreshAll}
              onSignOut={handleAdminSignOut}
              onNavigateStorefront={() => onNavigate('')}
              onToast={onToast}
            />
          )}
        </main>
      </div>

      {/* DRAWER: PRODUCT QUICK VIEW */}
      {inspectingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Inspect Product"
          className="fixed inset-0 z-50 bg-[#1F1638]/55 backdrop-blur-xs flex justify-end"
          onClick={() => setInspectingProduct(null)}
        >
          <div
            className="w-full max-w-md bg-white h-full overflow-y-auto p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-3">
              <h2 className="text-lg font-bold text-[#1F1638]">Product Details</h2>
              <button
                type="button"
                aria-label="Close product inspector"
                onClick={() => setInspectingProduct(null)}
                className="p-1.5 rounded-lg hover:bg-[#F5F0FF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={getProductPreviewImage(inspectingProduct)}
              alt={inspectingProduct.n}
              referrerPolicy="no-referrer"
              className="w-full h-72 object-cover object-top rounded-2xl border border-[#EAE5FA]"
            />
            {inspectingProduct.imgs && inspectingProduct.imgs.length > 1 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-[#4E426B]">
                  All Photos ({inspectingProduct.imgs.length})
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {inspectingProduct.imgs.map((imgUrl, idx) => (
                    <img
                      key={`${imgUrl.slice(0, 32)}-${idx}`}
                      src={withBase(imgUrl)}
                      alt={`${inspectingProduct.n} photo ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full aspect-square object-cover object-top rounded-lg border border-[#EAE5FA]"
                    />
                  ))}
                </div>
              </div>
            )}
            {inspectingProduct.videos && inspectingProduct.videos.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-[#4E426B]">
                  Product Videos ({inspectingProduct.videos.length})
                </p>
                <div className="space-y-2">
                  {inspectingProduct.videos.map((vUrl, idx) => {
                    const parsed = parseMediaVideoSource(vUrl);
                    return parsed.embedUrl ? (
                      <iframe
                        key={`vid-${idx}`}
                        src={parsed.embedUrl}
                        title={`${inspectingProduct.n} video ${idx + 1}`}
                        className="w-full aspect-video rounded-xl border border-[#EAE5FA]"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        key={`vid-${idx}`}
                        src={withBase(parsed.url)}
                        controls
                        playsInline
                        className="w-full max-h-48 rounded-xl border border-[#EAE5FA] bg-black"
                      />
                    );
                  })}
                </div>
              </div>
            )}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#F5F0FF] text-[#5B21B6] text-[11px] font-semibold capitalize">
                  {inspectingProduct.c} · {inspectingProduct.s}
                </span>
                <span className="font-mono text-xs text-[#6B5F86]">{inspectingProduct.sku}</span>
              </div>
              <h3 className="text-xl font-bold text-[#1F1638]">{inspectingProduct.n}</h3>
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-bold text-[#5B21B6] tabular-nums">
                  {formatPrice(inspectingProduct.p, currency)}
                </span>
                {inspectingProduct.m > inspectingProduct.p && (
                  <span className="text-sm text-[#8E82A8] line-through tabular-nums">
                    {formatPrice(inspectingProduct.m, currency)}
                  </span>
                )}
                {discountPercent(inspectingProduct) > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-xs font-bold">
                    {discountPercent(inspectingProduct)}% OFF
                  </span>
                )}
              </div>
              <p className="text-xs text-[#4E426B] leading-relaxed">
                {inspectingProduct.desc || 'Luxury handcrafted piece from ZAVRA.'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#FAF8FF] border border-[#EAE5FA]">
                <p className="text-[#6B5F86]">Available Stock</p>
                <p className="font-bold text-[#1F1638] text-sm">{inspectingProduct.st ?? 0} units</p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF8FF] border border-[#EAE5FA]">
                <p className="text-[#6B5F86]">GST / HSN</p>
                <p className="font-bold text-[#1F1638] text-sm">
                  {inspectingProduct.gstRate ?? 5}% · {inspectingProduct.hsnCode || '6204'}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const p = inspectingProduct;
                  setInspectingProduct(null);
                  openEditRetailModal(p);
                }}
                className="h-10 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Product</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate(`p-${inspectingProduct.id}`)}
                className="h-10 rounded-xl border border-[#E5DCFA] text-[#5B21B6] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View on Store</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RETAIL PRODUCT EDITOR */}
      {retailEditorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={retailEditingId ? 'Edit Retail Product' : 'Add Retail Product'}
          className="fixed inset-0 z-50 bg-[#1F1638]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRetailEditorOpen(false)}
        >
          <div
            className="bg-white border border-[#EAE5FA] rounded-2xl shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-3">
              <h2 className="text-xl font-bold text-[#1F1638]">
                {retailEditingId ? 'Edit Retail Product' : 'Add New Retail Product'}
              </h2>
              <button
                type="button"
                aria-label="Close product editor"
                onClick={() => setRetailEditorOpen(false)}
                className="p-1.5 rounded-lg text-[#6B5F86] hover:bg-[#F5F0FF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {retailFormError && (
              <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {retailFormError}
              </div>
            )}

            <form onSubmit={handleSaveRetailProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={retailForm.name}
                    onChange={(e) => setRetailForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Royal Kanjivaram Silk Saree"
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    Main Category *
                  </label>
                  <select
                    aria-label="Main Category"
                    value={retailForm.grp}
                    onChange={(e) => {
                      const nextGrp = e.target.value;
                      const subs = getSubcategoriesForDepartment(categories, products, nextGrp);
                      setRetailCustomSubMode(false);
                      setRetailForm((f) => ({
                        ...f,
                        grp: nextGrp,
                        cat: subs.includes(f.cat) ? f.cat : subs[0] || f.cat,
                      }));
                    }}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  >
                    {categories.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.n}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    Subcategory * ({getSubcategoriesForDepartment(categories, products, retailForm.grp).length} available)
                  </label>
                  <select
                    aria-label="Subcategory"
                    required={!retailCustomSubMode}
                    value={retailCustomSubMode ? '__custom__' : retailForm.cat}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      if (nextVal === '__custom__') {
                        setRetailCustomSubMode(true);
                        setRetailForm((f) => ({ ...f, cat: '' }));
                      } else {
                        setRetailCustomSubMode(false);
                        setRetailForm((f) => ({ ...f, cat: nextVal }));
                      }
                    }}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  >
                    {getSubcategoriesForDepartment(categories, products, retailForm.grp).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                    <option value="__custom__">+ Custom / New Subcategory...</option>
                  </select>
                  {retailCustomSubMode && (
                    <input
                      type="text"
                      required
                      value={retailForm.cat}
                      onChange={(e) => setRetailForm((f) => ({ ...f, cat: e.target.value }))}
                      placeholder="Type new subcategory name..."
                      className="mt-2 w-full h-10 px-3 rounded-xl border border-[#7C3AED] bg-white"
                    />
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={retailForm.price}
                    onChange={(e) => setRetailForm((f) => ({ ...f, price: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    MRP / Original Price (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    disabled={retailForm.fixedPrice}
                    value={retailForm.fixedPrice ? retailForm.price : retailForm.old}
                    onChange={(e) => setRetailForm((f) => ({ ...f, old: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono disabled:opacity-50"
                  />
                </div>

                <div className="sm:col-span-2 p-3 rounded-xl bg-[#F5F0FF] border border-[#DDD2FA] flex flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={retailForm.fixedPrice}
                      onChange={(e) =>
                        setRetailForm((f) => ({ ...f, fixedPrice: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#7C3AED]"
                    />
                    <span className="font-semibold text-[#1F1638]">
                      Lock Fixed Price (No discount slash or coupon overrides)
                    </span>
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="font-semibold text-[#4E426B]">GST %</label>
                    <select
                      aria-label="GST rate"
                      value={retailForm.gstRate}
                      onChange={(e) => setRetailForm((f) => ({ ...f, gstRate: e.target.value }))}
                      className="h-8 px-2 rounded-lg border border-[#E5DCFA] bg-white font-mono"
                    >
                      <option value="0">0%</option>
                      <option value="5">5%</option>
                      <option value="12">12%</option>
                      <option value="18">18%</option>
                    </select>
                    <label className="font-semibold text-[#4E426B]">HSN</label>
                    <input
                      type="text"
                      value={retailForm.hsnCode}
                      onChange={(e) => setRetailForm((f) => ({ ...f, hsnCode: e.target.value }))}
                      className="w-20 h-8 px-2 rounded-lg border border-[#E5DCFA] bg-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    Stock Units *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={retailForm.stock}
                    onChange={(e) => setRetailForm((f) => ({ ...f, stock: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    SKU Code &amp; Visibility
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={retailForm.sku}
                      onChange={(e) => setRetailForm((f) => ({ ...f, sku: e.target.value }))}
                      className="h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                    />
                    <select
                      value={retailForm.status}
                      onChange={(e) => setRetailForm((f) => ({ ...f, status: e.target.value }))}
                      className="h-10 px-2 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                    >
                      <option value="Active">Visible (Active)</option>
                      <option value="Hidden">Hidden from Store</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Sizes (CSV)</label>
                  <input
                    type="text"
                    value={retailForm.sizes}
                    onChange={(e) => setRetailForm((f) => ({ ...f, sizes: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Colours (CSV)</label>
                  <input
                    type="text"
                    value={retailForm.colors}
                    onChange={(e) => setRetailForm((f) => ({ ...f, colors: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Fabric / Material</label>
                  <input
                    type="text"
                    value={retailForm.fabric}
                    onChange={(e) => setRetailForm((f) => ({ ...f, fabric: e.target.value }))}
                    placeholder="Mulberry Silk, Linen, Steel..."
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Occasion / Spec</label>
                  <input
                    type="text"
                    value={retailForm.occ}
                    onChange={(e) => setRetailForm((f) => ({ ...f, occ: e.target.value }))}
                    placeholder="Festive, Bridal, Everyday"
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                </div>

                {/* Multi-Photo Upload & Gallery Manager (5–6+ Angles / Unlimited) */}
                <div className="sm:col-span-2 p-3.5 rounded-2xl bg-[#FAF8FF] border border-[#EAE5FA] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#1F1638] flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-[#7C3AED]" />
                        <span>Product Photos — Front, Back, Left, Right &amp; All Styles ({retailForm.imgs.length})</span>
                      </p>
                      <p className="text-[11px] text-[#6B5F86]">
                        Select 5–6+ photos at once or upload more anytime. First photo is the main cover.
                      </p>
                    </div>
                    <label className="h-9 px-3.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white inline-flex items-center gap-1.5 cursor-pointer font-semibold shadow-xs">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photos (Multiple)</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="sr-only"
                        onChange={async (e) => {
                          const files = Array.from(e.target.files || []);
                          e.target.value = '';
                          if (files.length === 0) return;
                          try {
                            const compressed: string[] = [];
                            for (const file of files) {
                              compressed.push(await compressImageFile(file));
                            }
                            setRetailForm((f) => ({
                              ...f,
                              imgs: appendUniqueMedia(f.imgs, compressed),
                            }));
                            onToast(`Added ${compressed.length} photo(s)`);
                          } catch {
                            setRetailFormError('Could not read one or more uploaded images.');
                          }
                        }}
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={retailPhotoUrlInput}
                      onChange={(e) => setRetailPhotoUrlInput(e.target.value)}
                      placeholder="Paste photo URL (/assets/... or https://...) and click Add"
                      className="flex-1 min-w-[200px] h-9 px-3 rounded-xl border border-[#E5DCFA] bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const url = retailPhotoUrlInput.trim();
                        if (!url) return;
                        setRetailForm((f) => ({
                          ...f,
                          imgs: appendUniqueMedia(f.imgs, [url]),
                        }));
                        setRetailPhotoUrlInput('');
                      }}
                      className="h-9 px-3.5 rounded-xl bg-white border border-[#E5DCFA] hover:border-[#7C3AED] text-[#5B21B6] font-semibold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add URL</span>
                    </button>
                  </div>

                  {retailForm.imgs.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {retailForm.imgs.map((imgUrl, idx) => (
                        <div
                          key={`${imgUrl.slice(0, 32)}-${idx}`}
                          className={`rounded-xl border bg-white p-1.5 space-y-1.5 ${
                            idx === 0 ? 'border-[#7C3AED] ring-1 ring-[#7C3AED]' : 'border-[#EAE5FA]'
                          }`}
                        >
                          <div className="relative aspect-[3/4] rounded-lg overflow-hidden bg-[#FAF8FF]">
                            <img
                              src={withBase(imgUrl)}
                              alt={`Product angle ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-top"
                            />
                            <span
                              className={`absolute top-1 left-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                idx === 0 ? 'bg-[#7C3AED] text-white' : 'bg-black/65 text-white'
                              }`}
                            >
                              {idx === 0 ? 'Main · #1' : `Photo #${idx + 1}`}
                            </span>
                            <button
                              type="button"
                              aria-label={`Remove photo ${idx + 1}`}
                              onClick={() =>
                                setRetailForm((f) => ({
                                  ...f,
                                  imgs: f.imgs.filter((_, i) => i !== idx),
                                }))
                              }
                              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="flex items-center justify-between gap-1 text-[10px]">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                setRetailForm((f) => {
                                  const copy = [...f.imgs];
                                  const [picked] = copy.splice(idx, 1);
                                  return { ...f, imgs: [picked, ...copy] };
                                })
                              }
                              className="px-1.5 py-0.5 rounded bg-[#F5F0FF] text-[#5B21B6] font-semibold disabled:opacity-40 inline-flex items-center gap-0.5"
                            >
                              <Star className="w-2.5 h-2.5" />
                              <span>Main</span>
                            </button>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                aria-label={`Move photo ${idx + 1} left`}
                                disabled={idx === 0}
                                onClick={() =>
                                  setRetailForm((f) => {
                                    const copy = [...f.imgs];
                                    [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                                    return { ...f, imgs: copy };
                                  })
                                }
                                className="p-1 rounded border border-[#E5DCFA] disabled:opacity-35"
                              >
                                <ArrowLeft className="w-2.5 h-2.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Move photo ${idx + 1} right`}
                                disabled={idx === retailForm.imgs.length - 1}
                                onClick={() =>
                                  setRetailForm((f) => {
                                    const copy = [...f.imgs];
                                    [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
                                    return { ...f, imgs: copy };
                                  })
                                }
                                className="p-1 rounded border border-[#E5DCFA] disabled:opacity-35"
                              >
                                <ArrowRight className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#6B5F86] bg-white rounded-xl p-2.5 border border-dashed border-[#DDD2FA]">
                      No custom photos added yet. Upload 5–6+ angles/styles at once or paste image URLs above.
                    </p>
                  )}
                </div>

                {/* Product Videos Upload & Links */}
                <div className="sm:col-span-2 p-3.5 rounded-2xl bg-[#FAF8FF] border border-[#EAE5FA] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#1F1638] flex items-center gap-1.5">
                        <Film className="w-4 h-4 text-[#7C3AED]" />
                        <span>Product Videos ({retailForm.videos.length})</span>
                      </p>
                      <p className="text-[11px] text-[#6B5F86]">
                        Upload product showcase clips (MP4 / WebM up to 8 MB) or paste YouTube / video links.
                      </p>
                    </div>
                    <label className="h-9 px-3.5 rounded-xl bg-white border border-[#E5DCFA] hover:border-[#7C3AED] text-[#5B21B6] inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                      <Video className="w-3.5 h-3.5" />
                      <span>Upload Video(s)</span>
                      <input
                        type="file"
                        accept="video/*"
                        multiple
                        className="sr-only"
                        onChange={async (e) => {
                          const files = Array.from(e.target.files || []);
                          e.target.value = '';
                          if (files.length === 0) return;
                          try {
                            const dataUrls: string[] = [];
                            for (const file of files) {
                              dataUrls.push(await readVideoFileAsDataUrl(file));
                            }
                            setRetailForm((f) => ({
                              ...f,
                              videos: appendUniqueMedia(f.videos, dataUrls),
                            }));
                            onToast(`Added ${dataUrls.length} product video(s)`);
                          } catch (errObj) {
                            setRetailFormError(
                              errObj instanceof Error
                                ? errObj.message
                                : 'Could not read uploaded video file.',
                            );
                          }
                        }}
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={retailVideoUrlInput}
                      onChange={(e) => setRetailVideoUrlInput(e.target.value)}
                      placeholder="Paste MP4 or YouTube link (e.g. https://youtu.be/... or https://.../clip.mp4)"
                      className="flex-1 min-w-[200px] h-9 px-3 rounded-xl border border-[#E5DCFA] bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const url = retailVideoUrlInput.trim();
                        if (!url) return;
                        setRetailForm((f) => ({
                          ...f,
                          videos: appendUniqueMedia(f.videos, [url]),
                        }));
                        setRetailVideoUrlInput('');
                      }}
                      className="h-9 px-3.5 rounded-xl bg-white border border-[#E5DCFA] hover:border-[#7C3AED] text-[#5B21B6] font-semibold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Video URL</span>
                    </button>
                  </div>

                  {retailForm.videos.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {retailForm.videos.map((vUrl, idx) => {
                        const parsed = parseMediaVideoSource(vUrl);
                        return (
                          <div
                            key={`${vUrl.slice(0, 32)}-${idx}`}
                            className="p-2 rounded-xl bg-white border border-[#EAE5FA] space-y-1.5"
                          >
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-[#5B21B6]">Video #{idx + 1}</span>
                              <button
                                type="button"
                                aria-label={`Remove video ${idx + 1}`}
                                onClick={() =>
                                  setRetailForm((f) => ({
                                    ...f,
                                    videos: f.videos.filter((_, i) => i !== idx),
                                  }))
                                }
                                className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-semibold inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Remove</span>
                              </button>
                            </div>
                            {parsed.embedUrl ? (
                              <iframe
                                src={parsed.embedUrl}
                                title={`Video preview ${idx + 1}`}
                                className="w-full aspect-video rounded-lg border border-[#EAE5FA]"
                                allowFullScreen
                              />
                            ) : (
                              <video
                                src={withBase(parsed.url)}
                                controls
                                playsInline
                                className="w-full max-h-40 rounded-lg border border-[#EAE5FA] bg-black"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#4E426B] mb-1">Description</label>
                  <textarea
                    rows={3}
                    value={retailForm.desc}
                    onChange={(e) => setRetailForm((f) => ({ ...f, desc: e.target.value }))}
                    placeholder="Craftsmanship, weave, fit, and styling details..."
                    className="w-full p-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#F0EBFC]">
                <button
                  type="button"
                  onClick={() => setRetailEditorOpen(false)}
                  className="h-10 px-4 rounded-xl border border-[#E5DCFA] text-[#6B5F86] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={retailSaving}
                  className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold"
                >
                  {retailSaving ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BULK CSV PRODUCT UPLOAD */}
      {retailBulkModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Bulk Product CSV Upload"
          className="fixed inset-0 z-50 bg-[#1F1638]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRetailBulkModalOpen(false)}
        >
          <div
            className="bg-white border border-[#EAE5FA] rounded-2xl shadow-2xl max-w-xl w-full p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-3">
              <h2 className="text-lg font-bold text-[#1F1638]">Bulk Product CSV Upload</h2>
              <button type="button" aria-label="Close CSV upload" onClick={() => setRetailBulkModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-[#6B5F86]">
              Paste rows or import a `.csv` file. Format per line:{' '}
              <span className="font-mono text-[#5B21B6]">
                Name, CategoryId, Subcategory, SellingPrice, MRP, Stock, Fixed(yes/no), GST%, Description
              </span>
            </p>
            <form onSubmit={handleBulkRetailUpload} className="space-y-3">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5F0FF] text-[#5B21B6] cursor-pointer font-semibold">
                <Upload className="w-3.5 h-3.5" />
                <span>Choose .CSV File</span>
                <input
                  type="file"
                  accept=".csv,.txt"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setRetailBulkCsv(await file.text());
                  }}
                />
              </label>
              <textarea
                rows={6}
                required
                value={retailBulkCsv}
                onChange={(e) => setRetailBulkCsv(e.target.value)}
                placeholder={'Emerald Kanjivaram Silk Saree, women, Sarees, 4999, 6999, 12, yes, 5, Handwoven pure mulberry silk\nIvory Linen Bandhgala, men, Shirts, 3299, 4499, 18, no, 12, Tailored breathable linen'}
                className="w-full p-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRetailBulkModalOpen(false)} className="h-9 px-4 rounded-xl border border-[#E5DCFA]">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold">
                  Upload Products
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: WHOLESALE PRODUCT EDITOR */}
      {wsEditorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={wsEditingId ? 'Edit Wholesale Lot' : 'Add Wholesale Lot'}
          className="fixed inset-0 z-50 bg-[#1F1638]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setWsEditorOpen(false)}
        >
          <div
            className="bg-white border border-[#EAE5FA] rounded-2xl shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-3">
              <h2 className="text-xl font-bold text-[#1F1638]">
                {wsEditingId ? 'Edit Wholesale Lot' : 'Add Wholesale Bulk Lot'}
              </h2>
              <button
                type="button"
                aria-label="Close wholesale editor"
                onClick={() => setWsEditorOpen(false)}
                className="p-1.5 rounded-lg text-[#6B5F86] hover:bg-[#F5F0FF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {wsFormError && (
              <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {wsFormError}
              </div>
            )}

            <form onSubmit={handleSaveWholesaleProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    Bulk Lot Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={wsForm.name}
                    onChange={(e) => setWsForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Surat Katan Silk Saree 10-Piece Box"
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    Wholesale Category *
                  </label>
                  <select
                    value={wsForm.cat}
                    onChange={(e) => setWsForm((f) => ({ ...f, cat: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  >
                    {WHOLESALE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.displayName || c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    Subcategory Label
                  </label>
                  <input
                    type="text"
                    value={wsForm.sub}
                    onChange={(e) => setWsForm((f) => ({ ...f, sub: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    Wholesale Rate (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={wsForm.price}
                    onChange={(e) => setWsForm((f) => ({ ...f, price: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    Unit &amp; MOQ *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={wsForm.unit}
                      onChange={(e) => setWsForm((f) => ({ ...f, unit: e.target.value }))}
                      className="h-10 px-2 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                    >
                      <option value="piece">per piece</option>
                      <option value="set">per set</option>
                      <option value="pair">per pair</option>
                      <option value="box">per box</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      required
                      value={wsForm.moq}
                      onChange={(e) => setWsForm((f) => ({ ...f, moq: e.target.value }))}
                      placeholder="MOQ"
                      className="h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Lead Time</label>
                  <input
                    type="text"
                    value={wsForm.lead}
                    onChange={(e) => setWsForm((f) => ({ ...f, lead: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Fabric / Quality</label>
                  <input
                    type="text"
                    value={wsForm.fabric}
                    onChange={(e) => setWsForm((f) => ({ ...f, fabric: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                </div>

                <div className="sm:col-span-2 p-3 rounded-2xl bg-[#FAF8FF] border border-[#EAE5FA] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="font-bold text-[#1F1638]">
                      Lot Photos — Multiple Angles ({wsForm.imgs.length})
                    </label>
                    <label className="h-9 px-3.5 rounded-xl bg-[#7C3AED] text-white inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photos</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="sr-only"
                        onChange={async (e) => {
                          const files = Array.from(e.target.files || []);
                          e.target.value = '';
                          if (files.length === 0) return;
                          try {
                            const compressed: string[] = [];
                            for (const file of files) {
                              compressed.push(await compressImageFile(file));
                            }
                            setWsForm((f) => ({
                              ...f,
                              imgs: appendUniqueMedia(f.imgs, compressed),
                            }));
                            onToast(`Added ${compressed.length} wholesale photo(s)`);
                          } catch {
                            setWsFormError('Could not read uploaded image.');
                          }
                        }}
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={wsPhotoUrlInput}
                      onChange={(e) => setWsPhotoUrlInput(e.target.value)}
                      placeholder="Paste photo URL and click Add"
                      className="flex-1 min-w-[200px] h-9 px-3 rounded-xl border border-[#E5DCFA] bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const url = wsPhotoUrlInput.trim();
                        if (!url) return;
                        setWsForm((f) => ({ ...f, imgs: appendUniqueMedia(f.imgs, [url]) }));
                        setWsPhotoUrlInput('');
                      }}
                      className="h-9 px-3 rounded-xl bg-white border border-[#E5DCFA] text-[#5B21B6] font-semibold"
                    >
                      + Add URL
                    </button>
                  </div>
                  {wsForm.imgs.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {wsForm.imgs.map((imgUrl, idx) => (
                        <div key={`ws-img-${idx}`} className="relative aspect-square rounded-lg overflow-hidden border border-[#EAE5FA]">
                          <img
                            src={withBase(imgUrl)}
                            alt={`Lot photo ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            aria-label={`Remove lot photo ${idx + 1}`}
                            onClick={() =>
                              setWsForm((f) => ({
                                ...f,
                                imgs: f.imgs.filter((_, i) => i !== idx),
                              }))
                            }
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2 p-3 rounded-2xl bg-[#FAF8FF] border border-[#EAE5FA] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="font-bold text-[#1F1638]">
                      Lot Videos ({wsForm.videos.length})
                    </label>
                    <label className="h-9 px-3 rounded-xl bg-white border border-[#E5DCFA] text-[#5B21B6] inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                      <Video className="w-3.5 h-3.5" />
                      <span>Upload Video</span>
                      <input
                        type="file"
                        accept="video/*"
                        multiple
                        className="sr-only"
                        onChange={async (e) => {
                          const files = Array.from(e.target.files || []);
                          e.target.value = '';
                          if (files.length === 0) return;
                          try {
                            const vids: string[] = [];
                            for (const file of files) {
                              vids.push(await readVideoFileAsDataUrl(file));
                            }
                            setWsForm((f) => ({
                              ...f,
                              videos: appendUniqueMedia(f.videos, vids),
                            }));
                          } catch (errObj) {
                            setWsFormError(
                              errObj instanceof Error ? errObj.message : 'Could not read video.',
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={wsVideoUrlInput}
                      onChange={(e) => setWsVideoUrlInput(e.target.value)}
                      placeholder="Paste MP4 or YouTube URL and click Add"
                      className="flex-1 min-w-[200px] h-9 px-3 rounded-xl border border-[#E5DCFA] bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const url = wsVideoUrlInput.trim();
                        if (!url) return;
                        setWsForm((f) => ({ ...f, videos: appendUniqueMedia(f.videos, [url]) }));
                        setWsVideoUrlInput('');
                      }}
                      className="h-9 px-3 rounded-xl bg-white border border-[#E5DCFA] text-[#5B21B6] font-semibold"
                    >
                      + Add Video
                    </button>
                  </div>
                  {wsForm.videos.length > 0 && (
                    <div className="space-y-1">
                      {wsForm.videos.map((vUrl, idx) => (
                        <div key={`ws-vid-${idx}`} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-[#EAE5FA] text-[11px]">
                          <span className="truncate font-mono">{vUrl.startsWith('data:') ? `Uploaded Video #${idx + 1}` : vUrl}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setWsForm((f) => ({
                                ...f,
                                videos: f.videos.filter((_, i) => i !== idx),
                              }))
                            }
                            className="text-rose-600 font-semibold ml-2"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wsForm.on}
                      onChange={(e) => setWsForm((f) => ({ ...f, on: e.target.checked }))}
                      className="w-4 h-4 accent-[#7C3AED]"
                    />
                    <span className="font-semibold text-[#1F1638]">Active on Wholesale Portal</span>
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    Bulk Specification / Notes
                  </label>
                  <textarea
                    rows={2}
                    value={wsForm.desc}
                    onChange={(e) => setWsForm((f) => ({ ...f, desc: e.target.value }))}
                    className="w-full p-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#F0EBFC]">
                <button
                  type="button"
                  onClick={() => setWsEditorOpen(false)}
                  className="h-10 px-4 rounded-xl border border-[#E5DCFA] text-[#6B5F86] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={wsSaving}
                  className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold"
                >
                  {wsSaving ? 'Saving...' : 'Save Wholesale Lot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: HERO SLIDE EDITOR */}
      {slideEditorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Hero Slide"
          className="fixed inset-0 z-50 bg-[#1F1638]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSlideEditorOpen(false)}
        >
          <div
            className="bg-white border border-[#EAE5FA] rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-3">
              <h2 className="text-lg font-bold text-[#1F1638]">
                {slideEditIndex !== null ? 'Edit Hero Banner' : 'Add Hero Banner'}
              </h2>
              <button
                type="button"
                aria-label="Close slide editor"
                onClick={() => setSlideEditorOpen(false)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveHeroSlide} className="space-y-3">
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={slideForm.title}
                  onChange={(e) => setSlideForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Subtitle</label>
                <input
                  type="text"
                  value={slideForm.sub}
                  onChange={(e) => setSlideForm((f) => ({ ...f, sub: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Button Text</label>
                  <input
                    type="text"
                    value={slideForm.cta || ''}
                    onChange={(e) => setSlideForm((f) => ({ ...f, cta: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Target Hash Link</label>
                  <input
                    type="text"
                    value={slideForm.link}
                    onChange={(e) => setSlideForm((f) => ({ ...f, link: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="block font-semibold text-[#4E426B]">Banner Image URL / Upload</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={slideForm.img || ''}
                    onChange={(e) => setSlideForm((f) => ({ ...f, img: e.target.value }))}
                    className="flex-1 h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                  <label className="h-10 px-3.5 rounded-xl bg-[#F5F0FF] text-[#5B21B6] inline-flex items-center gap-1 cursor-pointer font-semibold">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await compressImageFile(file, 1200, 0.8);
                        setSlideForm((f) => ({ ...f, img: dataUrl }));
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSlideEditorOpen(false)}
                  className="h-10 px-4 rounded-xl border border-[#E5DCFA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold"
                >
                  Save Slide
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: WHOLESALE BANNER EDITOR */}
      {wsBannerEditorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Wholesale Banner"
          className="fixed inset-0 z-50 bg-[#1F1638]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setWsBannerEditorOpen(false)}
        >
          <div
            className="bg-white border border-[#EAE5FA] rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-[#1F1638] border-b border-[#F0EBFC] pb-2">
              Wholesale Promotional Banner
            </h2>
            <form onSubmit={handleSaveWsBanner} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Slot #</label>
                  <input
                    type="number"
                    min={1}
                    value={wsBannerForm.slot}
                    onChange={(e) =>
                      setWsBannerForm((f) => ({ ...f, slot: Number(e.target.value) || 1 }))
                    }
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E426B] mb-1">Target Link</label>
                  <input
                    type="text"
                    value={wsBannerForm.link || ''}
                    onChange={(e) => setWsBannerForm((f) => ({ ...f, link: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="block font-semibold text-[#4E426B]">Image URL / Upload *</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={wsBannerForm.img}
                    onChange={(e) => setWsBannerForm((f) => ({ ...f, img: e.target.value }))}
                    className="flex-1 h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                  <label className="h-10 px-3.5 rounded-xl bg-[#F5F0FF] text-[#5B21B6] inline-flex items-center gap-1 cursor-pointer font-semibold">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await compressImageFile(file, 1000, 0.8);
                        setWsBannerForm((f) => ({ ...f, img: dataUrl }));
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWsBannerEditorOpen(false)}
                  className="h-10 px-4 rounded-xl border border-[#E5DCFA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold"
                >
                  Save Banner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: HOME TILE EDITOR */}
      {tileEditorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Homepage Tile"
          className="fixed inset-0 z-50 bg-[#1F1638]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setTileEditorOpen(false)}
        >
          <div
            className="bg-white border border-[#EAE5FA] rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-[#1F1638] border-b border-[#F0EBFC] pb-2">
              {tileEditIdx !== null ? 'Edit Catalogue Tile' : 'Add Catalogue Tile'}
            </h2>
            <form onSubmit={handleSaveHomeTile} className="space-y-3">
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Tile Name *</label>
                <input
                  type="text"
                  required
                  value={tileForm.n}
                  onChange={(e) => setTileForm((f) => ({ ...f, n: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Subtitle</label>
                <input
                  type="text"
                  value={tileForm.subtitle}
                  onChange={(e) => setTileForm((f) => ({ ...f, subtitle: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Target Hash Link</label>
                <input
                  type="text"
                  value={tileForm.link}
                  onChange={(e) => setTileForm((f) => ({ ...f, link: e.target.value }))}
                  placeholder="#t-saree-collection"
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
                />
              </div>
              <div className="space-y-2">
                <label className="block font-semibold text-[#4E426B]">Image URL / Upload</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tileForm.img}
                    onChange={(e) => setTileForm((f) => ({ ...f, img: e.target.value }))}
                    className="flex-1 h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                  <label className="h-10 px-3.5 rounded-xl bg-[#F5F0FF] text-[#5B21B6] inline-flex items-center gap-1 cursor-pointer font-semibold">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await compressImageFile(file);
                        setTileForm((f) => ({ ...f, img: dataUrl }));
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTileEditorOpen(false)}
                  className="h-10 px-4 rounded-xl border border-[#E5DCFA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold"
                >
                  Save Tile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: WHOLESALE CATEGORY COVER EDITOR */}
      {wsCatEditId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Wholesale Category Cover"
          className="fixed inset-0 z-50 bg-[#1F1638]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setWsCatEditId(null)}
        >
          <div
            className="bg-white border border-[#EAE5FA] rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-[#1F1638] border-b border-[#F0EBFC] pb-2">
              Edit Wholesale Category ({wsCatEditId})
            </h2>
            <form onSubmit={handleSaveWholesaleCatCover} className="space-y-3">
              <div>
                <label className="block font-semibold text-[#4E426B] mb-1">Display Title</label>
                <input
                  type="text"
                  value={wsCatEditForm.displayName}
                  onChange={(e) =>
                    setWsCatEditForm((f) => ({ ...f, displayName: e.target.value }))
                  }
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div className="space-y-2">
                <label className="block font-semibold text-[#4E426B]">Cover Photo URL / Upload</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={wsCatEditForm.img}
                    onChange={(e) => setWsCatEditForm((f) => ({ ...f, img: e.target.value }))}
                    className="flex-1 h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                  <label className="h-10 px-3.5 rounded-xl bg-[#F5F0FF] text-[#5B21B6] inline-flex items-center gap-1 cursor-pointer font-semibold">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await compressImageFile(file);
                        setWsCatEditForm((f) => ({ ...f, img: dataUrl }));
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWsCatEditId(null)}
                  className="h-10 px-4 rounded-xl border border-[#E5DCFA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold"
                >
                  Save Cover
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
