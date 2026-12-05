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
  status?: string;
  rt?: number;
  rv?: number;
}

export interface CategoryGroup {
  id: string;
  n: string;
  subs: string[];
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
  phone: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  isInternational: boolean;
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
  items: {
    pid: string;
    n: string;
    sz: string;
    cl: string;
    q: number;
    p: number;
    cat: string;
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
}

export type AdminSectionTab =
  | 'overview'
  | 'retail'
  | 'wholesale'
  | 'banners'
  | 'catalogue'
  | 'orders'
  | 'settings';

