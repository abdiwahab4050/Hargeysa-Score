'use client';

import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, User } from 'lucide-react';
import { api, messageOf } from '@/lib/api';
import { AuthError, AuthField, AuthHeading, AuthShell, primaryButton } from './AuthShell';

export const LoginPage: React.FC = () => {
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keepLoggedIn, setKeepLoggedIn] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const submit = (send: () => Promise<void>) => async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setPending(true);
    try {
      await send();
    } catch (cause) {
      setError(messageOf(cause));
      setPending(false);
    }
  };

  const signIn = submit(async () => {
    const { redirectTo } = await api<{ redirectTo: string }>('POST', '/auth/login', { email, password, keepLoggedIn });
    // A full page load, so the dashboard starts with the new session. The button stays busy until then.
    window.location.assign(redirectTo);
  });

  const requestReset = submit(async () => {
    await api('POST', '/auth/forgot-password', { email });
    setResetSent(true);
    setPending(false);
  });

  const switchMode = (recovery: boolean) => {
    setRecoveryMode(recovery);
    setResetSent(false);
    setError('');
  };

  const emailField = (
    <AuthField
      id="staff-email"
      label="Email Address"
      type="email"
      required
      autoComplete="username"
      value={email}
      onChange={(e) => setEmail(e.target.value)}
      placeholder="name@example.com"
    />
  );

  if (recoveryMode) {
    return (
      <AuthShell>
        <AuthHeading
          icon={<KeyRound className="w-4 h-4" />}
          title="Password Recovery"
          text="Enter your staff email address and we will send you a link to choose a new password."
        />
        <AuthError message={error} />
        {resetSent ? (
          <div role="status" className="mt-6 p-4 rounded-xl bg-[#0F5132]/30 border border-[#10B981]/40 space-y-2">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#6EE7B7]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Check your email
            </p>
            <p className="text-xs text-[#D1D9D5] leading-relaxed">
              If <strong className="text-white break-all">{email}</strong> belongs to an active staff account, a reset
              link is on its way. It works once and expires after an hour.
            </p>
          </div>
        ) : (
          <form onSubmit={requestReset} className="mt-6 space-y-4">
            {emailField}
            <button type="submit" disabled={pending} className={primaryButton}>
              {pending ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        )}
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => switchMode(false)}
            className="text-xs font-medium text-[#10B981] hover:text-[#34D399] transition-colors"
          >
            Back to Login
          </button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <AuthHeading
        icon={<User className="w-4 h-4" />}
        title="Welcome Back"
        text="Glad to see you again. Log in to your account."
      />
      <AuthError message={error} />
      {/* POST, so that a click before the page is ready can never put the password in the address. */}
      <form method="post" onSubmit={signIn} className="mt-6 space-y-4">
        {emailField}
        <AuthField
          id="staff-password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••••••"
          trailing={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#8B9B94] hover:text-white rounded-lg transition-colors"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
        />
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={keepLoggedIn}
              onChange={(e) => setKeepLoggedIn(e.target.checked)}
              className="w-4 h-4 rounded-[4px] accent-[#06A858]"
            />
            <span className="text-xs text-[#D1D9D5]">Keep me logged in</span>
          </label>
          <button
            type="button"
            onClick={() => switchMode(true)}
            className="text-xs font-medium text-[#10B981] hover:text-[#34D399] transition-colors whitespace-nowrap shrink-0"
          >
            Forgot Password?
          </button>
        </div>
        <div className="pt-1">
          <button type="submit" disabled={pending} className={primaryButton}>
            {pending ? 'Signing in…' : 'Login'}
          </button>
        </div>
      </form>
    </AuthShell>
  );
};
