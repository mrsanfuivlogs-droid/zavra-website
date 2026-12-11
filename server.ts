import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import { INITIAL_PRODUCTS } from './src/data/zavraCatalog';
import type { Product } from './src/types/zavra';
import { DEFAULT_ADMIN_EMAILS } from './src/utils/adminSecurity';
import { buildMetaCatalogCsv, buildMetaCatalogXml } from './src/utils/metaTracking';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const FIREBASE_WEB_API_KEY =
  process.env.FIREBASE_WEB_API_KEY ||
  process.env.VITE_FIREBASE_API_KEY ||
  'AIzaSyDAJ_vKVVriilP29N__xKGQkrKxZqM7_AU';

const STANDARD_META_EVENTS = new Set([
  'PageView',
  'ViewContent',
  'Search',
  'AddToCart',
  'InitiateCheckout',
  'AddPaymentInfo',
  'Purchase',
]);

interface ServerCapiLogEntry {
  eventId: string;
  eventName: string;
  status: 'dispatched' | 'queued_no_token' | 'deduplicated' | 'failed';
  httpStatus?: number;
  valueInr: number;
  orderId?: string;
  ts: number;
  message?: string;
}

interface MetaServerState {
  pixelId: string;
  pixelEnabled: boolean;
  capiEnabled: boolean;
  domainVerification: string;
  testEventCode: string;
  serverToken: string;
  catalogLastSyncAt: number;
}

const metaState: MetaServerState = {
  pixelId: String(process.env.META_PIXEL_ID || '').trim(),
  pixelEnabled: Boolean(String(process.env.META_PIXEL_ID || '').trim()),
  capiEnabled: Boolean(String(process.env.META_CAPI_ACCESS_TOKEN || '').trim()),
  domainVerification: String(process.env.META_DOMAIN_VERIFICATION || '').trim(),
  testEventCode: String(process.env.META_TEST_EVENT_CODE || '').trim(),
  serverToken: String(process.env.META_CAPI_ACCESS_TOKEN || '').trim(),
  catalogLastSyncAt: Date.now(),
};

let serverCatalogProducts: Product[] = INITIAL_PRODUCTS.map((p) => ({ ...p }));
const recentEventIds = new Set<string>();
const capiEventLog: ServerCapiLogEntry[] = [];

function pushCapiLog(entry: ServerCapiLogEntry): void {
  capiEventLog.unshift(entry);
  if (capiEventLog.length > 50) {
    capiEventLog.length = 50;
  }
}

function sha256Normalized(value: string): string {
  return crypto.createHash('sha256').update(value.trim().toLowerCase()).digest('hex');
}

function buildTokenHint(token: string): string {
  if (!token) return '';
  if (token.length <= 6) return '••••••';
  return `••••••${token.slice(-4)}`;
}

function getRequestBaseUrl(req: Request): string {
  const configured = String(process.env.APP_URL || '').trim();
  if (configured && configured.startsWith('http') && !configured.includes('MY_APP_URL')) {
    return configured.replace(/\/+$/, '');
  }
  const protoHeader = String(req.headers['x-forwarded-proto'] || req.protocol || 'https');
  const proto = protoHeader.split(',')[0].trim() || 'https';
  const host = String(req.headers['x-forwarded-host'] || req.get('host') || 'www.zavra.in').split(',')[0].trim();
  return `${proto}://${host}`;
}

function escapeHtmlAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectDomainVerificationMeta(html: string): string {
  const safeCode = escapeHtmlAttr(metaState.domainVerification);
  if (html.includes('name="facebook-domain-verification"')) {
    return html.replace(
      /<meta\s+name="facebook-domain-verification"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="facebook-domain-verification" content="${safeCode}" />`,
    );
  }
  return html.replace(
    '</head>',
    `  <meta name="facebook-domain-verification" content="${safeCode}" />\n  </head>`,
  );
}

async function verifyOwnerToken(req: Request): Promise<{ ok: true; email: string } | { ok: false; code: number; error: string }> {
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) {
    return { ok: false, code: 401, error: 'Missing Bearer authentication token.' };
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    return { ok: false, code: 401, error: 'Empty authentication token.' };
  }

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!resp.ok) {
      return { ok: false, code: 401, error: 'Invalid or expired Firebase session token.' };
    }
    const payload = (await resp.json()) as { users?: Array<{ email?: string }> };
    const email = String(payload.users?.[0]?.email || '').trim().toLowerCase();
    const extraOwner = String(process.env.ADMIN_OWNER_EMAIL || '').trim().toLowerCase();
    const allowList = new Set([...DEFAULT_ADMIN_EMAILS.map((e) => e.toLowerCase()), ...(extraOwner ? [extraOwner] : [])]);
    if (!email || !allowList.has(email)) {
      return { ok: false, code: 403, error: 'Authenticated account is not authorized as ZAVRA Admin.' };
    }
    return { ok: true, email };
  } catch {
    return { ok: false, code: 500, error: 'Unable to verify owner credentials.' };
  }
}

async function dispatchToMetaGraph(
  pixelId: string,
  accessToken: string,
  payload: Record<string, unknown>,
): Promise<{ ok: boolean; status: number; message?: string }> {
  try {
    const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      return { ok: false, status: response.status, message: text.slice(0, 180) };
    }
    return { ok: true, status: response.status };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      message: err instanceof Error ? err.message : 'Network error',
    };
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'zavra-storefront' });
  });

  app.get('/api/meta/public-config', (_req: Request, res: Response) => {
    res.json({
      pixelId: metaState.pixelId,
      pixelEnabled: metaState.pixelEnabled,
      capiEnabled: metaState.capiEnabled,
      domainVerification: metaState.domainVerification,
      tokenConfigured: Boolean(metaState.serverToken),
      catalogSkuCount: serverCatalogProducts.filter(
        (p) => String(p.status || 'Active').toLowerCase() !== 'hidden' && String(p.status || 'Active').toLowerCase() !== 'inactive',
      ).length,
      catalogLastSyncAt: metaState.catalogLastSyncAt,
      capiStats: {
        dispatchedCount: capiEventLog.filter((e) => e.status === 'dispatched').length,
        totalLogged: capiEventLog.length,
      },
    });
  });

  app.get('/api/meta/catalog.xml', (req: Request, res: Response) => {
    const baseUrl = getRequestBaseUrl(req);
    const xml = buildMetaCatalogXml(serverCatalogProducts, baseUrl);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(xml);
  });

  app.get('/api/meta/catalog.csv', (req: Request, res: Response) => {
    const baseUrl = getRequestBaseUrl(req);
    const csv = buildMetaCatalogCsv(serverCatalogProducts, baseUrl);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'inline; filename="zavra-meta-catalog.csv"');
    res.setHeader('Cache-Control', 'no-store');
    res.send(csv);
  });

  app.post('/api/meta/catalog', async (req: Request, res: Response) => {
    const auth = await verifyOwnerToken(req);
    if (!auth.ok) {
      res.status(auth.code).json({ error: auth.error });
      return;
    }
    const products = (req.body as { products?: unknown })?.products;
    if (!Array.isArray(products)) {
      res.status(400).json({ error: 'products array is required.' });
      return;
    }
    serverCatalogProducts = products
      .filter((p): p is Product => Boolean(p && typeof p === 'object' && 'id' in p && 'n' in p))
      .map((p) => ({ ...p }));
    metaState.catalogLastSyncAt = Date.now();
    res.json({
      ok: true,
      count: serverCatalogProducts.length,
      lastSyncAt: metaState.catalogLastSyncAt,
    });
  });

  app.get('/api/meta/capi/config', async (req: Request, res: Response) => {
    const auth = await verifyOwnerToken(req);
    if (!auth.ok) {
      res.status(auth.code).json({ error: auth.error });
      return;
    }
    res.json({
      pixelId: metaState.pixelId,
      pixelEnabled: metaState.pixelEnabled,
      capiEnabled: metaState.capiEnabled,
      domainVerification: metaState.domainVerification,
      testEventCode: metaState.testEventCode,
      tokenConfigured: Boolean(metaState.serverToken),
      tokenHint: buildTokenHint(metaState.serverToken),
      eventLog: capiEventLog,
    });
  });

  app.post('/api/meta/capi/config', async (req: Request, res: Response) => {
    const auth = await verifyOwnerToken(req);
    if (!auth.ok) {
      res.status(auth.code).json({ error: auth.error });
      return;
    }
    const body = (req.body || {}) as {
      pixelId?: string;
      pixelEnabled?: boolean;
      capiEnabled?: boolean;
      domainVerification?: string;
      testEventCode?: string;
      accessToken?: string;
      clearToken?: boolean;
    };

    if (typeof body.pixelId === 'string') {
      metaState.pixelId = body.pixelId.trim();
    }
    if (typeof body.pixelEnabled === 'boolean') {
      metaState.pixelEnabled = body.pixelEnabled;
    }
    if (typeof body.capiEnabled === 'boolean') {
      metaState.capiEnabled = body.capiEnabled;
    }
    if (typeof body.domainVerification === 'string') {
      metaState.domainVerification = body.domainVerification.trim();
    }
    if (typeof body.testEventCode === 'string') {
      metaState.testEventCode = body.testEventCode.trim();
    }
    if (body.clearToken === true) {
      metaState.serverToken = '';
    } else if (typeof body.accessToken === 'string' && body.accessToken.trim()) {
      metaState.serverToken = body.accessToken.trim();
    }

    res.json({
      ok: true,
      pixelId: metaState.pixelId,
      pixelEnabled: metaState.pixelEnabled,
      capiEnabled: metaState.capiEnabled,
      domainVerification: metaState.domainVerification,
      testEventCode: metaState.testEventCode,
      tokenConfigured: Boolean(metaState.serverToken),
      tokenHint: buildTokenHint(metaState.serverToken),
    });
  });

  app.post('/api/meta/capi/test', async (req: Request, res: Response) => {
    const auth = await verifyOwnerToken(req);
    if (!auth.ok) {
      res.status(auth.code).json({ error: auth.error });
      return;
    }
    const body = (req.body || {}) as { pixelId?: string; testEventCode?: string };
    const pixelId = String(body.pixelId || metaState.pixelId || '').trim();
    const testCode = String(body.testEventCode || metaState.testEventCode || '').trim();

    if (!pixelId) {
      res.status(400).json({ error: 'Configure Meta Pixel ID before sending a test event.' });
      return;
    }
    if (!metaState.serverToken) {
      res.status(400).json({ error: 'Conversions API Access Token is not configured on the server.' });
      return;
    }

    const eventId = `test_${Date.now()}`;
    const graphPayload: Record<string, unknown> = {
      data: [
        {
          event_name: 'PageView',
          event_time: Math.floor(Date.now() / 1000),
          event_id: eventId,
          action_source: 'website',
          event_source_url: `${getRequestBaseUrl(req)}/`,
          user_data: {
            client_ip_address: req.ip,
            client_user_agent: req.get('user-agent') || 'ZAVRA-Server',
          },
        },
      ],
      ...(testCode ? { test_event_code: testCode } : {}),
    };

    const result = await dispatchToMetaGraph(pixelId, metaState.serverToken, graphPayload);
    pushCapiLog({
      eventId,
      eventName: 'PageView (Test)',
      status: result.ok ? 'dispatched' : 'failed',
      httpStatus: result.status,
      valueInr: 0,
      ts: Date.now(),
      message: result.message,
    });
    if (!result.ok) {
      res.status(502).json({ ok: false, eventId, status: result.status, error: result.message || 'Meta Graph API rejected test event.' });
      return;
    }
    res.json({ ok: true, eventId, status: result.status });
  });

  app.post('/api/meta/capi/event', async (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      eventName?: string;
      eventId?: string;
      pixelId?: string;
      consentGranted?: boolean;
      eventSourceUrl?: string;
      valueInr?: number;
      contentIds?: string[];
      contentType?: string;
      contentName?: string;
      numItems?: number;
      searchString?: string;
      orderId?: string;
      testEventCode?: string;
      userData?: {
        email?: string;
        phone?: string;
        firstName?: string;
        city?: string;
        state?: string;
        zip?: string;
        country?: string;
      };
    };

    if (body.consentGranted !== true) {
      res.status(200).json({ ok: true, status: 'skipped_no_consent' });
      return;
    }

    const eventName = String(body.eventName || '').trim();
    if (!STANDARD_META_EVENTS.has(eventName)) {
      res.status(400).json({ error: 'Unsupported Meta standard event name.' });
      return;
    }

    const eventId = String(body.eventId || `srv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`).trim();
    if (recentEventIds.has(eventId)) {
      pushCapiLog({
        eventId,
        eventName,
        status: 'deduplicated',
        valueInr: Number(body.valueInr || 0),
        orderId: body.orderId,
        ts: Date.now(),
      });
      res.json({ ok: true, eventId, status: 'deduplicated' });
      return;
    }
    if (recentEventIds.size >= 500) {
      const oldest = recentEventIds.values().next().value;
      if (oldest) recentEventIds.delete(oldest);
    }
    recentEventIds.add(eventId);

    const activePixelId = String(metaState.pixelId || body.pixelId || '').trim();
    const valueInr = Math.max(0, Number(body.valueInr || 0));

    if (!metaState.capiEnabled || !activePixelId || !metaState.serverToken) {
      pushCapiLog({
        eventId,
        eventName,
        status: 'queued_no_token',
        valueInr,
        orderId: body.orderId,
        ts: Date.now(),
        message: !metaState.serverToken
          ? 'Server CAPI token not configured'
          : !activePixelId
            ? 'Pixel ID not configured'
            : 'CAPI toggle disabled',
      });
      res.json({ ok: true, eventId, status: 'queued_no_token' });
      return;
    }

    const u = body.userData || {};
    const hashedUserData: Record<string, unknown> = {
      client_ip_address: req.ip,
      client_user_agent: req.get('user-agent') || undefined,
    };
    if (u.email) hashedUserData.em = [sha256Normalized(u.email)];
    if (u.phone) {
      const digits = u.phone.replace(/\D/g, '');
      if (digits) hashedUserData.ph = [sha256Normalized(digits)];
    }
    if (u.firstName) hashedUserData.fn = [sha256Normalized(u.firstName)];
    if (u.city) hashedUserData.ct = [sha256Normalized(u.city.replace(/\s+/g, ''))];
    if (u.state) hashedUserData.st = [sha256Normalized(u.state.replace(/\s+/g, ''))];
    if (u.zip) hashedUserData.zp = [sha256Normalized(u.zip)];
    if (u.country) hashedUserData.country = [sha256Normalized(u.country)];

    const customData: Record<string, unknown> = {
      currency: 'INR',
    };
    if (valueInr > 0 || eventName === 'Purchase' || eventName === 'InitiateCheckout') {
      customData.value = Number(valueInr.toFixed(2));
    }
    if (Array.isArray(body.contentIds) && body.contentIds.length > 0) {
      customData.content_ids = body.contentIds;
      customData.content_type = body.contentType || 'product';
    }
    if (body.contentName) customData.content_name = body.contentName;
    if (typeof body.numItems === 'number') customData.num_items = body.numItems;
    if (body.searchString) customData.search_string = body.searchString;
    if (body.orderId) customData.order_id = body.orderId;

    const testCode = String(body.testEventCode || metaState.testEventCode || '').trim();
    const graphPayload: Record<string, unknown> = {
      data: [
        {
          event_name: eventName,
          event_time: Math.floor(Date.now() / 1000),
          event_id: eventId,
          action_source: 'website',
          event_source_url: body.eventSourceUrl || `${getRequestBaseUrl(req)}/`,
          user_data: hashedUserData,
          custom_data: customData,
        },
      ],
      ...(testCode ? { test_event_code: testCode } : {}),
    };

    const result = await dispatchToMetaGraph(activePixelId, metaState.serverToken, graphPayload);
    pushCapiLog({
      eventId,
      eventName,
      status: result.ok ? 'dispatched' : 'failed',
      httpStatus: result.status,
      valueInr,
      orderId: body.orderId,
      ts: Date.now(),
      message: result.message,
    });

    res.json({
      ok: result.ok,
      eventId,
      status: result.ok ? 'dispatched' : 'failed',
      httpStatus: result.status,
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));

    app.get(['/admin', '/admin/', '/admin.html'], (_req: Request, res: Response) => {
      const adminHtmlPath = path.join(distDir, 'admin.html');
      if (!fs.existsSync(adminHtmlPath)) {
        res.status(404).send('Admin build not found.');
        return;
      }
      const html = fs.readFileSync(adminHtmlPath, 'utf-8');
      res.status(200).setHeader('Content-Type', 'text/html').send(html);
    });

    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexPath)) {
        res.status(404).send('Storefront build not found.');
        return;
      }
      const rawHtml = fs.readFileSync(indexPath, 'utf-8');
      res.status(200).setHeader('Content-Type', 'text/html').send(injectDomainVerificationMeta(rawHtml));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.get(['/admin', '/admin/', '/admin.html'], async (req: Request, res: Response) => {
      try {
        const template = fs.readFileSync(path.resolve(__dirname, 'admin.html'), 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).setHeader('Content-Type', 'text/html').end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        res.status(500).end((err as Error).message);
      }
    });

    app.use('*', async (req: Request, res: Response) => {
      try {
        const template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const injected = injectDomainVerificationMeta(template);
        const html = await vite.transformIndexHtml(req.originalUrl, injected);
        res.status(200).setHeader('Content-Type', 'text/html').end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        res.status(500).end((err as Error).message);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ZAVRA server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
