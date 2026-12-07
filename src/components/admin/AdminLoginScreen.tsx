import React, { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Package,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { withBase } from '../../utils/zavraLogic';
import { ZavraShoppingLogo } from './ZavraLogo';

export type AdminGateMode = 'login' | 'denied' | 'pin-setup' | 'pin-verify';

interface AdminLoginScreenProps {
  gateMode: AdminGateMode;
  signedInEmail?: string | null;
  loginEmail: string;
  loginPassword: string;
  authBusy: boolean;
  authError: string | null;
  lockoutSeconds: number;
  onEmailChange: (val: string) => void;
  onPasswordChange: (val: string) => void;
  onSubmitEmail: (e: React.FormEvent) => void;
  onGoogleLogin: () => void;
  onSetupPin: (pin: string, confirmPin: string) => Promise<void>;
  onVerifyPin: (pin: string) => Promise<void>;
  onSignOut: () => void;
  onNavigate: (hash: string) => void;
}

export const AdminLoginScreen: React.FC<AdminLoginScreenProps> = ({
  gateMode,
  signedInEmail,
  loginEmail,
  loginPassword,
  authBusy,
  authError,
  lockoutSeconds,
  onEmailChange,
  onPasswordChange,
  onSubmitEmail,
  onGoogleLogin,
  onSetupPin,
  onVerifyPin,
  onSignOut,
  onNavigate,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(true);
  const [forgotNotice, setForgotNotice] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');

  const handlePinSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSetupPin(pinInput, confirmPinInput);
  };

  const handlePinVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onVerifyPin(pinInput);
  };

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
              <span>Two-Layer Owner Lock · Protected Admin Portal for www.zavra.in</span>
            </div>
          </div>
        </section>

        {/* Right Protected Auth / Security Gate Card */}
        <section className="lg:col-span-5 bg-white flex flex-col justify-between p-6 sm:p-9 lg:p-10">
          <div className="w-full max-w-sm mx-auto space-y-5 my-auto">
            <div className="text-center space-y-1.5">
              <div className="flex justify-center">
                <ZavraShoppingLogo size="md" variant="dark" align="center" />
              </div>
              <p className="text-xs font-semibold text-[#6D28D9] tracking-wide pt-1 inline-flex items-center gap-1.5 justify-center">
                <Lock className="w-3.5 h-3.5" />
                <span>Protected Admin Gate</span>
              </p>

              {gateMode === 'login' && (
                <>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#1F1638] pt-1">
                    Login to Your Account
                  </h2>
                  <p className="text-xs text-[#6B5F86]">
                    Authorized ZAVRA Owners only — auto-open disabled
                  </p>
                </>
              )}

              {gateMode === 'denied' && (
                <>
                  <h2 className="text-xl sm:text-2xl font-bold text-rose-700 pt-1">
                    Access Denied
                  </h2>
                  <p className="text-xs text-[#6B5F86]">
                    Customer accounts cannot open the Admin Panel
                  </p>
                </>
              )}

              {gateMode === 'pin-setup' && (
                <>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#1F1638] pt-1">
                    Set Owner Security PIN
                  </h2>
                  <p className="text-xs text-[#6B5F86]">
                    Create a private PIN required every time Admin opens
                  </p>
                </>
              )}

              {gateMode === 'pin-verify' && (
                <>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#1F1638] pt-1">
                    Enter Owner Security PIN
                  </h2>
                  <p className="text-xs text-[#6B5F86]">
                    Verify your Security PIN to unlock ZAVRA Admin
                  </p>
                </>
              )}
            </div>

            {lockoutSeconds > 0 && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold"
              >
                Too many failed attempts. Security gate locked for {lockoutSeconds}s.
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs"
              >
                {authError}
              </div>
            )}

            {/* State 1: Unauthenticated Owner Login */}
            {gateMode === 'login' && (
              <>
                {forgotNotice && (
                  <div
                    role="status"
                    className="p-3 rounded-xl bg-[#F5F0FF] border border-[#DDD6FE] text-[#5B21B6] text-xs"
                  >
                    Use Google Owner Sign-In below or reset your owner password in Firebase Authentication.
                  </div>
                )}

                <form onSubmit={onSubmitEmail} className="space-y-3.5">
                  <div>
                    <label htmlFor="admin-login-email" className="sr-only">
                      Owner Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#7C3AED] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="admin-login-email"
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => onEmailChange(e.target.value)}
                        placeholder="Owner Email Address"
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
                        checked={rememberEmail}
                        onChange={(e) => setRememberEmail(e.target.checked)}
                        className="w-4 h-4 rounded accent-[#7C3AED]"
                      />
                      <span>Owner Device</span>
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
                    disabled={authBusy || lockoutSeconds > 0}
                    className="w-full h-11 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-md shadow-[#7C3AED]/25 transition-all disabled:opacity-60"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{authBusy ? 'Signing In...' : 'Login to Admin'}</span>
                  </button>
                </form>

                <div className="relative flex items-center justify-center text-[11px] font-medium text-[#8E82A8]">
                  <span className="h-px bg-[#EAE3FA] flex-1" />
                  <span className="px-3">OR</span>
                  <span className="h-px bg-[#EAE3FA] flex-1" />
                </div>

                <button
                  type="button"
                  onClick={onGoogleLogin}
                  disabled={authBusy || lockoutSeconds > 0}
                  className="w-full h-11 rounded-xl border border-[#E5DCFA] bg-white hover:bg-[#FAF8FF] text-[#1F1638] text-sm font-medium inline-flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
                >
                  <span
                    aria-hidden="true"
                    className="w-5 h-5 rounded-full bg-[#F5F0FF] text-[#6D28D9] font-bold text-xs inline-flex items-center justify-center"
                  >
                    G
                  </span>
                  <span>Login with Owner Google Account</span>
                </button>
              </>
            )}

            {/* State 2: Signed in as non-owner storefront customer */}
            {gateMode === 'denied' && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-bold">
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Owner Authorization Required</span>
                  </div>
                  <p className="leading-relaxed">
                    Signed in as <strong className="font-mono">{signedInEmail || 'Customer'}</strong>,
                    which is not an authorized ZAVRA Store Owner account.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onSignOut}
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-sm"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out &amp; Use Owner Account</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('')}
                  className="w-full h-10 rounded-xl border border-[#E5DCFA] text-[#5B21B6] text-xs font-semibold hover:bg-[#FAF8FF]"
                >
                  Return to Storefront
                </button>
              </div>
            )}

            {/* State 3: First-Time Owner PIN Vault Setup */}
            {gateMode === 'pin-setup' && (
              <form onSubmit={(e) => void handlePinSetupSubmit(e)} className="space-y-3.5">
                <div className="p-3 rounded-xl bg-[#F5F0FF] border border-[#DDD6FE] text-xs text-[#4C1D95] space-y-1">
                  <p className="font-bold">
                    Verified Owner: <span className="font-mono">{signedInEmail}</span>
                  </p>
                  <p>
                    Set a 4–12 digit/character Security PIN so nobody else on this device can auto-open your Admin Panel.
                  </p>
                </div>

                <div>
                  <label htmlFor="admin-setup-pin" className="block text-xs font-bold text-[#1F1638] mb-1">
                    New Security PIN *
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#7C3AED] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-setup-pin"
                      type={showPin ? 'text' : 'password'}
                      required
                      minLength={4}
                      maxLength={12}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="Choose 4–12 character PIN"
                      className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] text-sm focus:outline-none focus:border-[#7C3AED] focus:bg-white"
                    />
                    <button
                      type="button"
                      aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                      onClick={() => setShowPin((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#7B6F99]"
                    >
                      {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-confirm-pin" className="block text-xs font-bold text-[#1F1638] mb-1">
                    Confirm Security PIN *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#7C3AED] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-confirm-pin"
                      type={showPin ? 'text' : 'password'}
                      required
                      minLength={4}
                      maxLength={12}
                      value={confirmPinInput}
                      onChange={(e) => setConfirmPinInput(e.target.value)}
                      placeholder="Re-enter Security PIN"
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] text-sm focus:outline-none focus:border-[#7C3AED] focus:bg-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-[#059669] to-[#15803D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{authBusy ? 'Locking Vault...' : 'Activate PIN Lock & Enter'}</span>
                </button>

                <button
                  type="button"
                  onClick={onSignOut}
                  className="w-full h-9 rounded-xl border border-[#E5DCFA] text-[#6B5F86] text-xs font-semibold hover:bg-[#FAF8FF]"
                >
                  Sign Out
                </button>
              </form>
            )}

            {/* State 4: Returning Owner Security PIN Unlock */}
            {gateMode === 'pin-verify' && (
              <form onSubmit={(e) => void handlePinVerifySubmit(e)} className="space-y-3.5">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
                  <span className="truncate font-semibold">
                    Owner: <span className="font-mono">{signedInEmail}</span>
                  </span>
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                </div>

                <div>
                  <label htmlFor="admin-verify-pin" className="block text-xs font-bold text-[#1F1638] mb-1">
                    Security PIN *
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#7C3AED] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-verify-pin"
                      type={showPin ? 'text' : 'password'}
                      required
                      autoFocus
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="Enter your Owner PIN"
                      className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] text-sm focus:outline-none focus:border-[#7C3AED] focus:bg-white"
                    />
                    <button
                      type="button"
                      aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                      onClick={() => setShowPin((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#7B6F99]"
                    >
                      {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authBusy || lockoutSeconds > 0}
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-md shadow-[#7C3AED]/25 disabled:opacity-60"
                >
                  <Lock className="w-4 h-4" />
                  <span>{authBusy ? 'Verifying...' : 'Unlock Admin Panel'}</span>
                </button>

                <button
                  type="button"
                  onClick={onSignOut}
                  className="w-full h-9 rounded-xl border border-[#E5DCFA] text-[#6B5F86] text-xs font-semibold hover:bg-[#FAF8FF] inline-flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out Owner Account</span>
                </button>
              </form>
            )}
          </div>

          <p className="text-[11px] text-[#8E82A8] text-center pt-5 border-t border-[#F0EBFC] mt-6">
            © 2026 ZAVRA · Strict Owner Security Lock Active
          </p>
        </section>
      </div>
    </div>
  );
};
