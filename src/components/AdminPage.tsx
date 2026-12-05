import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Boxes,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FolderTree,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShoppingBag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AdminSectionTab,
  CategoryGroup,
  CurrencyCode,
  HeroSlide,
  HomeSection,
  OrderRecord,
  Product,
  SiteConfig,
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
  adminDeleteProduct,
  adminDeleteWholesaleBanner,
  adminDeleteWholesaleProduct,
  adminLoadAllOrders,
  adminSaveCategoryDoc,
  adminSaveHeroSlide,
  adminSaveHomeCatalogue,
  adminSaveProduct,
  adminSaveSiteConfig,
  adminSaveWholesaleBanner,
  adminSaveWholesaleCatOverride,
  adminSaveWholesaleProduct,
  adminUpdateOrderStatus,
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
} from '../services/firebaseService';
import {
  buildWhatsAppUrl,
  computeAdminSummary,
  discountPercent,
  formatPrice,
  parseCsvList,
  slugify,
  validateAdminProductForm,
  validateAdminWholesaleForm,
  withBase,
} from '../utils/zavraLogic';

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

const DEPT_LABELS: Record<string, string> = {
  women: "Women's Fashion",
  men: "Men's Fashion",
  kids: 'Kids, Toys & Games',
  kitchen: 'Kitchen & Home Decor',
};

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

async function compressImageFile(file: File, maxWidth = 900, quality = 0.78): Promise<string> {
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

function getProductPreviewImage(p: Product): string {
  return withBase(
    p.imgs?.[0] ||
      IM_MAP[`${p.c}|${p.s}`]?.[0] ||
      '/assets/zavra/look_1_sarees.jpg',
  );
}

function getWholesalePreviewImage(w: WholesaleProduct): string {
  return withBase(
    w.imgs?.[0] ||
      WHOLESALE_DEF_IMGS[w.cat] ||
      '/assets/zavra/look_1_sarees.jpg',
  );
}

function describeSyncResult(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || '');
  if (msg.toLowerCase().includes('permission')) {
    return 'Updated locally; Firestore write permission denied for this account.';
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewBypass, setPreviewBypass] = useState(false);

  // Auth gate inputs
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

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
  const [retailEditorOpen, setRetailEditorOpen] = useState(false);
  const [retailEditingId, setRetailEditingId] = useState<string | null>(null);
  const [retailFormError, setRetailFormError] = useState<string | null>(null);
  const [retailSaving, setRetailSaving] = useState(false);
  const [retailForm, setRetailForm] = useState({
    name: '',
    grp: 'women',
    cat: 'Sarees',
    price: '1999',
    old: '2999',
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
    img: '',
    extraImgs: '',
    desc: '',
  });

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
    img: '',
    desc: '',
  });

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

  // Categories & Home Catalogue state
  const [catTabMode, setCatTabMode] = useState<'departments' | 'home' | 'wholesaleCats'>('departments');
  const [newSubDept, setNewSubDept] = useState('women');
  const [newSubName, setNewSubName] = useState('');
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
    if (user || previewBypass) {
      void loadOrders();
    }
  }, [user, previewBypass]);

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

  const lowStockProducts = useMemo(
    () => products.filter((p) => (p.st ?? 0) <= 5).slice(0, 8),
    [products],
  );

  const filteredRetailProducts = useMemo(() => {
    const q = retailSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (retailDeptFilter !== 'all' && p.c !== retailDeptFilter) return false;
      if (retailStockFilter === 'in' && (p.st ?? 0) <= 5) return false;
      if (retailStockFilter === 'low' && ((p.st ?? 0) <= 0 || (p.st ?? 0) > 5)) return false;
      if (retailStockFilter === 'out' && (p.st ?? 0) > 0) return false;
      if (q) {
        const hay = `${p.n} ${p.sku} ${p.s} ${p.c} ${p.mat || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, retailSearch, retailDeptFilter, retailStockFilter]);

  const filteredWholesaleProducts = useMemo(() => {
    const q = wsSearch.trim().toLowerCase();
    return wholesaleProducts.filter((w) => {
      if (wsCatFilter !== 'all' && w.cat !== wsCatFilter) return false;
      if (wsStatusFilter === 'active' && w.on === false) return false;
      if (wsStatusFilter === 'paused' && w.on !== false) return false;
      if (q) {
        const hay = `${w.name} ${w.id} ${w.cat} ${w.sub || ''} ${w.fabric || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [wholesaleProducts, wsSearch, wsCatFilter, wsStatusFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'ALL' && o.status !== orderStatusFilter) return false;
      if (q) {
        const hay = `${o.id} ${o.name} ${o.phone} ${o.city} ${o.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const handleRefreshAll = async () => {
    setRefreshing(true);
    try {
      await Promise.all([onRefreshStore(), loadOrders()]);
      onToast('Store & orders refreshed');
    } finally {
      setRefreshing(false);
    }
  };

  // --- Retail CRUD handlers ---
  const openNewRetailModal = () => {
    setRetailEditingId(null);
    setRetailFormError(null);
    setRetailForm({
      name: '',
      grp: 'women',
      cat: categories.find((c) => c.id === 'women')?.subs[0] || 'Sarees',
      price: '1999',
      old: '2999',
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
      img: '',
      extraImgs: '',
      desc: '',
    });
    setRetailEditorOpen(true);
  };

  const openEditRetailModal = (p: Product) => {
    setRetailEditingId(p.id);
    setRetailFormError(null);
    const primary = p.imgs?.[0] || '';
    const extras = (p.imgs || []).slice(1).join(', ');
    setRetailForm({
      name: p.n,
      grp: p.c || 'women',
      cat: p.s || 'Sarees',
      price: String(p.p),
      old: String(p.m || p.p),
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
      img: primary,
      extraImgs: extras,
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
    const extras = parseCsvList(retailForm.extraImgs);
    const gallery = [retailForm.img.trim(), ...extras].filter(Boolean);
    const resolvedGallery =
      gallery.length > 0
        ? gallery
        : [IM_MAP[`${retailForm.grp}|${retailForm.cat}`]?.[0] || '/assets/zavra/look_1_sarees.jpg'];

    let finalId = retailEditingId || `local-${Date.now()}`;
    let syncedCloud = false;

    if (user) {
      try {
        const cloudId = await adminSaveProduct({
          id: retailEditingId || undefined,
          name: retailForm.name.trim(),
          cat: retailForm.cat.trim(),
          grp: retailForm.grp.trim(),
          price,
          old: old > price ? old : price,
          stock,
          desc: retailForm.desc.trim(),
          img: resolvedGallery[0],
          imgs: resolvedGallery,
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
      c: retailForm.grp.trim(),
      s: retailForm.cat.trim(),
      n: retailForm.name.trim(),
      m: old > price ? old : price,
      p: price,
      st: stock,
      sz: sizes.length ? sizes : ['S', 'M', 'L', 'XL'],
      cl: colors.length ? colors : ['Standard'],
      sku: retailForm.sku.trim() || `ZV-${Date.now().toString().slice(-6)}`,
      imgs: resolvedGallery,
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

    setRetailSaving(false);
    setRetailEditorOpen(false);
    onToast(syncedCloud ? `Saved "${updatedProduct.n}" to Cloud` : `Saved "${updatedProduct.n}"`);
  };

  const handleDeleteRetailProduct = async (p: Product) => {
    onUpdateProducts((prev) => prev.filter((item) => item.id !== p.id));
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
      img: '',
      desc: '',
    });
    setWsEditorOpen(true);
  };

  const openEditWholesaleModal = (w: WholesaleProduct) => {
    setWsEditingId(w.id);
    setWsFormError(null);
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
      img: w.imgs?.[0] || '',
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
    const imgUrl = wsForm.img.trim() || WHOLESALE_DEF_IMGS[wsForm.cat] || '';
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
      imgs: imgUrl ? [imgUrl] : [],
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
    onToast(`${w.name} marked ${next.on ? 'Active' : 'Paused'}`);
  };

  const handleDeleteWholesaleProduct = async (w: WholesaleProduct) => {
    onUpdateWholesaleProducts((prev) => prev.filter((x) => x.id !== w.id));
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
    setSlideEditorOpen(false);
    onToast(`Saved hero slide "${nextSlide.title}"`);
  };

  const handleDeleteHeroSlide = async (slide: HeroSlide, idx: number) => {
    onUpdateHeroSlides((prev) => prev.filter((_, i) => i !== idx));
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
    setWsBannerEditorOpen(false);
    onToast('Saved wholesale banner');
  };

  const handleDeleteWsBanner = async (id: string) => {
    onUpdateWholesaleBanners((prev) => prev.filter((b) => b.id !== id));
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
  const handleAddSubCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSubName.trim();
    if (!trimmed) return;
    const docId = `cat_${slugify(`${newSubDept}-${trimmed}`)}`;
    onUpdateCategories((prev) =>
      prev.map((grp) =>
        grp.id === newSubDept && !grp.subs.includes(trimmed)
          ? { ...grp, subs: [...grp.subs, trimmed] }
          : grp,
      ),
    );
    if (user) {
      try {
        await adminSaveCategoryDoc(docId, {
          group: newSubDept,
          en: trimmed,
          ord: Date.now(),
        });
      } catch (errObj) {
        setSyncNotice(describeSyncResult(errObj));
      }
    }
    setNewSubName('');
    onToast(`Added "${trimmed}" under ${DEPT_LABELS[newSubDept] || newSubDept}`);
  };

  const handleRemoveSubCategory = (grpId: string, subName: string) => {
    onUpdateCategories((prev) =>
      prev.map((grp) =>
        grp.id === grpId
          ? { ...grp, subs: grp.subs.filter((s) => s !== subName) }
          : grp,
      ),
    );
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
    onToast(`Updated home section "${currentHomeSection.t}"`);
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
    setWsCatEditId(null);
    onToast('Updated wholesale category cover');
  };

  // --- Orders handlers ---
  const handleOrderStatusChange = async (orderId: string, nextStatus: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)),
    );
    try {
      await adminUpdateOrderStatus(orderId, nextStatus);
      onToast(`Order #${orderId} → ${nextStatus}`);
    } catch (errObj) {
      setSyncNotice(describeSyncResult(errObj));
    }
  };

  // --- Settings handler ---
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSaving(true);
    const updated: SiteConfig = {
      ...settingsForm,
      phones: parseCsvList(phonesInput),
    };
    onUpdateSiteConfig(updated);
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

  // --- Auth Gate handlers ---
  const handleAdminEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      await loginWithEmail(loginEmail.trim(), loginPassword);
      onToast('Signed in to ZAVRA Admin');
    } catch (errObj) {
      setAuthError(errObj instanceof Error ? errObj.message : 'Sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminGoogleLogin = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await loginWithGoogle();
      onToast('Signed in with Google');
    } catch (errObj) {
      setAuthError(errObj instanceof Error ? errObj.message : 'Google sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  // Unauthenticated gate screen inside #admin
  if (!user && !previewBypass) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] text-[#151311] flex flex-col">
        <header className="bg-[#FFFFFF] border-b border-[#E5DEC9] px-4 sm:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('')}
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#6E655B] hover:text-[#151311]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </button>
            <span className="text-[#E5DEC9]">/</span>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#151311]">
              ZAVRA Admin Portal
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('wholesale')}
            className="text-xs font-medium text-[#6E655B] hover:text-[#151311]"
          >
            Wholesale Portal
          </button>
        </header>

        <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
          <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E5DEC9] p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5 border-b border-[#E5DEC9] pb-4">
              <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#B08B45] font-semibold">
                <Lock className="w-3.5 h-3.5" />
                <span>Store Owner Workspace</span>
              </div>
              <h1 className="font-serif text-3xl font-medium text-[#151311]">
                Admin Control Sign In
              </h1>
              <p className="text-xs text-[#6E655B]">
                Sign in with your ZAVRA Firebase admin account to manage retail products, wholesale lots, banners, categories, orders, and site settings.
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs"
              >
                {authError}
              </div>
            )}

            <form onSubmit={handleAdminEmailLogin} className="space-y-3.5">
              <div>
                <label
                  htmlFor="admin-login-email"
                  className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151311] mb-1.5"
                >
                  Admin Email
                </label>
                <input
                  id="admin-login-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="mrsanfuivlogs@gmail.com"
                  className="w-full h-10 px-3 border border-[#E5DEC9] text-sm focus:outline-none focus:border-[#B08B45]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-login-password"
                  className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151311] mb-1.5"
                >
                  Password
                </label>
                <input
                  id="admin-login-password"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full h-10 px-3 border border-[#E5DEC9] text-sm focus:outline-none focus:border-[#B08B45]"
                />
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-10 bg-[#151311] text-[#FAF8F4] hover:bg-[#2A2520] text-xs font-semibold uppercase tracking-[0.16em] transition-colors disabled:opacity-60"
              >
                {authBusy ? 'Signing In...' : 'Sign In to Admin Portal'}
              </button>
            </form>

            <button
              type="button"
              onClick={handleAdminGoogleLogin}
              disabled={authBusy}
              className="w-full h-10 border border-[#151311] bg-[#FFFFFF] text-[#151311] hover:bg-[#FAF8F4] text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
            >
              Continue with Google Admin
            </button>

            <div className="pt-3 border-t border-[#E5DEC9] space-y-2">
              <button
                type="button"
                onClick={() => setPreviewBypass(true)}
                className="w-full h-9 border border-[#E5DEC9] text-[#6E655B] hover:text-[#151311] hover:border-[#151311] text-xs font-medium transition-colors"
              >
                Open Workspace (Local Preview Mode)
              </button>
              <p className="text-[11px] text-[#6E655B] text-center">
                Preview edits update this browser session immediately; sign in with Firebase to publish changes live.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const NAV_ITEMS: {
    id: AdminSectionTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      id: 'retail',
      label: 'Retail Products',
      icon: <ShoppingBag className="w-4 h-4" />,
      count: summary.retailCount,
    },
    {
      id: 'wholesale',
      label: 'Wholesale Lots',
      icon: <Boxes className="w-4 h-4" />,
      count: summary.wholesaleCount,
    },
    {
      id: 'banners',
      label: 'Banners & Slides',
      icon: <ImageIcon className="w-4 h-4" />,
      count: summary.heroSlideCount + summary.wholesaleBannerCount,
    },
    {
      id: 'catalogue',
      label: 'Categories & Home',
      icon: <FolderTree className="w-4 h-4" />,
      count: summary.subCategoryCount,
    },
    {
      id: 'orders',
      label: 'Orders',
      icon: <Package className="w-4 h-4" />,
      count: summary.orderCount,
    },
    { id: 'settings', label: 'Site Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const activeNavTitle = NAV_ITEMS.find((i) => i.id === activeTab)?.label || 'Overview';

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 h-14 border-b border-[#2A2520] flex items-center justify-between shrink-0">
        <div>
          <span className="font-serif text-xl font-semibold tracking-[0.26em] text-[#FAF8F4]">
            ZAVRA
          </span>
          <span className="block text-[10px] uppercase tracking-[0.2em] text-[#D4B679]">
            Admin Control A–Z
          </span>
        </div>
        <button
          type="button"
          aria-label="Close admin sidebar"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-[#E5DEC9] hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label="Admin sections" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-xs font-medium transition-colors border ${
                active
                  ? 'bg-[#2A2520] text-[#FAF8F4] border-[#B08B45]'
                  : 'text-[#E5DEC9]/80 hover:text-[#FAF8F4] hover:bg-[#1F1B18] border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0 truncate">
                <span className={active ? 'text-[#D4B679]' : 'text-[#E5DEC9]/65'}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && (
                <span className="font-mono tabular-nums text-[11px] text-[#D4B679]">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#2A2520] space-y-2 text-xs">
        <div className="px-2 py-1.5 text-[11px] text-[#E5DEC9]/75 border-b border-[#2A2520]">
          <p className="font-medium text-[#FAF8F4] truncate">
            {user ? user.email || user.displayName : 'Local Preview Session'}
          </p>
          <p className="text-[10px] text-[#D4B679]">
            {fromFirebase ? 'Firebase Store Linked' : 'Local Seed Fallback'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('')}
          className="w-full flex items-center justify-between px-3 py-2 bg-[#1F1B18] hover:bg-[#2A2520] text-[#FAF8F4] border border-[#2A2520]"
        >
          <span>View Storefront</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#D4B679]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('wholesale')}
          className="w-full flex items-center justify-between px-3 py-2 bg-[#1F1B18] hover:bg-[#2A2520] text-[#FAF8F4] border border-[#2A2520]"
        >
          <span>Wholesale Portal</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#D4B679]" />
        </button>

        {user ? (
          <button
            type="button"
            onClick={() => {
              void logoutUser();
              setPreviewBypass(false);
              onToast('Signed out of Admin');
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 border border-[#B08B45]/50 text-[#D4B679] hover:bg-[#2A2520]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setPreviewBypass(false)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-[#B08B45] text-[#151311] font-semibold"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Firebase Sign In</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#151311] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-[#151311] text-[#FAF8F4] shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#151311]/60 flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-64 bg-[#151311] text-[#FAF8F4] h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Workspace Main Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on Left, max 2 primary action buttons on Right */}
        <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#E5DEC9] px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Open admin navigation"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 border border-[#E5DEC9] text-[#151311] shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs min-w-0 truncate">
              <span className="text-[#6E655B] hidden md:inline">ZAVRA</span>
              <span className="text-[#E5DEC9] hidden md:inline">/</span>
              <span className="text-[#6E655B] hidden sm:inline">Admin Portal</span>
              <span className="text-[#E5DEC9] hidden sm:inline">/</span>
              <span className="font-semibold text-[#151311] truncate">{activeNavTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Refresh Live Store"
              onClick={handleRefreshAll}
              disabled={refreshing}
              className="h-9 px-2.5 sm:px-3 border border-[#E5DEC9] bg-[#FFFFFF] hover:bg-[#FAF8F4] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh Live</span>
            </button>

            {activeTab === 'wholesale' ? (
              <button
                type="button"
                onClick={openNewWholesaleModal}
                className="h-9 px-3 sm:px-3.5 bg-[#151311] hover:bg-[#2A2520] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="sm:hidden">New Lot</span>
                <span className="hidden sm:inline">Add Wholesale Lot</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('retail');
                  openNewRetailModal();
                }}
                className="h-9 px-3 sm:px-3.5 bg-[#151311] hover:bg-[#2A2520] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="sm:hidden">Add Product</span>
                <span className="hidden sm:inline">Add Retail Product</span>
              </button>
            )}
          </div>
        </header>

        {/* Sync notice bar */}
        {syncNotice && (
          <div
            role="status"
            className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2 text-xs text-amber-900 flex items-center justify-between gap-3"
          >
            <span>{syncNotice}</span>
            <button
              type="button"
              onClick={() => setSyncNotice(null)}
              aria-label="Dismiss sync notice"
              className="text-amber-800 hover:text-amber-950 font-semibold"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 space-y-6 max-w-[1440px] w-full mx-auto">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#151311]">
                    Store Control Overview
                  </h1>
                  <p className="text-xs sm:text-sm text-[#6E655B]">
                    Manage retail listings, wholesale bulk lots, banners, categories, orders, and global configuration from one place.
                  </p>
                </div>
                <div className="text-xs font-mono tabular-nums text-[#6E655B]">
                  Store: {settingsForm.storeName} · {user ? `Cloud Sync (${user.email})` : 'Preview Mode'}
                </div>
              </div>

              {/* Flat Single-Elevation Summary Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-[#E5DEC9] bg-[#FFFFFF] divide-y sm:divide-y-0 sm:divide-x divide-[#E5DEC9]">
                <button
                  type="button"
                  onClick={() => setActiveTab('retail')}
                  className="p-5 text-left hover:bg-[#FAF8F4] transition-colors"
                >
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E655B] font-semibold">
                    Retail Products
                  </p>
                  <p className="mt-2 font-mono tabular-nums text-2xl font-semibold text-[#151311]">
                    {summary.retailCount}
                  </p>
                  <p className="mt-1 text-xs text-[#6E655B] font-mono tabular-nums">
                    <span className="text-[#16A34A]">{summary.activeRetailCount} active</span> ·{' '}
                    <span className="text-[#D97706]">{summary.lowStockRetailCount} low</span> ·{' '}
                    <span className="text-[#DC2626]">{summary.outOfStockRetailCount} out</span>
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('wholesale')}
                  className="p-5 text-left hover:bg-[#FAF8F4] transition-colors"
                >
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E655B] font-semibold">
                    Wholesale Lots
                  </p>
                  <p className="mt-2 font-mono tabular-nums text-2xl font-semibold text-[#151311]">
                    {summary.wholesaleCount}
                  </p>
                  <p className="mt-1 text-xs text-[#6E655B] font-mono tabular-nums">
                    <span className="text-[#16A34A]">{summary.activeWholesaleCount} active</span> ·{' '}
                    {WHOLESALE_CATEGORIES.length} B2B categories
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('banners')}
                  className="p-5 text-left hover:bg-[#FAF8F4] transition-colors"
                >
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E655B] font-semibold">
                    Banners &amp; Categories
                  </p>
                  <p className="mt-2 font-mono tabular-nums text-2xl font-semibold text-[#151311]">
                    {summary.heroSlideCount + summary.wholesaleBannerCount}
                  </p>
                  <p className="mt-1 text-xs text-[#6E655B] font-mono tabular-nums">
                    {summary.heroSlideCount} hero · {summary.wholesaleBannerCount} B2B · {summary.subCategoryCount} subcats
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="p-5 text-left hover:bg-[#FAF8F4] transition-colors"
                >
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E655B] font-semibold">
                    Orders &amp; Revenue
                  </p>
                  <p className="mt-2 font-mono tabular-nums text-2xl font-semibold text-[#151311]">
                    {formatPrice(summary.totalOrderRevenueInr, currency)}
                  </p>
                  <p className="mt-1 text-xs text-[#6E655B] font-mono tabular-nums">
                    {summary.orderCount} total ·{' '}
                    <span className="text-[#D97706]">{summary.pendingOrderCount} open</span>
                  </p>
                </button>
              </div>

              {/* Quick Module Launchers */}
              <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-5 space-y-4">
                <h2 className="font-serif text-xl font-medium text-[#151311]">
                  A-to-Z Control Modules
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    {
                      tab: 'retail' as AdminSectionTab,
                      title: 'Retail Product Catalogue',
                      desc: 'Add, edit, price, upload photos, and manage stock across Women, Men, Kids & Kitchen.',
                    },
                    {
                      tab: 'wholesale' as AdminSectionTab,
                      title: 'B2B Wholesale Inventory',
                      desc: 'Control bulk rates, MOQ, lead times, and active toggles across 36 wholesale groups.',
                    },
                    {
                      tab: 'banners' as AdminSectionTab,
                      title: 'Hero Slides & B2B Banners',
                      desc: 'Manage 10 storefront hero banners and wholesale promotional slides.',
                    },
                    {
                      tab: 'catalogue' as AdminSectionTab,
                      title: 'Categories & Home Sections',
                      desc: 'Add subcategories, edit homepage editorial tiles, and update wholesale category covers.',
                    },
                    {
                      tab: 'orders' as AdminSectionTab,
                      title: 'Orders & Dispatch',
                      desc: 'Review client orders, change fulfilment status, and confirm shipments via WhatsApp.',
                    },
                    {
                      tab: 'settings' as AdminSectionTab,
                      title: 'Storefront & Payment Config',
                      desc: 'Configure store name, WhatsApp number, COD/UPI switches, and storefront modules.',
                    },
                  ].map((mod) => (
                    <button
                      key={mod.tab}
                      type="button"
                      onClick={() => setActiveTab(mod.tab)}
                      className="p-4 border border-[#E5DEC9] hover:border-[#151311] text-left bg-[#FAF8F4]/60 hover:bg-[#FAF8F4] transition-colors"
                    >
                      <p className="text-sm font-semibold text-[#151311]">{mod.title}</p>
                      <p className="mt-1 text-xs text-[#6E655B] leading-relaxed">{mod.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Low Stock Watchlist */}
              <div className="bg-[#FFFFFF] border border-[#E5DEC9]">
                <div className="px-5 py-4 border-b border-[#E5DEC9] flex items-center justify-between">
                  <div>
                    <h2 className="font-serif text-xl font-medium text-[#151311]">
                      Low Stock Watchlist
                    </h2>
                    <p className="text-xs text-[#6E655B]">
                      Products with 5 or fewer units remaining in stock.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRetailStockFilter('low');
                      setActiveTab('retail');
                    }}
                    className="text-xs font-semibold uppercase tracking-wider text-[#B08B45] hover:underline"
                  >
                    Open Retail Table
                  </button>
                </div>

                {lowStockProducts.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#6E655B]">
                    All retail products have healthy inventory (&gt; 5 units).
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#E5DEC9] bg-[#FAF8F4] text-[#6E655B] uppercase tracking-wider text-[10px]">
                          <th className="py-2.5 px-4 font-semibold">Product</th>
                          <th className="py-2.5 px-4 font-semibold">Department</th>
                          <th className="py-2.5 px-4 font-semibold text-right">Price</th>
                          <th className="py-2.5 px-4 font-semibold text-right">Stock</th>
                          <th className="py-2.5 px-4 font-semibold text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5DEC9]">
                        {lowStockProducts.map((p) => (
                          <tr key={p.id} className="hover:bg-[#FAF8F4]">
                            <td className="py-2.5 px-4 font-medium text-[#151311]">{p.n}</td>
                            <td className="py-2.5 px-4 text-[#6E655B]">
                              {p.c} · {p.s}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                              {formatPrice(p.p, currency)}
                            </td>
                            <td
                              className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold ${
                                (p.st ?? 0) <= 0 ? 'text-[#DC2626]' : 'text-[#D97706]'
                              }`}
                            >
                              {p.st ?? 0}
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => openEditRetailModal(p)}
                                className="px-2.5 py-1 border border-[#E5DEC9] hover:border-[#151311] text-[11px] font-medium"
                              >
                                Restock
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: RETAIL PRODUCTS */}
          {activeTab === 'retail' && (
            <div className="space-y-4">
              <div>
                <h1 className="font-serif text-2xl font-medium text-[#151311]">
                  Retail Product Listings ({filteredRetailProducts.length})
                </h1>
                <p className="text-xs text-[#6E655B]">
                  Complete retail catalogue across cloud-synced and flagship items.
                </p>
              </div>

              {/* Filters */}
              <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-3 grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-6 relative">
                  <Search className="w-4 h-4 text-[#6E655B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={retailSearch}
                    onChange={(e) => setRetailSearch(e.target.value)}
                    placeholder="Search retail product by name, SKU, subcategory, or fabric..."
                    aria-label="Search retail products"
                    className="w-full h-9 pl-9 pr-3 border border-[#E5DEC9] text-xs focus:outline-none focus:border-[#B08B45]"
                  />
                </div>
                <div className="md:col-span-3">
                  <select
                    aria-label="Filter retail department"
                    value={retailDeptFilter}
                    onChange={(e) => setRetailDeptFilter(e.target.value)}
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] text-xs bg-[#FFFFFF]"
                  >
                    <option value="all">All Departments</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.n}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-3">
                  <select
                    aria-label="Filter stock status"
                    value={retailStockFilter}
                    onChange={(e) => setRetailStockFilter(e.target.value)}
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] text-xs bg-[#FFFFFF]"
                  >
                    <option value="all">All Stock Levels</option>
                    <option value="in">Healthy Stock (&gt; 5)</option>
                    <option value="low">Low Stock (1–5)</option>
                    <option value="out">Out of Stock (0)</option>
                  </select>
                </div>
              </div>

              {/* Retail Table */}
              {filteredRetailProducts.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-12 text-center space-y-3">
                  <p className="font-serif text-xl text-[#151311]">No Matching Retail Products</p>
                  <p className="text-xs text-[#6E655B]">
                    Adjust your search filters or add a new retail product to your storefront.
                  </p>
                  <button
                    type="button"
                    onClick={openNewRetailModal}
                    className="px-4 py-2 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider"
                  >
                    Add Retail Product
                  </button>
                </div>
              ) : (
                <div className="bg-[#FFFFFF] border border-[#E5DEC9]">
                  {/* Mobile Card Rows */}
                  <div className="md:hidden divide-y divide-[#E5DEC9]">
                    {filteredRetailProducts.map((p) => {
                      const isCloud = p.id.startsWith('f');
                      return (
                        <div key={`mob-${p.id}`} className="p-3.5 flex gap-3 items-start">
                          <img
                            src={getProductPreviewImage(p)}
                            alt={p.n}
                            className="w-12 h-16 object-cover object-top bg-[#F4EFE6] border border-[#E5DEC9] shrink-0"
                          />
                          <div className="flex-1 min-w-0 space-y-1">
                            <p className="font-medium text-xs text-[#151311] truncate">{p.n}</p>
                            <p className="text-[11px] text-[#6E655B] font-mono truncate">
                              {p.c} · {p.s} · {isCloud ? 'Cloud' : 'Catalog'}
                            </p>
                            <div className="flex items-center justify-between pt-1">
                              <div className="font-mono tabular-nums text-xs">
                                <span className="font-semibold text-[#151311]">
                                  {formatPrice(p.p, 'INR')}
                                </span>{' '}
                                <span
                                  className={`text-[11px] font-semibold ${
                                    (p.st ?? 0) <= 0
                                      ? 'text-[#DC2626]'
                                      : (p.st ?? 0) <= 5
                                        ? 'text-[#D97706]'
                                        : 'text-[#16A34A]'
                                  }`}
                                >
                                  · {p.st ?? 0} in stock
                                </span>
                              </div>
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  aria-label={`Edit mobile ${p.n}`}
                                  onClick={() => openEditRetailModal(p)}
                                  className="px-2.5 py-1 border border-[#E5DEC9] text-[11px] font-medium"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete mobile ${p.n}`}
                                  onClick={() => void handleDeleteRetailProduct(p)}
                                  className="p-1.5 border border-[#E5DEC9] text-[#6E655B] hover:text-[#DC2626]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Dense Data Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#E5DEC9] bg-[#FAF8F4] text-[#6E655B] uppercase tracking-wider text-[10px]">
                          <th className="py-2.5 px-3 font-semibold">Item</th>
                          <th className="py-2.5 px-3 font-semibold">Category</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Selling ₹</th>
                          <th className="py-2.5 px-3 font-semibold text-right">MRP ₹</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Stock</th>
                          <th className="py-2.5 px-3 font-semibold">Status</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5DEC9]">
                        {filteredRetailProducts.map((p) => {
                          const off = discountPercent(p);
                          const isCloud = p.id.startsWith('f');
                          const isActive = !p.status || p.status === 'Active';
                          return (
                            <tr key={p.id} className="hover:bg-[#FAF8F4]">
                              <td className="py-2 px-3">
                                <div className="flex items-center gap-3 min-w-[220px]">
                                  <img
                                    src={getProductPreviewImage(p)}
                                    alt={p.n}
                                    className="w-10 h-12 object-cover object-top bg-[#F4EFE6] border border-[#E5DEC9] shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-medium text-[#151311] truncate max-w-[260px]">
                                      {p.n}
                                    </p>
                                    <p className="text-[11px] text-[#6E655B] font-mono">
                                      {p.sku} · {isCloud ? 'Cloud' : 'Catalog'}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap text-[#6E655B]">
                                {p.c} · {p.s}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-[#151311] whitespace-nowrap">
                                {formatPrice(p.p, 'INR')}
                                {off > 0 && (
                                  <span className="block text-[10px] text-[#16A34A] font-normal">
                                    {off}% off
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums text-[#6E655B] whitespace-nowrap">
                                {formatPrice(p.m, 'INR')}
                              </td>
                              <td
                                className={`py-2 px-3 text-right font-mono tabular-nums font-semibold ${
                                  (p.st ?? 0) <= 0
                                    ? 'text-[#DC2626]'
                                    : (p.st ?? 0) <= 5
                                      ? 'text-[#D97706]'
                                      : 'text-[#16A34A]'
                                }`}
                              >
                                {p.st ?? 0}
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap">
                                <span
                                  className={`font-medium ${
                                    isActive ? 'text-[#16A34A]' : 'text-[#6E655B]'
                                  }`}
                                >
                                  {isActive ? 'Active' : p.status}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    aria-label={`Edit ${p.n}`}
                                    onClick={() => openEditRetailModal(p)}
                                    className="px-2.5 py-1 border border-[#E5DEC9] hover:border-[#151311] inline-flex items-center gap-1"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Delete ${p.n}`}
                                    onClick={() => void handleDeleteRetailProduct(p)}
                                    className="p-1.5 border border-[#E5DEC9] text-[#6E655B] hover:text-[#DC2626] hover:border-[#DC2626]"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: WHOLESALE PRODUCTS */}
          {activeTab === 'wholesale' && (
            <div className="space-y-4">
              <div>
                <h1 className="font-serif text-2xl font-medium text-[#151311]">
                  Wholesale Bulk Catalogue ({filteredWholesaleProducts.length})
                </h1>
                <p className="text-xs text-[#6E655B]">
                  Control B2B rates, MOQ minimums, lead times, and active visibility across all 36 categories.
                </p>
              </div>

              <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-3 grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-6 relative">
                  <Search className="w-4 h-4 text-[#6E655B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={wsSearch}
                    onChange={(e) => setWsSearch(e.target.value)}
                    placeholder="Search bulk lot by name, ID, category, or fabric..."
                    aria-label="Search wholesale lots"
                    className="w-full h-9 pl-9 pr-3 border border-[#E5DEC9] text-xs focus:outline-none focus:border-[#B08B45]"
                  />
                </div>
                <div className="md:col-span-3">
                  <select
                    aria-label="Filter wholesale category"
                    value={wsCatFilter}
                    onChange={(e) => setWsCatFilter(e.target.value)}
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] text-xs bg-[#FFFFFF]"
                  >
                    <option value="all">All 36 Wholesale Categories</option>
                    {WHOLESALE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.displayName || c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-3">
                  <select
                    aria-label="Filter wholesale status"
                    value={wsStatusFilter}
                    onChange={(e) => setWsStatusFilter(e.target.value)}
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] text-xs bg-[#FFFFFF]"
                  >
                    <option value="all">All Lots</option>
                    <option value="active">Active Only</option>
                    <option value="paused">Paused Only</option>
                  </select>
                </div>
              </div>

              {filteredWholesaleProducts.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-12 text-center space-y-3">
                  <p className="font-serif text-xl text-[#151311]">No Matching Wholesale Lots</p>
                  <button
                    type="button"
                    onClick={openNewWholesaleModal}
                    className="px-4 py-2 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider"
                  >
                    Add Wholesale Lot
                  </button>
                </div>
              ) : (
                <div className="bg-[#FFFFFF] border border-[#E5DEC9]">
                  {/* Mobile Wholesale Cards */}
                  <div className="md:hidden divide-y divide-[#E5DEC9]">
                    {filteredWholesaleProducts.map((w) => {
                      const catMeta = WHOLESALE_CATEGORIES.find((c) => c.id === w.cat);
                      const active = w.on !== false;
                      return (
                        <div key={`mob-ws-${w.id}`} className="p-3.5 flex gap-3 items-start">
                          <img
                            src={getWholesalePreviewImage(w)}
                            alt={w.name}
                            className="w-12 h-16 object-cover object-top bg-[#F4EFE6] border border-[#E5DEC9] shrink-0"
                          />
                          <div className="flex-1 min-w-0 space-y-1">
                            <p className="font-medium text-xs text-[#151311] truncate">{w.name}</p>
                            <p className="text-[11px] text-[#6E655B] truncate">
                              {catMeta?.displayName || catMeta?.name || w.cat}
                            </p>
                            <div className="flex items-center justify-between pt-1">
                              <span className="font-mono tabular-nums text-xs font-semibold">
                                {formatPrice(w.price, 'INR')} · MOQ {w.moq}
                              </span>
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleToggleWholesaleActive(w)}
                                  className={`px-2 py-0.5 border text-[10px] font-medium ${
                                    active
                                      ? 'border-[#16A34A]/40 text-[#16A34A]'
                                      : 'border-[#E5DEC9] text-[#6E655B]'
                                  }`}
                                >
                                  {active ? 'Active' : 'Paused'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditWholesaleModal(w)}
                                  className="px-2 py-1 border border-[#E5DEC9] text-[11px]"
                                >
                                  Edit
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Wholesale Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#E5DEC9] bg-[#FAF8F4] text-[#6E655B] uppercase tracking-wider text-[10px]">
                          <th className="py-2.5 px-3 font-semibold">Bulk Lot</th>
                          <th className="py-2.5 px-3 font-semibold">Category</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Rate</th>
                          <th className="py-2.5 px-3 font-semibold text-right">MOQ</th>
                          <th className="py-2.5 px-3 font-semibold">Lead Time</th>
                          <th className="py-2.5 px-3 font-semibold">Visibility</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5DEC9]">
                        {filteredWholesaleProducts.map((w) => {
                          const catMeta = WHOLESALE_CATEGORIES.find((c) => c.id === w.cat);
                          const active = w.on !== false;
                          return (
                            <tr key={w.id} className="hover:bg-[#FAF8F4]">
                              <td className="py-2 px-3">
                                <div className="flex items-center gap-3 min-w-[220px]">
                                  <img
                                    src={getWholesalePreviewImage(w)}
                                    alt={w.name}
                                    className="w-10 h-12 object-cover object-top bg-[#F4EFE6] border border-[#E5DEC9] shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-medium text-[#151311] truncate max-w-[250px]">
                                      {w.name}
                                    </p>
                                    <p className="text-[11px] text-[#6E655B] font-mono">
                                      {w.id} · {w.fabric || 'Atelier Lot'}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap text-[#6E655B]">
                                {catMeta?.displayName || catMeta?.name || w.cat}
                                {w.sub ? ` · ${w.sub}` : ''}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                                {formatPrice(w.price, 'INR')} / {w.unit || 'pc'}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">
                                {w.moq}
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap text-[#6E655B]">
                                {w.lead || '3-5 Days'}
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => void handleToggleWholesaleActive(w)}
                                  className={`px-2 py-0.5 border text-[11px] font-medium ${
                                    active
                                      ? 'border-[#16A34A]/40 text-[#16A34A] bg-emerald-50/50'
                                      : 'border-[#E5DEC9] text-[#6E655B] bg-[#FAF8F4]'
                                  }`}
                                >
                                  {active ? 'Active' : 'Paused'}
                                </button>
                              </td>
                              <td className="py-2 px-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    aria-label={`Edit ${w.name}`}
                                    onClick={() => openEditWholesaleModal(w)}
                                    className="px-2.5 py-1 border border-[#E5DEC9] hover:border-[#151311] inline-flex items-center gap-1"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Delete ${w.name}`}
                                    onClick={() => void handleDeleteWholesaleProduct(w)}
                                    className="p-1.5 border border-[#E5DEC9] text-[#6E655B] hover:text-[#DC2626] hover:border-[#DC2626]"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: BANNERS & SLIDES */}
          {activeTab === 'banners' && (
            <div className="space-y-6">
              {/* Retail Hero Slides */}
              <div className="bg-[#FFFFFF] border border-[#E5DEC9]">
                <div className="p-5 border-b border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-serif text-2xl font-medium text-[#151311]">
                      Storefront Hero Slides ({heroSlides.length})
                    </h1>
                    <p className="text-xs text-[#6E655B]">
                      Manage homepage 16:9 hero banners, titles, CTA text, and target department links.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openSlideEditor()}
                    className="h-9 px-3.5 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Hero Slide</span>
                  </button>
                </div>

                <div className="divide-y divide-[#E5DEC9]">
                  {heroSlides.map((slide, idx) => (
                    <div
                      key={`${slide.id || slide.title}-${idx}`}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF8F4]"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="font-mono tabular-nums text-xs text-[#6E655B] w-6 shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="w-28 aspect-[16/9] bg-[#F4EFE6] border border-[#E5DEC9] overflow-hidden shrink-0">
                          {slide.img ? (
                            <img
                              src={withBase(slide.img)}
                              alt={slide.title}
                              className="w-full h-full object-cover object-top"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-[#151311] truncate">
                            {slide.title}
                          </p>
                          <p className="text-xs text-[#6E655B] truncate">{slide.sub}</p>
                          <p className="text-[11px] font-mono text-[#B08B45] mt-0.5">
                            CTA: {slide.cta || 'Buy Now'} · Link: {slide.link}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openSlideEditor(slide, idx)}
                          className="px-3 py-1.5 border border-[#E5DEC9] hover:border-[#151311] text-xs font-medium inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete hero slide ${slide.title}`}
                          onClick={() => void handleDeleteHeroSlide(slide, idx)}
                          className="p-1.5 border border-[#E5DEC9] text-[#6E655B] hover:text-[#DC2626]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Wholesale Promo Banners */}
              <div className="bg-[#FFFFFF] border border-[#E5DEC9]">
                <div className="p-5 border-b border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-xl font-medium text-[#151311]">
                      Wholesale Cloud Promo Banners ({wholesaleBanners.length})
                    </h2>
                    <p className="text-xs text-[#6E655B]">
                      Custom Firestore bulk hero banners merged first into the 10-banner Wholesale carousel.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openWsBannerEditor()}
                    className="h-9 px-3.5 border border-[#151311] text-[#151311] hover:bg-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Wholesale Banner</span>
                  </button>
                </div>

                {wholesaleBanners.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#6E655B]">
                    No custom cloud banners added yet — displaying all 10 curated default wholesale banners.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5DEC9]">
                    {wholesaleBanners.map((b) => (
                      <div key={b.id} className="p-4 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4 min-w-0">
                          <span className="font-mono text-xs text-[#6E655B]">#{b.slot}</span>
                          <img
                            src={withBase(b.img)}
                            alt={`Wholesale slot ${b.slot}`}
                            className="w-24 h-14 object-cover border border-[#E5DEC9]"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-mono text-[#151311]">{b.id}</p>
                            <p className="text-xs text-[#6E655B] truncate">
                              Target: {b.link || '#wc-saree'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openWsBannerEditor(b)}
                            className="px-3 py-1.5 border border-[#E5DEC9] hover:border-[#151311] text-xs"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete banner ${b.id}`}
                            onClick={() => void handleDeleteWsBanner(b.id)}
                            className="p-1.5 border border-[#E5DEC9] text-[#6E655B] hover:text-[#DC2626]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: CATEGORIES & HOME CATALOGUE */}
          {activeTab === 'catalogue' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-serif text-2xl font-medium text-[#151311]">
                    Categories &amp; Homepage Catalogue
                  </h1>
                  <p className="text-xs text-[#6E655B]">
                    Control retail department subcategories, homepage editorial sections, and wholesale category covers.
                  </p>
                </div>

                <div className="inline-flex border border-[#E5DEC9] bg-[#FFFFFF]">
                  {[
                    ['departments', 'Retail Subcategories'],
                    ['home', 'Home Sections & Tiles'],
                    ['wholesaleCats', 'Wholesale Covers (36)'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() =>
                        setCatTabMode(id as 'departments' | 'home' | 'wholesaleCats')
                      }
                      className={`px-3 py-2 text-xs font-medium ${
                        catTabMode === id
                          ? 'bg-[#151311] text-[#FAF8F4]'
                          : 'text-[#6E655B] hover:text-[#151311]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {catTabMode === 'departments' && (
                <div className="space-y-4">
                  <form
                    onSubmit={handleAddSubCategory}
                    className="bg-[#FFFFFF] border border-[#E5DEC9] p-4 flex flex-wrap items-end gap-3"
                  >
                    <div className="w-full sm:w-56">
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6E655B] mb-1">
                        Department
                      </label>
                      <select
                        value={newSubDept}
                        onChange={(e) => setNewSubDept(e.target.value)}
                        className="w-full h-9 px-2.5 border border-[#E5DEC9] text-xs bg-[#FFFFFF]"
                      >
                        {categories.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.n}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex-1 min-w-[200px]">
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6E655B] mb-1">
                        New Subcategory Name
                      </label>
                      <input
                        type="text"
                        required
                        value={newSubName}
                        onChange={(e) => setNewSubName(e.target.value)}
                        placeholder="e.g. Organza Sarees or Festive Co-ords"
                        className="w-full h-9 px-3 border border-[#E5DEC9] text-xs focus:outline-none focus:border-[#B08B45]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="h-9 px-4 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Subcategory</span>
                    </button>
                  </form>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {categories.map((grp) => (
                      <div key={grp.id} className="bg-[#FFFFFF] border border-[#E5DEC9] p-4 space-y-3">
                        <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-2">
                          <h2 className="font-serif text-lg font-medium text-[#151311]">
                            {grp.n}
                          </h2>
                          <span className="font-mono text-xs text-[#6E655B]">
                            {grp.subs.length} items
                          </span>
                        </div>
                        <div className="divide-y divide-[#E5DEC9]">
                          {grp.subs.map((sub) => (
                            <div
                              key={sub}
                              className="py-2 flex items-center justify-between text-xs"
                            >
                              <span>{sub}</span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => onNavigate(`s-${grp.id}-${slugify(sub)}`)}
                                  className="text-[11px] text-[#B08B45] hover:underline"
                                >
                                  View
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Remove ${sub}`}
                                  onClick={() => handleRemoveSubCategory(grp.id, sub)}
                                  className="text-[#6E655B] hover:text-[#DC2626]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {catTabMode === 'home' && currentHomeSection && (
                <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DEC9] pb-4">
                    <div className="flex items-center gap-3">
                      <Layers className="w-4 h-4 text-[#B08B45]" />
                      <select
                        aria-label="Select homepage section"
                        value={currentHomeSection.id}
                        onChange={(e) => setSelectedHomeSectionId(e.target.value)}
                        className="h-9 px-3 border border-[#E5DEC9] text-xs font-medium bg-[#FFFFFF]"
                      >
                        {homeSections.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.t} ({s.tiles.length} tiles)
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => openTileEditor(null)}
                      className="h-9 px-3.5 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Section Tile</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {currentHomeSection.tiles.map((t, idx) => (
                      <div
                        key={`${t.n}-${idx}`}
                        className="border border-[#E5DEC9] bg-[#FAF8F4]/50 flex flex-col"
                      >
                        <div className="aspect-[4/3] bg-[#F4EFE6] overflow-hidden border-b border-[#E5DEC9]">
                          <img
                            src={withBase(t.img)}
                            alt={t.n}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                          <div>
                            <p className="font-medium text-xs text-[#151311]">{t.n}</p>
                            {t.subtitle && (
                              <p className="text-[11px] text-[#6E655B] mt-0.5 line-clamp-2">
                                {t.subtitle}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t border-[#E5DEC9]">
                            <button
                              type="button"
                              onClick={() => openTileEditor(idx)}
                              className="text-[11px] font-semibold text-[#151311] hover:text-[#B08B45]"
                            >
                              Edit Tile
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete tile ${t.n}`}
                              onClick={() => void handleDeleteHomeTile(currentHomeSection.id, idx)}
                              className="text-[#6E655B] hover:text-[#DC2626]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {catTabMode === 'wholesaleCats' && (
                <div className="bg-[#FFFFFF] border border-[#E5DEC9] overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E5DEC9] bg-[#FAF8F4] text-[#6E655B] uppercase tracking-wider text-[10px]">
                        <th className="py-2.5 px-3 font-semibold">Category Cover</th>
                        <th className="py-2.5 px-3 font-semibold">ID</th>
                        <th className="py-2.5 px-3 font-semibold">Group</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5DEC9]">
                      {WHOLESALE_CATEGORIES.map((c) => {
                        const cover =
                          wholesaleCatImages[c.id] || WHOLESALE_DEF_IMGS[c.id] || '';
                        return (
                          <tr key={c.id} className="hover:bg-[#FAF8F4]">
                            <td className="py-2 px-3">
                              <div className="flex items-center gap-3">
                                <img
                                  src={withBase(cover)}
                                  alt={c.displayName || c.name}
                                  className="w-10 h-10 object-cover border border-[#E5DEC9]"
                                />
                                <span className="font-medium text-[#151311]">
                                  {c.displayName || c.name}
                                </span>
                              </div>
                            </td>
                            <td className="py-2 px-3 font-mono text-[#6E655B]">{c.id}</td>
                            <td className="py-2 px-3 uppercase text-[11px] text-[#6E655B]">
                              {c.group}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setWsCatEditId(c.id);
                                  setWsCatEditForm({
                                    displayName: c.displayName || c.name,
                                    img: cover,
                                    link: '',
                                  });
                                }}
                                className="px-2.5 py-1 border border-[#E5DEC9] hover:border-[#151311]"
                              >
                                Edit Cover
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: ORDERS & FULFILMENT */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-serif text-2xl font-medium text-[#151311]">
                    Orders &amp; Fulfilment ({filteredOrders.length})
                  </h1>
                  <p className="text-xs text-[#6E655B]">
                    Review customer orders synced to Firestore, inspect line items, and update delivery status.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadOrders()}
                  className="h-9 px-3.5 border border-[#E5DEC9] bg-[#FFFFFF] hover:bg-[#FAF8F4] text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${ordersLoading ? 'animate-spin' : ''}`} />
                  <span>Reload Orders</span>
                </button>
              </div>

              <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-3 grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-8 relative">
                  <Search className="w-4 h-4 text-[#6E655B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order ID, client name, phone, city..."
                    aria-label="Search orders"
                    className="w-full h-9 pl-9 pr-3 border border-[#E5DEC9] text-xs focus:outline-none focus:border-[#B08B45]"
                  />
                </div>
                <div className="md:col-span-4">
                  <select
                    aria-label="Filter order status"
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] text-xs bg-[#FFFFFF]"
                  >
                    <option value="ALL">All Order Statuses</option>
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {ordersLoading ? (
                <div className="bg-[#FFFFFF] border border-[#E5DEC9] divide-y divide-[#E5DEC9]">
                  {[1, 2, 3].map((row) => (
                    <div key={row} className="p-4 flex items-center justify-between gap-4 animate-pulse">
                      <div className="h-4 bg-[#E5DEC9] w-40" />
                      <div className="h-4 bg-[#E5DEC9] w-32" />
                      <div className="h-4 bg-[#E5DEC9] w-24" />
                    </div>
                  ))}
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-12 text-center space-y-2">
                  <Package className="w-8 h-8 mx-auto text-[#B08B45]" />
                  <p className="font-serif text-xl text-[#151311]">No Orders Found</p>
                  <p className="text-xs text-[#6E655B]">
                    {user
                      ? 'Customer checkout orders submitted in Firebase will appear here.'
                      : 'Sign in with your Firebase admin account to read private order records.'}
                  </p>
                </div>
              ) : (
                <div className="bg-[#FFFFFF] border border-[#E5DEC9] overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E5DEC9] bg-[#FAF8F4] text-[#6E655B] uppercase tracking-wider text-[10px]">
                        <th className="py-2.5 px-3 font-semibold">Order</th>
                        <th className="py-2.5 px-3 font-semibold">Client</th>
                        <th className="py-2.5 px-3 font-semibold">Items</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Total</th>
                        <th className="py-2.5 px-3 font-semibold">Status</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Concierge</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5DEC9]">
                      {filteredOrders.map((ord) => {
                        const expanded = expandedOrderId === ord.id;
                        return (
                          <React.Fragment key={ord.id}>
                            <tr className="hover:bg-[#FAF8F4]">
                              <td className="py-2.5 px-3 font-mono tabular-nums">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedOrderId(expanded ? null : ord.id)
                                  }
                                  className="font-semibold text-[#151311] hover:text-[#B08B45]"
                                >
                                  #{ord.id}
                                </button>
                                <span className="block text-[10px] text-[#6E655B]">
                                  {ord.ts ? new Date(ord.ts).toLocaleDateString('en-IN') : '—'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3">
                                <p className="font-medium text-[#151311]">{ord.name}</p>
                                <p className="text-[11px] text-[#6E655B] font-mono">
                                  {ord.phone} · {ord.city}, {ord.state}
                                </p>
                              </td>
                              <td className="py-2.5 px-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedOrderId(expanded ? null : ord.id)
                                  }
                                  className="underline text-[#151311]"
                                >
                                  {ord.items?.length || 0} item(s)
                                </button>
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                                {formatPrice(ord.total || 0, 'INR')}
                                <span className="block text-[10px] font-normal text-[#6E655B]">
                                  {ord.pay}
                                </span>
                              </td>
                              <td className="py-2.5 px-3">
                                <select
                                  aria-label={`Status for order ${ord.id}`}
                                  value={ord.status || 'Pending'}
                                  onChange={(e) =>
                                    void handleOrderStatusChange(ord.id, e.target.value)
                                  }
                                  className="h-8 px-2 border border-[#E5DEC9] bg-[#FFFFFF] text-xs font-medium"
                                >
                                  {ORDER_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <a
                                  href={buildWhatsAppUrl(
                                    ord.phone || settingsForm.whatsapp,
                                    `Hi ${ord.name}, update on your ZAVRA Order #${ord.id}: Current status is ${ord.status}.`,
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1 border border-[#E5DEC9] hover:border-[#15803D] text-[#15803D] inline-flex items-center gap-1"
                                >
                                  <MessageCircle className="w-3 h-3" />
                                  <span>WhatsApp</span>
                                </a>
                              </td>
                            </tr>
                            {expanded && (
                              <tr className="bg-[#FAF8F4]">
                                <td colSpan={6} className="p-4 border-t border-[#E5DEC9]">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                    <div>
                                      <p className="font-semibold uppercase tracking-wider text-[10px] text-[#6E655B] mb-1">
                                        Shipping Address
                                      </p>
                                      <p className="text-[#151311]">
                                        {ord.addr}, {ord.city}, {ord.state} - {ord.pin}
                                      </p>
                                      {ord.email && (
                                        <p className="text-[#6E655B] mt-0.5">{ord.email}</p>
                                      )}
                                    </div>
                                    <div>
                                      <p className="font-semibold uppercase tracking-wider text-[10px] text-[#6E655B] mb-1">
                                        Ordered Items
                                      </p>
                                      <ul className="space-y-1">
                                        {(ord.items || []).map((item, iIdx) => (
                                          <li key={`${ord.id}-item-${iIdx}`} className="flex justify-between font-mono">
                                            <span>
                                              {item.n} ({item.sz}, {item.cl}) × {item.q}
                                            </span>
                                            <span>{formatPrice(item.p * item.q, 'INR')}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 7: SITE & STOREFRONT SETTINGS */}
          {activeTab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="space-y-5 max-w-4xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-serif text-2xl font-medium text-[#151311]">
                    Website &amp; Storefront Control Settings
                  </h1>
                  <p className="text-xs text-[#6E655B]">
                    Configure global store identity, WhatsApp concierge, payment switches, and active storefront modules.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={settingsSaving}
                  className="h-9 px-5 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#D4B679]" />
                  <span>{settingsSaving ? 'Saving...' : 'Save Settings'}</span>
                </button>
              </div>

              <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-5 space-y-4">
                <h2 className="font-serif text-lg font-medium border-b border-[#E5DEC9] pb-2">
                  Brand &amp; Contact Information
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                      Store Name
                    </label>
                    <input
                      type="text"
                      value={settingsForm.storeName}
                      onChange={(e) =>
                        setSettingsForm((f) => ({ ...f, storeName: e.target.value }))
                      }
                      className="w-full h-9 px-3 border border-[#E5DEC9]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                      Tagline
                    </label>
                    <input
                      type="text"
                      value={settingsForm.tagline}
                      onChange={(e) =>
                        setSettingsForm((f) => ({ ...f, tagline: e.target.value }))
                      }
                      className="w-full h-9 px-3 border border-[#E5DEC9]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                      Support Email
                    </label>
                    <input
                      type="email"
                      value={settingsForm.supportEmail}
                      onChange={(e) =>
                        setSettingsForm((f) => ({ ...f, supportEmail: e.target.value }))
                      }
                      className="w-full h-9 px-3 border border-[#E5DEC9]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                      Official WhatsApp Number (with country code)
                    </label>
                    <input
                      type="text"
                      value={settingsForm.whatsapp}
                      onChange={(e) =>
                        setSettingsForm((f) => ({ ...f, whatsapp: e.target.value }))
                      }
                      className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                      Contact Phones (comma separated)
                    </label>
                    <input
                      type="text"
                      value={phonesInput}
                      onChange={(e) => setPhonesInput(e.target.value)}
                      className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                      Atelier Address
                    </label>
                    <input
                      type="text"
                      value={settingsForm.address}
                      onChange={(e) =>
                        setSettingsForm((f) => ({ ...f, address: e.target.value }))
                      }
                      className="w-full h-9 px-3 border border-[#E5DEC9]"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-5 space-y-4">
                <h2 className="font-serif text-lg font-medium border-b border-[#E5DEC9] pb-2">
                  Payment Methods &amp; Feature Controls
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  {[
                    ['codOn', 'Cash on Delivery (COD)'],
                    ['upiOn', 'UPI Payments'],
                    ['walletOn', 'Digital Wallets'],
                    ['bankOn', 'Bank / International Wire'],
                    ['returnsOn', '7-Day Returns & Exchange'],
                    ['featShop', 'Enable Online Shopping'],
                    ['featWish', 'Enable Client Wishlist'],
                    ['featChat', 'Enable WhatsApp Concierge'],
                    ['featGuest', 'Allow Guest Checkout'],
                    ['featOffers', 'Show Special Offers Ribbon'],
                    ['featNotif', 'Order Notification Alerts'],
                  ].map(([key, label]) => {
                    const k = key as keyof SiteConfig;
                    const checked = Boolean(settingsForm[k]);
                    return (
                      <label
                        key={key}
                        className="flex items-center justify-between p-3 border border-[#E5DEC9] cursor-pointer hover:bg-[#FAF8F4]"
                      >
                        <span className="font-medium text-[#151311]">{label}</span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setSettingsForm((f) => ({ ...f, [k]: e.target.checked }))
                          }
                          className="w-4 h-4 accent-[#151311]"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            </form>
          )}
        </main>
      </div>

      {/* MODAL: RETAIL PRODUCT EDITOR */}
      {retailEditorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={retailEditingId ? 'Edit Retail Product' : 'Add Retail Product'}
          className="fixed inset-0 z-50 bg-[#151311]/60 flex items-center justify-center p-4"
          onClick={() => setRetailEditorOpen(false)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E5DEC9] max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-3">
              <h2 className="font-serif text-2xl font-medium text-[#151311]">
                {retailEditingId ? 'Edit Retail Product' : 'Add New Retail Product'}
              </h2>
              <button
                type="button"
                aria-label="Close product editor"
                onClick={() => setRetailEditorOpen(false)}
                className="p-1.5 text-[#6E655B] hover:text-[#151311]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {retailFormError && (
              <div role="alert" className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {retailFormError}
              </div>
            )}

            <form onSubmit={handleSaveRetailProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="rf-name" className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Product Name *
                  </label>
                  <input
                    id="rf-name"
                    type="text"
                    required
                    value={retailForm.name}
                    onChange={(e) => setRetailForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Royal Crimson Banarasi Silk Saree"
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                </div>

                <div>
                  <label htmlFor="rf-grp" className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Department *
                  </label>
                  <select
                    id="rf-grp"
                    value={retailForm.grp}
                    onChange={(e) => {
                      const nextGrp = e.target.value;
                      const firstSub = categories.find((c) => c.id === nextGrp)?.subs[0] || retailForm.cat;
                      setRetailForm((f) => ({ ...f, grp: nextGrp, cat: firstSub }));
                    }}
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] bg-[#FFFFFF]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.n}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="rf-cat" className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Subcategory *
                  </label>
                  <input
                    id="rf-cat"
                    type="text"
                    required
                    list="retail-sub-options"
                    value={retailForm.cat}
                    onChange={(e) => setRetailForm((f) => ({ ...f, cat: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                  <datalist id="retail-sub-options">
                    {(categories.find((c) => c.id === retailForm.grp)?.subs || []).map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label htmlFor="rf-price" className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    id="rf-price"
                    type="number"
                    required
                    min={1}
                    value={retailForm.price}
                    onChange={(e) => setRetailForm((f) => ({ ...f, price: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="rf-old" className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    MRP (₹)
                  </label>
                  <input
                    id="rf-old"
                    type="number"
                    min={0}
                    value={retailForm.old}
                    onChange={(e) => setRetailForm((f) => ({ ...f, old: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="rf-stock" className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    id="rf-stock"
                    type="number"
                    required
                    min={0}
                    value={retailForm.stock}
                    onChange={(e) => setRetailForm((f) => ({ ...f, stock: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="rf-sku" className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    SKU Code
                  </label>
                  <input
                    id="rf-sku"
                    type="text"
                    value={retailForm.sku}
                    onChange={(e) => setRetailForm((f) => ({ ...f, sku: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="rf-sizes" className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Sizes (comma separated)
                  </label>
                  <input
                    id="rf-sizes"
                    type="text"
                    value={retailForm.sizes}
                    onChange={(e) => setRetailForm((f) => ({ ...f, sizes: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                </div>

                <div>
                  <label htmlFor="rf-colors" className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Colors (comma separated)
                  </label>
                  <input
                    id="rf-colors"
                    type="text"
                    value={retailForm.colors}
                    onChange={(e) => setRetailForm((f) => ({ ...f, colors: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                </div>

                <div>
                  <label htmlFor="rf-fabric" className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Fabric / Material
                  </label>
                  <input
                    id="rf-fabric"
                    type="text"
                    value={retailForm.fabric}
                    onChange={(e) => setRetailForm((f) => ({ ...f, fabric: e.target.value }))}
                    placeholder="e.g. Pure Katan Silk"
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                </div>

                <div>
                  <label htmlFor="rf-status" className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Listing Status
                  </label>
                  <select
                    id="rf-status"
                    value={retailForm.status}
                    onChange={(e) => setRetailForm((f) => ({ ...f, status: e.target.value }))}
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] bg-[#FFFFFF]"
                  >
                    <option value="Active">Active (Visible on Storefront)</option>
                    <option value="Inactive">Inactive (Hidden)</option>
                  </select>
                </div>

                <div className="sm:col-span-2 space-y-2">
                  <label className="block font-semibold uppercase tracking-wider text-[10px]">
                    Product Image (Upload Photo or Paste URL)
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={retailForm.img}
                      onChange={(e) => setRetailForm((f) => ({ ...f, img: e.target.value }))}
                      placeholder="https://... or /assets/zavra/..."
                      className="flex-1 min-w-[200px] h-9 px-3 border border-[#E5DEC9]"
                    />
                    <label className="h-9 px-3 border border-[#151311] bg-[#FAF8F4] hover:bg-[#E5DEC9]/40 inline-flex items-center gap-1.5 cursor-pointer font-medium">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const dataUrl = await compressImageFile(file);
                            setRetailForm((f) => ({ ...f, img: dataUrl }));
                          } catch {
                            setRetailFormError('Failed to process selected image.');
                          }
                        }}
                      />
                    </label>
                  </div>
                  {retailForm.img && (
                    <img
                      src={withBase(retailForm.img)}
                      alt="Retail preview"
                      className="w-20 h-24 object-cover object-top border border-[#E5DEC9]"
                    />
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="rf-extra-imgs" className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Additional Gallery URLs (comma separated)
                  </label>
                  <input
                    id="rf-extra-imgs"
                    type="text"
                    value={retailForm.extraImgs}
                    onChange={(e) => setRetailForm((f) => ({ ...f, extraImgs: e.target.value }))}
                    placeholder="Optional 2nd, 3rd image URLs"
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="rf-desc" className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Product Description
                  </label>
                  <textarea
                    id="rf-desc"
                    rows={3}
                    value={retailForm.desc}
                    onChange={(e) => setRetailForm((f) => ({ ...f, desc: e.target.value }))}
                    placeholder="Craftsmanship, weave, fit, and styling details..."
                    className="w-full p-2.5 border border-[#E5DEC9]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E5DEC9]">
                <button
                  type="button"
                  onClick={() => setRetailEditorOpen(false)}
                  className="h-9 px-4 border border-[#E5DEC9] text-[#6E655B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={retailSaving}
                  className="h-9 px-5 bg-[#151311] text-[#FAF8F4] font-semibold uppercase tracking-wider"
                >
                  {retailSaving ? 'Saving...' : 'Save Retail Product'}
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
          className="fixed inset-0 z-50 bg-[#151311]/60 flex items-center justify-center p-4"
          onClick={() => setWsEditorOpen(false)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E5DEC9] max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-3">
              <h2 className="font-serif text-2xl font-medium text-[#151311]">
                {wsEditingId ? 'Edit Wholesale Lot' : 'Add Wholesale Bulk Lot'}
              </h2>
              <button
                type="button"
                aria-label="Close wholesale editor"
                onClick={() => setWsEditorOpen(false)}
                className="p-1.5 text-[#6E655B] hover:text-[#151311]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {wsFormError && (
              <div role="alert" className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {wsFormError}
              </div>
            )}

            <form onSubmit={handleSaveWholesaleProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Bulk Lot Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={wsForm.name}
                    onChange={(e) => setWsForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Surat Katan Silk Saree 10-Piece Box"
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Wholesale Category *
                  </label>
                  <select
                    value={wsForm.cat}
                    onChange={(e) => setWsForm((f) => ({ ...f, cat: e.target.value }))}
                    className="w-full h-9 px-2.5 border border-[#E5DEC9] bg-[#FFFFFF]"
                  >
                    {WHOLESALE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.displayName || c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Subcategory Label
                  </label>
                  <input
                    type="text"
                    value={wsForm.sub}
                    onChange={(e) => setWsForm((f) => ({ ...f, sub: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Wholesale Rate (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={wsForm.price}
                    onChange={(e) => setWsForm((f) => ({ ...f, price: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Unit &amp; MOQ *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={wsForm.unit}
                      onChange={(e) => setWsForm((f) => ({ ...f, unit: e.target.value }))}
                      className="h-9 px-2 border border-[#E5DEC9] bg-[#FFFFFF]"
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
                      className="h-9 px-3 border border-[#E5DEC9] font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Lead Time
                  </label>
                  <input
                    type="text"
                    value={wsForm.lead}
                    onChange={(e) => setWsForm((f) => ({ ...f, lead: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Fabric / Quality
                  </label>
                  <input
                    type="text"
                    value={wsForm.fabric}
                    onChange={(e) => setWsForm((f) => ({ ...f, fabric: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                </div>

                <div className="sm:col-span-2 space-y-2">
                  <label className="block font-semibold uppercase tracking-wider text-[10px]">
                    Lot Image (Upload Photo or URL)
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={wsForm.img}
                      onChange={(e) => setWsForm((f) => ({ ...f, img: e.target.value }))}
                      placeholder="Optional custom photo URL"
                      className="flex-1 min-w-[200px] h-9 px-3 border border-[#E5DEC9]"
                    />
                    <label className="h-9 px-3 border border-[#151311] bg-[#FAF8F4] inline-flex items-center gap-1.5 cursor-pointer font-medium">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const dataUrl = await compressImageFile(file);
                            setWsForm((f) => ({ ...f, img: dataUrl }));
                          } catch {
                            setWsFormError('Could not read uploaded image.');
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wsForm.on}
                      onChange={(e) => setWsForm((f) => ({ ...f, on: e.target.checked }))}
                      className="w-4 h-4 accent-[#151311]"
                    />
                    <span className="font-medium text-[#151311]">Active on Wholesale Portal</span>
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                    Bulk Specification / Notes
                  </label>
                  <textarea
                    rows={2}
                    value={wsForm.desc}
                    onChange={(e) => setWsForm((f) => ({ ...f, desc: e.target.value }))}
                    className="w-full p-2.5 border border-[#E5DEC9]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E5DEC9]">
                <button
                  type="button"
                  onClick={() => setWsEditorOpen(false)}
                  className="h-9 px-4 border border-[#E5DEC9] text-[#6E655B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={wsSaving}
                  className="h-9 px-5 bg-[#151311] text-[#FAF8F4] font-semibold uppercase tracking-wider"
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
          className="fixed inset-0 z-50 bg-[#151311]/60 flex items-center justify-center p-4"
          onClick={() => setSlideEditorOpen(false)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E5DEC9] max-w-lg w-full p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-3">
              <h2 className="font-serif text-xl font-medium">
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
                <label className="block font-semibold uppercase text-[10px] mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={slideForm.title}
                  onChange={(e) => setSlideForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full h-9 px-3 border border-[#E5DEC9]"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase text-[10px] mb-1">Subtitle</label>
                <input
                  type="text"
                  value={slideForm.sub}
                  onChange={(e) => setSlideForm((f) => ({ ...f, sub: e.target.value }))}
                  className="w-full h-9 px-3 border border-[#E5DEC9]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Button Text</label>
                  <input
                    type="text"
                    value={slideForm.cta || ''}
                    onChange={(e) => setSlideForm((f) => ({ ...f, cta: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9]"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Target Hash Link</label>
                  <input
                    type="text"
                    value={slideForm.link}
                    onChange={(e) => setSlideForm((f) => ({ ...f, link: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="block font-semibold uppercase text-[10px]">Banner Image URL / Upload</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={slideForm.img || ''}
                    onChange={(e) => setSlideForm((f) => ({ ...f, img: e.target.value }))}
                    className="flex-1 h-9 px-3 border border-[#E5DEC9]"
                  />
                  <label className="h-9 px-3 border border-[#151311] bg-[#FAF8F4] inline-flex items-center gap-1 cursor-pointer">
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
                  className="h-9 px-4 border border-[#E5DEC9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-5 bg-[#151311] text-[#FAF8F4] font-semibold uppercase"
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
          className="fixed inset-0 z-50 bg-[#151311]/60 flex items-center justify-center p-4"
          onClick={() => setWsBannerEditorOpen(false)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E5DEC9] max-w-md w-full p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-serif text-xl font-medium border-b border-[#E5DEC9] pb-2">
              Wholesale Promotional Banner
            </h2>
            <form onSubmit={handleSaveWsBanner} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Slot #</label>
                  <input
                    type="number"
                    min={1}
                    value={wsBannerForm.slot}
                    onChange={(e) =>
                      setWsBannerForm((f) => ({ ...f, slot: Number(e.target.value) || 1 }))
                    }
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[10px] mb-1">Target Link</label>
                  <input
                    type="text"
                    value={wsBannerForm.link || ''}
                    onChange={(e) => setWsBannerForm((f) => ({ ...f, link: e.target.value }))}
                    className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="block font-semibold uppercase text-[10px]">Image URL / Upload *</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={wsBannerForm.img}
                    onChange={(e) => setWsBannerForm((f) => ({ ...f, img: e.target.value }))}
                    className="flex-1 h-9 px-3 border border-[#E5DEC9]"
                  />
                  <label className="h-9 px-3 border border-[#151311] bg-[#FAF8F4] inline-flex items-center gap-1 cursor-pointer">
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
                  className="h-9 px-4 border border-[#E5DEC9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-5 bg-[#151311] text-[#FAF8F4] font-semibold uppercase"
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
          className="fixed inset-0 z-50 bg-[#151311]/60 flex items-center justify-center p-4"
          onClick={() => setTileEditorOpen(false)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E5DEC9] max-w-md w-full p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-serif text-xl font-medium border-b border-[#E5DEC9] pb-2">
              {tileEditIdx !== null ? 'Edit Home Tile' : 'Add Home Tile'}
            </h2>
            <form onSubmit={handleSaveHomeTile} className="space-y-3">
              <div>
                <label className="block font-semibold uppercase text-[10px] mb-1">Tile Name *</label>
                <input
                  type="text"
                  required
                  value={tileForm.n}
                  onChange={(e) => setTileForm((f) => ({ ...f, n: e.target.value }))}
                  className="w-full h-9 px-3 border border-[#E5DEC9]"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase text-[10px] mb-1">Subtitle</label>
                <input
                  type="text"
                  value={tileForm.subtitle}
                  onChange={(e) => setTileForm((f) => ({ ...f, subtitle: e.target.value }))}
                  className="w-full h-9 px-3 border border-[#E5DEC9]"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase text-[10px] mb-1">Target Hash Link</label>
                <input
                  type="text"
                  value={tileForm.link}
                  onChange={(e) => setTileForm((f) => ({ ...f, link: e.target.value }))}
                  placeholder="#t-saree-collection"
                  className="w-full h-9 px-3 border border-[#E5DEC9] font-mono"
                />
              </div>
              <div className="space-y-2">
                <label className="block font-semibold uppercase text-[10px]">Image URL / Upload</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tileForm.img}
                    onChange={(e) => setTileForm((f) => ({ ...f, img: e.target.value }))}
                    className="flex-1 h-9 px-3 border border-[#E5DEC9]"
                  />
                  <label className="h-9 px-3 border border-[#151311] bg-[#FAF8F4] inline-flex items-center gap-1 cursor-pointer">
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
                  className="h-9 px-4 border border-[#E5DEC9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-5 bg-[#151311] text-[#FAF8F4] font-semibold uppercase"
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
          className="fixed inset-0 z-50 bg-[#151311]/60 flex items-center justify-center p-4"
          onClick={() => setWsCatEditId(null)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E5DEC9] max-w-md w-full p-6 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-serif text-xl font-medium border-b border-[#E5DEC9] pb-2">
              Edit Wholesale Category ({wsCatEditId})
            </h2>
            <form onSubmit={handleSaveWholesaleCatCover} className="space-y-3">
              <div>
                <label className="block font-semibold uppercase text-[10px] mb-1">Display Title</label>
                <input
                  type="text"
                  value={wsCatEditForm.displayName}
                  onChange={(e) =>
                    setWsCatEditForm((f) => ({ ...f, displayName: e.target.value }))
                  }
                  className="w-full h-9 px-3 border border-[#E5DEC9]"
                />
              </div>
              <div className="space-y-2">
                <label className="block font-semibold uppercase text-[10px]">Cover Photo URL / Upload</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={wsCatEditForm.img}
                    onChange={(e) => setWsCatEditForm((f) => ({ ...f, img: e.target.value }))}
                    className="flex-1 h-9 px-3 border border-[#E5DEC9]"
                  />
                  <label className="h-9 px-3 border border-[#151311] bg-[#FAF8F4] inline-flex items-center gap-1 cursor-pointer">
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
                  className="h-9 px-4 border border-[#E5DEC9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-5 bg-[#151311] text-[#FAF8F4] font-semibold uppercase"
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
