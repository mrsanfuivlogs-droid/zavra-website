import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  Globe,
  KeyRound,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { CurrencyCode, OrderRecord, Product, SiteConfig } from '../../types/zavra';
import { formatPrice } from '../../utils/zavraLogic';
import {
  aggregateUtmAttribution,
  buildMetaCatalogCsv,
  buildMetaCatalogItems,
  buildMetaCatalogXml,
  META_ANALYTICS_EVENT,
  readMetaAnalyticsCounters,
  resetMetaAnalyticsCounters,
  type MetaAnalyticsState,
} from '../../utils/metaTracking';
import { AdminKpiStrip } from './AdminKpiStrip';

interface ServerCapiStatusLog {
  eventId: string;
  eventName: string;
  status: 'dispatched' | 'queued_no_token' | 'deduplicated' | 'failed';
  httpStatus?: number;
  valueInr: number;
  orderId?: string;
  ts: number;
  message?: string;
}

interface MarketingIntegrationsViewProps {
  user: User | null;
  products: Product[];
  orders: OrderRecord[];
  siteConfig: SiteConfig;
  currency: CurrencyCode;
  onSaveMetaSiteConfig: (next: Partial<SiteConfig>) => Promise<void>;
  onSyncServerCatalog: () => Promise<{ ok: boolean; count?: number; lastSyncAt?: number }>;
  onToast: (msg: string) => void;
}

export const MarketingIntegrationsView: React.FC<MarketingIntegrationsViewProps> = ({
  user,
  products,
  orders,
  siteConfig,
  currency,
  onSaveMetaSiteConfig,
  onSyncServerCatalog,
  onToast,
}) => {
  const [pixelId, setPixelId] = useState(siteConfig.metaPixelId || '');
  const [pixelEnabled, setPixelEnabled] = useState(Boolean(siteConfig.metaPixelEnabled));
  const [capiEnabled, setCapiEnabled] = useState(Boolean(siteConfig.metaCapiEnabled));
  const [domainVerification, setDomainVerification] = useState(
    siteConfig.metaDomainVerification || '',
  );
  const [testEventCode, setTestEventCode] = useState(siteConfig.metaTestEventCode || '');
  const [capiTokenInput, setCapiTokenInput] = useState('');
  const [tokenConfigured, setTokenConfigured] = useState(false);
  const [tokenHint, setTokenHint] = useState('');
  const [serverLogs, setServerLogs] = useState<ServerCapiStatusLog[]>([]);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [syncingCatalog, setSyncingCatalog] = useState(false);
  const [testingCapi, setTestingCapi] = useState(false);
  const [analytics, setAnalytics] = useState<MetaAnalyticsState>(() =>
    readMetaAnalyticsCounters(),
  );

  useEffect(() => {
    setPixelId(siteConfig.metaPixelId || '');
    setPixelEnabled(Boolean(siteConfig.metaPixelEnabled));
    setCapiEnabled(Boolean(siteConfig.metaCapiEnabled));
    setDomainVerification(siteConfig.metaDomainVerification || '');
    setTestEventCode(siteConfig.metaTestEventCode || '');
  }, [
    siteConfig.metaPixelId,
    siteConfig.metaPixelEnabled,
    siteConfig.metaCapiEnabled,
    siteConfig.metaDomainVerification,
    siteConfig.metaTestEventCode,
  ]);

  useEffect(() => {
    const refreshCounters = () => setAnalytics(readMetaAnalyticsCounters());
    window.addEventListener(META_ANALYTICS_EVENT, refreshCounters);
    window.addEventListener('storage', refreshCounters);
    return () => {
      window.removeEventListener(META_ANALYTICS_EVENT, refreshCounters);
      window.removeEventListener('storage', refreshCounters);
    };
  }, []);

  const loadServerMetaConfig = async () => {
    try {
      const pubRes = await fetch('/api/meta/public-config');
      if (pubRes.ok) {
        const pub = (await pubRes.json()) as {
          catalogLastSyncAt?: number;
          tokenConfigured?: boolean;
        };
        if (pub.catalogLastSyncAt) setLastSyncAt(pub.catalogLastSyncAt);
        if (typeof pub.tokenConfigured === 'boolean') setTokenConfigured(pub.tokenConfigured);
      }

      if (!user) return;
      const idToken = await user.getIdToken();
      const res = await fetch('/api/meta/capi/config', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        pixelId?: string;
        pixelEnabled?: boolean;
        capiEnabled?: boolean;
        domainVerification?: string;
        testEventCode?: string;
        tokenConfigured?: boolean;
        tokenHint?: string;
        eventLog?: ServerCapiStatusLog[];
      };
      setTokenConfigured(Boolean(data.tokenConfigured));
      setTokenHint(data.tokenHint || '');
      if (Array.isArray(data.eventLog)) setServerLogs(data.eventLog);
      if (data.pixelId && !pixelId) setPixelId(data.pixelId);
      if (data.domainVerification && !domainVerification) {
        setDomainVerification(data.domainVerification);
      }
      if (data.testEventCode && !testEventCode) setTestEventCode(data.testEventCode);
    } catch {
      // Ignore offline/network probe errors
    }
  };

  useEffect(() => {
    void loadServerMetaConfig();
  }, [user]);

  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://www.zavra.in';
  const xmlFeedUrl = `${origin}/api/meta/catalog.xml`;
  const csvFeedUrl = `${origin}/api/meta/catalog.csv`;

  const feedItems = useMemo(() => buildMetaCatalogItems(products, origin), [products, origin]);
  const utmAttributionRows = useMemo(() => aggregateUtmAttribution(orders), [orders]);

  const handleSaveMetaIntegration = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanPixel = pixelId.trim();
      const cleanDomain = domainVerification.trim();
      const cleanTest = testEventCode.trim();

      await onSaveMetaSiteConfig({
        metaPixelId: cleanPixel,
        metaPixelEnabled: pixelEnabled,
        metaCapiEnabled: capiEnabled,
        metaDomainVerification: cleanDomain,
        metaTestEventCode: cleanTest,
      });

      if (user) {
        const idToken = await user.getIdToken();
        const res = await fetch('/api/meta/capi/config', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            pixelId: cleanPixel,
            pixelEnabled,
            capiEnabled,
            domainVerification: cleanDomain,
            testEventCode: cleanTest,
            ...(capiTokenInput.trim() ? { accessToken: capiTokenInput.trim() } : {}),
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            tokenConfigured?: boolean;
            tokenHint?: string;
          };
          setTokenConfigured(Boolean(data.tokenConfigured));
          setTokenHint(data.tokenHint || '');
          setCapiTokenInput('');
        }
      }

      onToast('Saved Meta Pixel, CAPI & Domain settings');
    } catch {
      onToast('Saved settings locally; verify network to sync server CAPI');
    } finally {
      setSaving(false);
    }
  };

  const handleClearServerToken = async () => {
    if (!user) return;
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/meta/capi/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ clearToken: true }),
      });
      if (res.ok) {
        setTokenConfigured(false);
        setTokenHint('');
        onToast('Cleared server-side CAPI Access Token');
      }
    } catch {
      onToast('Could not clear server token');
    }
  };

  const handleTestCapiEvent = async () => {
    if (!user) {
      onToast('Sign in as ZAVRA Owner to send test CAPI events');
      return;
    }
    setTestingCapi(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/meta/capi/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          pixelId: pixelId.trim(),
          testEventCode: testEventCode.trim(),
        }),
      });
      const payload = (await res.json()) as { ok?: boolean; error?: string; eventId?: string };
      if (res.ok && payload.ok) {
        onToast(`Test PageView dispatched to Meta CAPI (${payload.eventId})`);
      } else {
        onToast(payload.error || 'CAPI test rejected — check Pixel ID & Access Token');
      }
      await loadServerMetaConfig();
    } catch {
      onToast('Network error sending test CAPI event');
    } finally {
      setTestingCapi(false);
    }
  };

  const handleSyncCatalogNow = async () => {
    setSyncingCatalog(true);
    try {
      const res = await onSyncServerCatalog();
      if (res.ok) {
        setLastSyncAt(res.lastSyncAt || Date.now());
        onToast(`Synced ${res.count ?? feedItems.length} live SKUs to Meta Feed`);
      } else {
        onToast('Sign in as Owner to push live catalog sync');
      }
    } finally {
      setSyncingCatalog(false);
    }
  };

  const handleDownloadXml = () => {
    const xml = buildMetaCatalogXml(products, origin);
    const blob = new Blob([xml], { type: 'application/xml;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zavra-meta-catalog.xml';
    a.click();
    URL.revokeObjectURL(url);
    onToast(`Downloaded XML catalog (${feedItems.length} SKUs)`);
  };

  const handleDownloadCsv = () => {
    const csv = buildMetaCatalogCsv(products, origin);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zavra-meta-catalog.csv';
    a.click();
    URL.revokeObjectURL(url);
    onToast(`Downloaded CSV catalog (${feedItems.length} SKUs)`);
  };

  const pixelConnected = Boolean(pixelEnabled && /^\d{6,24}$/.test(pixelId.trim()));
  const capiConnected = Boolean(capiEnabled && tokenConfigured && pixelId.trim());

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1F1638]">Marketing &amp; Integrations</h1>
          <p className="text-xs text-[#6B5F86]">
            Meta Pixel, Conversions API (CAPI), live Commerce Catalog feed, Domain Verification &amp; UTM Attribution
          </p>
        </div>

        <button
          type="submit"
          form="zavra-meta-integrations-form"
          disabled={saving}
          className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Meta Settings'}</span>
        </button>
      </div>

      {/* Live Tracking & Analytics (Strictly starts at 0 until real events occur) */}
      <AdminKpiStrip
        items={[
          {
            label: 'Page Views / Product Views',
            value: `${analytics.pageViews} / ${analytics.productViews}`,
            subtext: 'Tracked after cookie consent',
            tone: 'violet',
            icon: Activity,
          },
          {
            label: 'Add to Cart / Checkout',
            value: `${analytics.addToCart} / ${analytics.initiateCheckout}`,
            subtext: `${analytics.addPaymentInfo} payment info`,
            tone: 'blue',
            icon: TrendingUp,
          },
          {
            label: 'Meta Purchases',
            value: String(analytics.purchases),
            subtext: 'Deduplicated Pixel + CAPI',
            tone: 'emerald',
            icon: CheckCircle2,
          },
          {
            label: 'Conversion Value (INR)',
            value: formatPrice(analytics.conversionValueInr, currency),
            subtext: `Meta Catalog SKUs: ${feedItems.length}`,
            tone: 'amber',
            icon: FileCode2,
          },
        ]}
      />

      <form
        id="zavra-meta-integrations-form"
        onSubmit={(e) => void handleSaveMetaIntegration(e)}
        className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs"
      >
        {/* A. Meta Pixel Settings */}
        <section className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0EBFC] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#1F1638]">A. Meta Pixel Settings</h2>
              <p className="text-[11px] text-[#6B5F86]">
                Browser pixel across all storefront pages (INR currency)
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                pixelConnected
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {pixelConnected ? 'Connected' : 'Not Configured'}
            </span>
          </div>

          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF8FF] border border-[#EAE5FA] cursor-pointer">
            <span className="font-semibold text-[#1F1638]">Enable Global Meta Pixel</span>
            <input
              type="checkbox"
              checked={pixelEnabled}
              onChange={(e) => setPixelEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#7C3AED]"
            />
          </label>

          <div>
            <label htmlFor="meta-pixel-id" className="block font-semibold text-[#4E426B] mb-1">
              Meta Pixel ID
            </label>
            <input
              id="meta-pixel-id"
              type="text"
              value={pixelId}
              onChange={(e) => setPixelId(e.target.value)}
              placeholder="e.g. 123456789012345"
              className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
            />
          </div>

          <div>
            <label htmlFor="meta-test-code" className="block font-semibold text-[#4E426B] mb-1">
              Meta Test Event Code (Optional, for Events Manager testing)
            </label>
            <input
              id="meta-test-code"
              type="text"
              value={testEventCode}
              onChange={(e) => setTestEventCode(e.target.value)}
              placeholder="e.g. TEST12345"
              className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
            />
          </div>
        </section>

        {/* B. Conversions API (CAPI) Settings */}
        <section className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0EBFC] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#1F1638]">
                B. Conversions API (CAPI) Settings
              </h2>
              <p className="text-[11px] text-[#6B5F86]">
                Server-side Graph API v21.0 with SHA-256 PII hashing &amp; event deduplication
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                capiConnected
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {capiConnected ? 'Server Active' : tokenConfigured ? 'Token Stored' : 'Token Pending'}
            </span>
          </div>

          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF8FF] border border-[#EAE5FA] cursor-pointer">
            <span className="font-semibold text-[#1F1638]">Enable Server-Side Conversions API</span>
            <input
              type="checkbox"
              checked={capiEnabled}
              onChange={(e) => setCapiEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#7C3AED]"
            />
          </label>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="meta-capi-token" className="font-semibold text-[#4E426B] inline-flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5 text-[#7C3AED]" />
                <span>Server CAPI Access Token (Never exposed to browser)</span>
              </label>
              {tokenConfigured && (
                <button
                  type="button"
                  onClick={() => void handleClearServerToken()}
                  className="text-[11px] font-semibold text-rose-600 hover:underline"
                >
                  Clear Server Token
                </button>
              )}
            </div>
            <input
              id="meta-capi-token"
              type="password"
              value={capiTokenInput}
              onChange={(e) => setCapiTokenInput(e.target.value)}
              placeholder={
                tokenConfigured
                  ? `Configured on server (${tokenHint}) — paste new token to rotate`
                  : 'Paste Meta System User Conversions API Token'
              }
              className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-[#6B5F86]">
              Or set <code className="font-mono text-[#5B21B6]">META_CAPI_ACCESS_TOKEN</code> in server environment
            </span>
            <button
              type="button"
              disabled={testingCapi}
              onClick={() => void handleTestCapiEvent()}
              className="h-9 px-3.5 rounded-xl bg-[#F5F0FF] hover:bg-[#EDE9FE] text-[#5B21B6] font-semibold inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{testingCapi ? 'Sending...' : 'Send Test Event'}</span>
            </button>
          </div>
        </section>

        {/* E. Meta Domain Verification */}
        <section className="lg:col-span-2 bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0EBFC] pb-3">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#7C3AED]" />
              <div>
                <h2 className="text-sm font-bold text-[#1F1638]">
                  Meta Domain Verification (www.zavra.in)
                </h2>
                <p className="text-[11px] text-[#6B5F86]">
                  Injects <code className="font-mono">&lt;meta name=&quot;facebook-domain-verification&quot;&gt;</code> into storefront HTML automatically
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{domainVerification.trim() ? 'Tag Active' : 'Pending Code'}</span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div>
              <label htmlFor="meta-domain-code" className="block font-semibold text-[#4E426B] mb-1">
                Meta Domain Verification Code
              </label>
              <input
                id="meta-domain-code"
                type="text"
                value={domainVerification}
                onChange={(e) => setDomainVerification(e.target.value)}
                placeholder="Paste Meta verification token from Business Settings"
                className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] font-mono"
              />
            </div>
            <div className="p-3 rounded-xl bg-[#FAF8FF] border border-[#EAE5FA] text-[11px] text-[#4E426B]">
              <p className="font-bold text-[#1F1638]">Optional DNS TXT Verification Record:</p>
              <p className="font-mono mt-0.5 break-all">
                facebook-domain-verification={domainVerification.trim() || '<your-verification-code>'}
              </p>
            </div>
          </div>
        </section>
      </form>

      {/* C. Product Catalog Feed */}
      <section className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0EBFC] pb-3">
          <div>
            <h2 className="text-sm font-bold text-[#1F1638]">
              C. Meta Product Catalog Feed (XML &amp; CSV)
            </h2>
            <p className="text-[11px] text-[#6B5F86]">
              Synced live with Admin Retail Products ({feedItems.length} active SKUs in INR) ·{' '}
              {lastSyncAt ? `Last sync ${new Date(lastSyncAt).toLocaleString()}` : 'Ready to sync'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={syncingCatalog}
              onClick={() => void handleSyncCatalogNow()}
              className="h-9 px-3.5 rounded-xl bg-[#F5F0FF] hover:bg-[#EDE9FE] text-[#5B21B6] font-semibold inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingCatalog ? 'animate-spin' : ''}`} />
              <span>Sync Now</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadXml}
              className="h-9 px-3.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Generate XML Feed</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="h-9 px-3.5 rounded-xl border border-[#E5DCFA] bg-white hover:bg-[#FAF8FF] text-[#1F1638] font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            { label: 'Meta XML Feed URL (Commerce Manager)', url: xmlFeedUrl },
            { label: 'Meta CSV Feed URL (Bulk Import)', url: csvFeedUrl },
          ].map((feed) => (
            <div key={feed.label} className="p-3.5 rounded-xl bg-[#FAF8FF] border border-[#EAE5FA] space-y-1.5">
              <p className="font-semibold text-[#4E426B]">{feed.label}</p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={feed.url}
                  aria-label={feed.label}
                  className="flex-1 min-w-0 h-9 px-3 rounded-lg border border-[#E5DCFA] bg-white font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(feed.url);
                    onToast(`Copied ${feed.label}`);
                  }}
                  className="h-9 px-3 rounded-lg bg-[#7C3AED] text-white font-semibold inline-flex items-center gap-1 shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* D. Tracking & Analytics + UTM Campaign Attribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
        <section className="lg:col-span-7 bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#F0EBFC] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#1F1638]">
                D. Live Meta Event Stream ({analytics.eventLog.length})
              </h2>
              <p className="text-[11px] text-[#6B5F86]">
                Deduplicated browser Pixel &amp; server CAPI dispatches
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAnalytics(resetMetaAnalyticsCounters());
                onToast('Reset local Meta event counters to 0');
              }}
              className="h-8 px-3 rounded-lg border border-[#E5DCFA] bg-[#FAF8FF] text-[#5B21B6] font-semibold inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Counters</span>
            </button>
          </div>

          {analytics.eventLog.length === 0 ? (
            <div className="p-8 text-center text-[#6B5F86]">
              No tracking events fired yet (0 events). Events populate automatically once visitors accept cookies and browse, add to bag, or complete checkout.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-72 overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF8FF] border-b border-[#F0EBFC] text-[#6B5F86] text-[11px] font-semibold">
                    <th className="py-2.5 px-4">Event</th>
                    <th className="py-2.5 px-3">Content / Order</th>
                    <th className="py-2.5 px-3 text-right">Value (INR)</th>
                    <th className="py-2.5 px-4">Delivery</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EFFC]">
                  {analytics.eventLog.slice(0, 20).map((ev) => (
                    <tr key={ev.eventId} className="hover:bg-[#FAF8FF]">
                      <td className="py-2.5 px-4 font-bold text-[#1F1638]">
                        {ev.eventName}
                        <span className="block font-mono text-[10px] font-normal text-[#6B5F86]">
                          {ev.eventId}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[#4E426B]">
                        {ev.orderId ? `#${ev.orderId}` : ev.contentName || ev.contentIds.join(', ') || 'Storefront'}
                        {ev.utmCampaign && (
                          <span className="block text-[10px] text-[#7C3AED] font-mono">
                            utm_campaign={ev.utmCampaign}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">
                        {formatPrice(ev.valueInr, currency)}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                          {ev.pixelFired ? 'Pixel + CAPI' : ev.capiDispatched ? 'CAPI' : 'Local'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {serverLogs.length > 0 && (
            <div className="border-t border-[#F0EBFC] p-4 bg-[#FAF8FF] space-y-2">
              <p className="font-bold text-[#1F1638]">Server CAPI Dispatch Status (Recent {serverLogs.length})</p>
              <div className="space-y-1 max-h-36 overflow-y-auto">
                {serverLogs.slice(0, 8).map((log) => (
                  <div
                    key={log.eventId}
                    className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-white border border-[#EAE5FA] rounded-lg px-2.5 py-1.5"
                  >
                    <span className="font-semibold text-[#1F1638]">
                      {log.eventName} <span className="font-mono text-[#6B5F86]">({log.eventId})</span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        log.status === 'dispatched'
                          ? 'bg-emerald-100 text-emerald-700'
                          : log.status === 'failed'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {log.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#F0EBFC]">
            <h2 className="text-sm font-bold text-[#1F1638]">
              UTM Campaign Attribution ({utmAttributionRows.length})
            </h2>
            <p className="text-[11px] text-[#6B5F86]">
              Live orders attributed to <code className="font-mono">utm_source</code>, <code className="font-mono">utm_campaign</code> &amp; <code className="font-mono">fbclid</code>
            </p>
          </div>
          {utmAttributionRows.length === 0 ? (
            <div className="p-8 text-center text-[#6B5F86]">
              No UTM-attributed orders yet. Ad clicks carrying <code className="font-mono">?utm_source=meta&amp;utm_campaign=...</code> automatically link placed orders here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF8FF] border-b border-[#F0EBFC] text-[#6B5F86] text-[11px] font-semibold">
                    <th className="py-2.5 px-4">Campaign</th>
                    <th className="py-2.5 px-3">Source / Medium</th>
                    <th className="py-2.5 px-3 text-right">Orders</th>
                    <th className="py-2.5 px-4 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EFFC]">
                  {utmAttributionRows.map((row) => (
                    <tr key={`${row.source}-${row.medium}-${row.campaign}`} className="hover:bg-[#FAF8FF]">
                      <td className="py-2.5 px-4 font-bold text-[#5B21B6]">{row.campaign}</td>
                      <td className="py-2.5 px-3 text-[#4E426B]">
                        {row.source} / {row.medium}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.orders}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold">
                        {formatPrice(row.revenueInr, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
