export type CurrencyCode =
  | 'INR'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'AED'
  | 'SAR'
  | 'QAR'
  | 'AUD'
  | 'CAD'
  | 'SGD'
  | 'MYR'
  | 'BDT'
  | 'NPR';

export interface Product {
  id: string;
  c: string; // main category group: 'women' | 'men' | 'kids' | 'kitchen' | ...
  s: string; // sub-category name: 'Sarees', 'Kurtis', etc.
  n: string; // product name
  m: number; // MRP in INR
  p: number; // selling price in INR
  st: number; // stock
  sz: string[]; // sizes
  cl: string[]; // colors
  chx?: Record<string, string>; // custom color hex map
  cv?: Record<string, string[]>; // color -> image urls
  sku: string;
  imgs?: string[];
  videos?: string[];
  brand?: string;
  mat?: string;
  len?: string;
  pat?: string;
  occ?: string;
  care?: string;
  orig?: string;
  hl?: string[];
  desc?: string;
  lx?: string; // luxury category key
  wst?: string; // western luxury key
  grp?: string; // color-family group
  szSet?: boolean;
  status?: string; // 'Active' | 'Hidden' | 'Inactive'
  fixedPrice?: boolean; // prevents coupon/promo overrides when locked
  gstRate?: number; // 0 | 5 | 12 | 18 | 28
  hsnCode?: string;
  rt?: number;
  rv?: number;
}

export interface CategoryGroup {
  id: string;
  n: string;
  subs: string[];
  img?: string;
  active?: boolean;
  subMeta?: Record<string, { img?: string; desc?: string; active?: boolean }>;
}

export interface CatalogueTile {
  n: string;
  img: string;
  link?: string;
  subtitle?: string;
  sub?: CatalogueTile[];
}

export interface HomeSection {
  id: string;
  t: string;
  grp?: string;
  cols?: number;
  ratio?: string;
  tiles: CatalogueTile[];
}

export interface HeroSlide {
  id?: string;
  title: string;
  sub: string;
  cta?: string;
  link: string;
  img?: string;
  bg?: string;
}

export interface WholesaleCategory {
  id: string;
  name: string;
  displayName?: string;
  mapTo?: string;
  group: 'women' | 'men' | 'accessories' | 'kids' | 'kitchen';
}

export interface WholesaleProduct {
  id: string;
  name: string;
  price: number;
  unit?: string;
  moq: number;
  cat: string;
  sub?: string;
  desc?: string;
  fabric?: string;
  sizes?: string;
  colors?: string;
  mfg?: string;
  madein?: string;
  lead?: string;
  on?: boolean;
  imgs?: string[];
  videos?: string[];
  ord?: number;
}

export interface WholesaleBanner {
  id: string;
  slot: number;
  img: string;
  link?: string;
  ord?: number;
}

export interface CatalogueItemDoc {
  name: string;
  photos: { url: string; path?: string }[];
  desc: string;
  details: { k: string; v: string }[];
  link?: string;
}

export interface CartEntry {
  key: string; // `${productId}|${size}|${color}`
  productId: string;
  size: string;
  color: string;
  qty: number;
}

export interface CheckoutFormInput {
  name: string;
  countryCode?: string;
  phone: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  isInternational: boolean;
}

export interface OrderStatusHistoryItem {
  status: string;
  title: string;
  subtitle?: string;
  ts: number;
}

export interface UtmAttribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  fbclid?: string;
  landingPath?: string;
  capturedAt?: number;
}

export interface OrderRecord {
  id: string;
  uid: string;
  name: string;
  phone: string;
  email: string;
  addr: string;
  city: string;
  state: string;
  pin: string;
  pay: string;
  status: string;
  total: number;
  ship: number;
  ts: number;
  region?: 'India' | 'International';
  selectedCourier?: string;
  couponCode?: string;
  discountInr?: number;
  smsSent?: boolean;
  smsMessage?: string;
  smsSentAt?: number;
  cancelReason?: string;
  cancelledAt?: number;
  etaText?: string;
  rating?: number;
  addressLabel?: 'Home' | 'Work' | 'Warehouse';
  statusHistory?: OrderStatusHistoryItem[];
  utmAttribution?: UtmAttribution;
  metaEventId?: string;
  items: {
    pid: string;
    n: string;
    sz: string;
    cl: string;
    q: number;
    p: number;
    cat: string;
    img?: string;
  }[];
}

export interface SiteConfig {
  storeName: string;
  tagline: string;
  supportEmail: string;
  whatsapp: string;
  address: string;
  phones: string[];
  codOn: boolean;
  upiOn: boolean;
  walletOn: boolean;
  bankOn: boolean;
  returnsOn: boolean;
  featShop: boolean;
  featWish: boolean;
  featChat: boolean;
  featGuest: boolean;
  featOffers: boolean;
  featNotif: boolean;
  autoSmsOnOrder?: boolean;
  smsWebhookUrl?: string;
  gstin?: string;
  legalBusinessName?: string;
  announcementText?: string;
  announcementLink?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  youtubeUrl?: string;
  twitterUrl?: string;
  linkedinUrl?: string;
  googleMapsUrl?: string;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  maintenanceMode?: boolean;
  freeDeliveryThresholdInr?: number;
  adminPinTimeoutMin?: number;
  logoUrl?: string;
  metaPixelId?: string;
  metaPixelEnabled?: boolean;
  metaCapiEnabled?: boolean;
  metaDomainVerification?: string;
  metaTestEventCode?: string;
}

export type DeliveryRegion = 'India' | 'International';

export interface DeliveryPartner {
  id: string;
  name: string;
  region: DeliveryRegion;
  code: string;
  baseRateInr: number;
  freeThresholdInr: number;
  etaDays: string;
  codSupported: boolean;
  trackingUrlTemplate: string;
  zones: string;
  active: boolean;
}

export type GatewayRegion = 'India' | 'International' | 'Both';

export interface PaymentGatewayConfig {
  id: string;
  name: string;
  provider: 'Razorpay' | 'Stripe' | 'PayPal' | 'PhonePe' | 'Cashfree' | 'COD' | 'Wire';
  region: GatewayRegion;
  mode: 'Live' | 'Test';
  publicKey: string;
  merchantId: string;
  feePercent: number;
  currencies: string;
  settlementCycle: string;
  active: boolean;
}

export interface CouponCode {
  id: string;
  code: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  minOrderInr: number;
  maxDiscountInr: number;
  regionScope: 'All' | 'India' | 'International';
  channelScope: 'All' | 'Retail' | 'Wholesale';
  expiryDate: string;
  usageLimit: number;
  usedCount: number;
  active: boolean;
}

export interface MarketingLink {
  id: string;
  label: string;
  slug: string;
  destination: string;
  placement: 'Header' | 'Footer' | 'Banner' | 'Social Bio' | 'Campaign';
  clicks: number;
  active: boolean;
}

export interface GstSettlementRecord {
  id: string;
  settlementId: string;
  gateway: string;
  region: 'India' | 'International';
  periodLabel: string;
  grossAmountInr: number;
  taxableValueInr: number;
  cgstInr: number;
  sgstInr: number;
  igstInr: number;
  gatewayFeeInr: number;
  netSettledInr: number;
  payoutDate: string;
  utrNumber: string;
  status: 'Settled' | 'Processing' | 'On Hold';
}

export type AdPlatform = 'Instagram' | 'Facebook' | 'Google';

export interface AdCampaign {
  id: string;
  name: string;
  platform: AdPlatform;
  objective: 'Conversions' | 'Catalog Sales' | 'Traffic' | 'Brand Awareness';
  dailyBudgetInr: number;
  spendInr: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenueInr: number;
  targetUrl: string;
  status: 'Active' | 'Paused' | 'Draft';
}

export interface AdPixelConfig {
  instagramHandle: string;
  metaPixelId: string;
  metaCatalogSync: boolean;
  googleAdsId: string;
  googleConversionLabel: string;
  googleMerchantSync: boolean;
}

export interface ReturnRequest {
  id: string;
  orderId: string;
  customerName: string;
  customerPhone: string;
  productName: string;
  variantLabel: string;
  reason: string;
  amountInr: number;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Completed';
  requestedAt: string;
}

export interface SupportTicketMessage {
  sender: 'Customer' | 'Admin';
  text: string;
  time: string;
}

export interface SupportTicket {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  subject: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'New' | 'In Progress' | 'Resolved' | 'Closed';
  createdAt: string;
  messages: SupportTicketMessage[];
}

export interface AdminActivityEntry {
  id: string;
  actor: string;
  action: string;
  details: string;
  category: 'Product' | 'Order' | 'Settings' | 'Category' | 'Marketing' | 'Support';
  ts: number;
  read?: boolean;
}

export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  location: string;
  address: string;
  totalOrders: number;
  totalSpentInr: number;
  lastOrderTs: number;
  status: 'Active' | 'Blocked';
}

export type AdminSectionTab =
  | 'overview'
  | 'retail'
  | 'women-section'
  | 'men-section'
  | 'kids-section'
  | 'kitchen-section'
  | 'inventory'
  | 'wholesale'
  | 'catalogue'
  | 'orders'
  | 'customers'
  | 'sales'
  | 'logistics'
  | 'banners'
  | 'gst'
  | 'ads'
  | 'integrations'
  | 'returns'
  | 'support'
  | 'notifications'
  | 'profile'
  | 'settings';

