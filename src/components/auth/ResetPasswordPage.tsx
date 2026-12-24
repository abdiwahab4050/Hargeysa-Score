'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { api, messageOf } from '@/lib/api';
import { AuthError, AuthField, AuthHeading, AuthShell, primaryButton } from './AuthShell';

export const ResetPasswordPage: React.FC<{ tokenHash: string }> = ({ tokenHash }) => {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== repeat) {
      setError('The two passwords are not the same.');
      return;
    }
    setError('');
    setPending(true);
    try {
      await api('POST', '/auth/reset-password', { tokenHash, password });
      setDone(true);
    } catch (cause) {
      setError(messageOf(cause));
    }
    setPending(false);
  };

  return (
    <AuthShell>
      <AuthHeading
        icon={done ? <CheckCircle2 className="w-4 h-4" /> : <KeyRound className="w-4 h-4" />}
        title={done ? 'Password changed' : 'Choose a new password'}
        text={
          done
            ? 'You have been signed out everywhere. Log in with your new password.'
            : 'Use at least 8 characters, with letters and numbers.'
        }
      />
      <AuthError message={tokenHash ? error : 'This link is incomplete. Open the link from your email again, or request a new one.'} />
      {done || !tokenHash ? (
        <Link href="/login" className={`${primaryButton} mt-6 flex items-center justify-center`}>
          Go to Login
        </Link>
      ) : (
        <form method="post" onSubmit={submit} className="mt-6 space-y-4">
          <AuthField
            id="new-password" label="New Password" type="password" required minLength={8} autoComplete="new-password"
            value={password} onChange={(e) => setPassword(e.target.value)}
          />
          <AuthField
            id="repeat-password" label="Repeat New Password" type="password" required autoComplete="new-password"
            value={repeat} onChange={(e) => setRepeat(e.target.value)}
          />
          <button type="submit" disabled={pending} className={primaryButton}>
            {pending ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      )}
    </AuthShell>
  );
};
