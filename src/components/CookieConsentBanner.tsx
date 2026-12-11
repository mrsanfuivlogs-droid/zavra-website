import React, { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import {
  COOKIE_CONSENT_EVENT,
  getTrackingConsent,
  setTrackingConsent,
  type TrackingConsentState,
} from '../utils/metaTracking';

interface CookieConsentBannerProps {
  onNavigate: (hash: string) => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({ onNavigate }) => {
  const [consent, setConsent] = useState<TrackingConsentState>(() => getTrackingConsent());
  const [prefsOpen, setPrefsOpen] = useState(false);

  useEffect(() => {
    const sync = () => setConsent(getTrackingConsent());
    window.addEventListener(COOKIE_CONSENT_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(COOKIE_CONSENT_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (consent !== 'unset') return null;

  return (
    <>
      <div
        role="dialog"
        aria-label="Cookie and Privacy Consent"
        className="fixed bottom-16 lg:bottom-4 left-3 right-3 sm:left-auto sm:right-5 sm:max-w-md z-40 rounded-xl bg-[#FFFFFF] border border-[#E2D9CB] shadow-xl p-3 sm:p-4 text-[#151311]"
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#FAF6EE] border border-[#EADBC0] text-[#B08B45] flex items-center justify-center shrink-0">
            <Cookie className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#151311]">
                Cookie &amp; Ad Preferences
              </p>
            </div>
            <p className="text-xs text-[#6E655B] leading-relaxed">
              ZAVRA uses essential cookies for your shopping bag and optional Meta Pixel / conversion measurement cookies to show relevant collections.{' '}
              <button
                type="button"
                onClick={() => onNavigate('i-privacy-policy')}
                className="underline font-medium text-[#151311] hover:text-[#B83B22]"
              >
                Privacy Policy
              </button>
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setTrackingConsent('accepted');
                  setConsent('accepted');
                }}
                className="px-3.5 py-2 rounded-lg bg-[#151311] hover:bg-[#2F2A26] text-white text-[11px] font-semibold uppercase tracking-wider"
              >
                Accept All
              </button>
              <button
                type="button"
                onClick={() => {
                  setTrackingConsent('essential');
                  setConsent('essential');
                }}
                className="px-3 py-2 rounded-lg border border-[#D8CFC2] bg-[#FAF8F4] hover:bg-[#F3EEE6] text-[#151311] text-[11px] font-semibold uppercase tracking-wider"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={() => setPrefsOpen(true)}
                className="px-2.5 py-2 text-[11px] font-medium text-[#6E655B] hover:text-[#151311] inline-flex items-center gap-1"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Preferences</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {prefsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Manage Cookie Preferences"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#E5DEC9] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EFEAE1] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#047857]" />
                <h2 className="text-sm font-bold text-[#151311]">Privacy &amp; Cookie Settings</h2>
              </div>
              <button
                type="button"
                aria-label="Close preferences"
                onClick={() => setPrefsOpen(false)}
                className="p-1.5 rounded-lg text-[#6E655B] hover:bg-[#FAF8F4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs text-[#4F473E]">
              <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#EAE2D6]">
                <p className="font-bold text-[#151311]">Essential Storefront Cookies (Always Active)</p>
                <p className="mt-1">
                  Required for shopping bag items, wholesale MOQ cart, currency selection, and order checkout.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="font-bold text-[#151311]">Marketing &amp; Meta Conversion Measurement</p>
                <p className="mt-1">
                  Enables Meta Pixel and encrypted Conversions API (CAPI) to measure product interest, campaign attribution, and ad conversion accuracy.
                </p>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-[#FAF8F4] border-t border-[#EFEAE1] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setTrackingConsent('essential');
                  setConsent('essential');
                  setPrefsOpen(false);
                }}
                className="px-3.5 py-2 rounded-lg border border-[#D8CFC2] bg-white text-xs font-semibold text-[#151311]"
              >
                Save Essential Only
              </button>
              <button
                type="button"
                onClick={() => {
                  setTrackingConsent('accepted');
                  setConsent('accepted');
                  setPrefsOpen(false);
                }}
                className="px-4 py-2 rounded-lg bg-[#151311] text-white text-xs font-semibold"
              >
                Accept &amp; Enable All
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
