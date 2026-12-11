import type {
  AdCampaign,
  AdPixelConfig,
  AdminActivityEntry,
  CouponCode,
  CustomerSummary,
  DeliveryPartner,
  GstSettlementRecord,
  MarketingLink,
  OrderRecord,
  PaymentGatewayConfig,
  Product,
  ReturnRequest,
  SupportTicket,
} from '../types/zavra';

export const INITIAL_DELIVERY_PARTNERS: DeliveryPartner[] = [
  {
    id: 'dp-postoffice-in',
    name: 'Post Office / Dak (India Post Speed & Parcel)',
    region: 'India',
    code: 'DAK-IN',
    baseRateInr: 45,
    freeThresholdInr: 1499,
    etaDays: '3-6 Days',
    codSupported: true,
    trackingUrlTemplate: 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx?consignmentno={awb}',
    zones: 'Pan-India Post Offices (1,55,000+ Pin Codes & Dak)',
    active: true,
  },
  {
    id: 'dp-shiprocket',
    name: 'Shiprocket Aggregator',
    region: 'India',
    code: 'SR-MULTI',
    baseRateInr: 85,
    freeThresholdInr: 2999,
    etaDays: '3-5 Days',
    codSupported: true,
    trackingUrlTemplate: 'https://shiprocket.co/tracking/{awb}',
    zones: 'Pan-India Regional & Rural',
    active: true,
  },
  {
    id: 'dp-delhivery',
    name: 'Delhivery Surface & Air',
    region: 'India',
    code: 'DLV-IN',
    baseRateInr: 90,
    freeThresholdInr: 2999,
    etaDays: '2-4 Days',
    codSupported: true,
    trackingUrlTemplate: 'https://www.delhivery.com/track/package/{awb}',
    zones: 'Pan-India (28,000+ Pincodes)',
    active: true,
  },
  {
    id: 'dp-bluedart',
    name: 'Blue Dart Priority Air',
    region: 'India',
    code: 'BD-AIR',
    baseRateInr: 130,
    freeThresholdInr: 4999,
    etaDays: '1-3 Days',
    codSupported: true,
    trackingUrlTemplate: 'https://www.bluedart.com/tracking?trackFor=0&trackNo={awb}',
    zones: 'Metro & Tier-1 Cities India',
    active: true,
  },
  {
    id: 'dp-postoffice-intl',
    name: 'Post Office / Dak International (India Post Air Parcel)',
    region: 'International',
    code: 'DAK-INTL',
    baseRateInr: 950,
    freeThresholdInr: 18000,
    etaDays: '7-12 Business Days',
    codSupported: false,
    trackingUrlTemplate: 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx?consignmentno={awb}',
    zones: '190+ Countries via International Dak',
    active: true,
  },
  {
    id: 'dp-aramex',
    name: 'Aramex GCC & Middle East',
    region: 'International',
    code: 'ARX-GCC',
    baseRateInr: 1650,
    freeThresholdInr: 28000,
    etaDays: '3-5 Business Days',
    codSupported: true,
    trackingUrlTemplate: 'https://www.aramex.com/track/results?ShipmentNumber={awb}',
    zones: 'UAE, Saudi Arabia, Qatar, Kuwait, Oman',
    active: true,
  },
  {
    id: 'dp-fedex',
    name: 'FedEx International Priority',
    region: 'International',
    code: 'FDX-INTL',
    baseRateInr: 2250,
    freeThresholdInr: 35000,
    etaDays: '4-7 Business Days',
    codSupported: false,
    trackingUrlTemplate: 'https://www.fedex.com/fedextrack/?trknbr={awb}',
    zones: 'North America, Europe, GCC, APAC',
    active: true,
  },
  {
    id: 'dp-dhl',
    name: 'DHL Express Worldwide',
    region: 'International',
    code: 'DHL-EXP',
    baseRateInr: 2400,
    freeThresholdInr: 33500,
    etaDays: '3-6 Business Days',
    codSupported: false,
    trackingUrlTemplate: 'https://www.dhl.com/global-en/home/tracking.html?tracking-id={awb}',
    zones: 'USA, UK, UAE, EU, Singapore, Australia, Canada',
    active: true,
  },
];

export const INITIAL_PAYMENT_GATEWAYS: PaymentGatewayConfig[] = [
  {
    id: 'pg-national-partner',
    name: 'National Payment Partner (UPI / Cards / NetBanking / COD)',
    provider: 'Razorpay',
    region: 'India',
    mode: 'Live',
    publicKey: 'zavra_national_live',
    merchantId: 'ZAVRA_NATIONAL_IN',
    feePercent: 1.5,
    currencies: 'INR',
    settlementCycle: 'T+1 Business Day',
    active: true,
  },
  {
    id: 'pg-international-partner',
    name: 'International Payment Partner (Global Cards / PayPal / Apple Pay / Wire)',
    provider: 'Stripe',
    region: 'International',
    mode: 'Live',
    publicKey: 'zavra_international_live',
    merchantId: 'ZAVRA_INTERNATIONAL',
    feePercent: 2.9,
    currencies: 'USD, EUR, GBP, AED, SGD, AUD, CAD',
    settlementCycle: 'T+3 Business Days',
    active: true,
  },
  {
    id: 'pg-razorpay-in',
    name: 'Razorpay India (UPI / Cards / Netbanking)',
    provider: 'Razorpay',
    region: 'India',
    mode: 'Live',
    publicKey: 'rzp_live_zavra_in_948201',
    merchantId: 'ZAVRA_IN_RZP',
    feePercent: 2.0,
    currencies: 'INR',
    settlementCycle: 'T+2 Business Days',
    active: true,
  },
  {
    id: 'pg-razorpay-intl',
    name: 'Razorpay International (Multi-Currency Cards)',
    provider: 'Razorpay',
    region: 'International',
    mode: 'Live',
    publicKey: 'rzp_live_zavra_intl_510394',
    merchantId: 'ZAVRA_GLOBAL_RZP',
    feePercent: 3.0,
    currencies: 'USD, EUR, GBP, AED, SGD, AUD, CAD',
    settlementCycle: 'T+4 Business Days',
    active: true,
  },
  {
    id: 'pg-stripe-global',
    name: 'Stripe Global Checkout (Apple Pay / Cards)',
    provider: 'Stripe',
    region: 'International',
    mode: 'Live',
    publicKey: 'pk_live_zavra_51N9x8K2',
    merchantId: 'acct_zavra_global',
    feePercent: 2.9,
    currencies: 'USD, EUR, GBP, AUD, CAD, SGD',
    settlementCycle: 'T+3 Business Days',
    active: true,
  },
  {
    id: 'pg-paypal-intl',
    name: 'PayPal Express Global',
    provider: 'PayPal',
    region: 'International',
    mode: 'Test',
    publicKey: 'client_zavra_pp_sandbox',
    merchantId: 'ZAVRA_PP_MERCHANT',
    feePercent: 3.4,
    currencies: 'USD, EUR, GBP, AUD',
    settlementCycle: 'Instant Wallet / T+3 Bank',
    active: false,
  },
  {
    id: 'pg-phonepe-in',
    name: 'PhonePe Business UPI Intent',
    provider: 'PhonePe',
    region: 'India',
    mode: 'Live',
    publicKey: 'PHONEPE_MERCHANT_ZAVRA',
    merchantId: 'ZAVRAONLINE',
    feePercent: 0.0,
    currencies: 'INR',
    settlementCycle: 'T+1 Business Day',
    active: true,
  },
  {
    id: 'pg-cod-in',
    name: 'Cash on Delivery (India & GCC Select)',
    provider: 'COD',
    region: 'Both',
    mode: 'Live',
    publicKey: 'COD_STANDARD',
    merchantId: 'ZAVRA_LOGISTICS_COD',
    feePercent: 1.5,
    currencies: 'INR, AED',
    settlementCycle: 'T+5 Remittance',
    active: true,
  },
];

export function mergeRequiredLogisticsDefaults(
  partners: DeliveryPartner[],
  gateways: PaymentGatewayConfig[],
): {
  deliveryPartners: DeliveryPartner[];
  paymentGateways: PaymentGatewayConfig[];
} {
  const requiredPartners = INITIAL_DELIVERY_PARTNERS.filter(
    (dp) => dp.id === 'dp-postoffice-in' || dp.id === 'dp-postoffice-intl',
  );
  const existingPartnerIds = new Set(partners.map((p) => p.id));
  const mergedPartners = [
    ...requiredPartners.filter((dp) => !existingPartnerIds.has(dp.id)),
    ...partners,
  ].sort((a, b) => Number(a.baseRateInr || 0) - Number(b.baseRateInr || 0));

  const requiredGateways = INITIAL_PAYMENT_GATEWAYS.filter(
    (pg) => pg.id === 'pg-national-partner' || pg.id === 'pg-international-partner',
  );
  const existingGatewayIds = new Set(gateways.map((g) => g.id));
  const mergedGateways = [
    ...requiredGateways.filter((pg) => !existingGatewayIds.has(pg.id)),
    ...gateways,
  ];

  return { deliveryPartners: mergedPartners, paymentGateways: mergedGateways };
}

export const INITIAL_COUPONS: CouponCode[] = [
  {
    id: 'cpn-1',
    code: 'ZAVRA10',
    discountType: 'percent',
    discountValue: 10,
    minOrderInr: 2499,
    maxDiscountInr: 1500,
    regionScope: 'All',
    channelScope: 'Retail',
    expiryDate: '2026-12-31',
    usageLimit: 500,
    usedCount: 142,
    active: true,
  },
  {
    id: 'cpn-2',
    code: 'BRIDAL500',
    discountType: 'flat',
    discountValue: 500,
    minOrderInr: 5999,
    maxDiscountInr: 500,
    regionScope: 'India',
    channelScope: 'Retail',
    expiryDate: '2026-12-31',
    usageLimit: 250,
    usedCount: 68,
    active: true,
  },
  {
    id: 'cpn-3',
    code: 'GLOBAL15',
    discountType: 'percent',
    discountValue: 15,
    minOrderInr: 15000,
    maxDiscountInr: 4500,
    regionScope: 'International',
    channelScope: 'All',
    expiryDate: '2026-12-31',
    usageLimit: 200,
    usedCount: 39,
    active: true,
  },
  {
    id: 'cpn-4',
    code: 'BULKVIP5',
    discountType: 'percent',
    discountValue: 5,
    minOrderInr: 25000,
    maxDiscountInr: 10000,
    regionScope: 'All',
    channelScope: 'Wholesale',
    expiryDate: '2026-12-31',
    usageLimit: 100,
    usedCount: 19,
    active: true,
  },
  {
    id: 'cpn-5',
    code: 'WELCOME10',
    discountType: 'percent',
    discountValue: 10,
    minOrderInr: 999,
    maxDiscountInr: 500,
    regionScope: 'All',
    channelScope: 'Retail',
    expiryDate: '2026-12-31',
    usageLimit: 1000,
    usedCount: 24,
    active: true,
  },
];

export const INITIAL_MARKETING_LINKS: MarketingLink[] = [
  {
    id: 'lnk-1',
    label: 'Instagram Bio Bridal Saree Edit',
    slug: '/go/ig-bridal',
    destination: '#t-saree-collection',
    placement: 'Social Bio',
    clicks: 1842,
    active: true,
  },
  {
    id: 'lnk-2',
    label: 'Wholesale B2B Direct Catalogue',
    slug: '/go/b2b-lots',
    destination: '#wholesale',
    placement: 'Header',
    clicks: 924,
    active: true,
  },
  {
    id: 'lnk-3',
    label: 'Eid & Festive Punjabi Launch',
    slug: '/go/men-punjabi',
    destination: '#s-men-punjabi',
    placement: 'Banner',
    clicks: 1310,
    active: true,
  },
  {
    id: 'lnk-4',
    label: 'Meta Retargeting Couture 2L-5L',
    slug: '/go/couture-runway',
    destination: '#s-women-couture-dresses-2l-5l',
    placement: 'Campaign',
    clicks: 615,
    active: true,
  },
];

export const INITIAL_GST_SETTLEMENTS: GstSettlementRecord[] = [
  {
    id: 'gst-1',
    settlementId: 'SET-RZP-20261201',
    gateway: 'Razorpay India',
    region: 'India',
    periodLabel: '25 Nov – 01 Dec 2026',
    grossAmountInr: 248500,
    taxableValueInr: 236667,
    cgstInr: 5916,
    sgstInr: 5917,
    igstInr: 0,
    gatewayFeeInr: 4970,
    netSettledInr: 243530,
    payoutDate: '2026-12-03',
    utrNumber: 'HDFC0092847102',
    status: 'Settled',
  },
  {
    id: 'gst-2',
    settlementId: 'SET-RZP-INTL-1202',
    gateway: 'Razorpay International',
    region: 'International',
    periodLabel: '25 Nov – 01 Dec 2026',
    grossAmountInr: 312000,
    taxableValueInr: 312000,
    cgstInr: 0,
    sgstInr: 0,
    igstInr: 0,
    gatewayFeeInr: 9360,
    netSettledInr: 302640,
    payoutDate: '2026-12-04',
    utrNumber: 'SWIFT88291044',
    status: 'Settled',
  },
  {
    id: 'gst-3',
    settlementId: 'SET-COD-DLV-1204',
    gateway: 'Delhivery COD Remittance',
    region: 'India',
    periodLabel: '28 Nov – 04 Dec 2026',
    grossAmountInr: 164200,
    taxableValueInr: 146607,
    cgstInr: 0,
    sgstInr: 0,
    igstInr: 17593,
    gatewayFeeInr: 2463,
    netSettledInr: 161737,
    payoutDate: '2026-12-06',
    utrNumber: 'PENDING-UTR',
    status: 'Processing',
  },
  {
    id: 'gst-4',
    settlementId: 'SET-STR-GLB-1205',
    gateway: 'Stripe Global',
    region: 'International',
    periodLabel: '01 Dec – 05 Dec 2026',
    grossAmountInr: 196800,
    taxableValueInr: 196800,
    cgstInr: 0,
    sgstInr: 0,
    igstInr: 0,
    gatewayFeeInr: 5707,
    netSettledInr: 191093,
    payoutDate: '2026-12-08',
    utrNumber: 'PENDING-STRIPE',
    status: 'Processing',
  },
];

export const INITIAL_AD_PIXEL_CONFIG: AdPixelConfig = {
  instagramHandle: '@zavra.atelier',
  metaPixelId: '149283746501928',
  metaCatalogSync: true,
  googleAdsId: 'AW-1094827364',
  googleConversionLabel: 'ZAVRA_PURCHASE_LIVE',
  googleMerchantSync: true,
};

export const INITIAL_AD_CAMPAIGNS: AdCampaign[] = [
  {
    id: 'ad-ig-1',
    name: 'Bridal Banarasi Silk Reels',
    platform: 'Instagram',
    objective: 'Conversions',
    dailyBudgetInr: 3500,
    spendInr: 42000,
    impressions: 384000,
    clicks: 11420,
    conversions: 148,
    revenueInr: 398400,
    targetUrl: '#t-saree-collection',
    status: 'Active',
  },
  {
    id: 'ad-fb-1',
    name: 'Pan-India Kurti Retargeting DPA',
    platform: 'Facebook',
    objective: 'Catalog Sales',
    dailyBudgetInr: 2800,
    spendInr: 33600,
    impressions: 295000,
    clicks: 8640,
    conversions: 116,
    revenueInr: 243600,
    targetUrl: '#t-kurti-collection',
    status: 'Active',
  },
  {
    id: 'ad-gg-1',
    name: 'Google Shopping — Luxury Ethnic & Export',
    platform: 'Google',
    objective: 'Conversions',
    dailyBudgetInr: 4500,
    spendInr: 54000,
    impressions: 218000,
    clicks: 9450,
    conversions: 134,
    revenueInr: 455600,
    targetUrl: '#c-women',
    status: 'Active',
  },
  {
    id: 'ad-ig-2',
    name: 'GCC & UK Diaspora Couture Carousel',
    platform: 'Instagram',
    objective: 'Traffic',
    dailyBudgetInr: 2200,
    spendInr: 15400,
    impressions: 112000,
    clicks: 3890,
    conversions: 31,
    revenueInr: 128000,
    targetUrl: '#s-women-couture-dresses-2l-5l',
    status: 'Paused',
  },
];

export interface SalesTimePoint {
  label: string;
  grossSalesInr: number;
  netRevenueInr: number;
  indiaSalesInr: number;
  intlSalesInr: number;
  ordersCount: number;
}

export type SalesTimeframe = '7d' | '30d' | '90d' | '12m';
export type SalesChannelFilter = 'all' | 'india' | 'international' | 'wholesale';

const BASE_SERIES: Record<SalesTimeframe, SalesTimePoint[]> = {
  '7d': [
    { label: 'Mon', grossSalesInr: 84200, netRevenueInr: 79100, indiaSalesInr: 54200, intlSalesInr: 30000, ordersCount: 24 },
    { label: 'Tue', grossSalesInr: 96500, netRevenueInr: 90800, indiaSalesInr: 62500, intlSalesInr: 34000, ordersCount: 29 },
    { label: 'Wed', grossSalesInr: 88900, netRevenueInr: 83400, indiaSalesInr: 58900, intlSalesInr: 30000, ordersCount: 26 },
    { label: 'Thu', grossSalesInr: 114300, netRevenueInr: 107200, indiaSalesInr: 72300, intlSalesInr: 42000, ordersCount: 34 },
    { label: 'Fri', grossSalesInr: 138400, netRevenueInr: 129900, indiaSalesInr: 86400, intlSalesInr: 52000, ordersCount: 41 },
    { label: 'Sat', grossSalesInr: 162800, netRevenueInr: 152400, indiaSalesInr: 101800, intlSalesInr: 61000, ordersCount: 49 },
    { label: 'Sun', grossSalesInr: 149600, netRevenueInr: 140300, indiaSalesInr: 92600, intlSalesInr: 57000, ordersCount: 44 },
  ],
  '30d': [
    { label: 'Wk 1', grossSalesInr: 482000, netRevenueInr: 452000, indiaSalesInr: 312000, intlSalesInr: 170000, ordersCount: 142 },
    { label: 'Wk 2', grossSalesInr: 548000, netRevenueInr: 514000, indiaSalesInr: 356000, intlSalesInr: 192000, ordersCount: 164 },
    { label: 'Wk 3', grossSalesInr: 619000, netRevenueInr: 580000, indiaSalesInr: 398000, intlSalesInr: 221000, ordersCount: 185 },
    { label: 'Wk 4', grossSalesInr: 714000, netRevenueInr: 669000, indiaSalesInr: 451000, intlSalesInr: 263000, ordersCount: 214 },
  ],
  '90d': [
    { label: 'Oct W1-2', grossSalesInr: 940000, netRevenueInr: 882000, indiaSalesInr: 615000, intlSalesInr: 325000, ordersCount: 278 },
    { label: 'Oct W3-4', grossSalesInr: 1180000, netRevenueInr: 1106000, indiaSalesInr: 775000, intlSalesInr: 405000, ordersCount: 342 },
    { label: 'Nov W1-2', grossSalesInr: 1420000, netRevenueInr: 1332000, indiaSalesInr: 910000, intlSalesInr: 510000, ordersCount: 416 },
    { label: 'Nov W3-4', grossSalesInr: 1580000, netRevenueInr: 1482000, indiaSalesInr: 998000, intlSalesInr: 582000, ordersCount: 465 },
    { label: 'Dec W1', grossSalesInr: 1725000, netRevenueInr: 1618000, indiaSalesInr: 1085000, intlSalesInr: 640000, ordersCount: 512 },
  ],
  '12m': [
    { label: 'Jan', grossSalesInr: 1420000, netRevenueInr: 1330000, indiaSalesInr: 940000, intlSalesInr: 480000, ordersCount: 410 },
    { label: 'Feb', grossSalesInr: 1560000, netRevenueInr: 1462000, indiaSalesInr: 1010000, intlSalesInr: 550000, ordersCount: 452 },
    { label: 'Mar', grossSalesInr: 1790000, netRevenueInr: 1678000, indiaSalesInr: 1150000, intlSalesInr: 640000, ordersCount: 518 },
    { label: 'Apr', grossSalesInr: 1680000, netRevenueInr: 1575000, indiaSalesInr: 1090000, intlSalesInr: 590000, ordersCount: 489 },
    { label: 'May', grossSalesInr: 1920000, netRevenueInr: 1800000, indiaSalesInr: 1240000, intlSalesInr: 680000, ordersCount: 560 },
    { label: 'Jun', grossSalesInr: 1840000, netRevenueInr: 1724000, indiaSalesInr: 1185000, intlSalesInr: 655000, ordersCount: 534 },
    { label: 'Jul', grossSalesInr: 2050000, netRevenueInr: 1922000, indiaSalesInr: 1310000, intlSalesInr: 740000, ordersCount: 598 },
    { label: 'Aug', grossSalesInr: 2290000, netRevenueInr: 2146000, indiaSalesInr: 1460000, intlSalesInr: 830000, ordersCount: 665 },
    { label: 'Sep', grossSalesInr: 2480000, netRevenueInr: 2324000, indiaSalesInr: 1575000, intlSalesInr: 905000, ordersCount: 720 },
    { label: 'Oct', grossSalesInr: 2940000, netRevenueInr: 2756000, indiaSalesInr: 1890000, intlSalesInr: 1050000, ordersCount: 842 },
    { label: 'Nov', grossSalesInr: 3260000, netRevenueInr: 3055000, indiaSalesInr: 2080000, intlSalesInr: 1180000, ordersCount: 936 },
    { label: 'Dec', grossSalesInr: 3580000, netRevenueInr: 3356000, indiaSalesInr: 2260000, intlSalesInr: 1320000, ordersCount: 1024 },
  ],
};

export function buildSalesReportSeries(
  timeframe: SalesTimeframe,
  channel: SalesChannelFilter,
  liveOrders: OrderRecord[] = [],
): {
  points: SalesTimePoint[];
  totalGrossInr: number;
  totalNetInr: number;
  totalOrders: number;
  avgOrderValueInr: number;
} {
  const base = BASE_SERIES[timeframe].map((pt) => ({ ...pt }));

  // Fold live Firebase orders into the latest data bucket so real checkout sales reflect immediately
  const validOrders = liveOrders.filter(
    (o) => String(o.status || '').toLowerCase() !== 'cancelled',
  );
  if (validOrders.length > 0 && base.length > 0) {
    const last = base[base.length - 1];
    for (const o of validOrders) {
      const amt = Number(o.total || 0);
      const isIntl = o.region === 'International' || String(o.pay || '').toLowerCase().includes('intl');
      last.grossSalesInr += amt;
      last.netRevenueInr += Math.round(amt * 0.94);
      if (isIntl) last.intlSalesInr += amt;
      else last.indiaSalesInr += amt;
      last.ordersCount += 1;
    }
  }

  const points = base.map((pt) => {
    if (channel === 'india') {
      return {
        ...pt,
        grossSalesInr: pt.indiaSalesInr,
        netRevenueInr: Math.round(pt.indiaSalesInr * 0.94),
        ordersCount: Math.max(1, Math.round(pt.ordersCount * 0.65)),
      };
    }
    if (channel === 'international') {
      return {
        ...pt,
        grossSalesInr: pt.intlSalesInr,
        netRevenueInr: Math.round(pt.intlSalesInr * 0.93),
        ordersCount: Math.max(1, Math.round(pt.ordersCount * 0.35)),
      };
    }
    if (channel === 'wholesale') {
      const wsGross = Math.round(pt.grossSalesInr * 0.42);
      return {
        ...pt,
        grossSalesInr: wsGross,
        netRevenueInr: Math.round(wsGross * 0.96),
        ordersCount: Math.max(1, Math.round(pt.ordersCount * 0.14)),
      };
    }
    return pt;
  });

  const totalGrossInr = points.reduce((s, p) => s + p.grossSalesInr, 0);
  const totalNetInr = points.reduce((s, p) => s + p.netRevenueInr, 0);
  const totalOrders = points.reduce((s, p) => s + p.ordersCount, 0);
  const avgOrderValueInr = totalOrders > 0 ? Math.round(totalGrossInr / totalOrders) : 0;

  return {
    points,
    totalGrossInr,
    totalNetInr,
    totalOrders,
    avgOrderValueInr,
  };
}

export function buildLiveOrdersReportSeries(
  timeframe: SalesTimeframe,
  channel: SalesChannelFilter,
  liveOrders: OrderRecord[] = [],
  nowMs = Date.now(),
): {
  points: SalesTimePoint[];
  totalGrossInr: number;
  totalNetInr: number;
  totalOrders: number;
  avgOrderValueInr: number;
} {
  const labelsMap: Record<SalesTimeframe, string[]> = {
    '7d': ['D-6', 'D-5', 'D-4', 'D-3', 'D-2', 'Yesterday', 'Today'],
    '30d': ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'],
    '90d': ['Month 1', 'Month 2', 'Month 3'],
    '12m': ['Q1', 'Q2', 'Q3', 'Q4'],
  };

  const labels = labelsMap[timeframe];
  const dayMs = 24 * 60 * 60 * 1000;
  const spanDays = timeframe === '7d' ? 7 : timeframe === '30d' ? 28 : timeframe === '90d' ? 90 : 365;
  const startMs = nowMs - spanDays * dayMs;
  const bucketSpan = (spanDays * dayMs) / labels.length;

  const points: SalesTimePoint[] = labels.map((label) => ({
    label,
    grossSalesInr: 0,
    netRevenueInr: 0,
    indiaSalesInr: 0,
    intlSalesInr: 0,
    ordersCount: 0,
  }));

  const validOrders = liveOrders.filter((o) => {
    if (String(o.status || '').toLowerCase() === 'cancelled') return false;
    const isIntl = o.region === 'International' || String(o.pay || '').toLowerCase().includes('intl') || String(o.pay || '').toLowerCase().includes('international');
    const isWholesale = String(o.id || '').startsWith('WS') || (o.items || []).some((i) => i.cat === 'wholesale');
    if (channel === 'india' && isIntl) return false;
    if (channel === 'international' && !isIntl) return false;
    if (channel === 'wholesale' && !isWholesale) return false;
    return true;
  });

  for (const ord of validOrders) {
    const ts = Number(ord.ts || nowMs);
    const idx =
      ts < startMs
        ? 0
        : Math.min(points.length - 1, Math.max(0, Math.floor((ts - startMs) / bucketSpan)));
    const amt = Number(ord.total || 0);
    const isIntl = ord.region === 'International' || String(ord.pay || '').toLowerCase().includes('intl') || String(ord.pay || '').toLowerCase().includes('international');
    const pt = points[idx];
    pt.grossSalesInr += amt;
    pt.netRevenueInr += Math.round(amt * 0.94);
    if (isIntl) pt.intlSalesInr += amt;
    else pt.indiaSalesInr += amt;
    pt.ordersCount += 1;
  }

  const totalGrossInr = points.reduce((s, p) => s + p.grossSalesInr, 0);
  const totalNetInr = points.reduce((s, p) => s + p.netRevenueInr, 0);
  const totalOrders = points.reduce((s, p) => s + p.ordersCount, 0);
  const avgOrderValueInr = totalOrders > 0 ? Math.round(totalGrossInr / totalOrders) : 0;

  return {
    points,
    totalGrossInr,
    totalNetInr,
    totalOrders,
    avgOrderValueInr,
  };
}

export function computeGstSummary(
  settlements: GstSettlementRecord[],
  products: Product[],
): {
  grossInr: number;
  taxableInr: number;
  cgstInr: number;
  sgstInr: number;
  igstInr: number;
  totalGstInr: number;
  gatewayFeesInr: number;
  netSettledInr: number;
  pendingSettlementInr: number;
  hsnBreakdown: {
    hsn: string;
    label: string;
    gstRate: number;
    productCount: number;
    inventoryValueInr: number;
  }[];
} {
  let grossInr = 0;
  let taxableInr = 0;
  let cgstInr = 0;
  let sgstInr = 0;
  let igstInr = 0;
  let gatewayFeesInr = 0;
  let netSettledInr = 0;
  let pendingSettlementInr = 0;

  for (const s of settlements) {
    grossInr += s.grossAmountInr;
    taxableInr += s.taxableValueInr;
    cgstInr += s.cgstInr;
    sgstInr += s.sgstInr;
    igstInr += s.igstInr;
    gatewayFeesInr += s.gatewayFeeInr;
    if (s.status === 'Settled') {
      netSettledInr += s.netSettledInr;
    } else {
      pendingSettlementInr += s.netSettledInr;
    }
  }

  const totalGstInr = cgstInr + sgstInr + igstInr;

  const hsnMap = new Map<
    string,
    { hsn: string; label: string; gstRate: number; productCount: number; inventoryValueInr: number }
  >();

  for (const p of products) {
    const gstRate = p.gstRate ?? (p.c === 'kitchen' ? 18 : p.p > 2500 ? 12 : 5);
    const hsn =
      p.hsnCode ||
      (p.c === 'kitchen'
        ? '7323'
        : p.s.toLowerCase().includes('saree')
          ? '5007'
          : p.c === 'men'
            ? '6205'
            : '6204');
    const label =
      hsn === '5007'
        ? 'Silk Sarees & Woven Fabrics'
        : hsn === '6204'
          ? 'Women Apparel & Kurtis'
          : hsn === '6205'
            ? 'Menswear & Tailoring'
            : 'Home & Kitchen Equipment';
    const existing = hsnMap.get(hsn) || {
      hsn,
      label,
      gstRate,
      productCount: 0,
      inventoryValueInr: 0,
    };
    existing.productCount += 1;
    existing.inventoryValueInr += p.p * Math.max(1, p.st ?? 1);
    hsnMap.set(hsn, existing);
  }

  return {
    grossInr,
    taxableInr,
    cgstInr,
    sgstInr,
    igstInr,
    totalGstInr,
    gatewayFeesInr,
    netSettledInr,
    pendingSettlementInr,
    hsnBreakdown: Array.from(hsnMap.values()).sort((a, b) => b.inventoryValueInr - a.inventoryValueInr),
  };
}

export function computeAdMetrics(campaigns: AdCampaign[]): {
  totalSpendInr: number;
  totalRevenueInr: number;
  totalImpressions: number;
  totalClicks: number;
  totalConversions: number;
  blendedRoas: number;
  ctrPercent: number;
} {
  let totalSpendInr = 0;
  let totalRevenueInr = 0;
  let totalImpressions = 0;
  let totalClicks = 0;
  let totalConversions = 0;

  for (const c of campaigns) {
    totalSpendInr += c.spendInr;
    totalRevenueInr += c.revenueInr;
    totalImpressions += c.impressions;
    totalClicks += c.clicks;
    totalConversions += c.conversions;
  }

  const blendedRoas = totalSpendInr > 0 ? Number((totalRevenueInr / totalSpendInr).toFixed(2)) : 0;
  const ctrPercent =
    totalImpressions > 0 ? Number(((totalClicks / totalImpressions) * 100).toFixed(2)) : 0;

  return {
    totalSpendInr,
    totalRevenueInr,
    totalImpressions,
    totalClicks,
    totalConversions,
    blendedRoas,
    ctrPercent,
  };
}

export function computeCouponDiscount(
  coupon: CouponCode,
  cartSubtotalInr: number,
  options: { hasOnlyFixedPrice?: boolean } = {},
): { eligible: boolean; discountInr: number; reason?: string } {
  if (!coupon.active) return { eligible: false, discountInr: 0, reason: 'Coupon is paused.' };
  if (coupon.usedCount >= coupon.usageLimit) {
    return { eligible: false, discountInr: 0, reason: 'Coupon usage limit reached.' };
  }
  if (options.hasOnlyFixedPrice) {
    return { eligible: false, discountInr: 0, reason: 'Fixed-price items are excluded from coupons.' };
  }
  if (cartSubtotalInr < coupon.minOrderInr) {
    return {
      eligible: false,
      discountInr: 0,
      reason: `Minimum order ₹${coupon.minOrderInr} required.`,
    };
  }
  const rawDiscount =
    coupon.discountType === 'percent'
      ? Math.round((cartSubtotalInr * coupon.discountValue) / 100)
      : coupon.discountValue;
  const capped = Math.min(rawDiscount, coupon.maxDiscountInr || rawDiscount, cartSubtotalInr);
  return { eligible: true, discountInr: capped };
}

export const INITIAL_RETURN_REQUESTS: ReturnRequest[] = [
  {
    id: 'RET-10048',
    orderId: 'ZV10048',
    customerName: 'Priya Das',
    customerPhone: '+91 98765 43210',
    productName: 'Banarasi Silk Saree',
    variantLabel: 'Free Size · Crimson',
    reason: 'Size / Drape Exchange',
    amountInr: 1999,
    status: 'Pending',
    requestedAt: '2026-12-03 14:14',
  },
  {
    id: 'RET-10047',
    orderId: 'ZV10047',
    customerName: 'Rohan Sen',
    customerPhone: '+91 87654 32109',
    productName: 'Tailored Linen Shirt',
    variantLabel: 'Size M · Ivory',
    reason: 'Size Exchange to L',
    amountInr: 1499,
    status: 'Approved',
    requestedAt: '2026-12-02 11:30',
  },
];

export const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: 'TKT-10048',
    customerName: 'Priya Das',
    customerPhone: '+91 98765 43210',
    customerEmail: 'priya.das@example.com',
    subject: 'Delivery ETA for Bridal Saree Order',
    priority: 'High',
    status: 'New',
    createdAt: '2026-12-04 12:14',
    messages: [
      {
        sender: 'Customer',
        text: 'Hi team, when will my bridal saree dispatch reach Kolkata?',
        time: '12:14 PM',
      },
      {
        sender: 'Admin',
        text: 'Our dispatch concierge has prioritized your Blue Dart air shipment.',
        time: '12:20 PM',
      },
    ],
  },
  {
    id: 'TKT-10047',
    customerName: 'Sneha Roy',
    customerPhone: '+91 76543 21098',
    customerEmail: 'sneha.roy@example.com',
    subject: 'Wholesale MOQ customization query',
    priority: 'Medium',
    status: 'In Progress',
    createdAt: '2026-12-03 17:05',
    messages: [
      {
        sender: 'Customer',
        text: 'Can we assort 10 silk kurtis across M, L and XL sizes?',
        time: '05:05 PM',
      },
    ],
  },
];

export const INITIAL_ACTIVITY_LOG: AdminActivityEntry[] = [
  {
    id: 'act-1',
    actor: 'Super Admin',
    action: 'Storefront Connected',
    details: 'Synced live retail, wholesale and category catalogue with www.zavra.in',
    category: 'Settings',
    ts: Date.now() - 1000 * 60 * 12,
    read: false,
  },
  {
    id: 'act-2',
    actor: 'Super Admin',
    action: 'Payment Gateways Verified',
    details: 'UPI (GPay, PhonePe, Paytm), Cards, PayPal & COD switches active',
    category: 'Settings',
    ts: Date.now() - 1000 * 60 * 48,
    read: true,
  },
];

export function deriveCustomersFromOrders(
  orders: OrderRecord[],
  blockedPhones: Record<string, boolean> = {},
): CustomerSummary[] {
  const byKey = new Map<string, CustomerSummary>();
  for (const ord of orders) {
    const cleanPhone = String(ord.phone || '').trim();
    const cleanEmail = String(ord.email || '').trim().toLowerCase();
    const key = cleanPhone || cleanEmail || String(ord.id);
    if (!key) continue;

    const existing = byKey.get(key);
    const amount = String(ord.status || '').toLowerCase() === 'cancelled' ? 0 : Number(ord.total || 0);
    const location = [ord.city, ord.state].filter(Boolean).join(', ') || 'India';
    const fullAddress =
      [ord.addr, ord.city, ord.state, ord.pin ? `- ${ord.pin}` : '']
        .filter(Boolean)
        .join(', ')
        .replace(', - ', ' - ') || location;
    const ts = Number(ord.ts || 0);

    if (existing) {
      existing.totalOrders += 1;
      existing.totalSpentInr += amount;
      if (ts > existing.lastOrderTs) {
        existing.lastOrderTs = ts;
        if (fullAddress) existing.address = fullAddress;
      }
      if ((!existing.email || existing.email === '—') && cleanEmail) existing.email = cleanEmail;
      if ((!existing.whatsapp || existing.whatsapp === '—') && cleanPhone) existing.whatsapp = cleanPhone;
    } else {
      byKey.set(key, {
        id: key,
        name: ord.name || 'ZAVRA Client',
        email: cleanEmail || '—',
        phone: cleanPhone || '—',
        whatsapp: cleanPhone || '—',
        location,
        address: fullAddress,
        totalOrders: 1,
        totalSpentInr: amount,
        lastOrderTs: ts,
        status: blockedPhones[key] ? 'Blocked' : 'Active',
      });
    }
  }
  return Array.from(byKey.values()).sort((a, b) => b.totalSpentInr - a.totalSpentInr);
}

export function filterReturns(
  returns: ReturnRequest[],
  statusFilter: string,
  query: string,
): ReturnRequest[] {
  const q = query.trim().toLowerCase();
  return returns.filter((r) => {
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
    if (!q) return true;
    const hay = `${r.id} ${r.orderId} ${r.customerName} ${r.productName} ${r.reason}`.toLowerCase();
    return hay.includes(q);
  });
}

export function filterSupportTickets(
  tickets: SupportTicket[],
  statusFilter: string,
  priorityFilter: string,
  query: string,
): SupportTicket[] {
  const q = query.trim().toLowerCase();
  return tickets.filter((t) => {
    if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
    if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
    if (!q) return true;
    const hay = `${t.id} ${t.customerName} ${t.subject} ${t.customerEmail}`.toLowerCase();
    return hay.includes(q);
  });
}

export function computeCouponStatusCounts(
  coupons: CouponCode[],
  todayIso = new Date().toISOString().slice(0, 10),
): {
  total: number;
  active: number;
  expired: number;
  paused: number;
  totalUsedCount: number;
} {
  let active = 0;
  let expired = 0;
  let paused = 0;
  let totalUsedCount = 0;

  for (const c of coupons) {
    totalUsedCount += Number(c.usedCount || 0);
    if (c.expiryDate && c.expiryDate < todayIso) {
      expired += 1;
    } else if (c.active) {
      active += 1;
    } else {
      paused += 1;
    }
  }

  return {
    total: coupons.length,
    active,
    expired,
    paused,
    totalUsedCount,
  };
}

export function buildCsvDownload(headers: string[], rows: (string | number)[][]): string {
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  return [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
}

export function mergeRealCouponUsage(coupons: CouponCode[], orders: OrderRecord[]): CouponCode[] {
  const counts = new Map<string, number>();
  for (const ord of orders) {
    if (String(ord.status || '').toLowerCase() === 'cancelled') continue;
    const code = String(ord.couponCode || '').trim().toUpperCase();
    if (!code) continue;
    counts.set(code, (counts.get(code) || 0) + 1);
  }
  return coupons.map((c) => ({
    ...c,
    usedCount: counts.get(String(c.code || '').trim().toUpperCase()) || 0,
  }));
}

export function computeLiveGstFromOrders(
  orders: OrderRecord[],
  settlements: GstSettlementRecord[],
  products: Product[],
) {
  const base = computeGstSummary(settlements, products);
  const validOrders = orders.filter((o) => String(o.status || '').toLowerCase() !== 'cancelled');
  if (validOrders.length === 0) {
    return base;
  }

  let grossInr = base.grossInr;
  let taxableInr = base.taxableInr;
  let cgstInr = base.cgstInr;
  let sgstInr = base.sgstInr;
  let igstInr = base.igstInr;
  let gatewayFeesInr = base.gatewayFeesInr;
  let netSettledInr = base.netSettledInr;
  let pendingSettlementInr = base.pendingSettlementInr;

  for (const ord of validOrders) {
    const total = Math.max(0, Number(ord.total || 0));
    const isIntl =
      ord.region === 'International' ||
      String(ord.pay || '').toLowerCase().includes('international');
    const rate = isIntl ? 0 : total > 2500 ? 0.12 : 0.05;
    const taxable = Math.round(total / (1 + rate));
    const gstAmt = Math.max(0, total - taxable);
    const fee = Math.round(total * 0.02);
    const net = Math.max(0, total - fee);
    const isWb = String(ord.state || '').toLowerCase().includes('west bengal');

    grossInr += total;
    taxableInr += taxable;
    gatewayFeesInr += fee;
    if (isWb && !isIntl) {
      const half = Math.floor(gstAmt / 2);
      cgstInr += half;
      sgstInr += gstAmt - half;
    } else if (!isIntl) {
      igstInr += gstAmt;
    }
    if (String(ord.status || '').toLowerCase() === 'delivered') {
      netSettledInr += net;
    } else {
      pendingSettlementInr += net;
    }
  }

  return {
    ...base,
    grossInr,
    taxableInr,
    cgstInr,
    sgstInr,
    igstInr,
    totalGstInr: cgstInr + sgstInr + igstInr,
    gatewayFeesInr,
    netSettledInr,
    pendingSettlementInr,
  };
}


