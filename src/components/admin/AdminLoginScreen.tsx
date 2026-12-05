import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShoppingBag, ShieldCheck } from 'lucide-react';
import { BRAND_IMAGES } from '../../data/zavraCatalog';
import { ZavraShoppingLogo } from './ZavraLogo';

interface AdminLoginScreenProps {
  loginEmail: string;
  loginPassword: string;
  authBusy: boolean;
  authError: string | null;
  onEmailChange: (val: string) => void;
  onPasswordChange: (val: string) => void;
  onSubmitEmail: (e: React.FormEvent) => void;
  onGoogleLogin: () => void;
  onEnterPreview: () => void;
  onNavigate: (hash: string) => void;
}

export const AdminLoginScreen: React.FC<AdminLoginScreenProps> = ({
  loginEmail,
  loginPassword,
  authBusy,
  authError,
  onEmailChange,
  onPasswordChange,
  onSubmitEmail,
  onGoogleLogin,
  onEnterPreview,
  onNavigate,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#151311] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="bg-[#FFFFFF] border-b border-[#E5DEC9] px-4 sm:px-8 h-14 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => onNavigate('')}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#6E655B] hover:text-[#151311] whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Storefront</span>
        </button>

        <ZavraShoppingLogo size="sm" variant="dark" />

        <button
          type="button"
          onClick={() => onNavigate('wholesale')}
          className="text-xs font-medium text-[#6E655B] hover:text-[#151311] whitespace-nowrap shrink-0"
        >
          Wholesale Portal
        </button>
      </header>

      {/* Split-Screen Editorial Shopping Admin Login */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Showcase Column */}
        <section className="lg:col-span-6 relative bg-[#151311] text-[#FAF8F4] overflow-hidden flex flex-col justify-between p-6 sm:p-10 lg:p-12 min-h-[260px] lg:min-h-full">
          <img
            src={BRAND_IMAGES.heroCouture}
            alt="ZAVRA International Couture Showcase"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-top opacity-55"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#151311] via-[#151311]/70 to-[#151311]/45"
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center justify-between">
            <ZavraShoppingLogo size="lg" variant="light" subtitle="Commerce Command" />
          </div>

          <div className="relative z-10 space-y-5 max-w-lg pt-10 lg:pt-0">
            <p className="text-xs uppercase tracking-[0.22em] text-[#D4B679] font-semibold">
              International Retail &amp; B2B Operations
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium leading-[1.12] text-[#FAF8F4] [text-wrap:balance]">
              Complete A-to-Z Control Over Every ZAVRA Collection.
            </h1>
            <p className="text-xs sm:text-sm text-[#E5DEC9]/85 leading-relaxed">
              Manage unlimited categories, retail &amp; wholesale catalogues, Razorpay &amp; global payment gateways, domestic &amp; international couriers, GST settlements, coupons, and Meta/Google ad campaigns.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#D4B679] font-mono">
              <span>India &amp; Global Delivery</span>
              <span aria-hidden="true">·</span>
              <span>Razorpay &amp; Stripe</span>
              <span aria-hidden="true">·</span>
              <span>GST &amp; Ad Manager</span>
            </div>
          </div>
        </section>

        {/* Right Sign-In Card */}
        <section className="lg:col-span-6 flex items-center justify-center p-5 sm:p-10 lg:p-14">
          <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E5DEC9] p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#E5DEC9] pb-5">
              <div className="space-y-1.5">
                <ZavraShoppingLogo size="md" variant="dark" subtitle="Shopping Admin Portal" />
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#151311] pt-2">
                  Owner Sign In
                </h2>
                <p className="text-xs text-[#6E655B]">
                  Authenticate with your ZAVRA admin credentials or launch the workspace preview.
                </p>
              </div>
              <div className="p-2.5 bg-[#FAF8F4] border border-[#E5DEC9] text-[#B08B45] shrink-0">
                <ShoppingBag className="w-5 h-5" />
              </div>
            </div>

            {authError && (
              <div
                role="alert"
                className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs"
              >
                {authError}
              </div>
            )}

            <form onSubmit={onSubmitEmail} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-login-email"
                  className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151311] mb-1.5"
                >
                  Admin Email
                </label>
                <input
                  id="admin-login-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => onEmailChange(e.target.value)}
                  placeholder="mrsanfuivlogs@gmail.com"
                  className="w-full h-10 px-3 border border-[#E5DEC9] bg-[#FFFFFF] text-sm text-[#151311] focus:outline-none focus:border-[#B08B45]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-login-password"
                  className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151311] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => onPasswordChange(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full h-10 pl-3 pr-10 border border-[#E5DEC9] bg-[#FFFFFF] text-sm text-[#151311] focus:outline-none focus:border-[#B08B45]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6E655B] hover:text-[#151311]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-11 bg-[#151311] text-[#FAF8F4] hover:bg-[#2A2520] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <Lock className="w-3.5 h-3.5 text-[#D4B679]" />
                <span>{authBusy ? 'Signing In...' : 'Sign In to Admin Panel'}</span>
              </button>
            </form>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onGoogleLogin}
                disabled={authBusy}
                className="w-full h-10 border border-[#151311] bg-[#FFFFFF] text-[#151311] hover:bg-[#FAF8F4] text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
              >
                Continue with Google Admin
              </button>

              <button
                type="button"
                onClick={onEnterPreview}
                className="w-full h-10 border border-[#B08B45] bg-[#FAF8F4] text-[#151311] hover:bg-[#F3ECE0] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-[#B08B45]" />
                <span>Enter Admin Workspace (Preview Mode)</span>
              </button>
            </div>

            <p className="text-[11px] text-[#6E655B] text-center leading-relaxed pt-1 border-t border-[#E5DEC9]">
              Changes made in Preview Mode save to this browser immediately; sign in with Firebase Admin to publish live to www.zavra.in.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
