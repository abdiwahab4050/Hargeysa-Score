'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Bell, Globe, LogOut, Menu, X } from 'lucide-react';
import { useLeague } from '@/context/LeagueContext';

type Icon = React.FC<{ className?: string }>;
export interface NavItem<T extends string> {
  id: T;
  label: string;
  icon: Icon;
}

/** Keeps the open section in the address, so Back, reload and bookmarks work. */
export function useSection<T extends string>(items: NavItem<T>[]): [T, (next: T) => void] {
  const wanted = useSearchParams().get('section');
  const current = items.find((item) => item.id === wanted)?.id ?? items[0].id;
  return [
    current,
    (next) => {
      window.history.pushState(null, '', `?section=${next}`);
      window.scrollTo({ top: 0 });
    },
  ];
}

interface ShellProps<T extends string> {
  role: string;
  icon: Icon;
  items: NavItem<T>[];
  section: T;
  onSection: (next: T) => void;
  context: string;
  /** Lines for the bell menu. The badge shows the first number that needs action. */
  alerts: { text: string; count: number; urgent?: boolean }[];
  sidebarTop?: React.ReactNode;
  children: React.ReactNode;
}

/** Sidebar and header shared by both dashboards. */
export function DashboardShell<T extends string>({
  role, icon: Logo, items, section, onSection, context, alerts, sidebarTop, children,
}: ShellProps<T>) {
  const { user, logout } = useLeague();
  const [menuOpen, setMenuOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const urgent = alerts.filter((a) => a.urgent).reduce((sum, a) => sum + a.count, 0);

  return (
    <div className="min-h-screen flex bg-[#F6F8FA] text-[#0B192C]">
      {menuOpen && <div className="fixed inset-0 z-40 bg-[#07111E]/50 lg:hidden" onClick={() => setMenuOpen(false)} />}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 w-64 h-dvh shrink-0 bg-[#0B192C] text-white flex flex-col border-r border-[#1D395E] transition-[transform,visibility] duration-200 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full invisible lg:visible lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#1D395E] shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-md bg-[#0F5132] border border-[#198754] inline-flex items-center justify-center">
              <Logo className="w-4 h-4 text-white" />
            </span>
            <div>
              <p className="font-display font-bold text-sm leading-none">HargeisaScore</p>
              <p className="text-[11px] text-[#94A3B8] mt-1">{role}</p>
            </div>
          </div>
          <button type="button" onClick={() => setMenuOpen(false)} className="lg:hidden p-1 text-[#CBD5E1] hover:text-white" aria-label="Close menu">
            <X className="w-5 h-5" />
          </button>
        </div>
        {sidebarTop}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label={`${role} sections`}>
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={section === item.id ? 'page' : undefined}
              onClick={() => {
                onSection(item.id);
                setMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                section === item.id ? 'bg-[#0F5132] text-white' : 'text-[#CBD5E1] hover:bg-[#132844] hover:text-white'
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-[#1D395E]">
          <Link
            href="/"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#132844] hover:bg-[#1D395E] text-xs font-medium text-[#A7F3D0] transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            View Public Website
          </Link>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#DCE3EB] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => setMenuOpen(true)} className="lg:hidden p-2.5 rounded-lg border border-[#DCE3EB]" aria-label="Open menu">
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-[#5B6B80] truncate">{context}</p>
              <h1 className="text-base font-display font-bold truncate">{items.find((i) => i.id === section)?.label}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-semibold">{user.fullName}</span>
              <span className="text-[11px] text-[#5B6B80]">{user.email}</span>
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setAlertsOpen((v) => !v)}
                aria-expanded={alertsOpen}
                aria-label={urgent ? `Reminders, ${urgent} waiting` : 'Reminders'}
                className="p-2.5 rounded-lg border border-[#DCE3EB] text-[#334155] hover:bg-[#F8FAFC] relative"
              >
                <Bell className="w-4 h-4" />
                {urgent > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-mono-num font-bold flex items-center justify-center">
                    {urgent}
                  </span>
                )}
              </button>
              {alertsOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-[#DCE3EB] rounded-lg shadow-lg p-3 z-30 space-y-2 text-xs">
                  <p className="font-semibold">Reminders</p>
                  {alerts.map((a) => (
                    <p key={a.text} className="text-[#475569]">
                      <strong className="font-mono-num text-[#0B192C]">{a.count}</strong> {a.text}
                    </p>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#0B192C] text-white rounded-lg hover:bg-[#132844] whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
