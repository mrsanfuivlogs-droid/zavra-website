import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateUtmAttribution,
  buildMetaCatalogCsv,
  buildMetaCatalogItems,
  buildMetaCatalogXml,
  captureUtmFromUrl,
  parseProductDeepLinkFromSearch,
} from './metaTracking';
import type { OrderRecord, Product } from '../types/zavra';

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'maroon-gown',
    c: 'women',
    s: 'Gowns',
    n: 'Maroon Zari & Lace Gown',
    m: 4999,
    p: 2999,
    st: 12,
    sz: ['M', 'L'],
    cl: ['Maroon'],
    sku: 'ZV-GWN-01',
    imgs: ['/assets/zavra/look_8_gowns.jpg'],
    desc: 'Hand-embellished evening gown & silk blend.',
    status: 'Active',
  },
  {
    id: 'sold-out-kurti',
    c: 'women',
    s: 'Kurtis',
    n: 'Chanderi "Royal" Kurti',
    m: 2200,
    p: 1499,
    st: 0,
    sz: ['S'],
    cl: ['Ivory'],
    sku: 'ZV-KRT-02',
    imgs: ['https://cdn.zavra.in/kurti.jpg'],
    status: 'Active',
  },
  {
    id: 'hidden-piece',
    c: 'women',
    s: 'Kurtis',
    n: 'Internal Draft Piece',
    m: 1000,
    p: 800,
    st: 5,
    sz: ['M'],
    cl: ['Black'],
    sku: 'ZV-HID-03',
    status: 'Hidden',
  },
];

test('captureUtmFromUrl parses UTM parameters and fbclid cleanly', () => {
  assert.equal(captureUtmFromUrl('?page=home'), null);

  const utm = captureUtmFromUrl(
    '?product=maroon-gown&utm_source=meta&utm_medium=cpc&utm_campaign=bridal_2026&utm_content=reel_1&fbclid=IwAR123',
    '/#p-maroon-gown',
  );
  assert.ok(utm);
  assert.equal(utm.utm_source, 'meta');
  assert.equal(utm.utm_medium, 'cpc');
  assert.equal(utm.utm_campaign, 'bridal_2026');
  assert.equal(utm.utm_content, 'reel_1');
  assert.equal(utm.fbclid, 'IwAR123');
  assert.equal(utm.landingPath, '/#p-maroon-gown');
});

test('parseProductDeepLinkFromSearch extracts ?product= deep links for Meta ad URLs', () => {
  assert.equal(parseProductDeepLinkFromSearch('?product=maroon-gown&utm_source=meta'), 'maroon-gown');
  assert.equal(parseProductDeepLinkFromSearch('?utm_source=meta'), null);
});

test('buildMetaCatalogItems filters hidden items and formats INR price and stock status', () => {
  const items = buildMetaCatalogItems(SAMPLE_PRODUCTS, 'https://www.zavra.in');
  assert.equal(items.length, 2);
  assert.equal(items[0].id, 'maroon-gown');
  assert.equal(items[0].price, '2999.00 INR');
  assert.equal(items[0].availability, 'in stock');
  assert.equal(items[0].image_link, 'https://www.zavra.in/assets/zavra/look_8_gowns.jpg');
  assert.equal(
    items[0].link,
    'https://www.zavra.in/?product=maroon-gown#p-maroon-gown',
  );
  assert.equal(items[1].availability, 'out of stock');
  assert.equal(items[1].image_link, 'https://cdn.zavra.in/kurti.jpg');
});

test('buildMetaCatalogXml and buildMetaCatalogCsv escape XML entities and CSV quotes cleanly', () => {
  const xml = buildMetaCatalogXml(SAMPLE_PRODUCTS, 'https://www.zavra.in');
  assert.ok(xml.includes('<g:id>maroon-gown</g:id>'));
  assert.ok(xml.includes('<g:title>Maroon Zari &amp; Lace Gown</g:title>'));
  assert.ok(xml.includes('<g:price>2999.00 INR</g:price>'));
  assert.ok(!xml.includes('hidden-piece'));

  const csv = buildMetaCatalogCsv(SAMPLE_PRODUCTS, 'https://www.zavra.in');
  assert.ok(csv.startsWith('id,title,description,availability,condition,price,link,image_link,brand'));
  assert.ok(csv.includes('"Chanderi ""Royal"" Kurti"'));
});

test('aggregateUtmAttribution totals live non-cancelled orders by campaign', () => {
  const orders: OrderRecord[] = [
    {
      id: 'ORD-1',
      uid: 'u1',
      name: 'Riya',
      phone: '999',
      email: 'r@example.com',
      addr: 'Park St',
      city: 'Kolkata',
      state: 'WB',
      pin: '700016',
      pay: 'national',
      status: 'Confirmed',
      total: 3500,
      ship: 0,
      ts: Date.now(),
      utmAttribution: { utm_source: 'meta', utm_medium: 'cpc', utm_campaign: 'bridal_2026' },
      items: [],
    },
    {
      id: 'ORD-2',
      uid: 'u2',
      name: 'Sam',
      phone: '888',
      email: 's@example.com',
      addr: 'Salt Lake',
      city: 'Kolkata',
      state: 'WB',
      pin: '700091',
      pay: 'national',
      status: 'Cancelled',
      total: 5000,
      ship: 0,
      ts: Date.now(),
      utmAttribution: { utm_source: 'meta', utm_medium: 'cpc', utm_campaign: 'bridal_2026' },
      items: [],
    },
  ];
  const summary = aggregateUtmAttribution(orders);
  assert.equal(summary.length, 1);
  assert.equal(summary[0].campaign, 'bridal_2026');
  assert.equal(summary[0].orders, 1);
  assert.equal(summary[0].revenueInr, 3500);
});
