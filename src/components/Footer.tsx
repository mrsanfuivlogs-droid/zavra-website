import React from 'react';
import { Eye } from 'lucide-react';
import type { SiteConfig } from '../types/zavra';
import { BIZ } from '../data/zavraCatalog';
import { buildWhatsAppUrl } from '../utils/zavraLogic';

interface FooterProps {
  siteConfig?: SiteConfig;
  isWholesaleRoute?: boolean;
  onNavigate: (hash: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  siteConfig,
  isWholesaleRoute = false,
  onNavigate,
}) => {
  const storeName = siteConfig?.storeName || 'ZAVRA';
  const email = siteConfig?.supportEmail || BIZ.email;
  const wa = siteConfig?.whatsapp || BIZ.wa;
  const phones = siteConfig?.phones?.length ? siteConfig.phones : BIZ.phones;

  return (
    <footer className="bg-[#151311] text-[#E5DEC9] border-t border-[#2A2520]">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[#2A2520]">
          {/* Maison */}
          <div className="space-y-4">
            <span className="block font-serif text-3xl font-semibold tracking-[0.28em] text-[#FAF8F4]">
              {storeName}
            </span>
            <p className="text-xs sm:text-sm text-[#E5DEC9]/75 leading-relaxed">
              International luxury fashion house curating Indian handloom silk sarees, artisanal kurtis, bridal couture, menswear, and global wholesale supply.
            </p>
            <a
              href={BIZ.site}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-xs tracking-widest uppercase text-[#D4B679] hover:underline"
            >
              {BIZ.domainDisplay}
            </a>
          </div>

          {/* Departments */}
          <div>
            <h3 className="font-sans text-[11px] uppercase tracking-[0.24em] text-[#D4B679] font-semibold mb-4">
              Catalogues
            </h3>
            <ul className="space-y-2.5 text-sm">
              {[
                ['Ladies Couture', 'c-women'],
                ['Saree Collection', 't-saree-collection'],
                ['Kurti Collection', 't-kurti-collection'],
                ['Luxury Women’s Edit', 'lx'],
                ["Men's Tailoring", 'c-men'],
                ['Kids & Home', 'cats'],
                ['Bulk & Wholesale Portal', 'wholesale'],
              ].map(([label, h]) => (
                <li key={h}>
                  <button
                    type="button"
                    onClick={() => onNavigate(h)}
                    className="text-[#E5DEC9]/80 hover:text-[#FAF8F4] transition-colors text-left"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Client Care */}
          <div>
            <h3 className="font-sans text-[11px] uppercase tracking-[0.24em] text-[#D4B679] font-semibold mb-4">
              Client Care
            </h3>
            <ul className="space-y-2.5 text-sm">
              {[
                ['Track Order / My Orders', 'orders'],
                ['Shipping & Global Delivery', 'i-shipping-delivery'],
                ['Returns & 7-Day Exchange', 'i-returns-refunds-exchange'],
                ['Payment Policy', 'i-payment-policy'],
                ['International Shopping', 'i-international-shopping-payments'],
                ['About Maison ZAVRA', 'i-about-us'],
                ['FAQs', 'i-faqs'],
              ].map(([label, h]) => (
                <li key={h}>
                  <button
                    type="button"
                    onClick={() => onNavigate(h)}
                    className="text-[#E5DEC9]/80 hover:text-[#FAF8F4] transition-colors text-left"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Concierge & Payments */}
          <div className="space-y-4">
            <h3 className="font-sans text-[11px] uppercase tracking-[0.24em] text-[#D4B679] font-semibold">
              Concierge &amp; Logistics
            </h3>
            <div className="space-y-1.5 text-xs text-[#E5DEC9]/80">
              <p>Email: {email}</p>
              <p>Tel: {phones.join(' · ')}</p>
              <a
                href={buildWhatsAppUrl(wa, 'Hi ZAVRA Concierge, I need assistance.')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-2 px-4 py-2 border border-[#B08B45] text-[#D4B679] hover:bg-[#B08B45] hover:text-[#151311] text-xs font-semibold uppercase tracking-wider transition-colors"
              >
                WhatsApp Concierge
              </a>
            </div>
            <div className="pt-2 text-[11px] text-[#E5DEC9]/65 leading-relaxed">
              Accepted: Cash on Delivery · UPI · Google Pay · PhonePe · PayPal · Visa · Mastercard · Global Express Shipping
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E5DEC9]/65">
          <p>© {new Date().getFullYear()} {storeName} ({BIZ.domainDisplay}). All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('i-terms-conditions')}
              className="hover:text-[#FAF8F4]"
            >
              Terms
            </button>
            <button
              type="button"
              onClick={() => onNavigate('i-privacy-policy')}
              className="hover:text-[#FAF8F4]"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => onNavigate('i-contact-us')}
              className="hover:text-[#FAF8F4]"
            >
              Contact Us
            </button>
            {isWholesaleRoute && (
              <button
                type="button"
                onClick={() => onNavigate('admin-wholesale')}
                aria-label="Wholesale Owner Portal"
                title="Owner Access"
                className="w-7 h-7 rounded-full inline-flex items-center justify-center text-[#E5DEC9]/20 hover:text-[#E5DEC9]/70 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};

