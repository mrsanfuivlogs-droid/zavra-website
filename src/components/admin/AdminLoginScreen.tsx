import React, { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  Package,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { withBase } from '../../utils/zavraLogic';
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
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotNotice, setForgotNotice] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#EFEAFC] via-[#F7F4FE] to-[#E6DDFC] text-[#1F1638] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-[1140px] rounded-3xl overflow-hidden shadow-2xl shadow-[#4C1D95]/20 bg-white border border-[#E5DCFA] grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Royal Purple Promotional Panel */}
        <section className="lg:col-span-7 relative bg-gradient-to-br from-[#3B0CA3] via-[#6D28D9] to-[#7C3AED] text-white overflow-hidden flex flex-col justify-between p-6 sm:p-10 min-h-[340px] lg:min-h-[620px]">
          <div
            className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(255,255,255,0.16),transparent_55%),radial-gradient(circle_at_85%_80%,rgba(167,139,250,0.32),transparent_50%)]"
            aria-hidden="true"
          />

          {/* Curated ZAVRA Fashion Portrait on Right Side of Left Showcase */}
          <div
            className="hidden sm:block absolute right-0 bottom-0 top-16 w-[54%] z-0 pointer-events-none select-none"
            aria-hidden="true"
          >
            <img
              src={withBase('/assets/zavra/look_1_sarees.jpg')}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top opacity-90 [mask-image:linear-gradient(to_left,black_55%,transparent_100%)]"
            />
          </div>

          <div className="relative z-20 flex items-center justify-between gap-4">
            <ZavraShoppingLogo
              size="lg"
              variant="light"
              subtitle="Shop Smart, Live Better"
            />
            <button
              type="button"
              onClick={() => onNavigate('')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-medium text-white backdrop-blur-xs transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </button>
          </div>

          <div className="relative z-10 space-y-4 max-w-md my-6 lg:my-auto">
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.12] tracking-tight [text-wrap:balance]">
              Welcome to{' '}
              <span className="block text-[#FDE047] mt-1">ZAVRA Admin</span>
            </h1>
            <div className="space-y-1">
              <p className="text-base sm:text-lg font-medium text-purple-100">
                Manage Your Store
              </p>
              <p className="text-base sm:text-lg font-medium text-purple-100">
                Grow Your Business
              </p>
              <div className="w-16 h-1 bg-[#FDE047] rounded-full mt-2" />
            </div>
          </div>

          <div className="relative z-10 space-y-4">
            {/* Floating Glass Capability Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white/95 text-[#2E1065] rounded-2xl p-3 shadow-lg backdrop-blur-xs">
              {[
                { icon: BarChart3, label: 'Track Sales' },
                { icon: Package, label: 'Manage Orders' },
                { icon: Users, label: 'Handle Customers' },
                { icon: Settings, label: 'Control Settings' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex flex-col items-center text-center px-2 py-1.5 rounded-xl bg-[#F7F4FE]"
                  >
                    <Icon className="w-4 h-4 text-[#6D28D9] mb-1" />
                    <span className="text-[11px] font-semibold leading-tight">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs text-purple-100/95">
              <ShieldCheck className="w-4 h-4 text-[#FDE047] shrink-0" />
              <span>Secure &amp; Reliable Admin Panel · Synced with www.zavra.in</span>
            </div>
          </div>
        </section>

        {/* Right Clean White Login Card */}
        <section className="lg:col-span-5 bg-white flex flex-col justify-between p-6 sm:p-9 lg:p-10">
          <div className="w-full max-w-sm mx-auto space-y-5 my-auto">
            <div className="text-center space-y-1.5">
              <div className="flex justify-center">
                <ZavraShoppingLogo size="md" variant="dark" align="center" />
              </div>
              <p className="text-xs font-semibold text-[#6D28D9] tracking-wide pt-1">
                - Admin Panel -
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-[#1F1638] pt-1">
                Login to Your Account
              </h2>
              <p className="text-xs text-[#6B5F86]">
                Enter your credentials to continue
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs"
              >
                {authError}
              </div>
            )}

            {forgotNotice && (
              <div
                role="status"
                className="p-3 rounded-xl bg-[#F5F0FF] border border-[#DDD6FE] text-[#5B21B6] text-xs"
              >
                Use Google Admin Sign-In below or Firebase Authentication Console to reset owner credentials.
              </div>
            )}

            <form onSubmit={onSubmitEmail} className="space-y-3.5">
              <div>
                <label htmlFor="admin-login-email" className="sr-only">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#7C3AED] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-login-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => onEmailChange(e.target.value)}
                    placeholder="Email Address"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] text-sm text-[#1F1638] placeholder:text-[#8E82A8] focus:outline-none focus:border-[#7C3AED] focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-login-password" className="sr-only">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#7C3AED] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => onPasswordChange(e.target.value)}
                    placeholder="Password"
                    className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] text-sm text-[#1F1638] placeholder:text-[#8E82A8] focus:outline-none focus:border-[#7C3AED] focus:bg-white transition-colors"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#7B6F99] hover:text-[#4C1D95]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-0.5">
                <label className="inline-flex items-center gap-2 cursor-pointer text-[#4E426B]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#7C3AED]"
                  />
                  <span>Remember Me</span>
                </label>
                <button
                  type="button"
                  onClick={() => setForgotNotice((v) => !v)}
                  className="text-[#6D28D9] hover:text-[#4C1D95] font-medium"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-md shadow-[#7C3AED]/25 transition-all disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>{authBusy ? 'Signing In...' : 'Login'}</span>
              </button>
            </form>

            <div className="relative flex items-center justify-center text-[11px] font-medium text-[#8E82A8]">
              <span className="h-px bg-[#EAE3FA] flex-1" />
              <span className="px-3">OR</span>
              <span className="h-px bg-[#EAE3FA] flex-1" />
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onGoogleLogin}
                disabled={authBusy}
                className="w-full h-11 rounded-xl border border-[#E5DCFA] bg-white hover:bg-[#FAF8FF] text-[#1F1638] text-sm font-medium inline-flex items-center justify-center gap-2.5 transition-colors"
              >
                <span
                  aria-hidden="true"
                  className="w-5 h-5 rounded-full bg-[#F5F0FF] text-[#6D28D9] font-bold text-xs inline-flex items-center justify-center"
                >
                  G
                </span>
                <span>Login with Google</span>
              </button>

              <button
                type="button"
                onClick={onEnterPreview}
                className="w-full h-10 rounded-xl border border-[#DDD6FE] bg-[#F5F0FF] hover:bg-[#EDE9FE] text-[#5B21B6] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Enter Workspace (Preview Mode)</span>
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[#8E82A8] text-center pt-5 border-t border-[#F0EBFC] mt-6">
            © 2026 ZAVRA. All rights reserved.
          </p>
        </section>
      </div>
    </div>
  );
};
