import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendUniqueMedia,
  buildCancelledOrderPatch,
  buildCustomerOrderEditPatch,
  buildCustomerPhoneEmail,
  buildOrderSmsText,
  buildOrderSmsUrl,
  calculateCartTotals,
  CANCELLATION_REASONS,
  computeAdminSummary,
  computeDepartmentStats,
  COUNTRY_DIAL_CODES,
  decodeFirestoreDocument,
  decodeFirestoreValue,
  DEFAULT_SUBCATEGORIES_BY_DEPT,
  discountPercent,
  filterAndSortProducts,
  filterCustomerOrders,
  formatFriendlyAuthError,
  formatLiveDeliveryAddress,
  formatPrice,
  getClientPaymentOptions,
  getOrderTrackingState,
  getSubcategoriesForDepartment,
  isAdminRouteMatch,
  matchProductToTileName,
  mergeLocalCatalogOverrides,
  mergeWholesaleHeroSlides,
  normalizeCatalogueKey,
  normalizePhoneWithCountry,
  normalizeStoreCategories,
  parseCsvList,
  parseMediaVideoSource,
  pickCheapestDeliveryPartner,
  slugify,
  validateAdminProductForm,
  validateAdminWholesaleForm,
  validateCheckoutForm,
  withBase,
} from './zavraLogic';
import {
  computeCouponStatusCounts,
  deriveCustomersFromOrders,
  filterReturns,
  filterSupportTickets,
  INITIAL_COUPONS,
  INITIAL_RETURN_REQUESTS,
  INITIAL_SUPPORT_TICKETS,
} from './adminAnalytics';
import {
  HERO_SLIDES,
  INITIAL_WHOLESALE_PRODUCTS,
  WHOLESALE_CATEGORIES,
  WHOLESALE_DEF_IMGS,
  WHOLESALE_HERO_SLIDES,
} from '../data/zavraCatalog';
import type { OrderRecord, Product } from '../types/zavra';

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'p1',
    c: 'women',
    s: 'Sarees',
    n: 'Red Zari Silk Saree',
    m: 3499,
    p: 1999,
    st: 10,
    sz: ['Free size'],
    cl: ['Red'],
    sku: 'ZV-1',
  },
  {
    id: 'p2',
    c: 'women',
    s: 'Kurtis',
    n: 'Ivory Chikankari Kurti',
    m: 2000,
    p: 1500,
    st: 8,
    sz: ['S', 'M', 'L'],
    cl: ['Ivory'],
    sku: 'ZV-2',
  },
  {
    id: 'p3',
    c: 'men',
    s: 'Shirts',
    n: 'Linen Tailored Shirt',
    m: 2500,
    p: 2500,
    st: 5,
    sz: ['M', 'L'],
    cl: ['White'],
    sku: 'ZV-3',
  },
];

test('slugify and normalizeCatalogueKey normalize plural and ampersand keys', () => {
  assert.equal(slugify('Salwar Suits & Kurtas'), 'salwar-suits-kurtas');
  assert.equal(normalizeCatalogueKey('Kurtis'), 'kurti');
  assert.equal(normalizeCatalogueKey('Tops & Tunics'), 'tops-and-tunic');
});

test('matchProductToTileName matches Collection suffix and pluralization', () => {
  assert.equal(matchProductToTileName('Kurtis', 'Kurti Collection'), true);
  assert.equal(matchProductToTileName('Sarees', 'Saree Collection'), true);
  assert.equal(matchProductToTileName('Lehengas', 'Gown Collection'), false);
});

test('discountPercent computes rounded savings percentage safely', () => {
  assert.equal(discountPercent({ m: 4000, p: 2000 }), 50);
  assert.equal(discountPercent({ m: 2500, p: 2500 }), 0);
  assert.equal(discountPercent({ m: 0, p: 1000 }), 0);
});

test('formatPrice formats INR and USD properly', () => {
  assert.equal(formatPrice(2999, 'INR'), '₹2,999');
  assert.equal(formatPrice(1000, 'USD'), '$12.00');
});

test('filterAndSortProducts filters by category/query and sorts by price', () => {
  const womenDesc = filterAndSortProducts(SAMPLE_PRODUCTS, {
    category: 'women',
    sort: 'price-desc',
  });
  assert.equal(womenDesc.length, 2);
  assert.equal(womenDesc[0].id, 'p1');

  const searchRes = filterAndSortProducts(SAMPLE_PRODUCTS, { query: 'chikankari' });
  assert.equal(searchRes.length, 1);
  assert.equal(searchRes[0].id, 'p2');

  const extraProducts: Product[] = [
    ...SAMPLE_PRODUCTS,
    {
      id: 'p4',
      c: 'men',
      s: 'Jeans',
      n: 'Slim Jeans',
      m: 2000,
      p: 1400,
      st: 5,
      sz: ['32'],
      cl: ['Blue'],
      sku: 'ZV-4',
    },
    {
      id: 'p5',
      c: 'men',
      s: 'Kurtas',
      n: 'Ivory Silk Kurta',
      m: 3299,
      p: 1999,
      st: 8,
      sz: ['M', 'L'],
      cl: ['Ivory'],
      sku: 'ZV-5',
    },
    {
      id: 'p6',
      c: 'men',
      s: 'Punjabi',
      n: 'Royal Ceremonial Punjabi',
      m: 3699,
      p: 2299,
      st: 6,
      sz: ['L'],
      cl: ['Ivory'],
      sku: 'ZV-6',
    },
    {
      id: 'p7',
      c: 'women',
      s: 'Nightwear',
      n: 'Rose Pink Satin Lounge Set',
      m: 1899,
      p: 1199,
      st: 12,
      sz: ['S', 'M', 'L'],
      cl: ['Pink'],
      sku: 'ZV-7',
    },
    {
      id: 'p8',
      c: 'kitchen',
      s: 'Viral Gadgets',
      n: 'Electric Mini Garlic Chopper',
      m: 1499,
      p: 799,
      st: 30,
      sz: ['Standard'],
      cl: ['Cream'],
      sku: 'ZV-8',
    },
  ];

  const menPantsRes = filterAndSortProducts(extraProducts, {
    category: 'men',
    subCategory: 'Pants',
  });
  assert.equal(menPantsRes.length, 1);
  assert.equal(menPantsRes[0].id, 'p4');

  const menEthnicRes = filterAndSortProducts(extraProducts, {
    category: 'men',
    subCategory: 'Ethnic Wear',
  });
  assert.equal(menEthnicRes.length, 2);

  const womenNightRes = filterAndSortProducts(extraProducts, {
    category: 'women',
    subCategory: 'Nightwear',
  });
  assert.equal(womenNightRes.length, 1);
  assert.equal(womenNightRes[0].id, 'p7');

  const viralKitchenRes = filterAndSortProducts(extraProducts, {
    category: 'kitchen',
    subCategory: 'Viral Gadgets',
  });
  assert.equal(viralKitchenRes.length, 1);
  assert.equal(viralKitchenRes[0].id, 'p8');

  assert.equal(slugify('Couture Dresses (2L-5L)'), 'couture-dresses-2l-5l');
});

test('calculateCartTotals applies shipping under ₹2,999 and waives it at ₹2,999+', () => {
  const below = calculateCartTotals(
    [{ key: 'p2|M|Ivory', productId: 'p2', size: 'M', color: 'Ivory', qty: 1 }],
    SAMPLE_PRODUCTS,
  );
  assert.equal(below.subtotalInr, 1500);
  assert.equal(below.shippingInr, 100);
  assert.equal(below.totalInr, 1600);
  assert.equal(below.qualifiesForFreeShipping, false);

  const above = calculateCartTotals(
    [{ key: 'p2|M|Ivory', productId: 'p2', size: 'M', color: 'Ivory', qty: 2 }],
    SAMPLE_PRODUCTS,
  );
  assert.equal(above.subtotalInr, 3000);
  assert.equal(above.shippingInr, 0);
  assert.equal(above.totalInr, 3000);
  assert.equal(above.qualifiesForFreeShipping, true);
});

test('validateCheckoutForm enforces Indian phone & pincode and international minimum', () => {
  assert.equal(
    validateCheckoutForm(
      {
        name: 'Aarav',
        phone: '12345',
        address: 'Park Street',
        city: 'Kolkata',
        state: 'WB',
        pincode: '700016',
        isInternational: false,
      },
      2000,
    ),
    'Please enter a valid 10-digit Indian mobile number.',
  );

  assert.equal(
    validateCheckoutForm(
      {
        name: 'Aarav',
        phone: '9876543210',
        address: 'Park Street',
        city: 'Kolkata',
        state: 'WB',
        pincode: '700016',
        isInternational: false,
      },
      2000,
    ),
    null,
  );
});

test('every wholesale category has a unique photo and at least one demo wholesale product', () => {
  const imgs = WHOLESALE_CATEGORIES.map((c) => WHOLESALE_DEF_IMGS[c.id]);
  assert.equal(imgs.every(Boolean), true);
  assert.equal(new Set(imgs).size, WHOLESALE_CATEGORIES.length);

  for (const c of WHOLESALE_CATEGORIES) {
    const count = INITIAL_WHOLESALE_PRODUCTS.filter((p) => p.cat === c.id).length;
    assert.ok(count >= 1, `Missing demo wholesale product for ${c.id}`);
  }
});

test('withBase prefixes relative asset paths for GitHub Pages without affecting URLs', () => {
  assert.equal(withBase('/assets/zavra/look_1_sarees.jpg', '/'), '/assets/zavra/look_1_sarees.jpg');
  assert.equal(
    withBase('/assets/zavra/look_1_sarees.jpg', '/zavra-website/'),
    '/zavra-website/assets/zavra/look_1_sarees.jpg',
  );
  assert.equal(
    withBase('/src/assets/images/hero.jpg', '/zavra-website/'),
    '/zavra-website/src/assets/images/hero.jpg',
  );
  assert.equal(
    withBase('/zavra-website/assets/zavra/look_1_sarees.jpg', '/zavra-website/'),
    '/zavra-website/assets/zavra/look_1_sarees.jpg',
  );
  assert.equal(
    withBase('/assets/zavra/look_1_sarees.jpg', './'),
    './assets/zavra/look_1_sarees.jpg',
  );
  assert.equal(
    withBase('./assets/zavra/look_1_sarees.jpg', './'),
    './assets/zavra/look_1_sarees.jpg',
  );
  assert.equal(
    withBase('./assets/zavra/look_1_sarees.jpg', '/'),
    '/assets/zavra/look_1_sarees.jpg',
  );
  assert.equal(
    withBase('https://cdn.example.com/img.jpg', '/zavra-website/'),
    'https://cdn.example.com/img.jpg',
  );
});

test('HERO_SLIDES provides 10 unique Full-HD catalogue banners with Buy Now links', () => {
  assert.equal(HERO_SLIDES.length, 10);
  const imgs = HERO_SLIDES.map((s) => s.img);
  assert.equal(new Set(imgs).size, 10);
  for (const slide of HERO_SLIDES) {
    assert.ok(slide.title.length > 0);
    assert.ok(slide.link.startsWith('#'));
    assert.ok(slide.cta && slide.cta.toLowerCase().includes('buy now'));
  }
});

test('WHOLESALE_HERO_SLIDES & mergeWholesaleHeroSlides guarantee 10 tall bulk banners', () => {
  assert.equal(WHOLESALE_HERO_SLIDES.length, 10);
  assert.equal(new Set(WHOLESALE_HERO_SLIDES.map((s) => s.img)).size, 10);
  for (const slide of WHOLESALE_HERO_SLIDES) {
    assert.ok(slide.link.startsWith('#wc-'));
    assert.ok(slide.cta && slide.cta.toLowerCase().includes('buy now'));
  }

  const fromEmpty = mergeWholesaleHeroSlides([], WHOLESALE_HERO_SLIDES, 10);
  assert.equal(fromEmpty.length, 10);

  const fromSingleRemote = mergeWholesaleHeroSlides(
    [{ id: 'wsl_1', slot: 1, img: '/assets/zavra/ws_banner.jpg', link: '#wc-saree' }],
    WHOLESALE_HERO_SLIDES,
    10,
  );
  assert.equal(fromSingleRemote.length, 10);
  assert.equal(fromSingleRemote[0].img, '/assets/zavra/ws_banner.jpg');
});

test('decodeFirestoreValue and decodeFirestoreDocument decode nested REST payloads', () => {
  assert.equal(decodeFirestoreValue({ stringValue: 'ZAVRA' }), 'ZAVRA');
  assert.equal(decodeFirestoreValue({ integerValue: '1999' }), 1999);
  assert.equal(decodeFirestoreValue({ doubleValue: 49.5 }), 49.5);
  assert.equal(decodeFirestoreValue({ booleanValue: true }), true);
  assert.equal(decodeFirestoreValue({ nullValue: null }), null);

  const decoded = decodeFirestoreDocument({
    name: 'projects/zavra-7ee42/databases/(default)/documents/products/994606893',
    fields: {
      name: { stringValue: 'Banarasi Saree' },
      price: { integerValue: '2499' },
      sizes: {
        arrayValue: {
          values: [{ stringValue: 'M' }, { stringValue: 'L' }],
        },
      },
      meta: {
        mapValue: {
          fields: {
            on: { booleanValue: true },
          },
        },
      },
    },
  });

  assert.ok(decoded);
  assert.equal(decoded.id, '994606893');
  assert.deepEqual(decoded.data, {
    name: 'Banarasi Saree',
    price: 2499,
    sizes: ['M', 'L'],
    meta: { on: true },
  });
});

test('parseCsvList trims, skips blanks, and deduplicates case-insensitively', () => {
  assert.deepEqual(parseCsvList(' S, M , L, m, , XL '), ['S', 'M', 'L', 'XL']);
  assert.deepEqual(parseCsvList(''), []);
});

test('validateAdminProductForm and validateAdminWholesaleForm catch invalid inputs cleanly', () => {
  assert.equal(
    validateAdminProductForm({ name: '', cat: 'Sarees', grp: 'women', price: 1999, old: 2999, stock: 5 }),
    'Product name is required.',
  );
  assert.equal(
    validateAdminProductForm({ name: 'Silk Saree', cat: 'Sarees', grp: 'women', price: 0, old: 2999, stock: 5 }),
    'Selling price must be greater than ₹0.',
  );
  assert.equal(
    validateAdminProductForm({ name: 'Silk Saree', cat: 'Sarees', grp: 'women', price: 1999, old: 2999, stock: 5 }),
    null,
  );

  assert.equal(
    validateAdminWholesaleForm({ name: 'Lot 1', cat: 'saree', price: 450, moq: 0 }),
    'Minimum order quantity (MOQ) must be at least 1.',
  );
  assert.equal(
    validateAdminWholesaleForm({ name: 'Lot 1', cat: 'saree', price: 450, moq: 10 }),
    null,
  );
});

test('computeAdminSummary aggregates stock, wholesale, banner, category, and non-cancelled revenue', () => {
  const summary = computeAdminSummary({
    products: [
      ...SAMPLE_PRODUCTS,
      {
        id: 'p-out',
        c: 'women',
        s: 'Sarees',
        n: 'Sold Out Saree',
        m: 3000,
        p: 2000,
        st: 0,
        sz: ['Free'],
        cl: ['Gold'],
        sku: 'ZV-OUT',
        status: 'Inactive',
      },
    ],
    wholesaleProducts: INITIAL_WHOLESALE_PRODUCTS.slice(0, 4),
    heroSlides: HERO_SLIDES,
    wholesaleBanners: [{ id: 'wsl_1', slot: 1, img: '/img.jpg' }],
    categories: [{ subs: ['Sarees', 'Kurtis'] }, { subs: ['Shirts'] }],
    orders: [
      { status: 'Pending', total: 2999 },
      { status: 'Delivered', total: 5000 },
      { status: 'Cancelled', total: 9999 },
    ],
  });

  assert.equal(summary.retailCount, 4);
  assert.equal(summary.activeRetailCount, 3);
  assert.equal(summary.lowStockRetailCount, 1);
  assert.equal(summary.outOfStockRetailCount, 1);
  assert.equal(summary.wholesaleCount, 4);
  assert.equal(summary.heroSlideCount, 10);
  assert.equal(summary.wholesaleBannerCount, 1);
  assert.equal(summary.categoryGroupCount, 2);
  assert.equal(summary.subCategoryCount, 3);
  assert.equal(summary.orderCount, 3);
  assert.equal(summary.pendingOrderCount, 1);
  assert.equal(summary.totalOrderRevenueInr, 7999);
});

test('isAdminRouteMatch detects standalone /admin paths and #admin hashes', () => {
  assert.equal(isAdminRouteMatch('/admin', ''), true);
  assert.equal(isAdminRouteMatch('/admin/', ''), true);
  assert.equal(isAdminRouteMatch('/admin.html', ''), true);
  assert.equal(isAdminRouteMatch('/zavra-website/admin.html', ''), true);
  assert.equal(isAdminRouteMatch('/', '#admin'), true);
  assert.equal(isAdminRouteMatch('/', '#admin-retail'), true);
  assert.equal(isAdminRouteMatch('/', ''), false);
  assert.equal(isAdminRouteMatch('/', '#wholesale'), false);
});

test('computeDepartmentStats accurately summarizes active, low-stock, and valuation per department', () => {
  const womenStats = computeDepartmentStats(SAMPLE_PRODUCTS, 'women');
  assert.equal(womenStats.totalProducts, 2);
  assert.equal(womenStats.activeProducts, 2);
  assert.equal(womenStats.hiddenProducts, 0);
  assert.equal(womenStats.lowStockProducts, 0);
  assert.equal(womenStats.outOfStockProducts, 0);
  assert.equal(womenStats.inventoryValueInr, 1999 * 10 + 1500 * 8);
  assert.equal(womenStats.subCategoryCounts.length, 2);

  const menStats = computeDepartmentStats(SAMPLE_PRODUCTS, 'men');
  assert.equal(menStats.totalProducts, 1);
  assert.equal(menStats.lowStockProducts, 1);
});

test('deriveCustomersFromOrders aggregates unique customers, spend, and order counts', () => {
  const orders: OrderRecord[] = [
    {
      id: 'ORD-1',
      uid: 'u1',
      name: 'Priya Sharma',
      phone: '9876543210',
      email: 'priya@example.com',
      addr: '12 Park St',
      city: 'Kolkata',
      state: 'WB',
      pin: '700016',
      pay: 'UPI',
      status: 'Delivered',
      total: 2499,
      ship: 0,
      ts: 1700000000000,
      items: [{ pid: 'p1', n: 'Silk Saree', sz: 'Free Size', cl: 'Maroon', q: 1, p: 2499, cat: 'women' }],
    },
    {
      id: 'ORD-2',
      uid: 'u1',
      name: 'Priya Sharma',
      phone: '9876543210',
      email: 'priya@example.com',
      addr: '12 Park St',
      city: 'Kolkata',
      state: 'WB',
      pin: '700016',
      pay: 'COD',
      status: 'Pending',
      total: 1500,
      ship: 79,
      ts: 1700086400000,
      items: [{ pid: 'p2', n: 'Kurti', sz: 'M', cl: 'Violet', q: 1, p: 1500, cat: 'women' }],
    },
  ];
  const customers = deriveCustomersFromOrders(orders);
  assert.equal(customers.length, 1);
  assert.equal(customers[0].totalOrders, 2);
  assert.equal(customers[0].totalSpentInr, 3999);
  assert.equal(customers[0].location, 'Kolkata, WB');
});

test('filterReturns, filterSupportTickets, and computeCouponStatusCounts work accurately', () => {
  const pendingReturns = filterReturns(INITIAL_RETURN_REQUESTS, 'Pending', '');
  assert.equal(pendingReturns.length, INITIAL_RETURN_REQUESTS.filter((r) => r.status === 'Pending').length);

  const newTickets = filterSupportTickets(INITIAL_SUPPORT_TICKETS, 'New', 'ALL', '');
  assert.equal(newTickets.length, INITIAL_SUPPORT_TICKETS.filter((t) => t.status === 'New').length);

  const couponCounts = computeCouponStatusCounts(INITIAL_COUPONS);
  assert.equal(couponCounts.total, INITIAL_COUPONS.length);
  assert.equal(couponCounts.active + couponCounts.expired + couponCounts.paused, couponCounts.total);
});

test('normalizeStoreCategories enforces the exact 5 canonical categories including Wholesale and Bulk Orders', () => {
  const normalized = normalizeStoreCategories([
    { id: 'women', n: 'Women Old', subs: ['Sarees', 'Kurtis'] },
    { id: 'men', n: 'Mens', subs: ['Shirts'] },
    { id: 'kids', n: 'Kids Wear', subs: ['Toys'] },
    { id: 'kitchen', n: 'Kitchen', subs: ['Decor'] },
  ]);

  assert.equal(normalized.length, 5);
  assert.deepEqual(
    normalized.map((c) => c.n),
    ['Women', 'Men', 'Toys', 'Kitchen Equipment Decoration', 'Wholesale and Bulk Orders'],
  );
  assert.ok(normalized[4].subs.length > 0);
});

test('pickCheapestDeliveryPartner picks cheapest active National and International Post Office / Dak couriers', () => {
  const partners = [
    {
      id: 'dp-bluedart',
      name: 'Blue Dart',
      region: 'India' as const,
      code: 'BD',
      baseRateInr: 130,
      freeThresholdInr: 4999,
      etaDays: '1-3 Days',
      codSupported: true,
      trackingUrlTemplate: '',
      zones: 'India',
      active: true,
    },
    {
      id: 'dp-postoffice-in',
      name: 'Post Office / Dak',
      region: 'India' as const,
      code: 'DAK-IN',
      baseRateInr: 45,
      freeThresholdInr: 1499,
      etaDays: '3-6 Days',
      codSupported: true,
      trackingUrlTemplate: '',
      zones: 'India',
      active: true,
    },
    {
      id: 'dp-dhl',
      name: 'DHL Express',
      region: 'International' as const,
      code: 'DHL',
      baseRateInr: 2400,
      freeThresholdInr: 33500,
      etaDays: '3-6 Days',
      codSupported: false,
      trackingUrlTemplate: '',
      zones: 'Global',
      active: true,
    },
    {
      id: 'dp-postoffice-intl',
      name: 'Post Office / Dak International',
      region: 'International' as const,
      code: 'DAK-INTL',
      baseRateInr: 950,
      freeThresholdInr: 18000,
      etaDays: '7-12 Days',
      codSupported: false,
      trackingUrlTemplate: '',
      zones: 'Global',
      active: true,
    },
  ];

  const cheapestIndia = pickCheapestDeliveryPartner(partners, false);
  assert.equal(cheapestIndia?.id, 'dp-postoffice-in');
  assert.equal(cheapestIndia?.baseRateInr, 45);

  const cheapestIntl = pickCheapestDeliveryPartner(partners, true);
  assert.equal(cheapestIntl?.id, 'dp-postoffice-intl');
  assert.equal(cheapestIntl?.baseRateInr, 950);
});

test('buildOrderSmsText and buildOrderSmsUrl compose automatic customer SMS links', () => {
  const text = buildOrderSmsText({
    id: 'ZV202601',
    name: 'Ananya Sen',
    total: 2499,
    status: 'Pending',
    selectedCourier: 'Post Office / Dak',
  });
  assert.ok(text.includes('ZV202601'));
  assert.ok(text.includes('Ananya Sen'));
  assert.ok(text.includes('2,499'));
  assert.ok(text.includes('Post Office / Dak'));

  const url = buildOrderSmsUrl('+91 98765 43210', text);
  assert.ok(url.startsWith('sms:+919876543210?body='));
});

test('validateCheckoutForm allows international online payment under $400 while blocking COD under $400', () => {
  const intlInput = {
    name: 'Zara Khan',
    phone: '+971501234567',
    address: 'Downtown',
    city: 'Dubai',
    state: 'Dubai',
    pincode: '00000',
    isInternational: true,
  };
  assert.equal(
    validateCheckoutForm(intlInput, 5000, 'cod'),
    'Minimum Cash on Delivery order for international customers is $400.',
  );
  assert.equal(validateCheckoutForm(intlInput, 5000, 'international'), null);
});

test('normalizeStoreCategories and getSubcategoriesForDepartment expose all Women subcategories and custom product subs', () => {
  const normalized = normalizeStoreCategories([
    { id: 'women', n: 'Women', subs: ['Sarees', 'Custom Atelier'] },
  ]);
  const womenSubs = getSubcategoriesForDepartment(
    normalized,
    [
      { c: 'women', s: 'Bridal Couture Bespoke' },
      { c: 'men', s: 'Shirts' },
    ],
    'women',
  );

  assert.ok(DEFAULT_SUBCATEGORIES_BY_DEPT.women.length >= 35);
  for (const expected of ['Sarees', 'Kurtis', 'Anarkalis', 'Chikankari', 'Sharara Sets', 'Custom Atelier', 'Bridal Couture Bespoke']) {
    assert.ok(womenSubs.includes(expected), `Missing Women subcategory: ${expected}`);
  }
  assert.equal(womenSubs.includes('Shirts'), false);
});

test('appendUniqueMedia preserves data URLs with commas and deduplicates multi-angle photos', () => {
  const dataUrl1 = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  const dataUrl2 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';
  const merged = appendUniqueMedia(
    [dataUrl1, 'https://cdn.example.com/front.jpg'],
    [dataUrl1, dataUrl2, 'https://cdn.example.com/back.jpg', ''],
  );

  assert.deepEqual(merged, [
    dataUrl1,
    'https://cdn.example.com/front.jpg',
    dataUrl2,
    'https://cdn.example.com/back.jpg',
  ]);
});

test('parseMediaVideoSource handles uploaded videos, direct MP4s, YouTube, Shorts, and Vimeo', () => {
  assert.equal(parseMediaVideoSource('data:video/mp4;base64,AAAA').kind, 'direct');
  assert.equal(parseMediaVideoSource('https://cdn.example.com/drape.mp4?v=1').kind, 'direct');

  const ytWatch = parseMediaVideoSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(ytWatch.kind, 'youtube');
  assert.equal(ytWatch.embedUrl, 'https://www.youtube.com/embed/dQw4w9WgXcQ');

  const ytShort = parseMediaVideoSource('https://youtu.be/abc123XYZ');
  assert.equal(ytShort.kind, 'youtube');
  assert.equal(ytShort.embedUrl, 'https://www.youtube.com/embed/abc123XYZ');

  const ytShorts = parseMediaVideoSource('https://www.youtube.com/shorts/short999');
  assert.equal(ytShorts.kind, 'youtube');
  assert.equal(ytShorts.embedUrl, 'https://www.youtube.com/embed/short999');

  const vimeo = parseMediaVideoSource('https://vimeo.com/123456789');
  assert.equal(vimeo.kind, 'vimeo');
  assert.equal(vimeo.embedUrl, 'https://player.vimeo.com/video/123456789');
});

test('mergeLocalCatalogOverrides retains locally created preview products ahead of remote items', () => {
  const remote = [SAMPLE_PRODUCTS[0], SAMPLE_PRODUCTS[1]];
  const cached: Product[] = [
    { ...SAMPLE_PRODUCTS[2], id: 'local-1700001' },
    SAMPLE_PRODUCTS[0],
  ];
  const merged = mergeLocalCatalogOverrides(remote, cached, 'local-');
  assert.equal(merged.length, 3);
  assert.equal(merged[0].id, 'local-1700001');
});

test('COUNTRY_DIAL_CODES, normalizePhoneWithCountry, and buildCustomerPhoneEmail handle international numbers', () => {
  assert.ok(COUNTRY_DIAL_CODES.some((d) => d.code === '+91' && d.region === 'India'));
  assert.ok(COUNTRY_DIAL_CODES.some((d) => d.code === '+44' && d.region === 'International'));
  assert.ok(COUNTRY_DIAL_CODES.some((d) => d.code === '+1' && d.region === 'International'));
  assert.ok(COUNTRY_DIAL_CODES.some((d) => d.code === '+49' && d.region === 'International'));

  assert.equal(normalizePhoneWithCountry('+91', '9876543210'), '+91 9876543210');
  assert.equal(normalizePhoneWithCountry('+44', '07911 123456'), '+44 07911123456');
  assert.equal(normalizePhoneWithCountry('+91', '+1 415 555 0199'), '+1 415 555 0199');

  assert.equal(buildCustomerPhoneEmail('+91', '9876543210'), '919876543210@phone.zavra.in');
  assert.equal(buildCustomerPhoneEmail('+49', '1512 3456789'), '4915123456789@phone.zavra.in');
});

test('formatFriendlyAuthError hides raw Firebase error codes and suggests Sign In on existing email', () => {
  const inUse = formatFriendlyAuthError(
    { code: 'auth/email-already-in-use', message: 'Firebase: Error (auth/email-already-in-use).' },
    'register',
  );
  assert.equal(inUse.suggestSwitchToLogin, true);
  assert.equal(inUse.message.toLowerCase().includes('firebase:'), false);
  assert.ok(inUse.message.toLowerCase().includes('sign in'));

  const badPass = formatFriendlyAuthError({ code: 'auth/wrong-password' }, 'login');
  assert.equal(badPass.suggestSwitchToLogin, undefined);
  assert.ok(badPass.message.toLowerCase().includes('incorrect'));

  const blocked = formatFriendlyAuthError({ code: 'auth/popup-blocked' }, 'login');
  assert.ok(blocked.message.toLowerCase().includes('phone / whatsapp'));
});

test('getClientPaymentOptions shows customer-friendly methods without National/International/Razorpay branding', () => {
  const indiaOpts = getClientPaymentOptions(false, {
    codOn: true,
    upiOn: true,
    walletOn: true,
    bankOn: true,
  });
  assert.ok(indiaOpts.some((o) => o.id === 'upi' && o.title.includes('UPI') && o.title.includes('Google Pay')));
  assert.ok(indiaOpts.some((o) => o.id === 'cod' && o.title.includes('Cash on Delivery')));
  assert.ok(indiaOpts.some((o) => o.id === 'cards-netbanking'));

  const intlOpts = getClientPaymentOptions(true, { codOn: true, upiOn: true });
  assert.ok(intlOpts.some((o) => o.id === 'paypal' && o.title.includes('PayPal')));
  assert.ok(intlOpts.some((o) => o.id === 'intl-cards' && o.title.includes('Visa')));
  assert.ok(intlOpts.some((o) => o.id === 'intl-wallet' && o.title.includes('Apple Pay')));

  for (const opt of [...indiaOpts, ...intlOpts]) {
    const joined = `${opt.title} ${opt.subtitle} ${opt.badge}`.toLowerCase();
    assert.equal(joined.includes('national payment'), false);
    assert.equal(joined.includes('razorpay'), false);
    assert.equal(joined.startsWith('national ·'), false);
    assert.equal(joined.startsWith('international ·'), false);
  }
});

test('validateCheckoutForm accepts valid international phone when countryCode is non-India', () => {
  assert.equal(
    validateCheckoutForm(
      {
        name: 'Emma Watson',
        phone: '7911123456',
        countryCode: '+44',
        address: '221B Baker St',
        city: 'London',
        state: 'Greater London',
        pincode: 'NW1 6XE',
        isInternational: true,
      },
      12000,
      'paypal',
    ),
    null,
  );
});

test('calculateCartTotals respects custom ₹999 free shipping threshold for checkout banner', () => {
  const below = calculateCartTotals(
    [{ key: 'p2|M|Ivory', productId: 'p2', size: 'M', color: 'Ivory', qty: 1 }],
    [{ id: 'p_low', c: 'kitchen', s: 'Viral Gadgets', n: 'Chopper', m: 999, p: 799, st: 5, sz: ['Std'], cl: ['Cream'], sku: 'K1' }].map((x) => ({
      ...x,
      id: 'p2',
    })),
    999,
  );
  assert.equal(below.qualifiesForFreeShipping, false);
  assert.equal(below.shippingInr, 100);

  const above = calculateCartTotals(
    [{ key: 'p2|M|Ivory', productId: 'p2', size: 'M', color: 'Ivory', qty: 1 }],
    SAMPLE_PRODUCTS,
    999,
  );
  assert.equal(above.qualifiesForFreeShipping, true);
  assert.equal(above.shippingInr, 0);
});

test('calculateWholesaleCartTotals computes bulk piece counts, shipping threshold, and fallbacks', async () => {
  const { calculateWholesaleCartTotals } = await import('./zavraLogic');
  const below = calculateWholesaleCartTotals(
    { ws1: 10 },
    [{ id: 'ws1', price: 450 }],
    [],
    25000,
    299,
  );
  assert.equal(below.subtotalInr, 4500);
  assert.equal(below.shippingInr, 299);
  assert.equal(below.totalInr, 4799);
  assert.equal(below.totalPieces, 10);
  assert.equal(below.lotCount, 1);
  assert.equal(below.qualifiesForFreeShipping, false);

  const above = calculateWholesaleCartTotals(
    { ws1: 60, p2: 5 },
    [{ id: 'ws1', price: 450 }],
    [{ id: 'p2', p: 900 }],
    25000,
    299,
  );
  assert.equal(above.subtotalInr, 27000 + 4500);
  assert.equal(above.shippingInr, 0);
  assert.equal(above.totalInr, 31500);
  assert.equal(above.totalPieces, 65);
  assert.equal(above.lotCount, 2);
  assert.equal(above.qualifiesForFreeShipping, true);
});

test('getOrderTrackingState tracks live courier, milestones, COD prompt, and edit capabilities', () => {
  const placedOrder: OrderRecord = {
    id: 'ZV100200',
    uid: 'u1',
    name: 'Subhankar Sanfui',
    phone: '+91 7980205271',
    email: 'subhankar@example.com',
    addr: 'South 24pgs, Uttar mokambria',
    city: 'Kolkata',
    state: 'West Bengal',
    pin: '743502',
    pay: 'Cash on Delivery (COD)',
    status: 'Pending',
    total: 704,
    ship: 0,
    ts: Date.now(),
    region: 'India',
    selectedCourier: 'Admin Dispatch Pending',
    items: [{ pid: 'p1', n: 'Sweatshirt Pant Co-ords Set', sz: 'XXL', cl: 'Beige', q: 1, p: 704, cat: 'men' }],
  };

  const pendingState = getOrderTrackingState(placedOrder);
  assert.equal(pendingState.headline, 'Order Confirmed');
  assert.equal(pendingState.isCodUnpaid, true);
  assert.equal(pendingState.canEditAddress, true);
  assert.equal(pendingState.canEditPhone, true);
  assert.equal(pendingState.canCancel, true);
  assert.ok(pendingState.courierNote.includes('out for delivery'));

  const shippedState = getOrderTrackingState({
    ...placedOrder,
    status: 'Shipped',
    selectedCourier: 'Blue Dart Express',
  });
  assert.equal(shippedState.headline, 'Shipped');
  assert.equal(shippedState.isShippedOrBeyond, true);
  assert.equal(shippedState.canEditAddress, false);
  assert.equal(shippedState.canEditPhone, true);
  assert.equal(shippedState.canCancel, true);
  assert.ok(shippedState.courierNote.includes('Blue Dart Express'));
  assert.equal(shippedState.milestones[1].done, true);
  assert.ok(shippedState.timelineEvents.some((e) => e.title === 'Shipped'));
});

test('buildCustomerOrderEditPatch validates and updates live delivery address and phone', () => {
  const order: OrderRecord = {
    id: 'ZV100201',
    uid: 'guest',
    name: 'Aarti Verma',
    phone: '+91 9876543210',
    email: '',
    addr: 'Old Street 1',
    city: 'Mumbai',
    state: 'Maharashtra',
    pin: '400001',
    pay: 'UPI',
    status: 'Pending',
    total: 1499,
    ship: 0,
    ts: 1730000000000,
    region: 'India',
    items: [{ pid: 'p1', n: 'Banarasi Saree', sz: 'Free Size', cl: 'Red', q: 1, p: 1499, cat: 'women' }],
  };

  const badPhone = buildCustomerOrderEditPatch(order, { phone: '123' });
  assert.ok(badPhone.error);

  const addrResult = buildCustomerOrderEditPatch(order, {
    addr: '45 Marine Drive',
    city: 'Mumbai',
    state: 'Maharashtra',
    pin: '400020',
    addressLabel: 'Work',
  });
  assert.equal(addrResult.error, undefined);
  assert.equal(addrResult.patch?.addr, '45 Marine Drive');
  assert.equal(addrResult.patch?.addressLabel, 'Work');
  assert.equal(addrResult.patch?.statusHistory?.length, 1);

  const formatted = formatLiveDeliveryAddress({ ...order, ...addrResult.patch });
  assert.equal(formatted.label, 'Work');
  assert.ok(formatted.fullAddress.includes('45 Marine Drive, Mumbai, Maharashtra - 400020'));
});

test('buildCancelledOrderPatch cancels active order cleanly and rejects already delivered orders', () => {
  assert.equal(CANCELLATION_REASONS.length, 8);
  const activeOrder: OrderRecord = {
    id: 'ZV100202',
    uid: 'u1',
    name: 'Riya Das',
    phone: '+91 9999988888',
    email: '',
    addr: '10 Salt Lake',
    city: 'Kolkata',
    state: 'West Bengal',
    pin: '700091',
    pay: 'Cash on Delivery',
    status: 'Confirmed',
    total: 999,
    ship: 0,
    ts: 1730000000000,
    region: 'India',
    items: [{ pid: 'p2', n: 'Chikankari Kurti', sz: 'M', cl: 'White', q: 1, p: 999, cat: 'women' }],
  };

  const missingReason = buildCancelledOrderPatch(activeOrder, '');
  assert.ok(missingReason.error);

  const cancelled = buildCancelledOrderPatch(activeOrder, CANCELLATION_REASONS[0]);
  assert.equal(cancelled.error, undefined);
  assert.equal(cancelled.patch?.status, 'Cancelled');
  assert.equal(cancelled.patch?.cancelReason, CANCELLATION_REASONS[0]);

  const cancelledTracking = getOrderTrackingState({ ...activeOrder, ...cancelled.patch });
  assert.equal(cancelledTracking.isCancelled, true);
  assert.equal(cancelledTracking.canCancel, false);

  const deliveredBlocked = buildCancelledOrderPatch({ ...activeOrder, status: 'Delivered' }, CANCELLATION_REASONS[1]);
  assert.ok(deliveredBlocked.error);
});

test('filterCustomerOrders supports status buckets, wholesale vs retail, search, and Order ID/phone lookup', () => {
  const sampleOrders: OrderRecord[] = [
    {
      id: 'ZV101',
      uid: 'u1',
      name: 'Meera',
      phone: '+91 9876500001',
      email: 'meera@example.com',
      addr: 'Park St',
      city: 'Kolkata',
      state: 'WB',
      pin: '700016',
      pay: 'UPI',
      status: 'Pending',
      total: 1200,
      ship: 0,
      ts: 300,
      items: [{ pid: 'p1', n: 'Silk Saree', sz: 'FS', cl: 'Red', q: 1, p: 1200, cat: 'women' }],
    },
    {
      id: 'ZWB202',
      uid: 'u2',
      name: 'Raj Traders',
      phone: '+91 9876500002',
      email: '',
      addr: 'Surat Market',
      city: 'Surat',
      state: 'GJ',
      pin: '395002',
      pay: '[BULK] Bank Transfer',
      status: 'Delivered',
      total: 25000,
      ship: 0,
      ts: 200,
      items: [{ pid: 'ws1', n: '[BULK] Cotton Kurti Lot', sz: 'Lot', cl: 'Assorted', q: 50, p: 500, cat: 'women' }],
    },
    {
      id: 'ZV103',
      uid: 'u1',
      name: 'Meera',
      phone: '+91 9876500001',
      email: 'meera@example.com',
      addr: 'Park St',
      city: 'Kolkata',
      state: 'WB',
      pin: '700016',
      pay: 'COD',
      status: 'Cancelled',
      total: 899,
      ship: 0,
      ts: 100,
      items: [{ pid: 'p2', n: 'Cotton Top', sz: 'S', cl: 'Blue', q: 1, p: 899, cat: 'women' }],
    },
  ];

  const myOrders = filterCustomerOrders(sampleOrders, {
    scope: 'mine',
    identity: { uid: 'u1', phone: '9876500001' },
  });
  assert.deepEqual(myOrders.map((o) => o.id), ['ZV101', 'ZV103']);

  const deliveredOnly = filterCustomerOrders(sampleOrders, { statusBucket: 'delivered' });
  assert.deepEqual(deliveredOnly.map((o) => o.id), ['ZWB202']);

  const wholesaleOnly = filterCustomerOrders(sampleOrders, { channel: 'wholesale' });
  assert.deepEqual(wholesaleOnly.map((o) => o.id), ['ZWB202']);

  const lookupByPhone = filterCustomerOrders(sampleOrders, {
    scope: 'lookup',
    lookupTerm: '9876500002',
  });
  assert.deepEqual(lookupByPhone.map((o) => o.id), ['ZWB202']);
});




