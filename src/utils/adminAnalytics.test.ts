import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_AD_CAMPAIGNS,
  INITIAL_COUPONS,
  INITIAL_GST_SETTLEMENTS,
  buildCsvDownload,
  buildSalesReportSeries,
  computeAdMetrics,
  computeCouponDiscount,
  computeGstSummary,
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
