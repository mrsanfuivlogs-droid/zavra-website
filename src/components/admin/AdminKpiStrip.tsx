import React from 'react';
import type { LucideIcon } from 'lucide-react';

export type KpiTone = 'violet' | 'emerald' | 'amber' | 'blue';

export interface KpiCardItem {
  label: string;
  value: string;
  subtext?: string;
  tone: KpiTone;
  icon: LucideIcon;
  onClick?: () => void;
  ctaLabel?: string;
}

const TONE_MAP: Record<
  KpiTone,
  {
    card: string;
    iconBox: string;
    sub: string;
    wave: string;
  }
> = {
  violet: {
    card: 'bg-gradient-to-br from-[#F6F2FF] to-[#ECE4FE] border-[#DDD2FA]',
    iconBox: 'bg-[#7C3AED] text-white shadow-[#7C3AED]/25',
    sub: 'text-[#6D28D9]',
    wave: '#7C3AED',
  },
  emerald: {
    card: 'bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] border-[#A7F3D0]',
    iconBox: 'bg-[#10B981] text-white shadow-[#10B981]/25',
    sub: 'text-[#047857]',
    wave: '#10B981',
  },
  amber: {
    card: 'bg-gradient-to-br from-[#FFF7ED] to-[#FFEDD5] border-[#FED7AA]',
    iconBox: 'bg-[#F59E0B] text-white shadow-[#F59E0B]/25',
    sub: 'text-[#B45309]',
    wave: '#F59E0B',
  },
  blue: {
    card: 'bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] border-[#BFDBFE]',
    iconBox: 'bg-[#3B82F6] text-white shadow-[#3B82F6]/25',
    sub: 'text-[#1D4ED8]',
    wave: '#3B82F6',
  },
};

interface AdminKpiStripProps {
  items: KpiCardItem[];
}

export const AdminKpiStrip: React.FC<AdminKpiStripProps> = ({ items }) => {
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-4">
      {items.map((item) => {
        const tone = TONE_MAP[item.tone];
        const Icon = item.icon;
        const inner = (
          <>
            {/* Subtle Sparkline Curve Backdrop */}
            <svg
              viewBox="0 0 120 44"
              fill="none"
              aria-hidden="true"
              className="absolute right-0 bottom-0 w-20 h-9 sm:w-28 sm:h-12 opacity-20 pointer-events-none"
            >
              <path
                d="M4 38 C 28 36, 36 18, 60 22 C 84 26, 94 8, 118 6 L 118 44 L 4 44 Z"
                fill={tone.wave}
              />
              <path
                d="M4 38 C 28 36, 36 18, 60 22 C 84 26, 94 8, 118 6"
                stroke={tone.wave}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>

            <div className="relative z-10 flex items-center gap-2.5 sm:gap-3.5">
              <div
                className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-md shrink-0 ${tone.iconBox}`}
              >
                <Icon className="w-4 h-4 sm:w-6 sm:h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] sm:text-xs font-semibold text-[#4E426B] leading-snug">
                  {item.label}
                </p>
                <p className="mt-0.5 text-base sm:text-2xl font-bold text-[#1F1638] tabular-nums tracking-tight truncate">
                  {item.value}
                </p>
                {(item.subtext || item.ctaLabel) && (
                  <div className="mt-1 flex items-center justify-between gap-2 flex-wrap">
                    {item.subtext ? (
                      <p className={`text-[10px] sm:text-[11px] font-semibold truncate ${tone.sub}`}>
                        {item.subtext}
                      </p>
                    ) : (
                      <span />
                    )}
                    {item.ctaLabel && (
                      <span className={`text-[10px] sm:text-[11px] font-bold whitespace-nowrap shrink-0 underline ${tone.sub}`}>
                        {item.ctaLabel}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        );

        if (item.onClick) {
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`relative overflow-hidden rounded-2xl border p-3 sm:p-5 shadow-xs text-left w-full transition-all hover:shadow-md hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] cursor-pointer ${tone.card}`}
            >
              {inner}
            </button>
          );
        }

        return (
          <div
            key={item.label}
            className={`relative overflow-hidden rounded-2xl border p-3 sm:p-5 shadow-xs ${tone.card}`}
          >
            {inner}
          </div>
        );
      })}
    </div>
  );
};
