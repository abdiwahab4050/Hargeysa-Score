'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import type { Team } from '@/types/league';

export const FootballIcon: React.FC<{ className?: string }> = ({
  className = 'w-3.5 h-3.5',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} shrink-0 inline-block`}
    aria-label="Goal"
  >
    <circle cx="12" cy="12" r="10" fill="#FFFFFF" stroke="#0B192C" strokeWidth="1.8" />
    <polygon
      points="12,7 16.5,10.3 14.8,15.6 9.2,15.6 7.5,10.3"
      fill="#0B192C"
    />
    <path
      d="M12 2V7M16.5 10.3L21.5 9M14.8 15.6L18 20M9.2 15.6L6 20M7.5 10.3L2.5 9"
      stroke="#0B192C"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </svg>
);

export const TeamCrest: React.FC<{
  team: Pick<Team, 'name' | 'shortCode' | 'logoPrimary' | 'logoSecondary' | 'logoUrl'>;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}> = ({ team, size = 'sm' }) => {
  const { name, shortCode, logoPrimary: primary, logoSecondary: secondary, logoUrl } = team;
  const dims =
    size === 'xs'
      ? 'w-6 h-6 text-[8px]'
      : size === 'sm'
      ? 'w-8 h-8 text-[10px]'
      : size === 'md'
      ? 'w-11 h-11 text-xs'
      : 'w-14 h-14 text-sm';

  if (logoUrl) {
    // Logos are small files on the storage server, so Next.js image resizing adds nothing here.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logoUrl} alt={`${name} logo`} title={name} className={`${dims} shrink-0 object-contain`} />;
  }

  return (
    <div
      role="img"
      className={`${dims} relative inline-flex items-center justify-center shrink-0 select-none`}
      title={name}
      aria-label={`${name} crest`}
    >
      <svg viewBox="0 0 40 44" className="w-full h-full drop-shadow-xs">
        <path
          d="M4 5C4 3.8 5 3 6.2 3H33.8C35 3 36 3.8 36 5V21C36 31.5 26.2 38.6 20 41.2C13.8 38.6 4 31.5 4 21V5Z"
          fill={primary}
          stroke={secondary}
          strokeWidth="2.2"
        />
        <path
          d="M4 14H36V20H4V14Z"
          fill={secondary}
          fillOpacity="0.18"
        />
      </svg>
      <span
        className="absolute font-display font-bold tracking-tight"
        style={{ color: '#FFFFFF', textShadow: '0 1px 2px rgba(0,0,0,0.55)' }}
      >
        {shortCode.slice(0, 3)}
      </span>
    </div>
  );
};

export const StatusBadge: React.FC<{
  status: string;
  compact?: boolean;
}> = ({ status, compact = false }) => {
  const map: Record<string, string> = {
    Approved: 'bg-[#E8F5EE] text-[#0F5132] border-[#B7DFC8]',
    Active: 'bg-[#E8F5EE] text-[#0F5132] border-[#B7DFC8]',
    Operational: 'bg-[#E8F5EE] text-[#0F5132] border-[#B7DFC8]',
    Published: 'bg-[#E8F5EE] text-[#0F5132] border-[#B7DFC8]',
    Played: 'bg-[#E8F5EE] text-[#0F5132] border-[#B7DFC8]',
    Completed: 'bg-[#EDF2F7] text-[#0B192C] border-[#CBD5E1]',
    Upcoming: 'bg-[#EFF6FF] text-[#1E3A8A] border-[#BFDBFE]',
    Scheduled: 'bg-[#F8FAFC] text-[#334155] border-[#CBD5E1]',
    'Registration Open': 'bg-[#EFF6FF] text-[#1E3A8A] border-[#BFDBFE]',
    Pending: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    Maintenance: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    Reserved: 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]',
    Draft: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
    Yellow: 'bg-[#FEF08A] text-[#713F12] border-[#EAB308]',
    Red: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
    Rejected: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
    Suspended: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
    Cancelled: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
    Inactive: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
    'Fixture Change': 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    Emergency: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
  };

  const cls = map[status] || 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]';

  return (
    <span
      className={`inline-flex items-center border rounded font-medium whitespace-nowrap shrink-0 ${
        compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'
      } ${cls}`}
    >
      {status}
    </span>
  );
};

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  detail?: string;
  accent?: 'default' | 'green' | 'navy' | 'amber' | 'red';
  onClick?: () => void;
}> = ({ label, value, detail, accent = 'default', onClick }) => {
  const accentText =
    accent === 'green'
      ? 'text-[#0F5132]'
      : accent === 'amber'
      ? 'text-[#B45309]'
      : accent === 'red'
      ? 'text-[#B91C1C]'
      : 'text-[#0B192C]';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-left bg-white border border-[#DCE3EB] rounded-lg p-4 transition-colors ${
        onClick ? 'hover:border-[#0F5132] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F5132]' : ''
      }`}
    >
      <p className="text-xs font-medium text-[#475569] truncate">{label}</p>
      <p className={`mt-1.5 text-2xl font-display font-bold font-mono-num ${accentText}`}>
        {value}
      </p>
      {detail && (
        <p className="mt-1 text-xs text-[#64748B] truncate">{detail}</p>
      )}
    </Tag>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidth = 'max-w-xl', children }) => {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    document.body.style.overflow = 'hidden';
    const handler = (e: KeyboardEvent) => {
      // A dialog opened on top of this one handles its own keys.
      const dialogs = document.querySelectorAll('[role="dialog"]');
      if (dialogs[dialogs.length - 1] !== panel.current) return;
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab' || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea')]
        .filter((el) => !el.hasAttribute('disabled') && el.offsetParent !== null);
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
      if (document.querySelectorAll('[role="dialog"]').length <= 1) document.body.style.overflow = '';
      opener?.focus();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#07111E]/60 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        // A click outside closes details, but never throws away a half-filled form.
        if (e.target === e.currentTarget && !panel.current?.querySelector('form')) onClose();
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`w-full ${maxWidth} bg-white border border-[#DCE3EB] rounded-xl shadow-xl max-h-[90vh] flex flex-col overflow-hidden focus:outline-none`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#DCE3EB] bg-[#F8FAFC]">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-base font-display font-bold text-[#0B192C] truncate"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#475569] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#475569] hover:text-[#0B192C] hover:bg-[#E2E8F0]/60 transition-colors focus-visible:outline-2 focus-visible:outline-[#0F5132]"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  /** Return false to keep the dialog open. */
  onConfirm: () => void | Promise<boolean | void>;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: 'green' | 'red' | 'navy';
}> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'green',
}) => {
  const [pending, setPending] = useState(false);
  const confirm = async () => {
    setPending(true);
    const done = await onConfirm();
    setPending(false);
    if (done !== false) onClose();
  };
  const btnCls =
    tone === 'red'
      ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
      : tone === 'navy'
      ? 'bg-[#0B192C] hover:bg-[#132844] text-white'
      : 'bg-[#0F5132] hover:bg-[#146C43] text-white';

  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-[#334155] leading-relaxed">{description}</p>
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-xs font-medium text-[#334155] bg-white border border-[#DCE3EB] rounded-lg hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={confirm}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 ${btnCls}`}
        >
          {pending ? 'Please wait…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
};

export const Pagination: React.FC<{
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (next: number) => void;
}> = ({ page, totalPages, totalItems, onPageChange }) => {
  if (totalItems === 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-[#DCE3EB] bg-[#F8FAFC] text-xs text-[#475569]">
      <span className="font-mono-num">
        Page {page} of {Math.max(1, totalPages)} · {totalItems} records
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#DCE3EB] bg-white text-[#0B192C] disabled:opacity-40 hover:bg-[#F1F5F9] whitespace-nowrap shrink-0"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Prev
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#DCE3EB] bg-white text-[#0B192C] disabled:opacity-40 hover:bg-[#F1F5F9] whitespace-nowrap shrink-0"
        >
          Next
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="bg-white border border-[#DCE3EB] rounded-lg p-10 text-center">
    <p className="text-sm font-display font-bold text-[#0B192C]">{title}</p>
    <p className="mt-1 text-xs text-[#475569] max-w-md mx-auto leading-relaxed">
      {description}
    </p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg transition-colors whitespace-nowrap shrink-0"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const ToastStack: React.FC<{
  toasts: { id: string; title: string; detail?: string; tone: 'success' | 'warning' | 'error' | 'info' }[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed bottom-14 right-4 z-[60] flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)] no-print"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const Icon =
          t.tone === 'error'
            ? XCircle
            : t.tone === 'warning'
            ? AlertTriangle
            : t.tone === 'info'
            ? Info
            : CheckCircle2;
        const iconCls =
          t.tone === 'error'
            ? 'text-[#DC2626]'
            : t.tone === 'warning'
            ? 'text-[#D97706]'
            : t.tone === 'info'
            ? 'text-[#1D395E]'
            : 'text-[#146C43]';

        return (
          <div
            key={t.id}
            role={t.tone === 'error' ? 'alert' : undefined}
            className="bg-white border border-[#DCE3EB] rounded-lg shadow-lg p-3.5 flex items-start gap-3"
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconCls}`} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#0B192C]">{t.title}</p>
              {t.detail && (
                <p className="text-xs text-[#475569] mt-0.5 leading-snug">{t.detail}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="text-[#64748B] hover:text-[#0B192C] p-0.5"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
