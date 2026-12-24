import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Trophy,
  User,
} from 'lucide-react';
import { useRclms } from '../../context/RclmsContext';
import { HARGEISASCORE_IMAGES } from '../../data/rclmsData';

export const LoginPage: React.FC = () => {
  const { login, setExperience, notify } = useRclms();

  const [recoveryMode, setRecoveryMode] = useState(false);

  // Sign In state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keepLoggedIn, setKeepLoggedIn] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [imgError, setImgError] = useState(false);

  // Password recovery state
  const [resetEmail, setResetEmail] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const result = login(email, password);
    if (!result.ok) {
      setFormError(result.error || 'Unable to verify credentials.');
    }
  };

  const handleRecoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    const trimmed = resetEmail.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setResetError('Enter a valid staff email address to request a password reset.');
      return;
    }
    setResetSent(true);
    notify(
      'Reset request logged',
      `If ${trimmed} matches an authorized staff account, the System Admin will issue reset instructions.`,
      'info'
    );
  };

  const heroImageSrc = HARGEISASCORE_IMAGES.stadiums['std-3'];

  return (
    <div
      className="min-h-screen w-full overflow-x-hidden flex flex-col"
      style={{
        backgroundColor: '#070B09',
        backgroundImage:
          'radial-gradient(circle at 10% 92%, rgba(15, 118, 66, 0.52) 0%, rgba(10, 54, 34, 0.24) 36%, transparent 62%), radial-gradient(circle at 99% 55%, rgba(15, 118, 66, 0.28) 0%, transparent 26%)',
      }}
    >
      <div className="flex-1 w-full grid md:grid-cols-2 items-stretch min-h-screen">
        {/* Mobile flush stadium header */}
        <div className="md:hidden h-44 w-full relative overflow-hidden bg-[#0B192C]">
          {!imgError ? (
            <img
              src={heroImageSrc}
              alt="HargeisaScore stadium match under floodlights"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#07111E] via-[#0B192C] to-[#0F5132] flex items-center justify-center">
              <Trophy className="w-8 h-8 text-[#10B981]" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#070B09] via-[#070B09]/25 to-transparent" />
        </div>

        {/* LEFT PANEL: FULL-HEIGHT AUTH FORM */}
        <div className="p-6 sm:p-8 lg:p-10 flex flex-col justify-between relative z-10">
          {/* Top-left arrow above HargeisaScore brand lockup */}
          <div className="flex flex-col items-start gap-2.5">
            <button
              type="button"
              onClick={() => setExperience('public')}
              aria-label="Back to public website"
              className="inline-flex items-center justify-center w-9 h-9 -ml-2 rounded-lg text-[#8B9B94] hover:text-white hover:bg-[#16201C] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setExperience('public')}
              className="inline-flex items-center gap-2.5 text-left group whitespace-nowrap shrink-0"
            >
              <span className="w-8 h-8 rounded-lg bg-[#0F5132]/45 border border-[#10B981]/45 flex items-center justify-center shadow-[0_0_18px_rgba(16,185,129,0.22)]">
                <Trophy className="w-4 h-4 text-[#10B981]" />
              </span>
              <span className="font-display font-semibold text-[15px] tracking-tight text-white group-hover:text-[#A7F3D0] transition-colors">
                HargeisaScore
              </span>
            </button>
          </div>

          {/* Center Auth Container */}
          {!recoveryMode ? (
            <div className="w-full max-w-[340px] mx-auto my-auto py-8 md:py-6">
              {/* Centered circular glowing emerald icon */}
              <div className="flex justify-center">
                <div className="w-14 h-14 rounded-full bg-[#0F5132]/25 border border-[#10B981]/35 flex items-center justify-center shadow-[0_0_26px_rgba(16,185,129,0.2)]">
                  <div className="w-9 h-9 rounded-full bg-[#0D8A4D] flex items-center justify-center text-white">
                    <User className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Centered heading & subtitle */}
              <div className="text-center mt-5">
                <h1 className="text-[24px] font-display font-bold text-white tracking-tight">
                  Welcome Back
                </h1>
                <p className="text-[13px] text-[#7D8C85] mt-1.5">
                  Glad to see you again. Log in to your account.
                </p>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#7F1D1D]/35 border border-[#EF4444]/40 text-xs text-[#FECACA]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#F87171]" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSignIn} className="mt-6 space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="staff-email"
                    className="block text-xs font-medium text-[#7D8C85] mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="staff-email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder="name@hargeisascore.org"
                    className="w-full px-4 py-2.5 min-h-[44px] rounded-xl bg-[#16201C]/90 border border-[#24322B] text-sm text-white placeholder:text-[#55645D] focus:bg-[#1A2621] focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 transition-all"
                  />
                </div>

                <div>
                  <label
                    htmlFor="staff-password"
                    className="block text-xs font-medium text-[#7D8C85] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="staff-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (formError) setFormError('');
                      }}
                      placeholder="••••••••••••"
                      className="w-full pl-4 pr-11 py-2.5 min-h-[44px] rounded-xl bg-[#16201C]/90 border border-[#24322B] text-sm text-white placeholder:text-[#55645D] focus:bg-[#1A2621] focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#8B9B94] hover:text-white rounded-lg transition-colors"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Keep me logged in & Forgot Password */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={keepLoggedIn}
                      onChange={(e) => setKeepLoggedIn(e.target.checked)}
                      className="w-4 h-4 rounded-[4px] border border-[#34463D] bg-white text-[#06A858] accent-[#06A858] focus:ring-[#10B981]"
                    />
                    <span className="text-xs text-[#D1D9D5]">Keep me logged in</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setResetSent(false);
                      setResetError('');
                      setRecoveryMode(true);
                    }}
                    className="text-xs font-medium text-[#10B981] hover:text-[#34D399] transition-colors whitespace-nowrap shrink-0"
                  >
                    Forgot Password?
                  </button>
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    className="w-full py-3 min-h-[46px] rounded-full bg-[#06A858] hover:bg-[#08BD64] active:scale-[0.99] text-white text-sm font-semibold tracking-wide shadow-[0_10px_28px_-8px_rgba(6,168,88,0.55)] transition-all"
                  >
                    Login
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="w-full max-w-[340px] mx-auto my-auto py-8 md:py-6">
              <div className="flex justify-center">
                <div className="w-14 h-14 rounded-full bg-[#0F5132]/25 border border-[#10B981]/35 flex items-center justify-center shadow-[0_0_26px_rgba(16,185,129,0.2)]">
                  <div className="w-9 h-9 rounded-full bg-[#0D8A4D] flex items-center justify-center text-white">
                    <KeyRound className="w-4 h-4" />
                  </div>
                </div>
              </div>

              <div className="text-center mt-5">
                <h1 className="text-[24px] font-display font-bold text-white tracking-tight">
                  Password Recovery
                </h1>
                <p className="text-[13px] text-[#7D8C85] mt-1.5 leading-relaxed">
                  Enter your staff email address to send a reset request to the System Admin.
                </p>
              </div>

              {resetError && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#7F1D1D]/35 border border-[#EF4444]/40 text-xs text-[#FECACA]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#F87171]" />
                  <span>{resetError}</span>
                </div>
              )}

              {resetSent ? (
                <div className="mt-6 p-4 rounded-xl bg-[#0F5132]/30 border border-[#10B981]/40 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#6EE7B7]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Recovery Request Logged</span>
                  </div>
                  <p className="text-xs text-[#D1D9D5] leading-relaxed">
                    A reset notification for{' '}
                    <strong className="font-mono-num text-white">{resetEmail}</strong> has been sent to the System Admin.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleRecoverySubmit} className="mt-6 space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="reset-email"
                      className="block text-xs font-medium text-[#7D8C85] mb-1.5"
                    >
                      Registered Staff Email
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      value={resetEmail}
                      onChange={(e) => {
                        setResetEmail(e.target.value);
                        if (resetError) setResetError('');
                      }}
                      placeholder="manager@hargeisascore.org"
                      className="w-full px-4 py-2.5 min-h-[44px] rounded-xl bg-[#16201C]/90 border border-[#24322B] text-sm text-white placeholder:text-[#55645D] focus:bg-[#1A2621] focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 transition-all"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 min-h-[46px] rounded-full bg-[#06A858] hover:bg-[#08BD64] text-white text-sm font-semibold tracking-wide shadow-[0_10px_28px_-8px_rgba(6,168,88,0.55)] transition-all"
                  >
                    Request Reset
                  </button>
                </form>
              )}

              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={() => setRecoveryMode(false)}
                  className="text-xs font-medium text-[#10B981] hover:text-[#34D399] transition-colors"
                >
                  Back to Login
                </button>
              </div>
            </div>
          )}

          {/* Balanced bottom spacer so form stays cleanly centered */}
          <div className="h-4" aria-hidden="true" />
        </div>

        {/* RIGHT PANEL: EDGE-TO-EDGE STADIUM MATCH VISUAL (50%) */}
        <div className="hidden md:block relative overflow-hidden bg-[#0B192C]">
          {!imgError ? (
            <img
              src={heroImageSrc}
              alt="HargeisaScore stadium football match under evening floodlights"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#07111E] via-[#0B192C] to-[#0F5132] flex flex-col items-center justify-center p-8 text-center pitch-grid-pattern">
              <div className="w-16 h-16 rounded-2xl bg-[#0F5132]/40 border border-[#10B981]/40 flex items-center justify-center mb-4">
                <Trophy className="w-8 h-8 text-[#10B981]" />
              </div>
              <p className="font-display font-bold text-xl text-white">HargeisaScore</p>
            </div>
          )}
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#070B09]/35 via-transparent to-[#070B09]/10" />
        </div>
      </div>
    </div>
  );
};
