import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_AD_CAMPAIGNS,
  INITIAL_COUPONS,
  INITIAL_DELIVERY_PARTNERS,
  INITIAL_GST_SETTLEMENTS,
  INITIAL_PAYMENT_GATEWAYS,
  buildCsvDownload,
  buildLiveOrdersReportSeries,
  buildSalesReportSeries,
  computeAdMetrics,
  computeCouponDiscount,
  computeGstSummary,
  computeLiveGstFromOrders,
  mergeRealCouponUsage,
  mergeRequiredLogisticsDefaults,
} from './adminAnalytics';
import { INITIAL_PRODUCTS } from '../data/zavraCatalog';

test('buildSalesReportSeries computes timeframe totals and folds live orders', () => {
  const base7d = buildSalesReportSeries('7d', 'all', []);
  assert.equal(base7d.points.length, 7);
  assert.ok(base7d.totalGrossInr > 0);
  assert.ok(base7d.avgOrderValueInr > 0);

  const withOrder = buildSalesReportSeries('7d', 'all', [
    {
      id: 'ORD-101',
      uid: 'u1',
      name: 'Riya',
      phone: '9876543210',
      email: 'riya@example.com',
      addr: 'Park St',
      city: 'Kolkata',
      state: 'WB',
      pin: '700016',
      pay: 'Razorpay',
      status: 'Confirmed',
      total: 10000,
      ship: 0,
      ts: Date.now(),
      items: [],
    },
  ]);

  assert.equal(withOrder.totalGrossInr, base7d.totalGrossInr + 10000);
  assert.equal(withOrder.totalOrders, base7d.totalOrders + 1);

  const intlOnly = buildSalesReportSeries('30d', 'international', []);
  assert.equal(intlOnly.points.length, 4);
  assert.ok(intlOnly.totalGrossInr < buildSalesReportSeries('30d', 'all', []).totalGrossInr);
});

test('computeGstSummary aggregates CGST/SGST/IGST, settled vs pending, and HSN inventory', () => {
  const gst = computeGstSummary(INITIAL_GST_SETTLEMENTS, INITIAL_PRODUCTS);
  assert.equal(gst.cgstInr, 5916);
  assert.equal(gst.sgstInr, 5917);
  assert.equal(gst.igstInr, 17593);
  assert.equal(gst.totalGstInr, 5916 + 5917 + 17593);
  assert.ok(gst.netSettledInr > 0);
  assert.ok(gst.pendingSettlementInr > 0);
  assert.ok(gst.hsnBreakdown.length >= 3);
});

test('computeAdMetrics computes blended ROAS and CTR accurately', () => {
  const metrics = computeAdMetrics(INITIAL_AD_CAMPAIGNS);
  assert.equal(metrics.totalSpendInr, 145000);
  assert.equal(metrics.totalRevenueInr, 1225600);
  assert.equal(metrics.blendedRoas, 8.45);
  assert.ok(metrics.ctrPercent > 2 && metrics.ctrPercent < 5);
});

test('computeCouponDiscount respects minOrder, maxDiscount cap, and fixed-price lock', () => {
  const pctCoupon = INITIAL_COUPONS[0]; // ZAVRA10: 10%, min 2499, max 1500
  const lowOrder = computeCouponDiscount(pctCoupon, 1500);
  assert.equal(lowOrder.eligible, false);

  const fixedLocked = computeCouponDiscount(pctCoupon, 5000, { hasOnlyFixedPrice: true });
  assert.equal(fixedLocked.eligible, false);

  const valid = computeCouponDiscount(pctCoupon, 20000);
  assert.equal(valid.eligible, true);
  assert.equal(valid.discountInr, 1500); // capped at maxDiscountInr
});

test('buildCsvDownload escapes commas and quotes cleanly', () => {
  const csv = buildCsvDownload(
    ['SKU', 'Name', 'Price'],
    [
      ['ZV-1', 'Silk Saree, Gold', 2999],
      ['ZV-2', 'Cotton "Jaipur" Kurti', 1499],
    ],
  );
  assert.equal(
    csv,
    'SKU,Name,Price\nZV-1,"Silk Saree, Gold",2999\nZV-2,"Cotton ""Jaipur"" Kurti",1499',
  );
});

test('buildLiveOrdersReportSeries shows strictly ₹0 and 0 orders when no real orders exist', () => {
  const empty7d = buildLiveOrdersReportSeries('7d', 'all', []);
  assert.equal(empty7d.totalGrossInr, 0);
  assert.equal(empty7d.totalNetInr, 0);
  assert.equal(empty7d.totalOrders, 0);
  assert.equal(empty7d.avgOrderValueInr, 0);

  const now = Date.now();
  const realOrders = [
    {
      id: 'ZV-REAL-1',
      uid: 'u1',
      name: 'Riya',
      phone: '9876543210',
      email: 'riya@example.com',
      addr: 'Park St',
      city: 'Kolkata',
      state: 'WB',
      pin: '700016',
      pay: 'national',
      status: 'Pending',
      total: 2500,
      ship: 45,
      ts: now - 1000 * 60 * 10,
      region: 'India' as const,
      items: [],
    },
    {
      id: 'ZV-REAL-2',
      uid: 'u2',
      name: 'Sam',
      phone: '+447700900077',
      email: 'sam@example.com',
      addr: 'Baker St',
      city: 'London',
      state: 'UK',
      pin: 'NW1',
      pay: 'international',
      status: 'Cancelled',
      total: 9000,
      ship: 950,
      ts: now - 1000 * 60 * 5,
      region: 'International' as const,
      items: [],
    },
  ];

  const report = buildLiveOrdersReportSeries('7d', 'all', realOrders, now);
  assert.equal(report.totalOrders, 1);
  assert.equal(report.totalGrossInr, 2500);
  assert.equal(report.avgOrderValueInr, 2500);
});

test('mergeRequiredLogisticsDefaults merges Post Office / Dak and National & International payment partners sorted cheapest first', () => {
  const { deliveryPartners, paymentGateways } = mergeRequiredLogisticsDefaults(
    INITIAL_DELIVERY_PARTNERS.filter((p) => p.id !== 'dp-postoffice-in'),
    INITIAL_PAYMENT_GATEWAYS.filter((g) => g.id !== 'pg-national-partner'),
  );

  assert.equal(deliveryPartners[0].id, 'dp-postoffice-in');
  assert.equal(deliveryPartners[0].baseRateInr, 45);
  assert.ok(deliveryPartners.some((p) => p.id === 'dp-postoffice-intl' && p.baseRateInr === 950));
  assert.ok(paymentGateways.some((g) => g.id === 'pg-national-partner'));
  assert.ok(paymentGateways.some((g) => g.id === 'pg-international-partner'));
});

test('mergeRealCouponUsage and computeLiveGstFromOrders yield strictly zero when no real orders exist', () => {
  const emptyGst = computeLiveGstFromOrders([], [], INITIAL_PRODUCTS);
  assert.equal(emptyGst.grossInr, 0);
  assert.equal(emptyGst.totalGstInr, 0);
  assert.equal(emptyGst.netSettledInr, 0);

  const realCoupons = mergeRealCouponUsage(INITIAL_COUPONS, [
    {
      id: 'ZV-1',
      uid: 'u1',
      name: 'Riya',
      phone: '999',
      email: 'r@example.com',
      addr: 'Park St',
      city: 'Kolkata',
      state: 'West Bengal',
      pin: '700016',
      pay: 'national',
      status: 'Delivered',
      couponCode: 'ZAVRA10',
      total: 3150,
      ship: 0,
      ts: Date.now(),
      region: 'India',
      items: [],
    },
  ]);
  const zavra10 = realCoupons.find((c) => c.code === 'ZAVRA10');
  const bridal500 = realCoupons.find((c) => c.code === 'BRIDAL500');
  assert.equal(zavra10?.usedCount, 1);
  assert.equal(bridal500?.usedCount, 0);
});


