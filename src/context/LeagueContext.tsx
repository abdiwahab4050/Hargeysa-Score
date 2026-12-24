'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ToastStack } from '@/components/shared/ui';
import { api, ApiError, messageOf } from '@/lib/api';
import type { StaffSnapshot } from '@/types/league';

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: 'success' | 'warning' | 'error' | 'info';
}

interface LeagueContextValue extends StaffSnapshot {
  notify: (title: string, detail?: string, tone?: ToastMessage['tone']) => void;
  /** Runs a change, reloads the data and confirms it. Returns the problem to show, or null on success. */
  save: (change: () => Promise<unknown>, title: string, detail?: string) => Promise<string | null>;
  /** Like save, for buttons without a form: problems appear as a notification. Returns whether it worked. */
  act: (change: () => Promise<unknown>, title: string, detail?: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

const LeagueContext = createContext<LeagueContextValue | null>(null);
const SUCCESS_MS = 5000;
const STALE_MS = 60_000;

/** A full page load, so nothing of the signed-in person's data stays in memory. */
function leaveTo(path: string) {
  window.location.assign(path);
}

/** Holds the signed-in person's data. The server is the only source of truth: every change is reloaded from it. */
export const LeagueProvider: React.FC<{ initial: StaffSnapshot; children: React.ReactNode }> = ({ initial, children }) => {
  const [snapshot, setSnapshot] = useState(initial);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const loadedAt = useRef(0);

  const dismissToast = useCallback((id: string) => setToasts((all) => all.filter((t) => t.id !== id)), []);
  const notify = useCallback<LeagueContextValue['notify']>(
    (title, detail, tone = 'success') => {
      const id = crypto.randomUUID?.() ?? String(Math.random());
      setToasts((all) => [...all.slice(-3), { id, title, detail, tone }]);
      // Problems stay until the person has read them.
      if (tone !== 'error') window.setTimeout(() => dismissToast(id), SUCCESS_MS);
    },
    [dismissToast]
  );

  const refresh = useCallback(async () => {
    loadedAt.current = Date.now();
    setSnapshot(await api<StaffSnapshot>('GET', '/staff/snapshot'));
  }, []);

  const explain = useCallback((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) leaveTo('/login');
    return messageOf(error);
  }, []);

  const save = useCallback<LeagueContextValue['save']>(
    async (change, title, detail) => {
      try {
        await change();
      } catch (error) {
        return explain(error);
      }
      try {
        await refresh();
        notify(title, detail);
      } catch {
        notify(title, 'Saved, but the latest data could not be loaded. Reload the page to see it.', 'warning');
      }
      return null;
    },
    [explain, notify, refresh]
  );

  const act = useCallback<LeagueContextValue['act']>(
    async (change, title, detail) => {
      const problem = await save(change, title, detail);
      if (problem) notify('This did not work', problem, 'error');
      return !problem;
    },
    [notify, save]
  );

  const logout = useCallback(async () => {
    try {
      await api('POST', '/auth/logout');
      leaveTo('/');
    } catch (error) {
      notify('You are still signed in', messageOf(error), 'error');
    }
  }, [notify]);

  // Shows colleagues' changes when the person comes back to the tab.
  useEffect(() => {
    loadedAt.current = Date.now();
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || Date.now() - loadedAt.current < STALE_MS) return;
      refresh().catch((error) => explain(error));
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [explain, refresh]);

  const value = useMemo(() => ({ ...snapshot, notify, save, act, logout }), [snapshot, notify, save, act, logout]);
  return (
    <LeagueContext.Provider value={value}>
      {children}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </LeagueContext.Provider>
  );
};

export function useLeague(): LeagueContextValue {
  const value = useContext(LeagueContext);
  if (!value) throw new Error('useLeague must be used inside LeagueProvider.');
  return value;
}
